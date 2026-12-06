// =====================================================================
//  JOGO — o "maestro": menu, teclado/mouse/controle, física, trânsito,
//  GPS, regras (radar, semáforo, polícia), posto, trabalhos, guincho,
//  salvamento, modo online, HUD e a cena 3D.
// =====================================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const modoTeste = params.has("teste");
  const reais = Economia.reais;
  const PI = Math.PI;
  let cfg = Config.carregar();
  const K = (acao) => Config.nomeTecla(cfg.teclas[acao]);
  const T = (texto) => Config.textoComTeclas(cfg, texto);

  // ---------- estado ----------
  const M = Mapa.criar();
  const colisor = Fisica.criarColisor(M.caixas, M.circulos);
  let cena = null, trafego = null, rede = null;
  let J = null;              // partida atual (o que é salvo)
  let carro = null;
  let rodando = false, pausado = false, painelAberto = null;
  let modoCam = 0;
  const olhar = { yaw: 0, pitch: 0 };
  let ultimoMouse = -10;
  const diag = { quadros: 0, erros: [], eventos: [], multas: [] };
  window.addEventListener("error", (e) => diag.erros.push(e.message + " @" + (e.filename || "").split("/").pop() + ":" + e.lineno));

  function novaPartida(perfil) {
    return {
      perfil: Object.assign({ nome: "Motorista", cor: "#c0392b" }, perfil),
      dinheiro: 5000, minutos: 7 * 60,
      carro: { x: M.inicio.x, z: M.inicio.z, ang: M.inicio.ang, marcha: "N", combustivel: 32, odometro: 48210 * 1000 / 6, dano: 6, danoMotor: 0, freioMao: true, motorLigado: false, etanol: 0, contaminado: false },
      trabalho: null, destino: null,
      stats: { km: 0, trabalhos: 0, ganhos: 0, combustivel: 0, litros: 0, multas: 0, valorMultas: 0, batidas: 0, guinchos: 0, oficina: 0, tempo: 0 },
      multas: [],
    };
  }
  function montarCarro() {
    const s = J.carro;
    carro = Fisica.criarCarro({ x: s.x, z: s.z, ang: s.ang, marcha: s.marcha, combustivel: s.combustivel, odometro: s.odometro, dano: s.dano, danoMotor: s.danoMotor, freioMao: s.freioMao, automatico: cfg.op.automatico });
    carro.contaminado = !!s.contaminado;
    carro.etanol = s.etanol || 0;
    if (s.motorLigado && !carro.contaminado && carro.combustivel > 0) { carro.motorLigado = true; carro.rpm = 850; }
    if (s.luzes) Object.assign(carro.luzes, s.luzes, { seta: 0 });
  }
  function fotografar() {
    const c = carro;
    J.carro = { x: c.x, z: c.z, ang: c.ang, marcha: c.marcha, combustivel: c.combustivel, odometro: c.odometro, dano: c.dano, danoMotor: c.danoMotor, freioMao: c.freioMao, motorLigado: c.motorLigado, etanol: c.etanol || 0, contaminado: c.contaminado, luzes: { farol: c.luzes.farol, alto: c.luzes.alto, limpador: c.luzes.limpador } };
    J.destinoSalvo = destino ? (destino.cidade ? { cidade: destino.cidade.id } : { vaga: M.vagas.indexOf(destino.vaga) }) : null;
    return J;
  }
  async function salvarJogo(silencioso) {
    if (!J || modoTeste && !params.has("salvar")) return false;
    const ok = await Salvar.gravar(fotografar());
    if (!silencioso) avisar(ok ? "💾 Jogo salvo" : "Não foi possível salvar neste navegador", ok ? "ok" : "erro");
    return ok;
  }

  // ---------- mensagens ----------
  const ultimoAviso = {};
  function avisar(texto, tipo, chave, intervalo) {
    const agora = performance.now();
    if (chave && ultimoAviso[chave] && agora - ultimoAviso[chave] < (intervalo || 4000)) return;
    if (chave) ultimoAviso[chave] = agora;
    diag.eventos.push(texto);
    const el = document.createElement("div");
    el.className = "msg " + (tipo || "");
    el.textContent = texto;
    $("avisos").appendChild(el);
    while ($("avisos").children.length > 4) $("avisos").firstChild.remove();
    setTimeout(() => el.remove(), tipo === "multa" ? 5000 : 3200);
  }

  // ---------- telas ----------
  const TELAS = ["telaMenu", "telaNovo", "telaOnline", "telaPausa", "telaPainel", "telaMapa", "carregando"];
  function mostrar(nome) { TELAS.forEach((t) => $(t).classList.toggle("escondida", t !== nome)); }
  const telaAberta = () => TELAS.find((t) => !$(t).classList.contains("escondida")) || (ConfigUI.aberta() ? "config" : null);

  async function abrirMenu() {
    mostrar("telaMenu");
    $("hud").classList.add("escondida");
    rodando = false;
    const s = await Salvar.ler();
    $("mContinuar").disabled = !s;
    $("mSave").textContent = s ? "Último jogo salvo: " + new Date(s.salvoEm).toLocaleString("pt-BR") + " · " + reais(s.dinheiro) : "Nenhum jogo salvo ainda.";
    menuSave = s;
  }
  let menuSave = null;

  async function iniciarJogo(partida, online) {
    mostrar("carregando");
    await new Promise((r) => setTimeout(r, 30));
    J = partida;
    montarCarro();
    if (!cena) {
      cena = Cena.criar($("palco"), M, { graficos: cfg.op.graficos, cor: J.perfil.cor, capturavel: modoTeste });
    }
    trafego = Trafego.criar(M);
    destino = null; rota = null;
    if (J.destinoSalvo) definirDestino(J.destinoSalvo.cidade ? { cidade: M.porId[J.destinoSalvo.cidade] } : { vaga: M.vagas[J.destinoSalvo.vaga] }, true);
    if (J.trabalho) restaurarTrabalho();
    if (online) {
      if (rede) rede.fechar();
      rede = Rede.conectar(online, J.perfil, (st, erro) => { $("hOnline").textContent = "🌐 " + st + (erro ? " — " + erro : ""); });
      $("hOnline").classList.remove("escondida");
    } else $("hOnline").classList.add("escondida");
    mostrar(null);
    $("hud").classList.remove("escondida");
    Som.iniciar(); Som.definirVolume(cfg.op.volume);
    rodando = true; pausado = false;
    avisar(T(carro.motorLigado ? "Boa viagem!" : "Aperte {ignicao} para ligar o motor (segure {embreagem}). {gps}: destino · {trabalhos}: trabalhos"), "ok");
  }

  // ---------- menu ----------
  $("mContinuar").onclick = async () => { const s = menuSave || (await Salvar.ler()); if (s) iniciarJogo(Object.assign(novaPartida(s.perfil), s)); };
  $("mNovo").onclick = () => { $("nNome").value = cfg.op.nome; $("nCor").value = cfg.op.cor; $("nCambio").value = cfg.op.automatico ? "auto" : "manual"; $("nAviso").textContent = menuSave ? "Atenção: começar um jogo novo substitui o jogo salvo quando salvar." : ""; mostrar("telaNovo"); };
  $("nVoltar").onclick = abrirMenu;
  $("nComecar").onclick = () => {
    cfg.op.nome = $("nNome").value.trim() || "Motorista"; cfg.op.cor = $("nCor").value; cfg.op.automatico = $("nCambio").value === "auto"; Config.salvar(cfg);
    iniciarJogo(novaPartida({ nome: cfg.op.nome, cor: cfg.op.cor })).then(() => salvarJogo(true));
  };
  $("mOnline").onclick = () => { $("oEndereco").value = localStorage.getItem("brs.servidor") || Rede.sugestao(); $("oAviso").textContent = ""; mostrar("telaOnline"); };
  $("oVoltar").onclick = abrirMenu;
  const partidaParaOnline = async () => { const s = await Salvar.ler(); return s ? Object.assign(novaPartida(s.perfil), s) : novaPartida({ nome: cfg.op.nome, cor: cfg.op.cor }); };
  $("oConectar").onclick = async () => {
    const end = $("oEndereco").value.trim();
    if (!/^wss?:\/\//.test(end)) { $("oAviso").textContent = "O endereço deve começar com ws:// ou wss://"; return; }
    try { localStorage.setItem("brs.servidor", end); } catch (e) { /* ignora */ }
    iniciarJogo(await partidaParaOnline(), end);
  };
  $("oLocal").onclick = async () => iniciarJogo(await partidaParaOnline(), "local");
  $("mMapa").onclick = () => abrirMapa(true);
  $("mConfig").onclick = () => ConfigUI.abrir(cfg, (n) => { cfg = n; });
  $("mEstat").onclick = async () => { const s = J || (await Salvar.ler()); abrirPainel("Estatísticas", htmlEstatisticas(s), "telaMenu"); };
  $("mCreditos").onclick = () => abrirPainel("Créditos", `<p class="sub">Brazil Road Simulator — Interior Paulista.<br>Jogo feito em HTML, CSS e JavaScript, com <b>three.js</b> (licença MIT) para o 3D.
    Todos os modelos, texturas e sons são gerados por código dentro do próprio jogo — nenhum recurso de terceiros.<br>
    Cidades nas posições reais (escala 1:6). Física de câmbio vinda do <b>Estaciona Aí!</b>.<br>
    Os carros são genéricos, inspirados em modelos populares; nenhuma marca é usada.</p>`, "telaMenu");

  // ---------- pausa ----------
  function pausar() { if (!rodando) return; pausado = true; if (document.pointerLockElement) document.exitPointerLock(); $("pAviso").textContent = ""; mostrar("telaPausa"); }
  function continuar() { pausado = false; mostrar(null); }
  $("pContinuar").onclick = continuar;
  $("pSalvar").onclick = async () => { const ok = await salvarJogo(true); $("pAviso").textContent = ok ? "Jogo salvo!" : "Não foi possível salvar."; };
  $("pGuincho").onclick = () => { chamarGuincho(); continuar(); };
  $("pConfig").onclick = () => ConfigUI.abrir(cfg, (n) => { cfg = n; carro.automatico = cfg.op.automatico; Som.definirVolume(cfg.op.volume); for (const k in teclas) teclas[k] = false; });
  $("pEstat").onclick = () => abrirPainel("Estatísticas", htmlEstatisticas(J), "telaPausa");
  $("pControles").onclick = () => abrirPainel("Controles", htmlControles(), "telaPausa");
  $("pMenu").onclick = async () => { await salvarJogo(true); if (rede) { rede.fechar(); rede = null; } abrirMenu(); };

  // ---------- painel genérico ----------
  let voltarPara = null;
  function abrirPainel(titulo, html, voltar) {
    $("painelTitulo").textContent = titulo; $("painelCorpo").innerHTML = html;
    voltarPara = voltar || null; painelAberto = titulo;
    if (document.pointerLockElement) document.exitPointerLock();
    mostrar("telaPainel");
  }
  function fecharPainel() { painelAberto = null; if (voltarPara) mostrar(voltarPara); else { mostrar(null); pausado = false; } }
  $("painelFechar").onclick = fecharPainel;
  $("painelCorpo").addEventListener("click", (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b || b.disabled) return;
    const fn = ACOES_PAINEL[b.dataset.acao];
    if (fn) fn(b.dataset.x);
  });
  const ACOES_PAINEL = {};

  function htmlEstatisticas(s) {
    if (!s) return '<p class="sub">Nenhum jogo ainda.</p>';
    const st = s.stats || {};
    const linhas = [["Dinheiro", reais(s.dinheiro)], ["Distância dirigida", (st.km || 0).toFixed(1) + " km"], ["Tempo dirigindo", Math.round((st.tempo || 0) / 60) + " min"],
      ["Trabalhos concluídos", st.trabalhos || 0], ["Ganho com trabalhos", reais(st.ganhos || 0)], ["Combustível comprado", (st.litros || 0).toFixed(1) + " L (" + reais(st.combustivel || 0) + ")"],
      ["Multas", (st.multas || 0) + " (" + reais(st.valorMultas || 0) + ")"], ["Batidas", st.batidas || 0], ["Guinchos chamados", st.guinchos || 0], ["Gasto na oficina", reais(st.oficina || 0)]];
    let h = '<table class="tabela">' + linhas.map((l) => "<tr><td>" + l[0] + "</td><td>" + l[1] + "</td></tr>").join("") + "</table>";
    if (s.multas && s.multas.length) h += "<h2>Últimas multas</h2><table class=\"tabela\">" + s.multas.slice(-6).reverse().map((m) => "<tr><td>" + m.texto + " — " + m.onde + "</td><td>" + reais(m.valor) + "</td></tr>").join("") + "</table>";
    return h;
  }
  function htmlControles() {
    return '<div class="grade2">' + Config.ACOES.map((a) => "<span><kbd>" + K(a.id) + "</kbd></span><span>" + a.nome + "</span>").join("") +
      "<span>🖱️</span><span>Olhar em volta (clique na tela para travar o mouse; duplo clique centraliza)</span><span><kbd>1</kbd>–<kbd>7</kbd></span><span>Escolher câmera direto</span>" +
      "<span>🎮</span><span>Controle: RT acelera, LT freia, analógico esquerdo vira, LB embreagem, A sobe, X reduz, B ré, Y câmera, RB freio de mão, Start pausa</span></div>" +
      '<p class="sub" style="margin-top:10px">Câmbio manual: segure a embreagem, aperte sobe/reduz, solte a embreagem. Soltar em marcha alta parado faz o motor morrer; reduzir rápido demais passa do giro e estraga o motor.</p>';
  }

  // ---------- destino / GPS ----------
  let destino = null, rota = null, progresso = null, tRota = 0, ultimaFala = "", marcoFala = null, avisoFala = 0;
  function definirDestino(d, silencioso) {
    destino = d;
    if (!d) { rota = null; progresso = null; return; }
    if (d.vaga) { d.e = d.vaga.lote.e; d.s = d.vaga.lote.s; d.nome = d.nome || d.vaga.lote.nome; }
    if (d.posto) { d.e = d.posto.e; d.s = d.posto.s; d.nome = d.posto.nome; }
    if (d.cidade) d.nome = d.cidade.nome;
    recalcular(true);
    if (!silencioso) { avisar("📍 Destino: " + d.nome, "ok"); marcoFala = null; }
  }
  function recalcular(forcar) {
    if (!destino || !carro) return;
    const pos = GPS.posicaoNaRede(M, carro.x, carro.z, carro.ang);
    const nova = GPS.calcular(M, pos, destino.cidade ? { cidade: destino.cidade } : { e: destino.e, s: destino.s });
    if (nova) rota = nova;
    progresso = GPS.progresso(M, rota, pos);
    if (progresso && progresso.foraDaRota && !forcar) {
      rota = nova; progresso = GPS.progresso(M, rota, pos);
    }
  }
  function atualizarGps(dt) {
    if (!destino) { progresso = null; return; }
    tRota -= dt;
    const pos = GPS.posicaoNaRede(M, carro.x, carro.z, carro.ang);
    progresso = GPS.progresso(M, rota, pos);
    if (progresso && progresso.foraDaRota && tRota <= 0) {
      tRota = 1.5;
      const antes = rota && rota.passos.map((p) => (p.e ? p.e.id + p.dir : p.cidade.id)).join();
      recalcular(true);
      const depois = rota && rota.passos.map((p) => (p.e ? p.e.id + p.dir : p.cidade.id)).join();
      if (antes !== depois) { falar("Recalculando a rota."); avisar("🧭 Recalculando rota…", "", "recalc", 3000); }
      progresso = GPS.progresso(M, rota, pos);
    }
    // chegou?
    const dDest = destino.cidade ? Math.hypot(carro.x - destino.cidade.x, carro.z - destino.cidade.z) : Math.hypot(carro.x - (destino.vaga || destino.posto || destino).x, carro.z - (destino.vaga || destino.posto || destino).z);
    if (dDest < (destino.cidade ? M.R_ROT + 5 : 30) && !destino.trabalho) {
      avisar("🏁 Você chegou: " + destino.nome, "ok"); falar("Você chegou ao seu destino."); definirDestino(null); return;
    }
    // voz: anuncia a próxima manobra a ~800 m e a ~200 m
    if (progresso && !progresso.foraDaRota) {
      const marco = (progresso.idx || 0) + ":" + (progresso.ateManobra < 260 ? "perto" : progresso.ateManobra < 900 ? "longe" : "x") + (progresso.naRotatoria ? "r" : "");
      if (marco !== marcoFala && !/:x$/.test(marco)) { marcoFala = marco; falar(GPS.instrucao(progresso, destino.nome).fala); }
    }
  }
  function falar(t) { if (t && t !== ultimaFala || performance.now() - avisoFala > 8000) { ultimaFala = t; avisoFala = performance.now(); GPS.falar(t, cfg.op.vozGps && !modoTeste); } }

  function abrirGps() {
    const cid = M.cidades.map((c) => {
      const d = M.distCid;
      return '<div class="item"><div class="txt"><b>' + c.nome + "</b><br><small>Centro (rotatória)</small></div><button class=\"botao\" data-acao=\"irCidade\" data-x=\"" + c.id + "\">Ir</button></div>";
    }).join("");
    const postos = M.postos.map((p, i) => '<div class="item"><div class="txt"><b>⛽ ' + p.nome + '</b><br><small>Combustível, oficina</small></div><button class="botao sec" data-acao="irPosto" data-x="' + i + '">Ir</button></div>').join("");
    abrirPainel("GPS — escolher destino", (destino ? '<div class="item"><div class="txt">Destino atual: <b>' + destino.nome + '</b></div><button class="botao sec" data-acao="limparGps">Cancelar rota</button></div>' : "") +
      "<h2>Cidades</h2><div class=\"lista\">" + cid + "</div><h2>Postos</h2><div class=\"lista\">" + postos + "</div>");
  }
  ACOES_PAINEL.irCidade = (id) => { definirDestino({ cidade: M.porId[id] }); fecharPainel(); };
  ACOES_PAINEL.irPosto = (i) => { definirDestino({ posto: M.postos[+i] }); fecharPainel(); };
  ACOES_PAINEL.limparGps = () => { if (J.trabalho) { avisar("Você está num trabalho: a rota segue o trabalho", "erro"); return; } definirDestino(null); fecharPainel(); };

  // ---------- trabalhos ----------
  let ofertas = [], tOfertas = 0;
  function abrirTrabalhos() {
    if (!ofertas.length || performance.now() - tOfertas > 120000) { ofertas = Economia.gerarOfertas(M, 5); tOfertas = performance.now(); }
    const t = J.trabalho;
    let h = "";
    if (t) {
      h += '<div class="item"><div class="txt">Trabalho atual: <b>' + t.icone + " " + t.nome + "</b> — " + t.item + "<br><small>" + (t.etapa === "coletar" ? "Buscar em " + t.origemNome : "Entregar em " + t.destinoNome) + " · " + reais(t.pagamento) + "</small></div><button class=\"botao sec\" data-acao=\"cancelarTrab\">Desistir (multa " + reais(Math.round(t.pagamento * 0.25)) + ")</button></div>";
    } else {
      h += '<p class="sub">Aceite um trabalho: vá até o centro de entregas da cidade de origem, pare na vaga amarela e puxe o freio de mão. Depois leve até o destino e faça o mesmo. Batidas e atraso diminuem o pagamento.</p><div class="lista">';
      h += ofertas.map((o, i) => '<div class="item"><div class="txt"><b>' + o.icone + " " + o.nome + "</b> — " + o.item + "<br><small>" + o.origem.cidade.nome + " → " + o.destino.cidade.nome + " · " + GPS.fmtDist(o.dist) + " · prazo " + Math.ceil(o.prazo / 60) + " min</small></div><b>" + reais(o.pagamento) + '</b><button class="botao" data-acao="aceitarTrab" data-x="' + i + '">Aceitar</button></div>').join("");
      h += "</div>";
    }
    abrirPainel("Trabalhos", h);
  }
  ACOES_PAINEL.aceitarTrab = (i) => {
    const o = ofertas[+i]; if (!o) return;
    J.trabalho = { tipo: o.tipo, nome: o.nome, icone: o.icone, item: o.item, pagamento: o.pagamento, prazo: o.prazo, fragil: o.fragil,
      origem: M.vagas.indexOf(o.origem), destino: M.vagas.indexOf(o.destino), origemNome: o.origem.lote.nome, destinoNome: o.destino.lote.nome,
      etapa: "coletar", tempo: 0, danoInicio: 0, parado: 0 };
    ofertas.splice(+i, 1);
    restaurarTrabalho();
    fecharPainel();
    avisar("✅ Trabalho aceito: busque " + o.item + " em " + o.origem.cidade.nome, "ok");
    Som.caixa();
  };
  ACOES_PAINEL.cancelarTrab = () => {
    const multa = Math.round(J.trabalho.pagamento * 0.25);
    J.dinheiro -= multa; J.trabalho = null; cena.definirMarcador(null); definirDestino(null);
    avisar("Trabalho cancelado: −" + reais(multa), "erro"); fecharPainel();
  };
  function restaurarTrabalho() {
    const t = J.trabalho; if (!t) return;
    const v = M.vagas[t.etapa === "coletar" ? t.origem : t.destino];
    if (cena) cena.definirMarcador(v);
    definirDestino({ vaga: v, trabalho: true, nome: t.etapa === "coletar" ? t.origemNome : t.destinoNome }, true);
  }
  function atualizarTrabalho(dt) {
    const t = J.trabalho; if (!t) return;
    if (t.etapa === "entregar") t.tempo += dt;
    const v = M.vagas[t.etapa === "coletar" ? t.origem : t.destino];
    const nv = Fisica.naVaga(carro, v);
    if (nv.dist < 25 && !nv.ok) mostrarInteracao("Estacione dentro da vaga amarela" + (nv.dentro && !nv.alinhado ? " (alinhe o carro)" : ""));
    if (nv.ok && Math.abs(carro.v) < 0.1 && carro.freioMao) {
      t.parado += dt;
      mostrarInteracao((t.etapa === "coletar" ? "📦 Carregando… " : "📦 Entregando… ") + Math.min(100, Math.round((t.parado / 2.5) * 100)) + "%");
      if (t.parado >= 2.5) {
        t.parado = 0;
        if (t.etapa === "coletar") {
          t.etapa = "entregar"; t.danoInicio = carro.dano; t.tempo = 0;
          Som.caixa(); avisar("Coletado! Agora leve até " + t.destinoNome + " (prazo " + Math.ceil(t.prazo / 60) + " min)", "ok");
          restaurarTrabalho();
        } else {
          const r = Economia.calcularPagamento(t, carro.dano - t.danoInicio, t.tempo - t.prazo);
          J.dinheiro += r.valor; J.stats.trabalhos++; J.stats.ganhos += r.valor;
          Som.sucesso();
          avisar("🏁 Entregue! +" + reais(r.valor) + (r.descDano ? " (−" + r.descDano + "% por dano)" : "") + (r.descAtraso ? " (−" + r.descAtraso + "% atraso)" : "") + (r.bonus ? " (+" + r.bonus + "% bônus de rapidez)" : ""), "ok");
          J.trabalho = null; cena.definirMarcador(null); definirDestino(null);
          salvarJogo(true);
        }
      }
    } else if (nv.ok && Math.abs(carro.v) < 0.1) mostrarInteracao(T("Puxe o freio de mão ({freioMao}) para " + (t.etapa === "coletar" ? "carregar" : "entregar")));
    else t.parado = 0;
  }

  // ---------- posto: abastecer e oficina ----------
  let abastecendo = null;
  function abrirPosto(posto) {
    const S = Fisica.ficha(carro);
    const livre = S.tanque - carro.combustivel;
    const linhas = Economia.COMBUSTIVEIS.map((c) => '<div class="item"><div class="txt"><b>' + c.nome + "</b> — " + reais(c.preco) + "/L" + (c.id === "diesel" ? '<br><small style="color:#ff8a8a">Seu carro é flex (gasolina/etanol): diesel estraga o motor!</small>' : "") + "</div>" +
      [10, 20].map((l) => '<button class="botao sec" data-acao="abastecer" data-x="' + c.id + "|" + l + '">' + l + " L</button>").join("") +
      '<button class="botao" data-acao="abastecer" data-x="' + c.id + '|cheio">Encher (' + livre.toFixed(0) + " L ≈ " + reais(livre * c.preco) + ")</button></div>").join("");
    const lat = Math.round(carro.dano), mot = Math.round(carro.danoMotor);
    const oficina = '<div class="item"><div class="txt"><b>Funilaria</b> — dano na lataria ' + lat + "%</div><button class=\"botao sec\" data-acao=\"lataria\" " + (lat ? "" : "disabled") + ">Consertar " + reais(lat * Economia.SERVICOS.lataria) + "</button></div>" +
      '<div class="item"><div class="txt"><b>Mecânica</b> — desgaste do motor ' + mot + "%</div><button class=\"botao sec\" data-acao=\"motor\" " + (mot ? "" : "disabled") + ">Consertar " + reais(mot * Economia.SERVICOS.motor) + "</button></div>";
    abrirPainel(posto.nome, '<p class="sub">Tanque: ' + carro.combustivel.toFixed(1) + " / " + S.tanque + " L · Dinheiro: " + reais(J.dinheiro) + '</p><h2>Combustível</h2><div class="lista">' + linhas + '</div><h2>Oficina</h2><div class="lista">' + oficina + "</div>");
    ACOES_PAINEL.abastecer = (x) => {
      const [tipo, qtd] = x.split("|"), c = Economia.COMBUSTIVEIS.find((k) => k.id === tipo);
      let litros = qtd === "cheio" ? S.tanque - carro.combustivel : Math.min(+qtd, S.tanque - carro.combustivel);
      litros = Math.max(0, Math.floor(litros * 10) / 10);
      if (litros < 0.5) { avisar("O tanque já está cheio", "erro"); return; }
      const custo = litros * c.preco;
      if (custo > J.dinheiro) { avisar("Dinheiro insuficiente (" + reais(custo) + ")", "erro"); return; }
      abastecendo = { tipo, litros, restante: litros, preco: c.preco, posto };
      fecharPainel();
      avisar("⛽ Abastecendo " + litros.toFixed(1) + " L de " + c.nome.toLowerCase() + "…", "ok");
    };
    ACOES_PAINEL.lataria = () => { const v = Math.round(carro.dano) * Economia.SERVICOS.lataria; if (v > J.dinheiro) return avisar("Dinheiro insuficiente", "erro"); J.dinheiro -= v; J.stats.oficina += v; carro.dano = 0; avisar("🔧 Lataria consertada: −" + reais(v), "ok"); abrirPosto(posto); };
    ACOES_PAINEL.motor = () => { const v = Math.round(carro.danoMotor) * Economia.SERVICOS.motor; if (v > J.dinheiro) return avisar("Dinheiro insuficiente", "erro"); J.dinheiro -= v; J.stats.oficina += v; carro.danoMotor = 0; avisar("🔧 Motor revisado: −" + reais(v), "ok"); abrirPosto(posto); };
  }
  function atualizarAbastecimento(dt) {
    if (!abastecendo) return;
    const a = abastecendo;
    if (carro.motorLigado || Math.abs(carro.v) > 0.2) { avisar("Abastecimento interrompido", "erro"); cobrar(a.litros - a.restante); abastecendo = null; return; }
    const l = Math.min(a.restante, 2.5 * dt);
    a.restante -= l; carro.combustivel += l;
    if (a.tipo === "etanol") carro.etanol = Math.min(1, ((carro.etanol || 0) * (carro.combustivel - l) + l) / carro.combustivel);
    else if (a.tipo === "gasolina") carro.etanol = ((carro.etanol || 0) * (carro.combustivel - l)) / carro.combustivel;
    mostrarInteracao("⛽ " + (a.litros - a.restante).toFixed(1) + " L · " + reais((a.litros - a.restante) * a.preco));
    if (a.restante <= 0.001) { cobrar(a.litros); if (a.tipo === "diesel") { carro.contaminado = true; avisar("⚠️ Você colocou DIESEL num carro flex! O motor não vai pegar. Chame o guincho (menu Esc).", "erro"); } abastecendo = null; Som.clique(); }
    function cobrar(litros) {
      const v = Math.round(litros * a.preco * 100) / 100;
      J.dinheiro -= v; J.stats.combustivel += v; J.stats.litros += litros;
      if (litros > 0) avisar("⛽ Pago " + reais(v) + " (" + litros.toFixed(1) + " L)", "ok");
    }
  }

  // ---------- guincho ----------
  function chamarGuincho() {
    if (!J) return;
    let melhor = null, md = Infinity;
    for (const p of M.postos) { const d = Math.hypot(p.x - carro.x, p.z - carro.z); if (d < md) { md = d; melhor = p; } }
    let valor = Economia.SERVICOS.guinchoBase + Math.ceil(md / 1000) * Economia.SERVICOS.guinchoPorKm;
    let extra = "";
    if (carro.contaminado) { valor += Economia.SERVICOS.limpezaTanque; carro.contaminado = false; carro.combustivel = 0; extra = " + limpeza do tanque"; }
    if (carro.danoMotor >= 100) carro.danoMotor = 90;
    const pa = melhor.paradas[0];
    Object.assign(carro, { x: pa.x, z: pa.z, ang: pa.ang, v: 0, motorLigado: false, freioMao: true, marcha: "N", direcao: 0 });
    if (carro.combustivel < 3) carro.combustivel = 3;
    J.dinheiro -= valor; J.stats.guinchos++;
    avisar("🚛 Guincho levou você até o " + melhor.nome + ": −" + reais(valor) + extra, "multa");
  }

  // ---------- regras de trânsito: radar, semáforo, polícia ----------
  let antes = null, ultimaPolicia = -999, relogio = 0;
  function multar(m, onde) {
    J.dinheiro -= m.valor; J.stats.multas++; J.stats.valorMultas += m.valor;
    J.multas.push({ texto: m.texto, valor: m.valor, onde, quando: J.minutos });
    if (J.multas.length > 50) J.multas.shift();
    diag.multas.push(m.texto);
    Som.radar();
    avisar("📸 MULTA: " + m.texto + " — " + reais(m.valor), "multa");
  }
  function regras(loc, kmh, limite) {
    if (!loc || loc.dist > loc.e.hw + 1) { antes = null; return; }
    const dirCarro = Math.cos(carro.ang) * loc.p.tx + Math.sin(carro.ang) * loc.p.tz >= 0 ? 1 : -1;
    if (antes && antes.e === loc.e && Math.abs(loc.s - antes.s) < 60) {   // pulo grande = guincho: não conta
      const s0 = antes.s, s1 = loc.s;
      const cruzou = (x, dir) => dir > 0 ? s0 < x && s1 >= x : s0 > x && s1 <= x;
      for (const r of M.radares) if (r.e === loc.e && dirCarro === r.dir && loc.lat * r.dir > 0 && cruzou(r.s, r.dir)) {
        const m = Economia.multaVelocidade(kmh, r.e.vel);
        if (m) multar(m, "radar " + (r.e.sigla || r.e.nome) + " (" + Math.round(kmh) + " km/h, limite " + r.e.vel + ")");
        else avisar("📷 Radar: " + Math.round(kmh) + " km/h — dentro do limite", "", "radarOk", 3000);
      }
      for (const sm of M.semaforos) if (sm.e === loc.e && loc.lat * dirCarro > 0) {
        const linha = sm.linhas[dirCarro];
        if (cruzou(linha, dirCarro) && Mapa.estadoSemaforo(sm, trafego.estado.tempo) === "vermelho") multar(Economia.multaSinal(), "semáforo em " + sm.cidade.nome);
      }
    }
    antes = { e: loc.e, s: loc.s };
    // polícia vê excesso de velocidade
    if (kmh > limite + 20 && relogio - ultimaPolicia > 60) {
      const pol = trafego.carros.find((t) => t.tipo === "policia" && Math.hypot(t.x - carro.x, t.z - carro.z) < 60);
      if (pol) { ultimaPolicia = relogio; const m = Economia.multaVelocidade(kmh, limite) || { valor: Economia.MULTA.media, texto: "Excesso de velocidade" }; multar(Object.assign({}, m, { texto: "Polícia Rodoviária: " + m.texto }), "abordagem (" + Math.round(kmh) + " km/h)"); }
    }
  }

  // ---------- teclado ----------
  const teclas = {};
  const seg = (acao) => !!teclas[cfg.teclas[acao]];
  const BLOQUEAR = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"];
  function resultado(r) {
    if (!r) return;
    if (r.ok) { Som.cambio(); avisar(r.msg, r.perigo ? "erro" : "ok", "cambio", 250); }
    else { Som.erro(); avisar(T(r.msg + (/embreagem/.test(r.msg) ? " ({embreagem})" : "")), "erro", "cambioErro", 600); }
  }
  function acao(a) {
    const c = carro, lz = c.luzes;
    switch (a) {
      case "subir": resultado(Fisica.subirMarcha(c)); break;
      case "reduzir": resultado(Fisica.reduzirMarcha(c)); break;
      case "re": resultado(Fisica.engatarRe(c)); break;
      case "freioMao": { const r = Fisica.alternarFreioMao(c); Som.clique(); avisar(r.msg, c.freioMao ? "erro" : "ok", "fm", 200); break; }
      case "ignicao": { const r = Fisica.ignicao(c); if (r.ok) Som.clique(); else Som.erro(); avisar(T(r.msg), r.ok ? "ok" : "erro", "ign", 300); break; }
      case "setaEsq": lz.seta = lz.seta === -1 ? 0 : -1; setaVirou = false; break;
      case "setaDir": lz.seta = lz.seta === 1 ? 0 : 1; setaVirou = false; break;
      case "alerta": lz.alerta = !lz.alerta; break;
      case "farol": lz.farol = lz.farol ? 0 : 1; if (!lz.farol) lz.alto = false; Som.clique(); avisar(lz.farol ? "Faróis ligados" : "Faróis desligados", "", "farol", 200); break;
      case "alto": if (!lz.farol) lz.farol = 1; lz.alto = !lz.alto; Som.clique(); break;
      case "limpador": lz.limpador = (lz.limpador + 1) % 3; Som.clique(); avisar(["Limpador desligado", "Limpador lento", "Limpador rápido"][lz.limpador], "", "limp", 200); break;
      case "camera": trocarCamera((modoCam + 1) % cena.CAMERAS.length); break;
      case "mapa": abrirMapa(false); break;
      case "gps": abrirGps(); break;
      case "trabalhos": abrirTrabalhos(); break;
      case "interagir": interagir(); break;
      case "som": avisar(Som.alternarMudo() ? "Som desligado" : "Som ligado"); break;
      case "pausar": pausar(); break;
    }
  }
  function trocarCamera(i) { modoCam = i; olhar.yaw = olhar.pitch = 0; avisar("🎥 " + cena.CAMERAS[i].nome, "", "cam", 100); }
  document.addEventListener("keydown", (e) => {
    if (ConfigUI.aberta()) return;
    const a = Config.acaoDaTecla(cfg, e.code);
    if (BLOQUEAR.includes(e.code) || (a && rodando)) e.preventDefault();
    Som.iniciar();
    const aberta = telaAberta();
    if (aberta) {
      if (e.code === "Escape" || (aberta === "telaMapa" && a === "mapa")) {
        if (aberta === "telaPausa") continuar();
        else if (aberta === "telaPainel") fecharPainel();
        else if (aberta === "telaMapa") { if (mapaDoMenu) abrirMenu(); else { mostrar(null); pausado = false; } }
        else if (aberta === "telaNovo" || aberta === "telaOnline") abrirMenu();
      }
      return;
    }
    if (!rodando) return;
    teclas[e.code] = true;
    if (e.repeat) return;
    if (!carro.automatico) carro.embreagem = seg("embreagem");   // vale já neste quadro (Q e E quase juntos)
    if (/^Digit[1-7]$/.test(e.code)) { trocarCamera(Number(e.code.slice(5)) - 1); return; }
    if (a) acao(a);
  });
  document.addEventListener("keyup", (e) => { teclas[e.code] = false; });
  window.addEventListener("blur", () => { for (const k in teclas) teclas[k] = false; });

  // ---------- mouse ----------
  const palco = $("palco");
  let arrastando = false;
  palco.addEventListener("mousedown", (e) => {
    if (telaAberta() || !rodando) return;
    arrastando = true;
    if (!document.pointerLockElement && palco.requestPointerLock && !modoTeste) { try { const p = palco.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* usa arrastar */ } }
    e.preventDefault();
  });
  window.addEventListener("mouseup", () => (arrastando = false));
  window.addEventListener("mousemove", (e) => {
    if (telaAberta() || !rodando) return;
    if (document.pointerLockElement === palco || arrastando) {
      const s = 0.0026 * cfg.op.sensibilidade;
      const lim = cena.CAMERAS[modoCam].id === "interna" ? 2.5 : PI;
      olhar.yaw = Math.max(-lim, Math.min(lim, olhar.yaw + (e.movementX || 0) * s));
      olhar.pitch = Math.max(-0.8, Math.min(0.7, olhar.pitch - (e.movementY || 0) * s * (cfg.op.inverterY ? -1 : 1)));
      ultimoMouse = performance.now() / 1000;
    }
  });
  palco.addEventListener("dblclick", () => { olhar.yaw = olhar.pitch = 0; });
  palco.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---------- controle (gamepad / volante) ----------
  const padAntes = {};
  function lerControle() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && Array.from(pads).find((x) => x && x.connected);
    if (!p) return null;
    const b = (i) => (p.buttons[i] ? p.buttons[i].value : 0);
    const borda = (i, a) => { const on = b(i) > 0.5; if (on && !padAntes[i]) acao(a); padAntes[i] = on; };
    borda(0, "subir"); borda(2, "reduzir"); borda(1, "re"); borda(3, "camera"); borda(5, "freioMao"); borda(9, "pausar"); borda(14, "setaEsq"); borda(15, "setaDir"); borda(8, "mapa"); borda(12, "farol"); borda(13, "gps");
    const vol = Math.abs(p.axes[0]) > 0.08 ? p.axes[0] : 0;
    return { acelerar: b(7), frear: b(6), embreagem: b(4) > 0.5, volante: vol, analogico: Math.abs(vol) > 0 };
  }

  // ---------- interação (F) ----------
  let interacaoTxt = "";
  function mostrarInteracao(t) { interacaoTxt = t; }
  function interagir() {
    const onde = M.ondeEsta(carro.x, carro.z);
    if (onde.tipo === "posto") {
      if (Math.abs(carro.v) > 0.3) return avisar("Pare o carro para usar o posto", "erro");
      if (carro.motorLigado) return avisar(T("Desligue o motor ({ignicao}) para abastecer"), "erro");
      abrirPosto(onde.posto);
    } else if (J.trabalho) avisar("Pare na vaga amarela e puxe o freio de mão", "");
    else avisar("Nada para fazer aqui. Postos e centros de entrega ficam na entrada das cidades.", "", "nada", 2000);
  }

  // ---------- mapa grande ----------
  let mapaDoMenu = false, zoomMapa = 1, centroMapa = null;
  function abrirMapa(doMenu) {
    mapaDoMenu = doMenu;
    if (document.pointerLockElement) document.exitPointerLock();
    mostrar("telaMapa");
    const cv = $("mapaGrande");
    cv.width = cv.clientWidth; cv.height = cv.clientHeight;
    centroMapa = carro && !doMenu ? { x: carro.x, z: carro.z } : { x: (M.limites.x0 + M.limites.x1) / 2, z: (M.limites.z0 + M.limites.z1) / 2 };
    zoomMapa = 1;
    desenharMapa();
  }
  function escalaMapa(cv) { return Math.min(cv.width / (M.limites.x1 - M.limites.x0), cv.height / (M.limites.z1 - M.limites.z0)) * zoomMapa; }
  function desenharMapa() {
    const cv = $("mapaGrande"), g = cv.getContext("2d"), W = cv.width, H = cv.height, e = escalaMapa(cv);
    const tr = (x, z) => [W / 2 + (x - centroMapa.x) * e, H / 2 + (z - centroMapa.z) * e];
    g.fillStyle = "#2e4a2b"; g.fillRect(0, 0, W, H);
    for (const f of M.campos) { const [x, y] = tr(f.x - f.comp / 2, f.z - f.larg / 2); g.fillStyle = f.tipo === "cana" ? "#4f7d34" : f.tipo === "pasto" ? "#6b7a3e" : f.tipo === "laranja" ? "#3d6b2f" : "#5a6a3a"; g.fillRect(x, y, f.comp * e, f.larg * e); }
    for (const c of M.cidades) { const [x, y] = tr(c.x, c.z); g.fillStyle = "rgba(200,200,200,0.25)"; g.beginPath(); g.arc(x, y, c.urbano * e, 0, 7); g.fill(); }
    g.lineCap = "round";
    for (const r of M.estradas) {
      g.strokeStyle = r.faixas > 1 ? "#ffd27a" : "#e8e8e8"; g.lineWidth = r.faixas > 1 ? 5 : 3; g.beginPath();
      r.pts.forEach((p, i) => { const [x, y] = tr(p.x, p.z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      const m = r.pts[Math.floor(r.pts.length / 2)], [x, y] = tr(m.x, m.z);
      g.fillStyle = "#fff"; g.font = "bold 12px Arial"; g.textAlign = "center"; if (r.sigla) { g.fillStyle = "#0b6b3a"; g.fillRect(x - 24, y - 9, 48, 18); g.fillStyle = "#fff"; g.fillText(r.sigla, x, y + 4); }
    }
    if (rota) { g.strokeStyle = "#2f8cff"; g.lineWidth = 4; g.beginPath(); rota.pontos.forEach((p, i) => { const [x, y] = tr(p.x, p.z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
    g.font = "bold 15px Arial"; g.textAlign = "center";
    for (const c of M.cidades) { const [x, y] = tr(c.x, c.z); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.strokeStyle = "#000"; g.lineWidth = 3; g.strokeText(c.nome, x, y - 12); g.fillText(c.nome, x, y - 12); }
    for (const p of M.postos) { const [x, y] = tr(p.x, p.z); g.font = "14px Arial"; g.fillText("⛽", x, y); }
    for (const l of M.lotes) { const [x, y] = tr(l.x, l.z); g.font = "14px Arial"; g.fillText("📦", x, y); }
    if (carro) { const [x, y] = tr(carro.x, carro.z); g.save(); g.translate(x, y); g.rotate(carro.ang + PI / 2); g.fillStyle = "#ffcc00"; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(-7, 8); g.closePath(); g.fill(); g.restore(); }
    if (rede) for (const r of rede.lista()) { const [x, y] = tr(r.x, r.z); g.fillStyle = r.cor; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = "11px Arial"; g.fillText(r.nome, x, y - 8); }
    // escala
    g.fillStyle = "#fff"; g.fillRect(20, H - 30, 1000 * e, 4); g.font = "12px Arial"; g.textAlign = "left"; g.fillText("1 km", 20, H - 36);
  }
  $("mapaGrande").addEventListener("click", (ev) => {
    const cv = $("mapaGrande"), r = cv.getBoundingClientRect(), e = escalaMapa(cv);
    const x = centroMapa.x + (ev.clientX - r.left - cv.width / 2) / e, z = centroMapa.z + (ev.clientY - r.top - cv.height / 2) / e;
    const c = M.cidades.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    if (mapaDoMenu || !rodando) return;
    if (J.trabalho) { avisar("Você está num trabalho: a rota segue o trabalho", "erro"); return; }
    definirDestino({ cidade: c }); desenharMapa();
  });
  $("mapaGrande").addEventListener("wheel", (ev) => { ev.preventDefault(); zoomMapa = Math.max(0.6, Math.min(8, zoomMapa * (ev.deltaY < 0 ? 1.2 : 1 / 1.2))); desenharMapa(); }, { passive: false });

  // ---------- minimapa ----------
  function desenharMinimapa() {
    const cv = $("minimapa"), g = cv.getContext("2d"), W = cv.width, H = cv.height, esc = 0.35;
    const a = -carro.ang - PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    const tr = (x, z) => { const dx = (x - carro.x) * esc, dz = (z - carro.z) * esc; return [W / 2 + dx * ca - dz * sa, H / 2 + dx * sa + dz * ca]; };
    g.save(); g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, 7); g.clip();
    g.fillStyle = "#24361f"; g.fillRect(0, 0, W, H);
    g.lineCap = "round";
    for (const e of M.estradas) {
      g.strokeStyle = "#cfd6dd"; g.lineWidth = Math.max(3, e.hw * 2 * esc); g.beginPath();
      let dentro = false;
      for (let i = 0; i < e.pts.length; i += 2) {
        const p = e.pts[i];
        if (Math.abs(p.x - carro.x) > 400 || Math.abs(p.z - carro.z) > 400) { dentro = false; continue; }
        const [x, y] = tr(p.x, p.z); if (dentro) g.lineTo(x, y); else g.moveTo(x, y); dentro = true;
      }
      g.stroke();
    }
    for (const c of M.cidades) { const [x, y] = tr(c.x, c.z); g.fillStyle = "#cfd6dd"; g.beginPath(); g.arc(x, y, (M.R_ROT + 3) * esc, 0, 7); g.fill(); g.fillStyle = "#24361f"; g.beginPath(); g.arc(x, y, M.ILHA * esc, 0, 7); g.fill(); }
    if (rota) { g.strokeStyle = "#2f8cff"; g.lineWidth = 4; g.beginPath(); rota.pontos.forEach((p, i) => { const [x, y] = tr(p.x, p.z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
    for (const t of trafego.carros) { const [x, y] = tr(t.x, t.z); g.fillStyle = t.tipo === "policia" ? "#4aa3ff" : "#ff7a7a"; g.fillRect(x - 2, y - 2, 4, 4); }
    if (rede) for (const r of rede.lista()) { const [x, y] = tr(r.x, r.z); g.fillStyle = r.cor; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    g.font = "14px Arial"; g.textAlign = "center";
    for (const p of M.postos) { const [x, y] = tr(p.x, p.z); g.fillText("⛽", x, y + 5); }
    for (const l of M.lotes) { const [x, y] = tr(l.x, l.z); g.fillText("📦", x, y + 5); }
    g.restore();
    g.fillStyle = "#ffcc00"; g.beginPath(); g.moveTo(W / 2, H / 2 - 9); g.lineTo(W / 2 + 6, H / 2 + 7); g.lineTo(W / 2 - 6, H / 2 + 7); g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.font = "bold 12px Arial"; const [nx, ny] = [W / 2 - Math.sin(a) * (W / 2 - 12), H / 2 - Math.cos(a) * (H / 2 - 12)]; g.fillText("N", nx, ny + 4);
  }

  // ---------- HUD ----------
  let pisca = false, ultimoPisca = false, setaVirou = false, tLimp = 0;
  function hora() { const m = Math.floor(J.minutos) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function atualizarHUD(onde, limite, kmh) {
    const c = carro, S = Fisica.ficha(c);
    $("hDinheiro").textContent = reais(J.dinheiro);
    $("hDinheiro").classList.toggle("negativo", J.dinheiro < 0);
    $("hHora").textContent = hora();
    $("hLocal").textContent = onde.tipo === "estrada" ? (onde.e.sigla ? onde.e.sigla + " · " : "") + onde.e.nome + (onde.cidade ? " · " + onde.cidade.nome : "") : onde.tipo === "rotatoria" ? "Rotatória de " + onde.cidade.nome : onde.tipo === "posto" ? onde.posto.nome : onde.tipo === "lote" ? onde.lote.nome : "Fora da estrada" + (onde.cidade ? " · " + onde.cidade.nome : "");
    $("hVel").textContent = Math.round(kmh);
    $("hMarcha").textContent = c.automatico && c.marcha !== "N" && c.marcha !== "R" ? "D" + c.marcha : c.marcha;
    $("hMarcha").style.color = c.marcha === "R" ? "#ff5a5a" : c.marcha === "N" ? "#29d3ff" : "#7dff9a";
    $("hLimite").textContent = limite || "—";
    $("hLimite").classList.toggle("acima", limite && kmh > limite + 5);
    $("hRpm").style.width = Math.min(100, (c.rpm / 7000) * 100) + "%";
    const on = (id, v, cls) => { $(id).className = "ind" + (v ? " " + (cls || "on") : ""); };
    on("iSetaE", (c.luzes.seta < 0 || c.luzes.alerta) && pisca);
    on("iSetaD", (c.luzes.seta > 0 || c.luzes.alerta) && pisca);
    on("iEmb", c.embreagem, "azul");
    on("iFreio", c.freioMao, "vermelho");
    on("iMotor", c.motorLigado || c.partida > 0);
    on("iFarol", c.luzes.farol, c.luzes.alto ? "azul" : "on");
    $("hComb").textContent = c.combustivel.toFixed(1) + " L";
    $("hCombBar").style.width = (c.combustivel / S.tanque) * 100 + "%";
    $("hCombBar").style.background = c.combustivel < 6 ? "#ff3b3b" : "#29d3ff";
    $("hDano").textContent = Math.round(c.dano) + "%";
    $("hDanoBar").style.width = c.dano + "%";
    $("hDanoBar").style.background = c.dano > 60 ? "#ff3b3b" : c.dano > 25 ? "#ffb02b" : "#2ecc71";
    $("hCam").textContent = "🎥 " + cena.CAMERAS[modoCam].nome + " — " + K("camera") + " troca";
    // GPS
    if (destino && progresso) {
      const ins = GPS.instrucao(progresso, destino.nome);
      $("hInstrucao").textContent = ins.curta;
      $("hRotaInfo").textContent = progresso.foraDaRota ? "" : "Faltam " + GPS.fmtDist(progresso.falta) + " · chegada em ~" + Math.max(1, Math.round(etaSeg() / 60)) + " min · " + destino.nome;
    } else { $("hInstrucao").innerHTML = "Sem destino — aperte <kbd>" + K("gps") + "</kbd> (GPS), <kbd>" + K("mapa") + "</kbd> (mapa) ou <kbd>" + K("trabalhos") + "</kbd> (trabalhos)"; $("hRotaInfo").textContent = ""; }
    // trabalho
    const t = J.trabalho;
    $("hTrabalho").classList.toggle("escondida", !t);
    if (t) {
      const resta = t.prazo - t.tempo;
      $("hTrabalho").innerHTML = t.icone + " <b>" + t.nome + "</b> · " + reais(t.pagamento) + "<br>" + (t.etapa === "coletar" ? "Buscar " + t.item + " em <b>" + t.origemNome + "</b>" : "Entregar em <b>" + t.destinoNome + "</b> · " + (resta >= 0 ? "prazo " + Math.floor(resta / 60) + ":" + String(Math.floor(resta % 60)).padStart(2, "0") : '<span style="color:#ff6b6b">atrasado ' + Math.ceil(-resta / 60) + " min</span>"));
    }
    $("hInteracao").classList.toggle("escondida", !interacaoTxt);
    $("hInteracao").textContent = interacaoTxt;
  }
  function etaSeg() {
    if (!progresso || !rota) return 0;
    return rota.total > 0 ? rota.tempo * (progresso.falta / rota.total) : 0;
  }

  // ---------- laço principal ----------
  let ultimo = performance.now(), tSalvar = 0, tMini = 0, tGps = 0;
  const ultimaBatida = {};
  function quadro(agora) {
    const dt = Math.min(0.05, Math.max(0, (agora - ultimo) / 1000));
    ultimo = agora;
    if (rodando && cena) {
      const c = carro;
      const ativo = !pausado && !telaAberta();
      interacaoTxt = "";
      const pad = lerControle();
      if (ativo) {
        relogio += dt;
        J.minutos += dt;                  // 1 segundo = 1 minuto do jogo
        J.stats.tempo += dt;
        const ent = {
          acelerar: seg("acelerar") ? 1 : 0, frear: seg("frear") ? 1 : 0,
          esquerda: seg("esquerda"), direita: seg("direita"), embreagem: seg("embreagem"),
        };
        if (pad) { ent.acelerar = Math.max(ent.acelerar, pad.acelerar); ent.frear = Math.max(ent.frear, pad.frear); ent.embreagem = ent.embreagem || pad.embreagem; if (pad.analogico) { ent.volante = pad.volante; ent.analogico = true; } }
        const onde0 = M.ondeEsta(c.x, c.z);
        const amb = { aderencia: onde0.asfalto ? 8.5 : 5.5, terra: !onde0.asfalto };
        const odo0 = c.odometro;
        for (let k = 0; k < 2; k++) Fisica.atualizarCarro(c, ent, dt / 2, amb);
        J.stats.km += (c.odometro - odo0) / 1000;
        // contaminado (diesel): o motor morre em seguida
        if (c.contaminado && c.motorLigado) { c.motorLigado = false; avisar("O motor engasgou e morreu: tem diesel no tanque!", "erro"); }
        // eventos do carro
        while (c.eventos.length) {
          const e = c.eventos.shift();
          if (e.tipo === "sobregiro") avisar(e.msg, "erro", "sobregiro", 2500);
          else { avisar(T(e.msg), e.tipo === "partida" ? "ok" : "erro", e.tipo, 1000); if (e.tipo !== "partida") Som.erro(); }
        }
        // trânsito, online e colisões
        const quantos = trafego.carga(Math.floor(J.minutos / 60) % 24);
        trafego.atualizar(dt, { x: c.x, z: c.z, ang: c.ang, v: c.v, comp: Fisica.ficha(c).comp, larg: Fisica.ficha(c).larg }, modoTeste && params.has("semTrafego") ? 0 : quantos);
        const remotos = rede ? rede.lista() : [];
        const evs = Fisica.colisoes(c, colisor, trafego.carros.concat(remotos), relogio, ultimaBatida);
        for (const e of evs) {
          J.stats.batidas++;
          Som.batida(e.impacto); cena.sacudir(Math.min(1, e.impacto / 8));
          avisar("💥 Batida" + (e.em === "carro" ? " com outro veículo" : e.em === "arvore" ? " numa árvore" : e.em === "predio" ? " num prédio" : "") + "! Dano +" + Math.round(e.dano) + "%", "erro", "batida", 600);
          diag.eventos.push("batida:" + e.em);
        }
        for (const t of trafego.carros) if (t.batido === relogio) t.batido = trafego.estado.tempo;
        if (c.dano >= 100 && c.motorLigado) { c.motorLigado = false; avisar("O carro ficou muito danificado. Chame o guincho (Esc).", "erro"); }
        // seta desliga sozinha depois da curva
        if (c.luzes.seta) { if (Math.abs(c.direcao) > 0.12) setaVirou = true; else if (setaVirou && Math.abs(c.direcao) < 0.03) { c.luzes.seta = 0; setaVirou = false; } }
        pisca = Math.floor(relogio * 2.8) % 2 === 0;
        if ((c.luzes.seta || c.luzes.alerta) && pisca !== ultimoPisca) Som.seta(pisca);
        ultimoPisca = pisca;
        if (c.luzes.limpador) { tLimp += dt * [0, 0.55, 1.1][c.luzes.limpador]; if (tLimp >= 1) { tLimp -= 1; Som.limpador(); } }
        // regras, posto, trabalho, GPS
        const loc = onde0.tipo === "estrada" ? onde0.loc : null;
        const limite = loc ? M.limite(loc.e, loc.s) : onde0.tipo === "rotatoria" ? 40 : null;
        const kmh = Math.abs(c.v) * 3.6;
        regras(loc, kmh, limite || 999);
        atualizarAbastecimento(dt);
        if (onde0.tipo === "posto" && !abastecendo) mostrarInteracao(Math.abs(c.v) < 0.3 && !c.motorLigado ? T("{interagir} — abastecer / oficina") : T("Posto: pare e desligue o motor ({ignicao}) para abastecer"));
        atualizarTrabalho(dt);
        atualizarGps(dt);
        if (rede) rede.enviar(c, J.perfil);
        // câmera volta para trás do carro
        if (cfg.op.recentrar && agora / 1000 - ultimoMouse > 1.5 && Math.abs(c.v) > 2 && !arrastando && document.pointerLockElement !== palco) { const k = Math.exp(-dt * 1.5); olhar.yaw *= k; olhar.pitch *= k; }
        tSalvar += dt;
        if (tSalvar > 30) { tSalvar = 0; salvarJogo(true); }
        estadoHud = { onde: onde0, limite, kmh };
      }
      Som.atualizar(c, { pausado: !ativo, interna: cena.CAMERAS[modoCam].id === "interna", buzina: ativo && seg("buzina"), sirene: sireneMaisPerto() });
      const est = estadoHud || { onde: M.ondeEsta(c.x, c.z), limite: null, kmh: 0 };
      const modo = cena.CAMERAS[modoCam].id;
      const remotos = rede ? rede.lista() : [];
      cena.atualizar({ carro: c, dt: ativo ? dt : 0, hora: (J.minutos / 60) % 24, horaTxt: hora(), modo, olhar, olharTras: ativo && seg("olharTras"), pisca, trafego: trafego.carros, remotos, tempoSemaforo: trafego.estado.tempo, limite: est.limite });
      tGps -= dt;
      if (tGps <= 0) { tGps = 0.25; GPS.desenharTela(cena.cockpit.cvGps, M, c, rota, progresso, { instrucao: destino && progresso ? GPS.instrucao(progresso, destino.nome).curta : "", estrada: est.onde.e ? (est.onde.e.sigla || est.onde.e.nome) : est.onde.cidade ? est.onde.cidade.nome : "", limite: est.limite, eta: etaSeg() }); cena.cockpit.texGps.needsUpdate = true; }
      const desenhar = !pularQuadros || diag.quadros % pularQuadros === 0 || diag.quadros < 3;
      if (desenhar) cena.renderizar(modo, c);
      if (++tMini % 3 === 0) desenharMinimapa();
      atualizarHUD(est.onde, est.limite, est.kmh);
      diag.quadros++;
      if (modoTeste && diag.quadros % 15 === 0) diagnostico();
    }
    agendar(quadro);
  }
  let estadoHud = null;
  function sireneMaisPerto() {
    let d = Infinity;
    for (const t of trafego.carros) if (t.giroflex) d = Math.min(d, Math.hypot(t.x - carro.x, t.z - carro.z));
    return d;
  }
  const pularQuadros = modoTeste ? Number(params.get("pular")) || 0 : 0;
  const agendar = modoTeste ? (fn) => setTimeout(() => fn(performance.now()), 16) : requestAnimationFrame;
  agendar(quadro);

  function diagnostico() {
    const c = carro;
    $("diagnostico").textContent = "DIAG" + JSON.stringify({
      quadros: diag.quadros, erros: diag.erros.slice(-5), eventos: diag.eventos.slice(-10), multas: diag.multas,
      carro: { x: +c.x.toFixed(1), z: +c.z.toFixed(1), v: +(c.v * 3.6).toFixed(1), marcha: c.marcha, rpm: Math.round(c.rpm), motor: c.motorLigado, comb: +c.combustivel.toFixed(2), dano: Math.round(c.dano) },
      dinheiro: J.dinheiro, trafego: trafego.carros.length, render: cena.info(),
      gps: destino ? { destino: destino.nome, instrucao: progresso ? GPS.instrucao(progresso, destino.nome).curta : null, falta: progresso && progresso.falta } : null,
    }) + "FIMDIAG";
  }

  // ---------- ganchos para os testes automáticos ----------
  if (modoTeste) {
    window.__jogo = {
      M, get carro() { return carro; }, get J() { return J; }, get cena() { return cena; }, get trafego() { return trafego; }, get rota() { return rota; }, get progresso() { return progresso; }, get destino() { return destino; },
      get rede() { return rede; }, get relogio() { return relogio; }, teclas, olhar, diag, acao, iniciarJogo, novaPartida, definirDestino, salvarJogo, chamarGuincho, abrirPosto, abrirTrabalhos, abrirMapa, abrirGps, trocarCamera, ACOES_PAINEL,
      get modoCam() { return cena.CAMERAS[modoCam].id; }, mostrar, abrirMenu,
    };
  }
  abrirMenu();
})();
