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
  if (modoTeste) cfg.teclas = Config.teclasDoPerfil("setas");     // os testes automáticos usam o esquema das setas
  const K = (acao) => Config.nomeTecla(cfg.teclas[acao]);
  const T = (texto) => Config.textoComTeclas(cfg, texto);

  // ---------- estado ----------
  const M = Mapa.criar();
  const portas=Interiores.enderecos(M);
  let interior=null, guia=null;
  const urna=$("urna"),cal=$("abrirAgenda");
  let dormindo=false,ultimoDiaOnline=null;
  let ultimoTickManifestacao=0,passoSomManifestacao=0;
  const botoes=(txt,id)=>'<button type="button" data-id="'+id+'">'+txt+'</button>';
  function janela(titulo,html,acao){
    if(document.pointerLockElement)document.exitPointerLock();
    for(const k in teclas)teclas[k]=false;
    urna.innerHTML='<small>BRASIL ROAD · SIMULAÇÃO</small><h2>'+titulo+'</h2>'+html+botoes("Fechar","sair");
    urna.onclick=e=>{
      const b=e.target.closest("button");
      if(!b)return;
      Som.clique();
      if(b.dataset.id==="sair")urna.close();else acao(b.dataset.id);
    };
    if(!urna.open)urna.showModal();
    urna.querySelector('[data-id=sair]').focus();
  }
  function diaEleitoral(){
    const c=J.calendario,t=Calendario.turno(c);
    const txt=Calendario.data(c.dia)+(t?(c.confirmados.includes(t)?" ✓":" 🗳"):"");
    if(cal.textContent!==txt)cal.textContent=txt;
    if(t&&c.avisado!==c.dia){
      c.avisado=c.dia;
      if(!c.confirmados.includes(t))avisar("Hoje é dia de eleição · "+t+"º turno opcional · abra o calendário","ok");
    }
  }
  function agenda(){
    const c=J.calendario;
    const etapa=(d,t)=>'<p><b>'+Calendario.data(d)+' · '+t+'º turno</b> — '+
      (c.confirmados.includes(t)?"✓ Voto confirmado":c.dia===d?"Aberto hoje":c.dia>d?"Encerrado":"Agendado")+'</p>';
    const casa=portas.find(a=>a.chave==="an-Casa");
    const lista=portas.filter(a=>a.loja==="prefeitura");
    const resultado=c.dia>21&&c.segundo?'<p>Resultado da simulação · '+Calendario.finalistas(c).map(i=>Calendario.nomes[i]+" ("+c.segundo[i]+")").join(" · ")+'</p>':"";
    janela("Calendário · "+Calendario.data(c.dia),etapa(0,1)+etapa(21,2)+resultado+
      '<p>Voto opcional. Cem eleitores fictícios votam na simulação local. Os dois mais votados avançam. Empates no primeiro turno são resolvidos por sorteio.</p>'+
      '<p>Estacione na prefeitura, desça, entre e aproxime-se da urna. Use Enter.</p>'+
      lista.map(a=>botoes("🗳 "+a.cidade.nome,a.cidade.id)).join("")+
      botoes("⌂ Casa base · Artur Nogueira","casa"),id=>{
        const a=id==="casa"?casa:lista.find(o=>o.cidade.id===id);
        if(!a)return;
        urna.close();guia=a;
        if(id!=="casa"&&!J.trabalho&&!manobra)definirDestino({comercio:"prefeitura_"+id});
        avisar("Destino marcado · "+a.nome,"ok");
      });
  }
  cal.onclick=agenda;
  function votar(){
    const c=J.calendario,t=Calendario.turno(c);
    const msg=texto=>janela("Urna eletrônica","<p>"+texto+"</p>",()=>{});
    if(!t)return msg("Urna fechada. Votação em 04/10 e 25/10.");
    if(c.confirmados.includes(t))return msg("✓ Você já votou neste turno.");
    if(Math.abs(carro.v)>.2||Math.hypot(carro.x-interior.a.x,carro.z-interior.a.z)>55)
      return msg("Estacione seu veículo perto da prefeitura para votar.");
    janela(t+"º turno · "+Calendario.data(c.dia),'<p>Escolha uma opção ou feche a urna sem votar.</p>'+
      Calendario.opcoes(c).map(i=>botoes(Calendario.nomes[i],i)).join(""),id=>{
        const i=Number(id);
        janela("Confira seu voto","<h3>"+Calendario.nomes[i]+"</h3>"+botoes("Corrigir","voltar")+botoes("Confirmar voto","confirmar"),async cmd=>{
          if(cmd==="voltar")return votar();
          if(cmd!=="confirmar"||!Calendario.confirmar(c,t,i))return msg("O turno mudou ou o voto já foi registrado.");
          Som.urna();diaEleitoral();msg("✓ Você votou no "+t+"º turno. Votação concluída.");
          if(!await salvarJogo(true))avisar("O voto ficou somente nesta sessão.","erro");
        });
      });
  }
  function cama(){
    const c=J.calendario;
    if(rede?.pronto||J.trabalho||J.vida.evento?.aceito){
      janela("Descanso",rede?.pronto?"O relógio é compartilhado. Durma no modo individual para avançar o tempo.":"Termine o serviço antes de dormir.",()=>{});return;
    }
    const dias=J.minutos%1440<420?0:1;
    janela("Quarto · "+hora(),"<p>Acordar às 07:00 de "+Calendario.data(c.dia+dias)+".</p>"+botoes("DORMIR","manha")+
      (c.dia<20?botoes("Dormir até 25/10 · pula os dias intermediários","turno"):""),cmd=>{
        urna.close();dormindo=true;
        $("sono").classList.add("noite");
        setTimeout(()=>{
          const salto=cmd==="turno"?21-c.dia:dias;
          J.minutos=(Math.floor(J.minutos/1440)+salto)*1440+420;
          Calendario.avancar(J,salto);interior.acordar();salvarJogo(true);
          $("sono").classList.remove("noite");dormindo=false;
        },850);
      });
  }
  function marcas(g,tr){
    g.save();g.font="bold 14px system-ui";g.textAlign="center";
    for(const a of locaisPublicos){
      const [x,y]=tr(a.x,a.z);
      g.fillStyle="#122e42";g.fillRect(x-10,y-10,20,20);
      g.fillStyle="#fff";g.fillText(a.casa?"⌂":"🗳",x,y+5);
    }
    g.restore();
  }
  const locaisPublicos=portas.filter(a=>a.loja==="prefeitura"||a.chave==="an-Casa");
  function visitar(){
    const a=Interiores.perto(portas,ape);
    if(!a || ape.caido || manobra || abastecendo)return;
    if(busca.viatura)return avisar("Despiste as viaturas antes de entrar.","erro");
    if(a.b?.terreno && !a.empresa) { abrirCelular(); celular.abrir("empresa"); return; }
    if(document.pointerLockElement)document.exitPointerLock();
    interior=Interiores.entrar(a,cena.renderer);
    if(guia===a)guia=null;
    $("hud").classList.add("escondida");
    $("visita").hidden=false;
    $("visita").textContent=a.nome+"  ·  "+T("{peFrente} {peEsq} {peTras} {peDir} andar")+"  ·  ← → girar  ·  Esc sair"+
      (a.app?"  ·  Enter atendimento":a.empresa?"  ·  Enter retirar caixa":a.casa?"  ·  Enter interagir":!a.casa?"  ·  Enter falar com atendente":"");
    for(const k in teclas) teclas[k]=false;
    Som.atualizar(carro,{ape:true,pausado:true});
  }
  function sairInterior(){
    interior.sair();interior=null;
    $("visita").hidden=true;
    $("hud").classList.remove("escondida");
    for(const k in teclas) teclas[k]=false;
  }
  function teclaInterior(e){
    if(e.repeat||dormindo)return;
    if(e.code==="Escape")return sairInterior();
    if(e.code==="Enter"){
      const acao=interior.agir();
      if(acao==="Urna eletrônica")return votar();
      if(acao==="Sair de casa")return sairInterior();
      if(acao==="Dormir"){
        if(interior.a.tipo==="proprio"||interior.a.chave==="an-Casa")cama();
        else janela("Casa particular","Durma na casa base ou em um imóvel seu.",()=>{});
        return;
      }
      if(acao){Som.clique();return;}
      if(interior.a.casa)return;
    }
    const a=interior.a;
    if(e.code==="Enter" && a.app){
      sairInterior();abrirCelular();celular.abrir(a.app);return;
    }
    if(e.code==="Enter" && !a.casa && !a.empresa){
      const fala={prefeitura:"Bem-vindo ao atendimento municipal!",cinemania:"Bem-vindo à bilheteria do Cine Mania!",veiling:"Qual flor você procura hoje?",crocase:"Para qual modelo de celular você quer uma capinha?",variedade:"Pode conferir as novidades nas prateleiras!",marson_co:"Posso ajudar com a sua obra?",marson_an:"Que material você procura hoje?",construtor:"Qual equipamento você procura para a obra?",paguemenos:"Boas compras! Os produtos ficam nas prateleiras laterais.",buena:"Bem-vindo ao Buena Gente de Artur Nogueira!",montreal:"Quer conhecer os móveis e eletros da Montreal?",magalu:"Posso te mostrar os eletrônicos da Magazine Luiza.",bras:"Pode olhar as araras dos dois lados!",farmalar:"Olá! Como posso ajudar na Farmalar?"};
      $("visita").textContent=a.nome+" · "+(fala[a.loja]||"Olá! Fique à vontade para conhecer a loja.")+" · Esc sair";
      return;
    }
    if(e.code==="Enter" && a.empresa){
      try {
        Vida.gerir(J,a.cidade,false);
        sairInterior();salvarJogo(true);avisar("Caixa retirado","ok");
      }catch(err){$("visita").textContent=err.message+" · Esc sair";}
      return;
    }
    teclas[e.code]=true;
  }
  const colisor = Fisica.criarColisor(M.caixas, M.circulos);
  let cena = null, trafego = null, rede = null, gente = null;
  let J = null;              // partida atual (o que é salvo)
  let carro = null;
  let rodando = false, pausado = false, painelAberto = null;
  let modoCam = 0;
  const olhar = { yaw: 0, pitch: 0 };
  let ultimoMouse = -10;
  const diag = { quadros: 0, erros: [], eventos: [], multas: [] };
  window.addEventListener("error", (e) => diag.erros.push(e.message + " @" + (e.filename || "").split("/").pop() + ":" + e.lineno));

  function sincronizarDataReal(){
    const agora=new Date(),base=Date.UTC(2026,9,4),hoje=Date.UTC(agora.getFullYear(),agora.getMonth(),agora.getDate());
    return {dia:Math.floor((hoje-base)/86400000),minutos:360};
  }
  function novaPartida(perfil) {
    const cidadeInicio=perfil?.cidadeInicio||"an",inicio=M.inicioCidade?M.inicioCidade(cidadeInicio):M.inicio;
    return {
      perfil: Object.assign({ nome: "Motorista", cor: "#4a535c",cidadeInicio,aparencia:{} }, perfil),
      dinheiro: 5000, minutos: 7 * 60,
      carro: { modelo: "santana_gls_1991", x: inicio.x, z: inicio.z, ang: inicio.ang, marcha: "N", combustivel: 50, odometro: 48210 * 1000 / 6, dano: 0, danoMotor: 0, freioMao: true, motorLigado: false, etanol: 0, contaminado: false },
      trabalho: null, destino: null, garagem: {},
      stats: { km: 0, trabalhos: 0, ganhos: 0, combustivel: 0, litros: 0, multas: 0, valorMultas: 0, batidas: 0, guinchos: 0, oficina: 0, tempo: 0, manobras: 0, ganhosManobra: 0 },
      multas: [], app: { notas: [], corridas: 0 },
    };
  }
  function corDoVeiculo(id) {
    return (J && J.garagem && J.garagem[id] && J.garagem[id].cor) || (Fisica.CARROS[id] && Fisica.CARROS[id].corPadrao) || (J && J.perfil && J.perfil.cor) || "#c0392b";
  }
  function montarCarro() {
    const s = J.carro;
    carro = Fisica.criarCarro({ modelo: s.modelo || "hatch", x: s.x, z: s.z, ang: s.ang, dobra:s.dobra, marcha: s.marcha, combustivel: s.combustivel, odometro: s.odometro, dano: s.dano, danoMotor: s.danoMotor, freioMao: s.freioMao, automatico: cfg.op.automatico, assistencia: cfg.op.assistencia, tracaoAtual:s.tracaoAtual });
    carro.contaminado = !!s.contaminado;
    carro.etanol = s.etanol || 0;
    if (s.motorLigado && !carro.contaminado && carro.combustivel > 0) { carro.motorLigado = true; carro.rpm = 850; }
    if (s.luzes) Object.assign(carro.luzes, s.luzes, { seta: 0 });
  }
  function fotografar() {
    if (manobra) {          // no turno de manobrista o carro na mão é do cliente: salva o seu, parado na vaga do hotel
      J.carro = Object.assign({}, manobra.meuCarro);
      J.destinoSalvo = manobra.destinoAntes;
      return J;
    }
    const c = carro;
    J.carro = { modelo: c.modeloId, x: c.x, z: c.z, ang: c.ang, dobra:c.dobra, marcha: c.marcha, combustivel: c.combustivel, odometro: c.odometro, dano: c.dano, danoMotor: c.danoMotor, freioMao: c.freioMao, tracaoAtual:c.tracaoAtual, motorLigado: c.motorLigado, etanol: c.etanol || 0, contaminado: c.contaminado, luzes: { farol: c.luzes.farol, alto: c.luzes.alto, limpador: c.luzes.limpador } };
    J.destinoSalvo = salvarDestino(destino);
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
  const TELAS = ["telaCelular", "telaMenu", "telaNovo", "telaOnline", "telaPausa", "telaPainel", "telaMapa", "carregando"];
  function mostrar(nome) { TELAS.forEach((t) => $(t).classList.toggle("escondida", t !== nome)); }
  const telaAberta = () => TELAS.find((t) => !$(t).classList.contains("escondida")) || (ConfigUI.aberta() ? "config" : null);

  async function abrirMenu() {
    celular.pararRadio();
    mostrar("telaMenu");
    $("hud").classList.add("escondida");
    rodando = false;
    const s = await Salvar.ler();
    $("mContinuar").disabled = !s;
    $("mSave").textContent = s ? "Último jogo salvo: " + new Date(s.salvoEm).toLocaleString("pt-BR") + " · " + reais(s.dinheiro) : "Nenhum jogo salvo ainda.";
    menuSave = s;
    // trocou a qualidade gráfica no meio do jogo: a página recarregou, então continua sozinho
    if (s && sessionStorage.getItem("brs.continuar")) { sessionStorage.removeItem("brs.continuar"); $("mContinuar").click(); }
  }
  let menuSave = null;

  async function iniciarJogo(partida, online) {
    try {
      await prepararPartida(partida, online);
      return true;
    } catch(e) {
      rodando=false;
      console.error(e);
      falhaInicial(/webgl/i.test(e.message) ? "WebGL indisponível. Ative a aceleração gráfica do navegador e reinicie." : e);
      return false;
    }
  }
  async function prepararPartida(partida, online) {
    mostrar("carregando");
    await new Promise((r) => setTimeout(r, 30));
    olhar.yaw = olhar.pitch = 0;
    noclip=tp=false; ultimoDisparo=-1; J = partida;
    Vida.iniciar(J);Calendario.iniciar(J);const dataReal=sincronizarDataReal();J.calendario.dia=dataReal.dia;J.minutos=360;ultimoDiaOnline=null;pista=null;
    J.vida.rebaixados??={}; J.vida.custom??={};
    patioHotel.clear();retirados.clear();pedido=null;
    for(const o of M.estacionados){o.retirado=false;o.ocultar?.(false);}
    for(const b of M.caixas)if(b.tipo==="carro")b.retirado=false;
    montarCarro();
    if (!cena) {
      cena = Cena.criar($("palco"), M, { graficos: cfg.op.graficos, cor: corDoVeiculo(carro.modeloId), capturavel: modoTeste, modelo: carro.modeloId, aro: acabamento().aro ?? 0 });
    } else cena.trocarVeiculo(carro.modeloId, corDoVeiculo(carro.modeloId), acabamento());
    guia=null;
    Interiores.atualizar(portas,J,cena.scene);
    busca = Perseguicao.criar((a,b)=>{
      const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/1.5);
      for(let i=0;i<=n;i++){
        const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
        if(!M.ondeEsta(x,z).asfalto || colisor.vizinhos(x,z).some(o=>o.circulo ?
          Math.hypot(x-o.x,z-o.z)<o.r+1.2 : Fisica.pontoNaCaixa(x,z,o,1.2)))return false;
      }
      return true;
    });
    trafego = Trafego.criar(M);
    gente = Pedestres.criar(M, { densidade: modoTeste && params.has("semTrafego") ? 0 : 1 });
    destino = null; rota = null; manobra = null; ape = null;
    J.app = J.app || { notas: [], corridas: 0 };
    if (J.destinoSalvo) definirDestino(lerDestino(J.destinoSalvo), true);
    if (J.trabalho) restaurarTrabalho();
    if(Fisica.ficha(carro).capacidade)modoCam=3;
    if (online) {
      if (rede) rede.fechar();
      rede = Rede.conectar(online, {...J.perfil,nome:nomeOnline}, (st, erro) => { $("hRede").textContent = "🌐 " + st + (erro ? " — " + erro : ""); },eventoRede);
      const escolhido=$("oVeiculo").value;
      if(escolhido && escolhido!==carro.modeloId) trocarVeiculo(escolhido);
      $("hOnline").classList.remove("escondida");
    } else $("hOnline").classList.add("escondida");
    mostrar(null);
    $("hud").classList.remove("escondida");
    Som.iniciar(); Som.definirVolume(cfg.op.volume);
    rodando = true; pausado = false;
    avisar(T(Fisica.ficha(carro).capacidade ? "🚛 {trabalhos} fretes · {ignicao} dar partida · {subir} engatar · 1 cabine" : carro.motorLigado ? "Boa viagem!" : carro.automatico || carro.assistencia
      ? "{ignicao} liga o motor · {subir} engata a marcha · {acelerar} acelera (o freio de mão solta sozinho) · {gps}: destino"
      : "Aperte {ignicao} para ligar o motor (segure {embreagem}). {gps}: destino · {trabalhos}: trabalhos"), "ok");
  }

  // ---------- menu ----------
  $("mContinuar").onclick = async () => { const s = menuSave || (await Salvar.ler()); if (s) {
      const base=novaPartida(s.perfil);
      for(const k of ["carro","stats","app","perfil","garagem"])base[k]=Object.assign(base[k],s[k]);
      iniciarJogo({...base,...s,carro:base.carro,stats:base.stats,app:base.app,perfil:base.perfil,garagem:base.garagem});
    } };
  const novos=document.createElement("optgroup");
  novos.label="Novos modelos";
  for(const [id,f] of Object.entries(Fisica.CARROS))if(f.forma)novos.append(new Option(f.nome,id));
  $("nVeiculo").append(novos);
  for(const opcao of $("nVeiculo").options){
    const ficha=Fisica.CARROS[opcao.value];
    if(ficha && ficha.tipo!=="moto") opcao.textContent+=Cockpit.temMultimidia(ficha.modelo)?" · Multimídia":" · Rádio";
  }
  $("mNovo").onclick = () => {
    const cidades=$("nCidade");cidades.replaceChildren();const cidadesPermitidas=new Set(["an","co","pa","ca","ho","sp"]);for(const c of M.cidades)if(cidadesPermitidas.has(c.id))cidades.add(new Option(c.nome,c.id));cidades.value="an";
    $("nNome").value = cfg.op.nome;
    const vSel = $("nVeiculo").value, S = Fisica.CARROS[vSel];
    $("nCor").value = (S && S.corPadrao) || cfg.op.cor;
    $("nCambio").value = Config.tipoCambio(cfg.op);
    $("nAviso").textContent = menuSave ? "Atenção: começar um jogo novo substitui o jogo salvo quando salvar." : "";
    mostrar("telaNovo");
  };
  $("nVeiculo").onchange = () => {
    const S = Fisica.CARROS[$("nVeiculo").value];
    if (S && S.corPadrao) $("nCor").value = S.corPadrao;
  };
  $("nVoltar").onclick = abrirMenu;
  $("nComecar").onclick = () => {
    cfg.op.nome = $("nNome").value.trim() || "Motorista"; cfg.op.cor = $("nCor").value; Config.definirCambio(cfg.op, $("nCambio").value); Config.salvar(cfg);
    const aparencia={pele:$("nPele").value,rosto:$("nRosto").value,cabelo:$("nCabelo").value,corte:$("nCorte").value,camisa:$("nCamisa").value,calca:$("nCalca").value,tenis:$("nTenis").value};
    const partida = novaPartida({ nome: cfg.op.nome, cor: cfg.op.cor,cidadeInicio:$("nCidade").value,aparencia }), id = $("nVeiculo").value;
    if (Fisica.CARROS[id]) {
      Object.assign(partida.carro, { modelo: id, combustivel: Fisica.CARROS[id].tanque * 0.7, odometro: 0, dano: 0 });
      partida.garagem[id] = { combustivel: Fisica.CARROS[id].tanque * 0.7, dano: 0, danoMotor: 0, odometro: 0, etanol: 0, contaminado: false, cor: $("nCor").value };
    }
    iniciarJogo(partida).then(ok => ok && salvarJogo(true));
  };
  $("mOnline").onclick = () => {
    $("oNome").value=menuSave?.perfil?.nome||cfg.op.nome||"Motorista";
    const seletor=$("oVeiculo");
    seletor.replaceChildren();
    for(const [id,ficha] of catalogoGaragem()) seletor.add(new Option(ficha.nome,id));
    if(menuSave?.carro?.modelo) seletor.value=menuSave.carro.modelo;
    if(!seletor.value) seletor.selectedIndex=0;
    $("oEndereco").value = localStorage.getItem("brs.servidor") || Rede.sugestao(); $("oAviso").textContent = ""; mostrar("telaOnline"); };
  $("oVoltar").onclick = abrirMenu;
  const partidaParaOnline = async () => { nomeOnline=$("oNome").value.trim()||"Motorista"; const s = await Salvar.ler(); return s ? Object.assign(novaPartida(s.perfil), s) : novaPartida({ nome: cfg.op.nome, cor: cfg.op.cor }); };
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
  $("pConfig").onclick = () => ConfigUI.abrir(cfg, async (n) => {
    const grafAntes = cena && cena.graficos;
    cfg = n;
    if (grafAntes && cfg.op.graficos !== grafAntes && !modoTeste) {
      avisar("Aplicando gráficos " + cfg.op.graficos + "…", "ok", "graf", 5000);
      await salvarJogo(true);
      sessionStorage.setItem("brs.continuar", "1");
      location.reload();
      return;
    } carro.automatico = cfg.op.automatico; carro.assistencia = cfg.op.assistencia; Som.definirVolume(cfg.op.volume); for (const k in teclas) teclas[k] = false; });
  $("pEstat").onclick = () => abrirPainel("Estatísticas", htmlEstatisticas(J), "telaPausa");
  $("pGaragem").onclick = () => abrirGaragem("telaPausa");
  $("pControles").onclick = () => abrirPainel("Controles", htmlControles(), "telaPausa");
  $("pMenu").onclick = async () => { await salvarJogo(true); if (rede) { rede.fechar(); rede = null; } abrirMenu(); };

  function cidadeAtual() {
    const alvo=ape || carro;
    const d=c=>Math.hypot(c.x-alvo.x,c.z-alvo.z);
    return M.cidades.reduce((a,b)=>d(a)<d(b)?a:b);
  }
  function limparEvento(e=J.vida.evento) {
    if (e?.aceito && destino && !J.trabalho) {
      const p=Vida.local(M,e);
      if (destino.hotel===p || destino.posto===p) definirDestino(null);
    }
  }
  function fecharCelular() { celular.fechar(); continuar(); }
  let noclip=false, tp=false, ultimoDisparo=-1;
  const vazio={vizinhos:()=>[]};
  const itens=[["Pistola 9 mm",0],["Revólver",850],["Pistola dourada",1600]];
  function livre(id){
    Vida.exigir(!ape?.carona,"Desça da carona primeiro.");
    fecharCelular();
    if(id==="noclip"){
      noclip=!noclip;
      avisar(noclip?"Noclip ligado":"Noclip desligado","ok");
    }else abrirMapa(false,true);
  }
  function teleportar(x,z){
    const a=ape||carro;
    if(!noclip){
      const l=M.localizar(x,z,5);
      if(!l)return avisar("Escolha um ponto perto de uma via ou ligue o noclip.","erro");
      const p=M.pontoEm(l.e,l.s),d=M.offsetFaixa(l.e,0);
      x=p.x+p.nx*d; z=p.z+p.nz*d; a.ang=Math.atan2(p.tz,p.tx);
    }
    Object.assign(a,{x,z,v:0,vx:0,vz:0,dobra:0});
    if(ape) Object.assign(ape,{camAng:a.ang,y:0,vy:0});
    else { carro.freioMao=true; sensor.ok=false; }
    tp=false; continuar(); avisar("TP concluído","ok");
  }
  $("cancelarTp").onclick=()=>{tp=false;continuar();};
  const similares={sedan:"sedajp",kombi:"kombi_1975",picape:"picapeus",suv:"perua",van:"kombi_1975"};
  function civilPerto(){
    if(!ape || ape.carona || ape.caido || J.trabalho || manobra)return null;
    let melhor=null,d=3.6;
    for(const grupo of [trafego.carros,M.estacionados,estacionadosHotel()]){
      for(const o of grupo){
        if(!(Fisica.CARROS[o.modelo]||similares[o.modelo]) || o.giroflex || o.retirado || Math.abs(o.v||0)>.01 || Fisica.ehMoto(o.modelo))continue;
        const raio=Math.hypot(ape.x-o.x,ape.z-o.z);
        if(raio<d){melhor=o;d=raio;}
      }
    }
    return melhor;
  }
  function roubar(){
    const o=civilPerto();
    if(!o)return avisar("Chegue a pé junto de um carro civil parado, fora de serviço.","erro");
    const modelo=Fisica.CARROS[o.modelo]?o.modelo:similares[o.modelo];
    if(!modelo)return avisar("Escolha um carro de passeio.","erro");
    if(Vida.emServico(J,modelo))return;
    if(rede?.compartilhado){
      if(pedido && performance.now()-pedido.quando<2500)return;
      const alvo=chaveCivil(o);
      if(rede.mundo("roubo",alvo))pedido={alvo,o,modelo,quando:performance.now()};
      return;
    }
    retirarCivil(o);assumirCivil(o,modelo);
  }
  const retirados=new Set();
  let pedido=null;
  function chaveCivil(o){
    const i=M.estacionados.indexOf(o);
    if(i>=0)return "vaga:"+i;
    return o.chaveOnline??o.id;
  }
  function retirarCivil(o){
    const i=trafego.carros.indexOf(o);
    if(i>=0)trafego.carros.splice(i,1);
    else if(M.estacionados.includes(o)){
      o.retirado=true;o.ocultar?.();
      for(const b of colisor.vizinhos(o.x,o.z)) if(b.tipo==="carro" && Math.hypot(b.x-o.x,b.z-o.z)<.1)b.retirado=true;
    }else for(const lista of patioHotel.values()){
      const k=lista.indexOf(o); if(k>=0)lista.splice(k,1);
    }
  }
  function assumirCivil(o,modelo){
    const antigo=fotografar().carro;
    J.garagem[antigo.modelo]={...J.garagem[antigo.modelo],combustivel:antigo.combustivel,dano:antigo.dano,danoMotor:antigo.danoMotor,odometro:antigo.odometro,etanol:antigo.etanol,contaminado:antigo.contaminado,cor:corDoVeiculo(antigo.modelo)};
    ape=null; olhar.yaw=olhar.pitch=0;
    pegarCarro(modelo,o.cor,o.x,o.z,o.ang,o.dano);
    J.garagem[modelo]={...J.garagem[modelo],cor:o.cor,combustivel:carro.combustivel,dano:carro.dano};
    busca.alertar("Roubo de veículo"); Som.porta(true); salvarJogo(true);
    avisar("Veículo roubado · "+Fisica.ficha(carro).nome,"erro");
  }
  function disparar(){
    if(!ape || ape.carona || ape.caido || J.vida.equipado<0 || relogio-ultimoDisparo<.4)return;
    ape.disparo={tempo:relogio,estilo:J.vida.equipado};
    ultimoDisparo=relogio; Som.disparo(); busca.alertar("Disparo em via pública");
    $("clarão").style.color=["#fff8bd","#ff9c63","#ffdf29"][J.vida.equipado];
    $("clarão").hidden=false;setTimeout(()=>$("clarão").hidden=true,85);
    const ang=ape.camAng+(ape.cam===1?Math.PI:0),cx=Math.cos(ang),cz=Math.sin(ang);
    let alvo=null,dist=32;
    for(const p of gente.lista){
      if(p.caido || p.tipo==="bike")continue;
      const dx=p.x-ape.x,dz=p.z-ape.z,t=dx*cx+dz*cz;
      if(t>0 && t<dist && Math.abs(dx*cz-dz*cx)<.55+t*.04){dist=t;alvo=p;}
    }
    if(!alvo)return rede?.mundo("disparo");
    for(let i=.5;i<dist;i+=.5){
      const x=ape.x+cx*i,z=ape.z+cz*i;
      if(colisor.vizinhos(x,z).some(o=>o.circulo?Math.hypot(x-o.x,z-o.z)<o.r:Fisica.pontoNaCaixa(x,z,o,0)))return rede?.mundo("disparo");
    }
    rede?.mundo("disparo",alvo.id);gente.derrubar(alvo); cena.mancha(alvo.x,alvo.z);
    avisar("Acertou","erro","acerto",400);
  }
  for(const b of $("passos").children){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);teclas[b.dataset.tecla]=true;};
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{teclas[b.dataset.tecla]=false;};
  }
  $("roubar").onclick=roubar; $("disparo").onclick=disparar;
  $("descerLivre").onclick=()=>alternarApe(true);
  const celular=Celular.criar({
    rede:()=>rede,livre,itens,noclip:()=>noclip,
    estado:()=>({j:J,c:carro,m:M,cidade:cidadeAtual()}),
    fechar:fecharCelular,limparEvento,
    tpManifestacao:i=>{const ev=M.manifestacoes?.[i];if(!ev?.rua)return avisar("Manifestação não encontrada.","erro");const p=M.pontoEm(ev.rua,ev.s);fecharCelular();teleportar(p.x,p.z);},
    localizar:chave=>{guia=portas.find(a=>a.chave===chave);fecharCelular();},
    salvar:async()=>{ Interiores.atualizar(portas,J,cena.scene); if (!await salvarJogo(true) && !modoTeste) $("celAviso").textContent="Falha ao salvar. Tente salvar pelo menu."; },
    rota:d=>{ Vida.exigir(!J.trabalho,"Termine o trabalho atual primeiro."); fecharCelular(); definirDestino(d); },
    dirigir:id=>{
      Vida.exigir(!ape && !J.trabalho && Math.abs(carro.v)<0.5,"Pare ao volante e termine o trabalho antes de trocar.");
      if (trocarVeiculo(id)) fecharCelular();
    },
    atalho:id=>{
      if(id==="garagem") Vida.exigir(!ape && Math.abs(carro.v)<0.5,"Pare ao volante para acessar a garagem.");
      fecharCelular();
      if(id==="gps") abrirGps();
      if(id==="trabalho") abrirTrabalhos();
      if(id==="garagem") abrirGaragem();
    }
  });
  function abrirCelular() {
    if (!rodando || emGaragem) return;
    if (manobra || abastecendo) return avisar("Termine o turno ou abastecimento antes de abrir o celular.","erro");
    if (document.pointerLockElement) document.exitPointerLock();
    for (const k in teclas) teclas[k]=false;
    pausado=true; mostrar("telaCelular"); celular.abrir();
  }
  $("pCelular").onclick=$("hCelular").onclick=abrirCelular;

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
  $("painelCorpo").addEventListener("change", e=>{
    if(e.target.id!=="modeloAroCustom")return;
    const id=carro.modeloId,op=J.vida.custom[id]??={};
    op.aro=Math.max(0,Math.min(19,Number(e.target.value)||0));
    salvarJogo(true);cena.trocarVeiculo(id,corDoVeiculo(id),op);
    avisar("Modelo de roda "+(op.aro+1)+"/20 instalado.","ok");
  });
  $("painelCorpo").addEventListener("input", e=>{
    if(e.target.id!=="alturaSuspensao")return;
    const v=Math.max(-8,Math.min(30,Number(e.target.value)))/100;
    J.vida.rebaixados[carro.modeloId]=Math.abs(v)<.005?0:v;
    const txt=$("alturaSuspensaoTxt");
    if(txt)txt.textContent=(v<-.005?"Elevada ":v>.005?"Rebaixada ":"Original ")+Math.abs(Math.round(v*100))+" cm";
    salvarJogo(true);
  });

  // ---------- garagem 3D: catálogo, busca, cor, visão 360° e andar a pé ----------
  const GRUPOS_GARAGEM = [
    ["todos", "Todos", () => true],
    ["brasileiros", "🇧🇷 Brasileiros", (S) => S.grupo === "brasileiros"],
    ["japoneses", "🇯🇵 Japoneses", (S) => S.grupo === "japoneses"],
    ["alemaes", "🇩🇪 Alemães", (S) => S.grupo === "alemaes"],
    ["europeus", "🌍 Europeus", (S) => S.grupo === "europeus"],
    ["americanos", "🇺🇸 Americanos", (S) => S.grupo === "americanos"],
    ["carga","🚛 Caminhões", S=>S.tipo==="carga"],
    ["motos", "🏍️ Motos", (S) => S.grupo === "motos"],
  ];
  const PALETA_CORES = ["#1b4f9c", "#c82829", "#dfd6b8", "#f2efe4", "#242930", "#7a2026", "#e6b800", "#4a535c", "#2d6a4f", "#d67b27"];
  let garagem3d = null, emGaragem = false, garagemVoltar = null, garagemGrupo = "todos", garagemBusca = "";

  function catalogoGaragem() {
    // Modelos antigos da Etapa 1 continuam carregáveis por saves/trânsito,
    // mas não aparecem mais como opção de garagem ou veículo online.
    return Object.entries(Fisica.CARROS).filter(([, ficha]) => ficha.naGaragem !== false);
  }
  function fichaTexto(S) {
    const extras = [S.potencia, S.peso ? S.peso + " kg" : null, S.marchas + " marchas", "tração " + (S.tracao || "dianteira"), "tanque " + S.tanque + " L"].filter(Boolean);
    return extras.join(" · ");
  }
  function atualizarBotoesGaragem() {
    if (!garagem3d) return;
    $("gCamPe").classList.toggle("ativo", garagem3d.modo === "pe");
    $("gCamFora").classList.toggle("ativo", garagem3d.modo === "fora");
    $("gCamDentro").classList.toggle("ativo", garagem3d.modo === "dentro");
    $("gPorta").disabled = !garagem3d.temPorta;
    $("gPorta").textContent = garagem3d.portaAberta ? "🚪 Fechar porta" : "🚪 Abrir porta";
    const CAMS_G = ["1ª pessoa", "2ª pessoa", "3ª pessoa"];
    $("gAjuda").innerHTML = garagem3d.modo === "pe"
      ? "<b>🚶 A pé (" + CAMS_G[garagem3d.pe.cam] + ")</b><br><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> andar · <kbd>Shift</kbd> correr · Mouse: olhar 360°<br><kbd>" + K("camera") + "</kbd> visão · <kbd>F</kbd> abrir porta · <kbd>" + K("sair") + "</kbd> entrar e sair"
      : garagem3d.modo === "fora"
        ? "<b>🔄 Prévia 360° Externa</b><br>Arraste o mouse para girar · Roda do mouse: zoom"
        : "<b>🪑 Prévia 360° Interna</b><br>Arraste o mouse para olhar painel, volante e bancos";
  }
  function atualizarInspectorGaragem() {
    if (!garagem3d) return;
    const id = garagem3d.modelo, S = Fisica.CARROS[id], cor = garagem3d.cor;
    $("gNome").textContent = (S.origem ? S.origem + " " : "") + S.nome;
    $("gSpecs").textContent = fichaTexto(S);
    $("gDesc").textContent = S.desc || "";
    $("gCor").value = cor;
    const pal = $("gPaleta");
    pal.innerHTML = "";
    for (const hex of PALETA_CORES) {
      const b = document.createElement("button");
      b.className = "gSwatch" + (hex.toLowerCase() === cor.toLowerCase() ? " ativo" : "");
      b.style.background = hex;
      b.title = hex;
      b.onclick = () => aplicarCorGaragem(hex);
      pal.appendChild(b);
    }
    atualizarBotoesGaragem();
  }
  function aplicarCorGaragem(hex) {
    if (!garagem3d) return;
    garagem3d.definirCor(hex);
    const id = garagem3d.modelo;
    J.garagem = J.garagem || {};
    J.garagem[id] = Object.assign(J.garagem[id] || { combustivel: Fisica.CARROS[id].tanque * 0.7, dano: 0, danoMotor: 0, odometro: 0, etanol: 0, contaminado: false }, { cor: hex });
    atualizarInspectorGaragem();
  }
  function renderizarListaGaragem() {
    const todos = catalogoGaragem();
    const tabs = $("gGrupos");
    tabs.innerHTML = "";
    for (const [gid, titulo, filtro] of GRUPOS_GARAGEM) {
      const qtd = todos.filter(([, S]) => filtro(S)).length;
      if (qtd === 0 && gid !== "todos") continue;
      const bt = document.createElement("button");
      bt.className = "gTab" + (garagemGrupo === gid ? " ativa" : "");
      bt.textContent = titulo + " (" + qtd + ")";
      bt.onclick = () => { garagemGrupo = gid; renderizarListaGaragem(); };
      tabs.appendChild(bt);
    }
    const q = garagemBusca.trim().toLowerCase();
    const filtroAtual = (GRUPOS_GARAGEM.find((g) => g[0] === garagemGrupo) || GRUPOS_GARAGEM[0])[2];
    const lista = $("gLista");
    lista.innerHTML = "";
    const filtrados = todos.filter(([, S]) => filtroAtual(S) && (!q || S.nome.toLowerCase().includes(q) || (S.marca || "").toLowerCase().includes(q) || String(S.ano || "").includes(q)));
    if (!filtrados.length) {
      lista.innerHTML = '<p class="sub">Nenhum veículo encontrado.</p>';
      return;
    }
    for (const [id, S] of filtrados) {
      const usando = carro && carro.modeloId === id;
      const naPlataforma = garagem3d && garagem3d.modelo === id;
      const g = J.garagem && J.garagem[id];
      const estado = usando ? " · em uso" : g ? " · " + (g.combustivel || 0).toFixed(0) + " L" : " · zero km";
      const card = document.createElement("button");
      card.className = "gCard" + (naPlataforma ? " ativo" : "");
      card.innerHTML = '<div class="gTit"><span>' + (S.origem ? S.origem + " " : "") + S.nome + "</span><span>" + (S.potencia || "") + "</span></div>" +
        '<div class="gSub">' + S.marchas + " marchas · " + (S.tracao || "dianteira") + estado + "</div>";
      card.onclick = () => {
        if (!garagem3d) return;
        garagem3d.selecionar(id, corDoVeiculo(id));
        Som.clique();
        atualizarInspectorGaragem();
        renderizarListaGaragem();
      };
      lista.appendChild(card);
    }
  }
  function abrirGaragem(voltar) {
    if (!cena || !carro) return false;
    if(ape){ avisar("Entre no seu veículo para abrir a garagem","erro"); return false; }
    if (manobra) { avisar("Você está no turno de manobrista: termine ou largue o turno antes", "erro"); return false; }
    if (Math.abs(carro.v) > 0.5) { avisar("Pare o veículo para entrar na garagem", "erro"); return false; }
    if (document.pointerLockElement) document.exitPointerLock();
    emGaragem = true;
    pausado = false;
    garagemVoltar = voltar || null;
    for (const k in teclas) teclas[k] = false;
    mostrar(null);
    $("hud").classList.add("escondida");
    $("hudGaragem").classList.remove("escondida");
    garagem3d = Garagem3D.criar(cena.renderer, palco, cena.graficos);
    garagem3d.selecionar(carro.modeloId, corDoVeiculo(carro.modeloId));
    garagem3d.resetarPosicaoPe();
    $("gBusca").value = garagemBusca;
    renderizarListaGaragem();
    atualizarInspectorGaragem();
    return true;
  }
  function fecharGaragem(paraVoltar) {
    if (!emGaragem) return;
    if (document.pointerLockElement) document.exitPointerLock();
    emGaragem = false;
    for (const k in teclas) teclas[k] = false;
    $("hudGaragem").classList.add("escondida");
    $("gInteracao").classList.add("escondida");
    if (garagem3d) { garagem3d.descartar(); garagem3d = null; }
    if (paraVoltar) { pausado = true; mostrar(paraVoltar); }
    else $("hud").classList.remove("escondida");
  }
  function entrarESairGaragem() {
    if (!garagem3d) return;
    const id = garagem3d.modelo, cor = garagem3d.cor;
    J.garagem = J.garagem || {};
    J.garagem[id] = Object.assign(J.garagem[id] || { combustivel: Fisica.CARROS[id].tanque * 0.7, dano: 0, danoMotor: 0, odometro: 0, etanol: 0, contaminado: false }, { cor });
    const trocou = id !== carro.modeloId;
    if (trocou) { if(!trocarVeiculo(id, cor)) return; }
    else cena.trocarVeiculo(id, cor, acabamento());
    fecharGaragem(null);
    if (!Fisica.ehMoto(id)) { cena.abrirPorta(0.9); Som.porta(true); }
    if (!trocou) avisar("🚗 " + Fisica.CARROS[id].nome + " pronto na pista!", "ok");
    salvarJogo(true);
  }
  $("gBusca").addEventListener("input", (e) => { garagemBusca = e.target.value; renderizarListaGaragem(); });
  $("gRecolher").onclick = () => {
    const lat = $("gLateral");
    lat.classList.toggle("recolhida");
    $("gRecolher").textContent = lat.classList.contains("recolhida") ? "▶" : "◀";
  };
  $("gCor").addEventListener("input", (e) => aplicarCorGaragem(e.target.value));
  $("gCamPe").onclick = () => { if (garagem3d) { garagem3d.definirModo("pe"); atualizarBotoesGaragem(); } };
  $("gCamFora").onclick = () => { if (garagem3d) { garagem3d.definirModo("fora"); atualizarBotoesGaragem(); } };
  $("gCamDentro").onclick = () => { if (garagem3d) { garagem3d.definirModo("dentro"); atualizarBotoesGaragem(); } };
  $("gPorta").onclick = () => { if (garagem3d && garagem3d.temPorta) { const ab = garagem3d.alternarPorta(); Som.porta(ab); atualizarBotoesGaragem(); } };
  $("gEntrar").onclick = entrarESairGaragem;
  $("gFechar").onclick = () => fecharGaragem(garagemVoltar);

  // guarda o estado do veículo atual e monta o novo no mesmo lugar
  function trocarVeiculo(id, corOpcional) {
    if (!Fisica.CARROS[id] || !carro || id === carro.modeloId) return false;
    if (manobra) { avisar("Você está no turno de manobrista: termine ou largue o turno antes", "erro"); return false; }
    if (Math.abs(carro.v) > 0.5) { avisar("Pare o veículo para trocar", "erro"); return false; }
    if(Vida.emServico(J,id)){avisar("Libere o caminhão na transportadora.","erro");return false;}
    if(J.trabalho && (J.trabalho.toneladas || Fisica.CARROS[id].capacidade)){
      avisar("Conclua ou cancele o trabalho antes de trocar de veículo.","erro");return false;
    }
    const atual = fotografar().carro;
    J.garagem = J.garagem || {};
    J.garagem[atual.modelo] = { combustivel: atual.combustivel, dano: atual.dano, danoMotor: atual.danoMotor, odometro: atual.odometro, etanol: atual.etanol, contaminado: atual.contaminado, cor: corDoVeiculo(atual.modelo) };
    const S = Fisica.CARROS[id], g = J.garagem[id] || { combustivel: S.tanque * 0.7, dano: 0, danoMotor: 0, odometro: 0, etanol: 0, contaminado: false };
    const cor = corOpcional || g.cor || S.corPadrao || J.perfil.cor;
    J.garagem[id] = Object.assign({}, g, { cor });
    J.carro = Object.assign({}, atual, g, { modelo: id, dobra:0, marcha: "N", motorLigado: false, freioMao: true });
    abastecendo = null;
    montarCarro();
    olhar.yaw = olhar.pitch = 0;
    cena.trocarVeiculo(id, cor, acabamento());
    avisar((S.tipo === "moto" ? "🏍️ " : S.tipo === "esportivo" ? "🏎️ " : "🚗 ") + S.nome + " pronto! " + T("{ignicao} liga o motor"), "ok");
    Som.clique();
    salvarJogo(true);
    return true;
  }
  ACOES_PAINEL.usarVeiculo = (id) => { if (trocarVeiculo(id)) { voltarPara = null; fecharPainel(); } };

  function htmlEstatisticas(s) {
    if (!s) return '<p class="sub">Nenhum jogo ainda.</p>';
    const st = s.stats || {};
    const linhas = [["Dinheiro", reais(s.dinheiro)], ["Distância dirigida", (st.km || 0).toFixed(1) + " km"], ["Tempo dirigindo", Math.round((st.tempo || 0) / 60) + " min"],
      ["Trabalhos concluídos", st.trabalhos || 0], ["Ganho com trabalhos", reais(st.ganhos || 0)],
      ["Nota no app de corrida", s.app && s.app.notas && s.app.notas.length ? "★ " + Economia.mediaApp(s.app.notas).toFixed(2).replace(".", ",") + " (" + s.app.notas.length + ")" : "—"],
      ["Carros manobrados", (st.manobras || 0) + " (" + reais(st.ganhosManobra || 0) + ")"], ["Atropelamentos", st.atropelamentos || 0], ["Combustível comprado", (st.litros || 0).toFixed(1) + " L (" + reais(st.combustivel || 0) + ")"],
      ["Multas", (st.multas || 0) + " (" + reais(st.valorMultas || 0) + ")"], ["Batidas", st.batidas || 0], ["Guinchos chamados", st.guinchos || 0], ["Gasto na oficina", reais(st.oficina || 0)]];
    let h = '<table class="tabela">' + linhas.map((l) => "<tr><td>" + l[0] + "</td><td>" + l[1] + "</td></tr>").join("") + "</table>";
    if (s.multas && s.multas.length) h += "<h2>Últimas multas</h2><table class=\"tabela\">" + s.multas.slice(-6).reverse().map((m) => "<tr><td>" + m.texto + " — " + m.onde + "</td><td>" + reais(m.valor) + "</td></tr>").join("") + "</table>";
    return h;
  }
  function htmlControles() {
    const grupo = (ctx, tit) => '<h3 class="cfgGrupo">' + tit + '</h3><div class="grade2">' + Config.ACOES.filter((a) => a.ctx === ctx).map((a) => "<span><kbd>" + K(a.id) + "</kbd></span><span>" + a.nome + "</span>").join("") + "</div>";
    return "<p><kbd>Tab</kbd> Celular e banco</p>"+grupo("carro", "🚗 Dirigindo") + grupo("pe", "🚶 A pé") + grupo("geral", "🔁 Nos dois") + '<div class="grade2">' +
      "<span>🖱️</span><span>Olhar em volta (clique na tela para travar o mouse; duplo clique centraliza)</span><span><kbd>1</kbd>–<kbd>7</kbd></span><span>Escolher câmera direto</span><span><kbd>V</kbd></span><span>Alternar tração: dianteira, traseira e 4x4 (carros compatíveis)</span>" +
      "<span>🎮</span><span>Controle: RT acelera, LT freia, analógico esquerdo vira, LB embreagem, A sobe, X reduz, B ré, Y câmera, RB freio de mão, Start pausa</span></div>" +
      '<p class="sub" style="margin-top:10px">Câmbio manual: segure a embreagem, aperte sobe/reduz, solte a embreagem. Soltar em marcha alta parado faz o motor morrer; reduzir rápido demais passa do giro e estraga o motor.</p>';
  }

  // ---------- destino / GPS ----------
  const destinosLocais={...M.comercios,...Object.fromEntries(M.morros.map(m=>[m.id,m]))};
  const salvarDestino = (d) => !d ? null : d.comercio ? {comercio:d.comercio} : d.cidade ? { cidade: d.cidade.id } : d.hotel ? { hotel: M.hoteis.indexOf(d.hotel) } : d.posto ? { posto: M.postos.indexOf(d.posto) } : d.vaga ? { vaga: M.vagas.indexOf(d.vaga) } : null;
  const lerDestino = (s) => !s ? null : s.dismarlub ? {comercio:"dismarlub"} : s.comercio && destinosLocais[s.comercio] ? {comercio:s.comercio} : s.cidade ? { cidade: M.porId[s.cidade] } : s.hotel !== undefined ? (M.hoteis[s.hotel] ? { hotel: M.hoteis[s.hotel] } : null) : s.posto !== undefined ? (M.postos[s.posto] ? { posto: M.postos[s.posto] } : null) : M.vagas[s.vaga] ? { vaga: M.vagas[s.vaga] } : null;
  let destino = null, rota = null, progresso = null, tRota = 0, ultimaFala = "", marcoFala = null, avisoFala = 0;
  function definirDestino(d, silencioso) {
    destino = d;
    if (!d) { rota = null; progresso = null; return; }
    if(d.dismarlub)d.comercio="dismarlub";
    if(d.comercio){
      const l=destinosLocais[d.comercio];
      Object.assign(d,{nome:l.nome,x:l.box.x,z:l.box.z,e:l.rua,s:l.s});
      rota=null;
    }
    if (d.vaga) { d.e = d.vaga.lote.e; d.s = d.vaga.lote.s; d.nome = d.nome || d.vaga.lote.nome; }
    if (d.posto) { d.e = d.posto.e; d.s = d.posto.s; d.nome = d.posto.nome; }
    if (d.hotel) { d.e = d.hotel.e; d.s = d.hotel.s; d.nome = d.hotel.nome; }
    if (d.cidade) d.nome = d.cidade.nome;
    recalcular(true);
    if (!silencioso) { avisar("📍 Destino: " + d.nome, "ok"); marcoFala = null; }
  }
  function recalcular(forcar) {
    if (!destino || !carro) return;
    const pos = GPS.posicaoNaRede(M, carro.x, carro.z, carro.ang);
    if(destino.comercio){
      const l=destinosLocais[destino.comercio], r=l.rua;
      const {lx,lz}=Fisica.paraLocal(carro.x,carro.z,{x:r.x0,z:r.z0,ang:Math.atan2(r.tz,r.tx)});
      if(pos?.cidade===l.cidade || (lx>=-8 && lx<=r.L+15 && Math.abs(lz)<32)){
        const dist=Math.abs(l.s-lx)+Math.abs(lz-((l.box.x-r.x0)*r.nx+(l.box.z-r.z0)*r.nz));
        rota={passos:[],pontos:[M.pontoEm(r,Math.max(0,Math.min(lx,r.L))),M.pontoEm(r,l.s),l.box],total:dist,tempo:dist/9};
        progresso={loja:true,falta:dist,ateManobra:dist,chegando:true,idx:0};
        return;
      }
    }
    const nova = GPS.calcular(M, pos, destino.cidade ? { cidade: destino.cidade } : { e: destino.e, s: destino.s });
    if(nova && destino.comercio) nova.pontos.push(destinosLocais[destino.comercio].box);
    if (nova) rota = nova;
    progresso = GPS.progresso(M, rota, pos);
    if (progresso && progresso.foraDaRota && !forcar) {
      rota = nova; progresso = GPS.progresso(M, rota, pos);
    }
  }
  function atualizarGps(dt) {
    if (!destino) { progresso = null; return; }
    if(destino.comercio){
      const l=destinosLocais[destino.comercio];
      if(l.vias ? Math.hypot(carro.x-l.box.x,carro.z-l.box.z)<12 : Fisica.pontoNaCaixa(carro.x,carro.z,l.box)){
        avisar("Você chegou · "+l.nome,"ok"); definirDestino(null); return;
      }
      if((tRota-=dt)<=0){tRota=.4; recalcular(true);}
      return;
    }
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
    const dDest = destino.cidade ? Math.hypot(carro.x - destino.cidade.x, carro.z - destino.cidade.z) : Math.hypot(carro.x - (destino.vaga || destino.posto || destino.hotel || destino).x, carro.z - (destino.vaga || destino.posto || destino.hotel || destino).z);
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
    const locais=Object.values(M.comercios).filter(l=>l.marca);
    const itemLocal=l=>'<div class="item"><div class="txt"><b>'+l.nome+'</b><br><small>'+l.rua.nome+'</small></div><button class="botao sec" data-acao="irLoja" data-x="'+l.id+'">Ir</button></div>';
    const cid = M.cidades.map((c) => {
      const d = M.distCid;
      return '<div class="item"><div class="txt"><b>' + c.nome + "</b><br><small>Centro (rotatória)</small></div><button class=\"botao\" data-acao=\"irCidade\" data-x=\"" + c.id + "\">Ir</button></div>";
    }).join("");
    const postos = M.postos.map((p, i) => '<div class="item"><div class="txt"><b>⛽ ' + p.nome + '</b><br><small>Combustível, oficina</small></div><button class="botao sec" data-acao="irPosto" data-x="' + i + '">Ir</button></div>').join("");
    const hoteis = M.hoteis.map((h, i) => '<div class="item"><div class="txt"><b>🏨 ' + h.nome + "</b><br><small>" + h.cidade.nome + ' · trampo de manobrista</small></div><button class="botao sec" data-acao="irHotel" data-x="' + i + '">Ir</button></div>').join("");
    abrirPainel("GPS — escolher destino", (destino ? '<div class="item"><div class="txt">Destino atual: <b>' + destino.nome + '</b></div><button class="botao sec" data-acao="limparGps">Cancelar rota</button></div>' : "") +
      '<div class="item"><div class="txt"><b>🛢️ Dismarlub · Troca de óleo</b><br><small>Artur Nogueira · Avenida de Acesso</small></div><button class="botao" data-acao="irOleo">Ir</button></div>'+
      [M.comercios.farmalar,M.comercios.bras].map(l=>'<div class="item"><div class="txt"><b>'+(l.id==="bras"?"👕 ":"💊 ")+l.nome+'</b><br><small>Artur Nogueira · Avenida de Acesso</small></div><button class="botao" data-acao="irLoja" data-x="'+l.id+'">Ir</button></div>').join("")+
      '<details><summary class="botao sec">Comunidades · entrada das ladeiras</summary>'+M.morros.map(itemLocal).join("")+'</details>'+
      '<details><summary class="botao sec">Giro Baixo Customs · Personalização</summary>'+locais.filter(l=>l.cat==="custom").map(itemLocal).join("")+'</details>'+
      '<details><summary class="botao sec">Prefeituras</summary>'+locais.filter(l=>l.cat==="prefeitura").map(itemLocal).join("")+'</details>'+
      '<details><summary class="botao sec">Marson, Cine Mania e Veiling Holambra</summary>'+locais.filter(l=>["marson_co","marson_an","cinemania","veiling"].includes(l.marca)).map(itemLocal).join("")+'</details>'+
      '<details><summary class="botao sec">Shopping da Variedade e Crocase</summary>'+locais.filter(l=>["variedade","crocase"].includes(l.marca)).map(itemLocal).join("")+'</details>'+
      locais.filter(l=>["montreal","magalu","ws"].includes(l.marca)).map(itemLocal).join("")+
      '<details><summary class="botao sec">Supermercados</summary>'+locais.filter(l=>l.cat==="mercado").map(itemLocal).join("")+'</details>'+
      '<details><summary class="botao sec">Casa do Construtor</summary>'+locais.filter(l=>l.marca==="construtor").sort((a,b)=>Number(b.cidade.id==="co")-Number(a.cidade.id==="co")).map(itemLocal).join("")+'</details>'+
      '<details><summary class="botao sec">Bancos · Itaú e Nubank</summary>'+locais.filter(l=>l.cat==="banco").map(itemLocal).join("")+'</details>'+
      "<h2>Cidades</h2><div class=\"lista\">" + cid + "</div><h2>Postos</h2><div class=\"lista\">" + postos + "</div><h2>Hotéis</h2><div class=\"lista\">" + hoteis + "</div>");
  }
  ACOES_PAINEL.irOleo=()=>ACOES_PAINEL.irLoja("dismarlub");
  ACOES_PAINEL.irLoja=id=>{
    if(J.trabalho || manobra)return avisar("Conclua o trabalho antes de mudar a rota.","erro");
    definirDestino({comercio:id}); fecharPainel();
  };
  ACOES_PAINEL.irCidade = (id) => { definirDestino({ cidade: M.porId[id] }); fecharPainel(); };
  ACOES_PAINEL.irPosto = (i) => { definirDestino({ posto: M.postos[+i] }); fecharPainel(); };
  ACOES_PAINEL.irHotel = (i) => { if (J.trabalho) { avisar("Você está num trabalho: a rota segue o trabalho", "erro"); return; } definirDestino({ hotel: M.hoteis[+i] }); fecharPainel(); };
  ACOES_PAINEL.limparGps = () => { if (J.trabalho) { avisar("Você está num trabalho: a rota segue o trabalho", "erro"); return; } definirDestino(null); fecharPainel(); };

  // ---------- trabalhos ----------
  let ofertas = [], tOfertas = 0, ofertasPara = "";
  const tipoVeiculo = () => Fisica.ficha(carro).tipo || "carro";
  const NOME_TIPO = { carga:"caminhão",carro: "carro", esportivo: "esportivo", moto: "moto" };
  const notaApp = () => Economia.mediaApp(J.app && J.app.notas);
  const estrelasTxt = (n) => "★".repeat(n) + "☆".repeat(5 - n);
  const nota1 = (n) => n.toFixed(2).replace(".", ",");
  function abrirTrabalhos() {
    if (manobra) { abrirHotel(manobra.hotel); return; }
    const tipo = tipoVeiculo();
    if (tipo==="carga" || !ofertas.length || performance.now() - tOfertas > 120000 || ofertasPara !== tipo) { ofertas = Economia.gerarOfertas(M, 5, null, { veiculo: tipo, nota: notaApp(), cidade:cidadeAtual().id, capacidade:Fisica.ficha(carro).capacidade, proprio:!!J.vida.frota[carro.modeloId] }); tOfertas = performance.now(); ofertasPara = tipo; }
    const t = J.trabalho, app = J.app || { notas: [] };
    let h = '<p class="sub">📱 Sua nota no app de corrida: <b>' + (app.notas.length ? "★ " + nota1(notaApp()) + "</b> (" + app.notas.length + " avaliações)" : "★ 5,00</b> (nenhuma corrida ainda)") +
      (tipo === "esportivo" ? " · corridas <b>Black</b> pagam mais e exigem nota 4,5+" : tipo === "moto" ? " · de moto: moto-táxi e documentos" : " · de esportivo aparecem corridas Black") + "</p>";
    if(tipo==="carga")h='<p class="sub">🚛 '+Fisica.ficha(carro).nome+' · '+Fisica.ficha(carro).capacidade+' t · Diesel S10 · Caminhão próprio rende 45% a mais. Estacione paralelo à pista na doca amarela e puxe o freio de mão.</p>';
    if (t) {
      h += '<div class="item"><div class="txt">Trabalho atual: <b>' + t.icone + " " + t.nome + "</b> — " + t.item + "<br><small>" + (t.etapa === "coletar" ? "Buscar em " + t.origemNome : "Entregar em " + t.destinoNome) + " · " + reais(t.pagamento) + "</small></div><button class=\"botao sec\" data-acao=\"cancelarTrab\">Desistir (multa " + reais(Math.round(t.pagamento * 0.25)) + ")</button></div>";
    } else {
      h += '<p class="sub">Aceite um trabalho: vá até o centro de entregas da cidade de origem, pare na vaga amarela e puxe o freio de mão. Depois leve até o destino e faça o mesmo. Batidas e atraso diminuem o pagamento. Nas corridas de app o passageiro dá nota: freada brusca, curva rápida e excesso de velocidade derrubam as estrelas (e a gorjeta).</p><div class="lista">';
      h += ofertas.map((o, i) => '<div class="item"><div class="txt"><b>' + o.icone + " " + o.nome + "</b> — " + o.item + "<br><small>" + o.origem.cidade.nome + " → " + o.destino.cidade.nome + " · " + GPS.fmtDist(o.dist) + " · prazo " + Math.ceil(o.prazo / 60) + " min" + (o.app ? " · + gorjeta" : "") + "</small></div><b>" + reais(o.pagamento) + '</b><button class="botao" data-acao="aceitarTrab" data-x="' + i + '">Aceitar</button></div>').join("");
      if (!ofertas.length) h += '<p class="sub">Nenhum trabalho para este veículo agora.</p>';
      h += "</div>";
    }
    h += '<p class="sub">🏨 Também dá pra trampar de <b>manobrista</b>: vá até um hotel (GPS → Hotéis), pare no pátio e aperte <kbd>' + K("interagir") + "</kbd>.</p>";
    abrirPainel(tipo==="carga"?"Central de fretes":"Trabalhos", h);
  }
  ACOES_PAINEL.aceitarTrab = (i) => {
    if (J.vida.evento?.aceito) return avisar("Cancele o convite no celular ou conclua o evento primeiro.","erro");
    const o = ofertas[+i]; if (!o) return;
    if (manobra) { avisar("Termine o turno de manobrista antes", "erro"); return; }
    const tp = Economia.tipoDe(o.tipo) || {};
    J.trabalho = { toneladas:o.toneladas||0, tipo: o.tipo, nome: o.nome, icone: o.icone, item: o.item, pagamento: o.pagamento, prazo: o.prazo, fragil: o.fragil,
      app: !!tp.app, exigencia: tp.exigencia || 1, veiculos: tp.veiculos,
      origem: M.vagas.indexOf(o.origem), destino: M.vagas.indexOf(o.destino), origemNome: o.origem.lote.nome, destinoNome: o.destino.lote.nome,
      etapa: "coletar", tempo: 0, danoInicio: 0, parado: 0 };
    ofertas.splice(+i, 1);
    if(o.toneladas) salvarJogo(true);
    restaurarTrabalho();
    fecharPainel();
    avisar(tp.app ? "📱 Corrida aceita: " + o.item + " te espera em " + o.origem.cidade.nome : "✅ Trabalho aceito: busque " + o.item + " em " + o.origem.cidade.nome, "ok");
    Som.caixa();
  };
  ACOES_PAINEL.cancelarTrab = () => {
    const multa = Math.round(J.trabalho.pagamento * 0.25);
    J.dinheiro -= multa; J.trabalho = null; cena.definirMarcador(null); definirDestino(null);
    salvarJogo(true);
    avisar("Trabalho cancelado: −" + reais(multa), "erro"); fecharPainel();
  };
  function restaurarTrabalho() {
    const t = J.trabalho; if (!t) return;
    const vaga=M.vagas[t.etapa === "coletar" ? t.origem : t.destino];
    const v=t.toneladas?vaga.lote.doca:vaga;
    if (cena) cena.definirMarcador(v);
    definirDestino({ vaga: v, trabalho: true, nome: t.etapa === "coletar" ? t.origemNome : t.destinoNome }, true);
  }
  function atualizarTrabalho(dt) {
    const t = J.trabalho; if (!t) return;
    if (t.etapa === "entregar") t.tempo += dt;
    const vaga=M.vagas[t.etapa === "coletar" ? t.origem : t.destino];
    const v=t.toneladas?vaga.lote.doca:vaga;
    if(t.toneladas && (ape || !(Fisica.ficha(carro).capacidade>=t.toneladas))){t.parado=0;return;}
    const nv = Fisica.naVaga(carro, v);
    const icone = t.app ? "🧍" : "📦";
    if (nv.dist < 25 && !nv.ok) mostrarInteracao("Estacione dentro da vaga amarela" + (nv.dentro && !nv.alinhado ? " (alinhe o carro)" : ""));
    if (nv.ok && Math.abs(carro.v) < 0.1 && carro.freioMao) {
      if (t.etapa === "coletar" && t.veiculos && !t.veiculos.includes(tipoVeiculo())) {
        mostrarInteracao("Este trabalho não dá pra fazer de " + NOME_TIPO[tipoVeiculo()] + " (precisa de " + t.veiculos.map((x) => NOME_TIPO[x]).join(" ou ") + ")");
        return;
      }
      t.parado += dt;
      mostrarInteracao(icone + (t.etapa === "coletar" ? (t.app ? " Passageiro entrando… " : " Carregando… ") : (t.app ? " Passageiro descendo… " : " Entregando… ")) + Math.min(100, Math.round((t.parado / 2.5) * 100)) + "%");
      if (t.parado >= 2.5) {
        t.parado = 0;
        if (t.etapa === "coletar") {
          t.etapa = "entregar"; t.danoInicio = carro.dano; t.tempo = 0;
          if (t.app) { t.av = Economia.criarAvaliacao(t.exigencia); Som.clique(); avisar("🧍 “Opa, boa! Me leva até " + M.vagas[t.destino].cidade.nome + "?” (prazo " + Math.ceil(t.prazo / 60) + " min) — dirija com suavidade", "ok"); }
          else { Som.caixa(); avisar("Coletado! Agora leve até " + t.destinoNome + " (prazo " + Math.ceil(t.prazo / 60) + " min)", "ok"); }
          restaurarTrabalho();
          if(t.toneladas)salvarJogo(true);
        } else {
          const atraso = t.tempo - t.prazo;
          const r = Economia.calcularPagamento(t, carro.dano - t.danoInicio, atraso);
          let extra = "";
          if (t.app && t.av) {
            const est = Economia.estrelas(t.av, atraso, t.prazo), gorj = Economia.gorjeta(r.valor, est);
            r.valor += gorj;
            J.app = J.app || { notas: [], corridas: 0 };
            J.app.notas.push(est); if (J.app.notas.length > 30) J.app.notas.shift(); J.app.corridas++;
            extra = " · " + estrelasTxt(est) + (gorj ? " · gorjeta " + reais(gorj) : "") + " · sua nota: ★ " + nota1(notaApp());
            diag.eventos.push("estrelas:" + est);
          }
          J.dinheiro += r.valor; J.stats.trabalhos++; J.stats.ganhos += r.valor;
          Vida.registrar(J,t.app?"Corrida":"Entrega",r.valor);
          const bonusVida=Vida.concluir(J,M.vagas[t.destino].cidade,r.valor);
          if (bonusVida) extra+=" · bônus e aluguéis +"+reais(bonusVida);
          Som.sucesso();
          avisar((t.app ? "🏁 Corrida concluída! +" : "🏁 Entregue! +") + reais(r.valor) + (r.descDano ? " (−" + r.descDano + "% por dano)" : "") + (r.descAtraso ? " (−" + r.descAtraso + "% atraso)" : "") + (r.bonus ? " (+" + r.bonus + "% bônus de rapidez)" : "") + extra, "ok");
          J.trabalho = null; cena.definirMarcador(null); definirDestino(null);
          salvarJogo(true);
        }
      }
    } else if (nv.ok && Math.abs(carro.v) < 0.1) mostrarInteracao(T("Puxe o freio de mão ({freioMao}) para " + (t.etapa === "coletar" ? (t.app ? "o passageiro entrar" : "carregar") : (t.app ? "o passageiro descer" : "entregar"))));
    else t.parado = 0;
  }

  // ---------- corrida de app: o passageiro sente o jeito de dirigir ----------
  // aceleração para frente/trás e de lado, suavizada (~0,25 s)
  const sensor = { v: 0, ang: 0, long: 0, lat: 0, ok: false };
  let multouAgora = false;
  function sentirPassageiro(dt, kmh, limite, bateu) {
    const c = carro;
    if (!sensor.ok || dt <= 0) { Object.assign(sensor, { v: c.v, ang: c.ang, long: 0, lat: 0, ok: true }); return; }
    const k = 1 - Math.exp(-dt / 0.25);
    const along = (c.v - sensor.v) / dt, alat = (c.v * Fisica.normalizarAng(c.ang - sensor.ang)) / dt;
    sensor.long += (along - sensor.long) * k; sensor.lat += (alat - sensor.lat) * k;
    sensor.v = c.v; sensor.ang = c.ang;
    const t = J.trabalho;
    if (!t || !t.app || t.etapa !== "entregar" || !t.av) { multouAgora = false; return; }
    // de ré, "frear" é acelerar para a frente: o sinal acompanha o sentido do movimento
    const longitudinal = c.v < -0.3 ? -sensor.long : sensor.long;
    const fala = Economia.avaliarPasso(t.av, { acelLong: bateu ? 0 : longitudinal, acelLat: bateu ? 0 : sensor.lat, kmh, limite, batida: bateu, multa: multouAgora, t: relogio }, dt);
    multouAgora = false;
    if (fala) { avisar(fala, "erro", "passageiro", 800); diag.eventos.push("passageiro:" + fala); }
  }

  // ---------- manobrista de hotel ----------
  // O veículo do jogador fica na vaga do manobrista. Em cada serviço ele pega o carro
  // de um hóspede na portaria e estaciona numa vaga livre (chegada), ou busca o carro
  // na vaga e leva até a portaria (saída). Os carros parados são sólidos.
  const SERVICOS_TURNO = 4;
  const CLIENTES = [["hatch", 12], ["quadrado", 8], ["besouro", 5], ["classico", 6], ["perua", 4], ["sedajp", 12], ["mini", 7], ["picapeus", 6],
    ["hothatch", 9], ["turbojp", 8], ["cupe", 9], ["muscle", 7], ["super", 7]];
  const CORES = ["#c0392b", "#ecf0f1", "#2c3e50", "#7f8c8d", "#111111", "#1f6fb2", "#f1c40f", "#16a085", "#8e44ad"];
  const HOSPEDES = ["do quarto 204", "da suíte 1201", "do quarto 512", "do casamento no salão", "do congresso", "da suíte presidencial", "do quarto 33"];
  const sortear = (l) => l[Math.floor(Math.random() * l.length)];
  function sortearModelo() { let r = Math.random() * 100; for (const [id, p] of CLIENTES) { if ((r -= p) < 0) return id; } return "hatch"; }
  let manobra = null, idCliente = 0;
  const patioHotel = new Map();      // hotel → carros parados nas vagas (vale enquanto o jogo está aberto)
  function clienteParado(vaga, modelo, cor, x, z, ang, dano) {
    const S = Fisica.CARROS[modelo];
    return { id: "c" + ++idCliente, vaga, modelo, cor, x, z, ang, comp: S.comp, larg: S.larg, dano: dano || 0 };
  }
  function parados(h) {
    if (!patioHotel.has(h)) {
      const l = [];
      const raro={ca:["super","#f9c51a"],co:["gol_gti_1993","#2450cf"],ho:["muscle","#aa212a"]}[h.cidade.id];
      let seed=719+M.hoteis.indexOf(h)*443;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      h.vagas.forEach((v,i) => {
        const chave="hotel:"+M.hoteis.indexOf(h)+":"+i;
        const antes=l.length;
        if(raro && i===2)l.push(clienteParado(v,raro[0],raro[1],v.x,v.z,v.ang,0));
        else if (rand()<.45)l.push(clienteParado(v,CLIENTES[Math.floor(rand()*(CLIENTES.length-2))][0],CORES[Math.floor(rand()*CORES.length)],v.x,v.z,v.ang+(rand()<.5?0:PI),rand()*3));
        if(l.length>antes){
          l.at(-1).chaveOnline=chave;
          if(retirados.has(chave))l.pop();
        }
      });
      patioHotel.set(h, l);
    }
    return patioHotel.get(h);
  }
  // carros parados perto do jogador: desenhados e com colisão
  function estacionadosHotel() {
    const l = [];
    for (const h of M.hoteis) {
      if (Math.hypot(h.x - (ape||carro).x, h.z - (ape||carro).z) > 350) continue;
      for (const p of parados(h)) l.push(p);
      if (manobra && manobra.hotel === h) l.push(manobra.meuParado);
    }
    return l;
  }
  const vagaOcupada = (h, v) => parados(h).some((p) => p.vaga === v);
  function abrirHotel(h) {
    const dist = Math.hypot(h.x - carro.x, h.z - carro.z);
    let corpo = '<p class="sub">⭐ Hotel em ' + h.cidade.nome + ". O manobrista ganha " + reais(Economia.MANOBRA.base) + " por carro e mais gorjeta se for rápido e cuidadoso (carro de luxo dá gorjeta maior). " +
      "No pátio o limite é " + Economia.MANOBRA.limite + " km/h. Arranhão no carro do hóspede sai do seu bolso, e num superesportivo sai caro!</p>";
    if (manobra) {
      corpo += '<div class="item"><div class="txt">Turno em andamento: <b>' + manobra.feitos + "/" + manobra.total + "</b> carros · ganho " + reais(manobra.ganhos) + '</div><button class="botao sec" data-acao="largarTurno">Largar o turno</button></div>';
    } else if (dist > 45) {
      corpo += '<p class="sub">Vá até o pátio do hotel e aperte <kbd>' + K("interagir") + "</kbd> para trabalhar.</p>";
    } else {
      corpo += '<div class="item"><div class="txt"><b>🔑 Turno de manobrista</b> — ' + SERVICOS_TURNO + " carros<br><small>Seu veículo fica na vaga do manobrista enquanto você trabalha.</small></div>" +
        '<button class="botao" data-acao="comecarTurno">Começar</button></div>';
    }
    abrirPainel(h.nome, corpo);
    ACOES_PAINEL.comecarTurno = () => { if (iniciarTurno(h)) fecharPainel(); };
  }
  ACOES_PAINEL.largarTurno = () => { encerrarTurno("largou"); fecharPainel(); };
  function iniciarTurno(h) {
    if (manobra) return false;
    if (J.trabalho) { avisar("Termine (ou desista do) trabalho atual antes de pegar o turno", "erro"); return false; }
    if (Math.abs(carro.v) > 0.3) { avisar("Pare o veículo primeiro", "erro"); return false; }
    const vf = h.vagaFunc;
    const meu = Object.assign({}, fotografar().carro, { x: vf.x, z: vf.z, ang: vf.ang, marcha: "N", motorLigado: false, freioMao: true });
    J.carro = meu;
    const meuParado = Object.assign(clienteParado(vf, meu.modelo, J.perfil.cor, meu.x, meu.z, meu.ang), { id: "meu" });
    manobra = { hotel: h, meuCarro: meu, meuParado, total: SERVICOS_TURNO, feitos: 0, ganhos: 0, atual: null, destinoAntes: salvarDestino(destino) };
    definirDestino(null);
    avisar("🔑 Turno começou! Seu " + Fisica.CARROS[meu.modelo].nome + " ficou na vaga do manobrista.", "ok");
    proximoServico();
    salvarJogo(true);
    return true;
  }
  function pegarCarro(modelo, cor, x, z, ang, dano) {
    const S = Fisica.CARROS[modelo];
    carro = Fisica.criarCarro({ modelo, x, z, ang, marcha: "N", freioMao: true, motorLigado: true, combustivel: S.tanque * (0.3 + Math.random() * 0.5), dano: dano || 0, automatico: cfg.op.automatico, assistencia: cfg.op.assistencia });
    carro.rpm = S.marchaLenta || 850;
    const min = J.minutos % 1440;
    if (min > 18 * 60 || min < 6 * 60) carro.luzes.farol = 1;
    cena.trocarVeiculo(modelo, cor);
    sensor.ok = false;
  }
  function proximoServico() {
    const m = manobra, h = m.hotel;
    if (m.feitos >= m.total) { encerrarTurno("fim"); return; }
    const lista = parados(h), livres = h.vagas.filter((v) => !vagaOcupada(h, v));
    const tipo = !livres.length ? "saida" : !lista.length ? "chegada" : Math.random() < (m.ultimoTipo === "chegada" ? 0.65 : 0.35) ? "saida" : "chegada";
    m.ultimoTipo = tipo;
    const hospede = sortear(HOSPEDES);
    if (tipo === "chegada") {
      const modelo = sortearModelo(), cor = sortear(CORES), vaga = sortear(livres), en = h.entrada;
      pegarCarro(modelo, cor, en.x, en.z, h.ang + (h.lado > 0 ? 0 : PI), Math.random() * 3);
      m.atual = { tipo, modelo, cor, alvo: vaga, tempo: 0, prazo: Economia.MANOBRA.tempo.chegada, dano0: carro.dano, excesso: 0, parado: 0 };
      avisar("🔑 Chegou o hóspede " + hospede + " num " + Fisica.CARROS[modelo].nome + ": estacione na vaga " + vaga.n + " e desligue o motor", "ok");
    } else {
      const p = sortear(lista);
      lista.splice(lista.indexOf(p), 1);
      pegarCarro(p.modelo, p.cor, p.x, p.z, p.ang, p.dano);
      m.atual = { tipo, modelo: p.modelo, cor: p.cor, origem: p, alvo: h.entrada, tempo: 0, prazo: Economia.MANOBRA.tempo.saida, dano0: carro.dano, excesso: 0, parado: 0 };
      avisar("🔑 O hóspede " + hospede + " pediu o " + Fisica.CARROS[p.modelo].nome + " (vaga " + p.vaga.n + "): leve até a portaria", "ok");
    }
    cena.definirMarcador(m.atual.alvo);
    Som.clique();
  }
  function atualizarManobra(dt, kmh) {
    const m = manobra; if (!m || !m.atual) return;
    const a = m.atual, h = m.hotel;
    a.tempo += dt;
    if (kmh > Economia.MANOBRA.limite) { a.excesso += dt; avisar("🐢 Devagar! No pátio do hotel o limite é " + Economia.MANOBRA.limite + " km/h", "erro", "manobraVel", 3000); }
    // saiu passeando com o carro do hóspede?
    const longe = Math.hypot(carro.x - h.x, carro.z - h.z);
    if (longe > 220) { encerrarTurno("sumiu"); return; }
    if (longe > 70) avisar("🚨 Volte pro hotel! O hóspede não autorizou passeio com o carro dele", "multa", "manobraLonge", 4000);
    const nv = Fisica.naVaga(carro, a.alvo);
    const exigeDesligar = a.tipo === "chegada";
    if (nv.ok && Math.abs(carro.v) < 0.1 && carro.freioMao && (!exigeDesligar || !carro.motorLigado)) {
      a.parado += dt;
      mostrarInteracao("🔑 " + (a.tipo === "chegada" ? "Guardando a chave… " : "Entregando o carro ao hóspede… ") + Math.min(100, Math.round((a.parado / 1.5) * 100)) + "%");
      if (a.parado >= 1.5) concluirServico();
    } else {
      a.parado = 0;
      if (nv.ok && Math.abs(carro.v) < 0.1) mostrarInteracao(T(exigeDesligar ? "Puxe o freio de mão ({freioMao}) e desligue o motor ({ignicao})" : "Puxe o freio de mão ({freioMao}) para entregar o carro"));
      else if (nv.dist < 12) mostrarInteracao(a.tipo === "chegada" ? "Estacione dentro da vaga " + a.alvo.n + (nv.dentro && !nv.alinhado ? " (alinhe o carro)" : "") : "Pare dentro do retângulo amarelo da portaria" + (nv.dentro && !nv.alinhado ? " (alinhe o carro)" : ""));
    }
    if (a.tempo > a.prazo) avisar("⏱️ O hóspede está esperando…", "erro", "manobraAtraso", 8000);
  }
  function concluirServico() {
    const m = manobra, a = m.atual, h = m.hotel;
    const classe = Fisica.CARROS[a.modelo].tipo === "esportivo" ? "esportivo" : "carro";
    const dano = Math.max(0, carro.dano - a.dano0);
    const r = Economia.pagamentoManobra({ classe, tempo: a.tempo, prazo: a.prazo, dano, excesso: a.excesso });
    Vida.registrar(J,"Manobrista",r.total);
    Vida.reputacao(J,h.cidade,r.desconto?-1:1);
    J.dinheiro += r.total; m.ganhos += r.total; m.feitos++;
    J.stats.manobras = (J.stats.manobras || 0) + 1; J.stats.ganhosManobra = (J.stats.ganhosManobra || 0) + r.total;
    if (a.tipo === "chegada") parados(h).push(clienteParado(a.alvo, a.modelo, a.cor, carro.x, carro.z, carro.ang, carro.dano));
    Som.sucesso();
    avisar("🔑 Carro " + m.feitos + "/" + m.total + ": " + (r.total >= 0 ? "+" : "−") + reais(Math.abs(r.total)) + (r.gorjeta ? " (gorjeta " + reais(r.gorjeta) + ")" : "") + (r.desconto ? " (−" + reais(r.desconto) + " pelo arranhão)" : "") + (a.excesso > 1.5 ? " — o hóspede viu você correndo" : ""), r.desconto ? "erro" : "ok");
    diag.eventos.push("manobra:" + a.tipo + ":" + r.total);
    m.atual = null;
    proximoServico();
  }
  function encerrarTurno(motivo) {
    const m = manobra; if (!m) return;
    // um carro de saída que estava na mão volta para a vaga dele
    if (m.atual && m.atual.tipo === "saida") parados(m.hotel).push(m.atual.origem);
    const multa = motivo === "sumiu" ? 500 : motivo === "largou" && m.atual ? 40 : 0;
    J.dinheiro -= multa;
    manobra = null;
    montarCarro();
    cena.trocarVeiculo(carro.modeloId, J.perfil.cor);
    cena.definirMarcador(null);
    sensor.ok = false;
    if (m.destinoAntes) definirDestino(lerDestino(m.destinoAntes), true);
    if (motivo === "sumiu") { avisar("🚓 Você sumiu com o carro do hóspede! O hotel chamou a polícia: multa de " + reais(multa) + " e turno encerrado", "multa"); Som.radar(); }
    else avisar("🏨 Turno encerrado: " + m.feitos + " carro(s), " + reais(m.ganhos) + (multa ? " (−" + reais(multa) + " por largar no meio)" : "") + ". Seu veículo está na vaga do manobrista.", "ok");
    salvarJogo(true);
  }

  // ---------- posto: abastecer e oficina ----------
  let abastecendo = null;
  function abrirPosto(posto) {
    const S = Fisica.ficha(carro);
    const livre = S.tanque - carro.combustivel;
    const linhas = Economia.COMBUSTIVEIS.filter(c=>!S.diesel || c.id==="diesel").map((c) => '<div class="item"><div class="txt"><b>' + c.nome + "</b> — " + reais(c.preco) + "/L" + (c.id === "diesel" && !S.diesel ? '<br><small style="color:#ff8a8a">Seu veículo é flex (gasolina/etanol): diesel estraga o motor!</small>' : "") + "</div>" +
      [10, 20].map((l) => '<button class="botao sec" data-acao="abastecer" data-x="' + c.id + "|" + l + '">' + l + " L</button>").join("") +
      '<button class="botao" data-acao="abastecer" data-x="' + c.id + '|cheio">Encher (' + livre.toFixed(0) + " L ≈ " + reais(livre * c.preco) + ")</button></div>").join("");
    const lat = Math.round(carro.dano), mot = Math.round(carro.danoMotor);
    const oficina = '<div class="item"><div class="txt"><b>Funilaria</b> — dano na lataria ' + lat + "%</div><button class=\"botao sec\" data-acao=\"lataria\" " + (lat ? "" : "disabled") + ">Consertar " + reais(lat * Economia.SERVICOS.lataria) + "</button></div>" +
      '<div class="item"><div class="txt"><b>Mecânica</b> — desgaste do motor ' + mot + "%</div><button class=\"botao sec\" data-acao=\"motor\" " + (mot ? "" : "disabled") + ">Consertar " + reais(mot * Economia.SERVICOS.motor) + "</button></div>";
    abrirPainel(posto.nome, '<p class="sub">Tanque: ' + carro.combustivel.toFixed(1) + " / " + S.tanque + " L · Dinheiro: " + reais(J.dinheiro) + '</p><h2>Combustível</h2><div class="lista">' + linhas + '</div><h2>Oficina</h2><div class="lista">' + oficina + "</div>");
    ACOES_PAINEL.abastecer = (x) => {
      const [tipo, qtd] = x.split("|"), c = Economia.COMBUSTIVEIS.find((k) => k.id === tipo);
      if(S.diesel && tipo!=="diesel")return;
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
    if (a.restante <= 0.001) { cobrar(a.litros); if (a.tipo === "diesel" && !Fisica.ficha(carro).diesel) { carro.contaminado = true; avisar("⚠️ Você colocou DIESEL num veículo flex! O motor não vai pegar. Chame o guincho (menu Esc).", "erro"); } abastecendo = null; Som.clique(); }
    function cobrar(litros) {
      const v = Math.round(litros * a.preco * 100) / 100;
      J.dinheiro -= v; J.stats.combustivel += v; J.stats.litros += litros;
      if (litros > 0) avisar("⛽ Pago " + reais(v) + " (" + litros.toFixed(1) + " L)", "ok");
    }
  }

  // ---------- guincho ----------
  function chamarGuincho() {
    if (!J) return;
    if (manobra) encerrarTurno("largou");
    let melhor = null, md = Infinity;
    for (const p of M.postos) { const d = Math.hypot(p.x - carro.x, p.z - carro.z); if (d < md) { md = d; melhor = p; } }
    let valor = Economia.SERVICOS.guinchoBase + Math.ceil(md / 1000) * Economia.SERVICOS.guinchoPorKm;
    let extra = "";
    if (carro.contaminado) { valor += Economia.SERVICOS.limpezaTanque; carro.contaminado = false; carro.combustivel = 0; extra = " + limpeza do tanque"; }
    if (carro.danoMotor >= 100) carro.danoMotor = 90;
    const pa = melhor.paradas[0];
    Object.assign(carro, { x: pa.x, z: pa.z, ang: pa.ang, dobra:0, v: 0, motorLigado: false, freioMao: true, marcha: "N", direcao: 0 });
    if (carro.combustivel < 3) carro.combustivel = 3;
    J.dinheiro -= valor; J.stats.guinchos++;
    avisar("🚛 Guincho levou você até o " + melhor.nome + ": −" + reais(valor) + extra, "multa");
  }

  // ---------- regras de trânsito: radar, semáforo, polícia ----------
  let busca;
  function comPatrulha() {
    return busca.viatura ? trafego.carros.concat(busca.viaturas) : trafego.carros;
  }
  function perseguir(dt,c) {
    const evento = busca.atualizar(dt,ape || c,ape ? 0 : c.grau);
    if (evento === "inicio") avisar("Três viaturas na cola! Abra 220 m e mantenha a distância por mais 350 m.", "erro");
    if (evento === "multa") multar({valor:Economia.MULTA.gravissima,texto:busca.motivo},"abordagem");
    if (evento === "fuga") avisar("Você despistou a viatura", "ok");
    if (c.perdeuGrau) {
      c.perdeuGrau = false;
      avisar("Passou do ponto! Solte L e tente de novo.", "erro");
    }
  }
  let antes = null, ultimaPolicia = -999, relogio = 0;
  function multar(m, onde) {
    Vida.reputacao(J,cidadeAtual(),-4); Vida.registrar(J,"Multa",-m.valor);
    J.dinheiro -= m.valor; J.stats.multas++; J.stats.valorMultas += m.valor; multouAgora = true;
    J.multas.push({ texto: m.texto, valor: m.valor, onde, quando: J.minutos });
    if (J.multas.length > 50) J.multas.shift();
    diag.multas.push(m.texto);
    Som.radar();
    avisar("📸 MULTA: " + m.texto + " — " + reais(m.valor), "multa");
  }
  function regras(loc, kmh, limite) {
    // polícia vê excesso de velocidade
    if (!ape && !busca.viatura && kmh > limite + 20 && relogio - ultimaPolicia > 60) {
      const pol = trafego.carros.find((t) => t.tipo === "policia" && Math.hypot(t.x - carro.x, t.z - carro.z) < 60);
      if (pol && kmh>limite+40) { ultimaPolicia=relogio; busca.alertar(); }
      else if (pol) { ultimaPolicia = relogio; const m = Economia.multaVelocidade(kmh, limite) || { valor: Economia.MULTA.media, texto: "Excesso de velocidade" }; multar(Object.assign({}, m, { texto: "Polícia Rodoviária: " + m.texto }), "abordagem (" + Math.round(kmh) + " km/h)"); }
    }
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
    if(ape?.carona && a!=="sair") return;
    if (a === "sair") { alternarApe(); return; }
    if (ape) {
      // a pé: só os comandos que fazem sentido fora do veículo
      if (a === "camera") { ape.cam = (ape.cam + 1) % 3; olhar.yaw = olhar.pitch = 0; avisar("🎥 " + CAMS_PE[ape.cam], "", "cam", 100); return; }
      if (!["mapa", "gps", "trabalhos", "som", "pausar"].includes(a)) return;
    }
    switch (a) {
      case "subir": resultado(Fisica.subirMarcha(c)); break;
      case "reduzir": resultado(Fisica.reduzirMarcha(c)); break;
      case "re": resultado(Fisica.engatarRe(c)); break;
      case "tracao": { const r=Fisica.alternarTracao(c); if(r.ok)Som.clique(); avisar(r.msg,r.ok?"ok":"erro","tracao",250); break; }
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
    if(urna.open||dormindo)return;
    if(e.code==="Digit8"&&rodando&&!interior&&!telaAberta()&&!emGaragem){if(!e.repeat)agenda();return;}
    if (ConfigUI.aberta()) return;
    if(interior){if(!e.ctrlKey && !e.metaKey && !e.altKey){e.preventDefault();teclaInterior(e);}return;}
    if (telaAberta()==="telaCelular") {
      if (e.code==="Escape" || e.code==="Tab") { e.preventDefault(); if(!e.repeat) fecharCelular(); }
      return;
    }
    if (rodando && !emGaragem && !telaAberta() && e.code==="Tab" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault(); if(!e.repeat) abrirCelular(); return;
    }
    if (emGaragem && garagem3d) {
      if (document.activeElement === $("gBusca")) {
        if (e.code === "Escape") $("gBusca").blur();
        return;
      }
      if (e.code === "Escape") { e.preventDefault(); fecharGaragem(garagemVoltar); return; }
      const ag = Config.acaoDaTecla(cfg, e.code, "pe");
      if (BLOQUEAR.includes(e.code)) e.preventDefault();
      teclas[e.code] = true;
      if (e.repeat) return;
      if (e.code === "Digit1") { garagem3d.definirModo("pe"); atualizarBotoesGaragem(); return; }
      if (e.code === "Digit2") { garagem3d.definirModo("fora"); atualizarBotoesGaragem(); return; }
      if (e.code === "Digit3") { garagem3d.definirModo("dentro"); atualizarBotoesGaragem(); return; }
      if (ag === "camera") {
        if (garagem3d.modo === "pe") garagem3d.trocarCamPe();
        else garagem3d.definirModo(garagem3d.modo === "fora" ? "dentro" : "pe");
        atualizarBotoesGaragem();
        return;
      }
      if (e.code === "KeyF" || ag === "interagir") {
        if (garagem3d.temPorta && (garagem3d.modo !== "pe" || garagem3d.pertoDoCarro())) {
          const ab = garagem3d.alternarPorta(); Som.porta(ab); atualizarBotoesGaragem();
        }
        return;
      }
      if (ag === "sair") {
        if (garagem3d.modo !== "pe" || garagem3d.pertoDoCarro()) entrarESairGaragem();
        return;
      }
      return;
    }
    if(rodando && ape && !telaAberta() && (e.code==="Enter" || e.code===cfg.teclas.interagir)){
      e.preventDefault();if(!e.repeat)visitar();return;
    }
    const a = Config.acaoDaTecla(cfg, e.code, ape ? "pe" : "carro");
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
    if (!ape && e.code === "KeyV" && !e.repeat) { acao("tracao"); return; }
    if (!ape && e.code === "KeyL" && Fisica.ehMoto(carro.modeloId)) {
      if (!e.repeat) {
        if (e.shiftKey) acao("farol");
        else teclas.grau = true;
      }
      return;
    }
    teclas[e.code] = true;
    if (e.repeat) return;
    if(ape && a==="sair" && e.shiftKey)return alternarApe(true);
    if(ape && e.code==="KeyX")return roubar();
    if(ape && e.code==="KeyB")return disparar();
    if (!carro.automatico) carro.embreagem = seg("embreagem");   // vale já neste quadro (Q e Y quase juntos)
    if (/^Digit[1-7]$/.test(e.code)) { trocarCamera(Number(e.code.slice(5)) - 1); return; }
    if (a) acao(a);
  });
  document.addEventListener("keyup", (e) => { teclas[e.code] = false; if (e.code === "KeyL") teclas.grau = false; });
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
      if (emGaragem && garagem3d) {
        garagem3d.girarMouse(e.movementX || 0, (e.movementY || 0) * (cfg.op.inverterY ? -1 : 1), cfg.op.sensibilidade);
        return;
      }
      const s = 0.0026 * cfg.op.sensibilidade;
      const lim = cena.CAMERAS[modoCam].id === "interna" ? 2.9 : PI;      // de dentro dá para olhar até o banco de trás
      olhar.yaw = Math.max(-lim, Math.min(lim, olhar.yaw + (e.movementX || 0) * s));
      olhar.pitch = Math.max(-0.8, Math.min(0.7, olhar.pitch - (e.movementY || 0) * s * (cfg.op.inverterY ? -1 : 1)));
      ultimoMouse = performance.now() / 1000;
    }
  });
  palco.addEventListener("wheel", (e) => { if (emGaragem && garagem3d) { e.preventDefault(); garagem3d.zoom(e.deltaY); } }, { passive: false });
  window.addEventListener("resize", () => { if (emGaragem && garagem3d) garagem3d.redimensionar(palco.clientWidth, palco.clientHeight); });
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
  // ---------- a pé: sair do veículo e andar ----------
  let ape = null;
  const CAMS_PE = ["1ª pessoa (olhos)", "2ª pessoa (de frente)", "3ª pessoa (atrás)"];
  let nomeOnline="Motorista",tempoMapa=0;
  function eventoRede(m){
    if(!rede)return;
    if(m.t==="evento"){
      if(m.acao==="negado"){pedido=null;avisar("Veículo indisponível.","erro");return;}
      if(m.acao==="roubo"){
        if(typeof m.alvo==="string")retirados.add(m.alvo);
        const o=[...M.estacionados,...trafego.carros,...Array.from(patioHotel.values()).flat()].find(p=>chaveCivil(p)===m.alvo);
        if(o)retirarCivil(o);
        if(m.id===rede.meuId && pedido?.alvo===m.alvo){
          const pend=pedido;pedido=null;
          if(ape && !ape.carona && Math.hypot(ape.x-pend.o.x,ape.z-pend.o.z)<6)assumirCivil(pend.o,pend.modelo);
        }
        return;
      }
      const ref=ape||carro;
      if(m.id===rede.meuId || Math.hypot(ref.x-m.x,ref.z-m.z)>110)return;
      if(m.acao==="disparo"){
        Som.disparo();if(m.alvo)cena.mancha(m.x,m.z);
      }
      if(m.acao==="batida" || m.acao==="queda")Som.batida(m.impacto||4);
      return;
    }
    if(m.t==="lotado" && ape?.carona){desembarcar();avisar("Carro lotado ou indisponível.","erro");}
    if(m.t==="radio")avisar("📻 Nova música na Rádio Rodovia","ok");
    if(m.t==="chat"){
      celular.historico();
      if(m.id!==rede.meuId)avisar("💬 "+m.nome+" · "+(m.para?"Privado":"Grupo")+" · "+m.texto.slice(0,48),"ok");
    }
  }
  function iconesOnline(g,tr,mini){
    if(!rede)return;
    const lista=rede.lista(),ocupados=[];
    g.save();g.textAlign="center";g.font="bold 11px Arial";
    for(const p of lista){
      const motorista=lista.find(o=>o.id===p.carona);
      const ref=motorista||p;
      const pe=!motorista && p.aPe && Number.isFinite(p.px);
      let [x,y]=tr(pe?p.px:ref.x,pe?p.pz:ref.z);
      if(mini){
        const r=g.canvas.width/2,d=Math.hypot(x-r,y-r);
        if(d>r-18){x=r+(x-r)*(r-18)/d;y=r+(y-r)*(r-18)/d;}
      }
      const y0=y;
      while(ocupados.some(o=>Math.abs(o.x-x)<65 && Math.abs(o.y-y)<23))y-=24;
      ocupados.push({x,y});
      g.strokeStyle="#91f7ce";g.lineWidth=1.5;g.beginPath();g.moveTo(x,y0);g.lineTo(x,y);g.stroke();
      g.fillStyle="#032129";g.beginPath();g.arc(x,y,10,0,7);g.fill();g.stroke();
      g.fillText(motorista?"👤":pe?"🚶":Fisica.ehMoto(p.modelo)?"🏍️":"🚗",x,y+4);
      const nome=p.nome.slice(0,mini?7:16)+" · "+p.id.slice(-3);
      g.lineWidth=3;g.strokeStyle="#061722";g.strokeText(nome,x,y-12);g.fillStyle="white";g.fillText(nome,x,y-12);
    }
    g.restore();
  }
  function pertoParaCarona(){
    if(!rede || !ape || ape.caido || ape.carona) return null;
    const dist=r=>{
      const frente=Fisica.CARROS[r.modelo].capacidade?r.comp/2-1.2:0;
      return Math.hypot(ape.x-r.x-frente*Math.cos(r.ang),ape.z-r.z-frente*Math.sin(r.ang));
    };
    return rede.lista().filter(r=>!r.aPe && !Fisica.ehMoto(r.modelo) && Math.abs(r.v)<.85 &&
      dist(r)<=5.5).sort((a,b)=>dist(a)-dist(b))[0];
  }
  function desembarcar(){
    const r=ape.carona;
    ape=Ape.sair(r);
    olhar.yaw=olhar.pitch=0;
    Som.porta(false);
    avisar("Carona encerrada · seu veículo ficou estacionado no mapa.","ok");
  }
  function seguirCarona(lista){
    const r=lista.find(o=>o.id===ape.carona.id);
    if(!r || r.aPe || r.modelo!==ape.carona.modelo){ desembarcar(); return; }
    Object.assign(ape,{carona:r,x:r.x,z:r.z,ang:r.ang,camAng:r.ang+olhar.yaw,v:0,y:0});
  }
  $("hAcaoOnline").onclick=()=>{
    if(!rodando || pausado || telaAberta()) return;
    if(ape) alternarApe(); else abrirGaragem();
  };
  function alternarApe(proprio=false) {
    if (!cena.aoFecharPortaDefinido) { cena.aoFecharPorta = () => Som.porta(false); cena.aoFecharPortaDefinido = true; }
    const c = carro;
    if (ape) {
      if (ape.caido) return;
      if(ape.carona){
        if(Math.abs(ape.carona.v)>=.85){ avisar("Espere o motorista parar para descer.","erro"); return; }
        desembarcar(); return;
      }
      const r=proprio?null:pertoParaCarona();
      if(r && rede.lista().filter(o=>o.carona===r.id).length>=3){avisar("Carro lotado.","erro");return;}
      if(r){
        ape.carona=r; seguirCarona([r]); ape.cam=2; olhar.yaw=olhar.pitch=0;
        Som.porta(true); avisar("Carona com "+r.nome,"ok"); return;
      }
      if (!Ape.pertoDoVeiculo(ape, c)) { avisar("Chegue perto do seu veículo para entrar (" + K("sair") + ")", "erro", "ape", 600); return; }
      ape = null; olhar.yaw = olhar.pitch = 0;
      if (!Fisica.ehMoto(c.modeloId)) { cena.abrirPorta(0.9); Som.porta(true); }
      avisar(Fisica.ehMoto(c.modeloId) ? "🏍️ Subiu na moto" : "🚗 Entrou no carro", "ok", "ape", 300);
      return;
    }
    if (Math.abs(c.v) > 1) { avisar("Pare o veículo antes de sair", "erro", "ape", 600); return; }
    if (manobra) { avisar("Durante o turno de manobrista não dá para largar o carro do cliente", "erro", "ape", 800); return; }
    c.v = 0; if (!c.freioMao) Fisica.alternarFreioMao(c);
    ape = Ape.sair(c); olhar.yaw = olhar.pitch = 0;
    if (!Fisica.ehMoto(c.modeloId)) { cena.abrirPorta(1.6); Som.porta(true); }
    avisar(T("🚶 Você saiu. {peFrente}{peEsq}{peTras}{peDir} andam (o mouse gira a câmera), {correr} corre, {pular} pula, {camera} troca a visão, {sair} entra de novo"), "ok", "ape", 300);
  }
  function mostrarInteracao(t) { interacaoTxt = t; }
  function noBox(){
    if(ape || manobra)return null;
    if(Fisica.pontoNaCaixa(carro.x,carro.z,M.dismarlub.box))return M.dismarlub;
    for(const c of M.cidades){
      const loja=M.comercios?.["giro_"+c.id];
      if(!loja)continue;
      const margem=loja.cat==="custom"?3.5:0;
      if(Fisica.pontoNaCaixa(carro.x,carro.z,loja.box,margem)||loja.baias?.some(b=>Fisica.pontoNaCaixa(carro.x,carro.z,b,margem)))return loja;
    }
    const ws=M.comercios?.ws;
    return ws?.baias?.some(b=>Fisica.pontoNaCaixa(carro.x,carro.z,b))?ws:null;
  }
  const escapamentos=[
    ["Original",0,""],["Ponteira inox",380,"#d8e5ed"],["Duplo preto",740,"#353843"],
    ["Titânio azul",990,"#5688df"],["Quádruplo",1450,"#e5b368"]
  ];
  function catalogoEscape(op){
    return escapamentos.map(([nome,valor,cor],i)=>{
      const possui=!i||op.compras?.includes(i),n=[0,1,2,1,4][i];
      return '<button class="escapeEscolha" data-acao="custom" data-x="escape'+i+'"><span style="--metal:'+cor+'">'+
        '<i></i>'.repeat(n)+'</span>'+nome+'<small>'+((op.escape||0)===i?"Instalado":possui?"Equipar":reais(valor))+'</small></button>';
    }).join("");
  }
  let pista=null;
  let giroToque=false,climaManual=null,ultimoBuraco=null,batidaRua=0;
  const btnGiro=$("cortaGiro");
  btnGiro.onpointerdown=e=>{e.preventDefault();btnGiro.setPointerCapture(e.pointerId);giroToque=true;};
  btnGiro.onpointercancel=btnGiro.onpointerup=btnGiro.onlostpointercapture=()=>giroToque=false;
  window.addEventListener("blur",()=>giroToque=false);
  function clima(){
    if(!rede?.pronto&&climaManual!==null)return climaManual;
    const fase=(J.minutos+80)%240;
    return Math.max(0,Math.min(1,fase/12,(100-fase)/16));
  }
  $("tempoRua").onclick=()=>{
    if(rede?.pronto)return avisar("Clima compartilhado com a sala","ok");
    climaManual=climaManual===null?1:climaManual===1?0:null;
    avisar(climaManual===null?"Clima automático":climaManual?"Chuva":"Tempo seco","ok");
  };
  let raspando=false;
  function impactoRua(c){
    const contato=M.raspaLombada(c,baixo());
    if(contato&&!raspando&&Math.abs(c.v)>.05){
      const intensidade=Math.min(1,.38+Math.abs(c.v)/16);
      Som.raspar(intensidade);
      cena.sacudir(.55*intensidade);
      c.v*=1-.06*intensidade;
      avisar("Raspou o assoalho!","erro");
      raspando=true;
    }
    if(!contato)raspando=false;
    const s=Fisica.ficha(c),dx=Math.cos(c.ang),dz=Math.sin(c.ang);
    let hit;
    for(const eixo of [-1,1])for(const lado of [-1,1]){
      const a=eixo*s.entreEixos/2,b=Fisica.ehMoto(c.modeloId)?0:lado*s.larg*.39;
      hit=hit||M.buracoEm(c.x+a*dx-b*dz,c.z+a*dz+b*dx);
    }
    if(hit&&hit!==ultimoBuraco&&Math.abs(c.v)>.6){
      const forca=Math.min(1,(.14+Math.abs(c.v)/25)*hit.profundidade/.067);
      cena.sacudir(forca);Som.buraco(forca);c.v*=1-.035*forca;
    }
    ultimoBuraco=hit;
  }
  const acabamento=()=>manobra?{}:J.vida.custom[carro.modeloId]||{};
  function abrirCustom(){
    const loja=noBox();
    if(loja?.cat!=="custom" || carro.motorLigado || Math.abs(carro.v)>.1)
      return avisar(T("Pare e desligue o motor ({ignicao})."),"erro");
    const id=carro.modeloId,op=acabamento(),cor=corDoVeiculo(id);
    const botao=(k,t)=>'<button class="botao sec" data-acao="custom" data-x="'+k+'">'+t+'</button>';
    const cores=(k,valor)=>'<input type="color" id="'+k+'" value="'+valor+'">';
    const pecas=Object.entries(Vida.catalogo).map(([k,[nome,valor,efeito]])=>
      '<div class="item"><div class="txt"><b>'+nome+'</b><br><small>'+efeito+'</small></div>'+
      (J.vida.pecas[id]?.[k]?"✓ Instalado":botao(k,reais(valor)))+'</div>').join("");
    const opcoesRodas=Modelos.AROS_20.map((a,i)=>{
      const cor=a[3]||"#dce2e9",n=Math.max(5,Math.min(24,a[1]||5)),larg=Math.max(1.2,Math.min(5.8,a[2]||3));
      const raios=Array.from({length:n},(_,j)=>'<path d="M 0 -15 L 0 -43" transform="rotate('+(j*360/n)+')" stroke="'+cor+'" stroke-width="'+larg+'" stroke-linecap="round"/>').join("");
      const svg='<svg viewBox="0 0 100 100" role="img" aria-label="Prévia '+a[0]+'"><circle cx="50" cy="50" r="47" fill="#101318" stroke="#080a0d" stroke-width="5"/><circle cx="50" cy="50" r="34" fill="#252b34" stroke="'+cor+'" stroke-width="5"/><g transform="translate(50 50)">'+raios+'</g><circle cx="50" cy="50" r="14" fill="#202630" stroke="'+cor+'" stroke-width="3"/><circle cx="50" cy="50" r="5" fill="#aeb7c2"/></svg>';
      return '<button type="button" class="aroCard'+(Number(op.aro||0)===i?' selecionado':'')+'" data-acao="aro" data-x="'+i+'" aria-pressed="'+(Number(op.aro||0)===i)+'">'+svg+'<b>'+(i+1)+'. '+a[0]+'</b><small>'+(Number(op.aro||0)===i?'Instalada':'Selecionar roda')+'</small></button>';
    }).join("");
    abrirPainel(loja.nome,'<div class="customLoja"><b>'+Fisica.ficha(carro).nome+'</b> · '+reais(J.dinheiro)+
      '<p>Cores e acessórios básicos grátis · As alterações ficam salvas neste veículo.</p><div class="customCores">'+
      '<label>Pintura '+cores("corCustom",cor)+'</label><label>Faróis '+cores("farolCustom",op.farol||"#fff4e0")+'</label>'+
      '<label>LED '+cores("ledCustom",op.led||"#16e8b2")+'</label></div>'+
      botao("cores","Aplicar cores")+'<div class="item"><div class="txt"><b>Altura da suspensão</b><br><small id="alturaSuspensaoTxt">'+(altura()<-.005?"Elevada ":altura()>.005?"Rebaixada ":"Original ")+Math.abs(Math.round(altura()*100))+' cm</small></div><input id="alturaSuspensao" type="range" min="-8" max="30" step="1" value="'+Math.round(altura()*100)+'" aria-label="Altura da suspensão"></div>'+
      botao("neon",op.neon?"Remover neon":"Instalar neon")+botao("som",op.som?"Remover caixas":(id==="picapeus"||id==="saveiro_summer_1997"||Fisica.CARROS[id].forma==="picape")?"Paredão na caçamba":"Instalar caixas de som")+
      '<h3>Loja de rodas · 20 modelos</h3><p>Veja o desenho de cada aro antes de instalar. A roda selecionada aparece destacada.</p><div class="arosGrid">'+opcoesRodas+'</div>'+
      '<p>Com as caixas instaladas, abra Som do carro e escolha uma música. O grave acompanha a batida.</p>'+
      '<h3>Escapamentos esportivos</h3><div class="escapes">'+catalogoEscape(op)+'</div><h3>Desempenho</h3>'+pecas+'</div>');
  }
  ACOES_PAINEL.aro=k=>{
    if(noBox()?.cat!=="custom" || carro.motorLigado || Math.abs(carro.v)>.1)return;
    const i=Math.max(0,Math.min(19,Number(k)||0)),id=carro.modeloId;
    const op=J.vida.custom[id]??={};
    op.aro=i;
    salvarJogo(true);
    cena.trocarVeiculo(id,corDoVeiculo(id),op);
    abrirCustom();
    avisar("Roda "+(i+1)+"/20 instalada: "+Modelos.AROS_20[i][0]+".","ok");
  };
  ACOES_PAINEL.custom=k=>{
    if(noBox()?.cat!=="custom" || carro.motorLigado || Math.abs(carro.v)>.1)return;
    const id=carro.modeloId,op=J.vida.custom[id]??={};
    if(/^escape[0-4]$/.test(k)){
      const i=Number(k.slice(-1)),valor=escapamentos[i][1];
      op.compras??=[];
      if(i&&!op.compras.includes(i)){
        if(J.dinheiro<valor){$("painelTitulo").textContent="Saldo insuficiente";return;}
        J.dinheiro-=valor;op.compras.push(i);
      }
      op.escape=i;
    }else if(k==="cores"){
      const cor=$("corCustom").value;
      (J.garagem[id]??={}).cor=cor;
      op.farol=$("farolCustom").value;op.led=$("ledCustom").value;
      cena.trocarVeiculo(id,cor,acabamento());
    }else if(k==="suspensao")J.vida.rebaixados[id]=baixo()?0:.095;
    else if(["neon","som","rodas"].includes(k))op[k]=!op[k];
    else if(Object.hasOwn(Vida.catalogo,k)){
      try{Vida.equipar(J,id,k);}catch(e){$("painelTitulo").textContent=e.message;return;}
    }else return;
    salvarJogo(true);abrirCustom();
  };
  const podeBaixar=()=>!manobra;
  const altura=()=>{const v=J.vida.rebaixados[carro.modeloId];return typeof v==="boolean"?(v?.095:0):Math.max(-.08,Math.min(.30,Number(v)||0));};
  const baixo=()=>podeBaixar() && altura()>.005;
  ACOES_PAINEL.altura=()=>{
    if(!noBox() || carro.motorLigado || Math.abs(carro.v)>.1 || !podeBaixar())return;
    J.vida.rebaixados[carro.modeloId]=baixo()?0:.095;
    salvarJogo(true);abrirOleo();
  };
  function precoOleo(){
    const moto=Fisica.ehMoto(carro.modeloId), pesado=Fisica.ficha(carro).capacidade;
    if(noBox()===M.comercios.ws)return moto?49:pesado?405:149;
    return moto?55:pesado?390:159;
  }
  function abrirOleo(){
    if(Math.abs(carro.v)>.1 || carro.motorLigado)return avisar(T("Pare e desligue o motor ({ignicao})."),"erro");
    const restante=Math.ceil(((J.vida.oleo?.[carro.modeloId]||0)-carro.odometro)*M.ESCALA/1000);
    abrirPainel(noBox().nome,'<h2>'+Fisica.ficha(carro).nome+'</h2><p>Óleo e filtro · 5% de economia de combustível por 5.000 km no jogo.</p>'+
      '<button class="botao sec" data-acao="garagemOleo">🚗 Garagem · Escolher veículo</button>'+
      (podeBaixar()?'<button class="botao" data-acao="altura">'+(baixo()?"Voltar à altura original":"Rebaixar veículo")+'</button>':'')+
      (restante>0?'<p>Troca em dia. Restam '+restante+' km.</p>':'<button class="botao" data-acao="trocarOleo">Trocar por '+reais(precoOleo())+'</button>'));
  }
  ACOES_PAINEL.garagemOleo=()=>{
    if(!noBox() || carro.motorLigado || Math.abs(carro.v)>.1)return;
    fecharPainel();
    abrirGaragem();
  };
  ACOES_PAINEL.trocarOleo=()=>{
    if(!noBox() || carro.motorLigado || Math.abs(carro.v)>.1)return;
    const id=carro.modeloId, custo=precoOleo();
    J.vida.oleo??={};
    if(J.vida.oleo[id]>carro.odometro)return;
    if(J.dinheiro<custo)return avisar("Dinheiro insuficiente","erro");
    J.dinheiro-=custo; J.stats.oficina=(J.stats.oficina||0)+custo;
    J.vida.oleo[id]=carro.odometro+5000000/M.ESCALA;
    fecharPainel(); salvarJogo(true); avisar(noBox().nome+" · Óleo e filtro trocados!","ok");
  };
  function interagir() {
    if(noBox())return noBox().cat==="custom"?abrirCustom():abrirOleo();
    const onde = M.ondeEsta(carro.x, carro.z);
    if (onde.tipo === "posto") {
      if (Math.abs(carro.v) > 0.3) return avisar("Pare o carro para usar o posto", "erro");
      if (carro.motorLigado) return avisar(T("Desligue o motor ({ignicao}) para abastecer"), "erro");
      abrirPosto(onde.posto);
    } else if (onde.tipo === "hotel" || manobra) abrirHotel(manobra ? manobra.hotel : onde.hotel);
    else if (J.trabalho) avisar("Pare na vaga amarela e puxe o freio de mão", "");
    else avisar("Nada para fazer aqui. Postos, hotéis e centros de entrega ficam na entrada das cidades.", "", "nada", 2000);
  }

  // ---------- mapa grande ----------
  let mapaDoMenu = false, zoomMapa = 1, centroMapa = null;
  function abrirMapa(doMenu,escolher=false) {
    tp=escolher;
    $("cancelarTp").hidden=!tp;
    document.querySelector(".mapaLegenda").hidden=tp;
    mapaDoMenu = doMenu;
    if (document.pointerLockElement) document.exitPointerLock();
    mostrar("telaMapa");
    const cv = $("mapaGrande");
    cv.width = cv.clientWidth; cv.height = cv.clientHeight;
    centroMapa = carro && !doMenu && !tp ? { x: carro.x, z: carro.z } : { x: (M.limites.x0 + M.limites.x1) / 2, z: (M.limites.z0 + M.limites.z1) / 2 };
    zoomMapa = 1;
    desenharMapa();
  }
  function escalaMapa(cv) { return Math.min(cv.width / (M.limites.x1 - M.limites.x0), cv.height / (M.limites.z1 - M.limites.z0)) * zoomMapa; }
  const ICONE_EMP = { custom:"🔊", prefeitura:"🏛️", oleo:"🛢️", delegacia: "🚓", mercado: "🛒", lanche: "🍔", banco: "🏦", farmacia: "💊", loja: "🛍️", padaria: "🥖", pecas: "🔧", academia: "🏋️", ceramica: "🏭", usina: "🏭", refinaria: "🏭", shopping: "🏬", flores: "🌷", fabrica: "🏭" };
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
    for (const h of M.hoteis) { const [x, y] = tr(h.x, h.z); g.font = "14px Arial"; g.fillText("🏨", x, y); }
    g.strokeStyle = "#bfc6cc"; g.lineWidth = 2;
    for (const r of M.ruas.concat(M.viasMorro)) { const [x0, y0] = tr(r.x0, r.z0), [x1, y1] = tr(r.balao.x, r.balao.z); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    for (const pr of M.pracas) {
      const [x,y] = tr(pr.x,pr.z);
      g.fillStyle="#4fb56e"; g.beginPath(); g.arc(x,y,Math.max(2,18*e),0,2*PI); g.fill();
    }
    { const [x,y]=tr(M.dismarlub.x,M.dismarlub.z); g.fillStyle="#ffda43";g.font="bold 13px Arial";g.fillText("🛢️ DISMARLUB",x,y); }
    if (e > 0.25) for (const em of M.empresas) { const [x, y] = tr(em.x, em.z); g.font = "13px Arial"; g.fillText(ICONE_EMP[em.cat] || "🏢", x, y); }
    marcas(g,tr);
    if (carro) { const [x, y] = tr(carro.x, carro.z); g.save(); g.translate(x, y); g.rotate(carro.ang + PI / 2); g.fillStyle = "#ffcc00"; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(-7, 8); g.closePath(); g.fill(); g.restore(); }
    iconesOnline(g,tr,false);
    // escala
    g.fillStyle = "#fff"; g.fillRect(20, H - 30, 1000 * e, 4); g.font = "12px Arial"; g.textAlign = "left"; g.fillText("1 km", 20, H - 36);
  }
  $("mapaGrande").addEventListener("click", (ev) => {
    const cv = $("mapaGrande"), r = cv.getBoundingClientRect(), e = escalaMapa(cv);
    const x = centroMapa.x + (ev.clientX - r.left - cv.width / 2) / e, z = centroMapa.z + (ev.clientY - r.top - cv.height / 2) / e;
    if(tp){
      const l=M.limites;
      if(x<l.x0 || x>l.x1 || z<l.z0 || z>l.z1)return avisar("Toque dentro do mapa.","erro");
      return teleportar(x,z);
    }
    const c = M.cidades.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    if (mapaDoMenu || !rodando) return;
    if (J.trabalho) { avisar("Você está num trabalho: a rota segue o trabalho", "erro"); return; }
    definirDestino({ cidade: c }); desenharMapa();
  });
  $("mapaGrande").addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const cv = $("mapaGrande"), rect = cv.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (cv.width / rect.width);
    const py = (ev.clientY - rect.top) * (cv.height / rect.height);
    const antes = escalaMapa(cv);
    // Mantém o ponto sob o cursor no mesmo lugar enquanto aproxima/afasta.
    const mundoX = centroMapa.x + (px - cv.width / 2) / antes;
    const mundoZ = centroMapa.z + (py - cv.height / 2) / antes;
    const fator = ev.deltaY < 0 ? 1.22 : 1 / 1.22;
    zoomMapa = Math.max(0.45, Math.min(16, zoomMapa * fator));
    const depois = escalaMapa(cv);
    centroMapa.x = mundoX - (px - cv.width / 2) / depois;
    centroMapa.z = mundoZ - (py - cv.height / 2) / depois;
    desenharMapa();
  }, { passive: false });

  // ---------- minimapa ----------
  function desenharMinimapa() {
    const cv = $("minimapa"), g = cv.getContext("2d"), W = cv.width, H = cv.height, esc = 0.35;
    const ref = ape || carro;                 // a pé, o mapa segue a pessoa
    const a = -ref.ang - PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    const tr = (x, z) => { const dx = (x - ref.x) * esc, dz = (z - ref.z) * esc; return [W / 2 + dx * ca - dz * sa, H / 2 + dx * sa + dz * ca]; };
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
    for (const r of M.ruas.concat(M.viasMorro)) {

      const [x0, y0] = tr(r.x0, r.z0), [x1, y1] = tr(r.x0 + r.tx * r.L, r.z0 + r.tz * r.L);
      g.strokeStyle = "#b9c1c9"; g.lineWidth = Math.max(2.5, r.hw * 2 * esc); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    for (const c of M.cidades) { const [x, y] = tr(c.x, c.z); g.fillStyle = "#cfd6dd"; g.beginPath(); g.arc(x, y, (M.R_ROT + 3) * esc, 0, 7); g.fill(); g.fillStyle = "#24361f"; g.beginPath(); g.arc(x, y, M.ILHA * esc, 0, 7); g.fill(); }
    if (rota) { g.strokeStyle = "#2f8cff"; g.lineWidth = 4; g.beginPath(); rota.pontos.forEach((p, i) => { const [x, y] = tr(p.x, p.z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
    for (const pr of M.pracas) {
      const [x,y] = tr(pr.x,pr.z);
      g.fillStyle="#4fb56e"; g.beginPath(); g.arc(x,y,Math.max(2,18*esc),0,2*PI); g.fill();
    }
    for (const t of comPatrulha()) { const [x, y] = tr(t.x, t.z); g.fillStyle = t.tipo === "policia" ? "#4aa3ff" : "#ff7a7a"; g.fillRect(x - 2, y - 2, 4, 4); }

    g.font = "14px Arial"; g.textAlign = "center";
    for (const p of M.postos) { const [x, y] = tr(p.x, p.z); g.fillText("⛽", x, y + 5); }
    for (const l of M.lotes) { const [x, y] = tr(l.x, l.z); g.fillText("📦", x, y + 5); }
    for (const h of M.hoteis) { const [x, y] = tr(h.x, h.z); g.fillText("🏨", x, y + 5); }
    {const [x,y]=tr(M.dismarlub.x,M.dismarlub.z);g.fillText("🛢️",x,y);}
    for (const em of M.empresas) { if (Math.abs(em.x - ref.x) > 450 || Math.abs(em.z - ref.z) > 450) continue; const [x, y] = tr(em.x, em.z); g.fillText(ICONE_EMP[em.cat] || "🏢", x, y + 5); }
    marcas(g,tr);
    if (ape) { const [x, y] = tr(carro.x, carro.z); g.fillStyle = "#ffcc00"; g.font = "13px Arial"; g.fillText("🚗", x, y + 5); }
    iconesOnline(g,tr,true);
    g.restore();
    g.fillStyle = "#ffcc00"; g.beginPath(); g.moveTo(W / 2, H / 2 - 9); g.lineTo(W / 2 + 6, H / 2 + 7); g.lineTo(W / 2 - 6, H / 2 + 7); g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.font = "bold 12px Arial"; const [nx, ny] = [W / 2 - Math.sin(a) * (W / 2 - 12), H / 2 - Math.cos(a) * (H / 2 - 12)]; g.fillText("N", nx, ny + 4);
  }

  // ---------- HUD ----------
  let pisca = false, ultimoPisca = false, setaVirou = false, tLimp = 0;
  function hora() { const m = Math.floor(J.minutos) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  function atualizarHUD(onde, limite, kmh) {
    const c = carro, S = Fisica.ficha(c);
    $("fantasma").hidden=!noclip;
    $("descerLivre").hidden=false;
    const acaoPe=ape?.carona?"Descer":ape?"Meu carro":"Sair";
    if($("descerLivre").textContent!==acaoPe) $("descerLivre").textContent=acaoPe;
    $("roubar").hidden=!civilPerto();
    $("disparo").hidden=!ape || !!ape.carona || J.vida.equipado<0;
    const legenda="Atirar · B";
    if($("disparo").textContent!==legenda) $("disparo").textContent=legenda;
    $("disparo").title=itens[J.vida.equipado]?.[0]||"";
    $("passos").hidden=!ape || !!ape.carona;
    $("hDinheiro").textContent = reais(J.dinheiro);
    $("hDinheiro").classList.toggle("negativo", J.dinheiro < 0);
    $("hHora").textContent = hora();
    $("hLocal").textContent = onde.tipo==="loja" ? onde.nome : onde.tipo === "estrada" ? (onde.e.sigla ? onde.e.sigla + " · " : "") + onde.e.nome + (onde.cidade ? " · " + onde.cidade.nome : "") : onde.tipo === "rotatoria" ? "Rotatória de " + onde.cidade.nome : onde.tipo === "posto" ? onde.posto.nome : onde.tipo === "lote" ? onde.lote.nome : onde.tipo === "hotel" ? "🏨 " + onde.hotel.nome : onde.tipo === "rua" || onde.tipo === "calcada" ? onde.rua.nome + " · " + onde.rua.cidade.nome : "Fora da estrada" + (onde.cidade ? " · " + onde.cidade.nome : "");
    $("hVel").textContent = Math.round(kmh);
    $("hMarcha").textContent = c.automatico && c.marcha !== "N" && c.marcha !== "R" ? "D" + c.marcha : c.marcha;
    $("hMarcha").style.color = c.marcha === "R" ? "#ff5a5a" : c.marcha === "N" ? "#29d3ff" : "#7dff9a";
    $("hLimite").textContent = limite || "—";
    $("hLimite").classList.toggle("acima", limite && kmh > limite + 5);
    $("hRpm").style.width = Math.min(100, (c.rpm / (S.corte * 1.08)) * 100) + "%";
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
    if(ape?.carona) $("hVel").textContent=Math.round(Math.abs(ape.carona.v)*3.6);
    $("hCam").textContent = ape?.carona ? "Carona · "+ape.carona.nome : ape ? "🚶 A pé · " + CAMS_PE[ape.cam] + " — " + K("camera") + " troca · " + K("sair") + " entra" : "🎥 " + cena.CAMERAS[modoCam].nome + " — " + K("camera") + " troca";
    if(!ape) $("hCam").textContent += " · Tração: "+((c.tracaoAtual||S.tracao)==="integral"?"4x4":(c.tracaoAtual||S.tracao)==="traseira"?"4x2 traseira":"4x2 dianteira")+" · V altera";
    const patrulha = busca.viatura, alvo = ape || c;
    $("procurado").hidden = !patrulha;
    if (patrulha) {
      const d = Math.round(busca.maisProxima(alvo));
      $("procurado").textContent = "★★★ POLÍCIA · "+busca.estrategia+" · " + d + " m · " +
        (busca.fuga ? "Faltam " + Math.ceil(busca.distanciaFuga-busca.fuga) + " m" : "Abra " + busca.abertura + " m");
    }
    $("equilibrio").hidden = ape || c.grau < 0.02;
    $("ponteiro").style.left = Math.min(99,c.grau*89)+"%";
    if(!ape && Fisica.ficha(c).articulacao){
      const graus=Math.round(Math.abs(c.dobra)*180/Math.PI);
      $("hCam").textContent+=" · Carreta "+graus+"°"+(graus>=65?" · Avance para alinhar":"");
    }
    if (!ape && Fisica.ehMoto(c.modeloId)) $("hCam").textContent += c.grau > 0.05 ? " · GRAU" : " · Dose L em movimento para dar grau · Shift+L farol";
    // GPS
    if(destino?.comercio && progresso?.loja){
      $("hInstrucao").textContent="Av. de Acesso · "+(destino.comercio==="dismarlub"?"Entre no box da Dismarlub":destino.nome);
      $("hRotaInfo").textContent=GPS.fmtDist(progresso.falta)+" · Artur Nogueira";
    } else if (destino && progresso) {
      const ins = GPS.instrucao(progresso, destino.nome);
      $("hInstrucao").textContent = ins.curta;
      $("hRotaInfo").textContent = progresso.foraDaRota ? "" : "Faltam " + GPS.fmtDist(progresso.falta) + " · chegada em ~" + Math.max(1, Math.round(etaSeg() / 60)) + " min · " + destino.nome;
    } else { $("hInstrucao").innerHTML = "Sem destino — aperte <kbd>" + K("gps") + "</kbd> (GPS), <kbd>" + K("mapa") + "</kbd> (mapa) ou <kbd>" + K("trabalhos") + "</kbd> (trabalhos)"; $("hRotaInfo").textContent = ""; }
    // trabalho
    const t = J.trabalho, mb = manobra && manobra.atual;
    $("hTrabalho").classList.toggle("escondida", !t && !mb);
    if (mb) {
      const resta = mb.prazo - mb.tempo;
      $("hTrabalho").innerHTML = "🔑 <b>Manobrista</b> · " + manobra.hotel.nome + " · carro " + (manobra.feitos + 1) + "/" + manobra.total + " · " + reais(manobra.ganhos) + "<br>" + Fisica.CARROS[mb.modelo].nome + ": " +
        (mb.tipo === "chegada" ? "estacionar na <b>vaga " + mb.alvo.n + "</b>" : "levar até a <b>portaria</b>") + " · " + (resta >= 0 ? "⏱️ " + Math.ceil(resta) + " s" : '<span style="color:#ff6b6b">atrasado ' + Math.ceil(-resta) + " s</span>");
    } else if (t) {
      const resta = t.prazo - t.tempo;
      $("hTrabalho").innerHTML = t.icone + " <b>" + t.nome + "</b> · " + reais(t.pagamento) + (t.app && t.av && t.etapa === "entregar" ? ' · <span style="color:#ffd200">★ ' + t.av.nota.toFixed(1).replace(".", ",") + "</span>" : "") + "<br>" + (t.etapa === "coletar" ? "Buscar " + t.item + " em <b>" + t.origemNome + "</b>" : "Entregar em <b>" + t.destinoNome + "</b> · " + (resta >= 0 ? "prazo " + Math.floor(resta / 60) + ":" + String(Math.floor(resta % 60)).padStart(2, "0") : '<span style="color:#ff6b6b">atrasado ' + Math.ceil(-resta / 60) + " min</span>"));
    }
    if(guia){
      const p=ape||c,dx=guia.x-p.x,dz=guia.z-p.z,d=Math.hypot(dx,dz);
      const ang=Math.atan2(dz,dx)-(ape?.camAng??p.ang);
      const seta="↑↗→↘↓↙←↖"[(Math.round(ang*4/PI)+8)%8];
      if(!interacaoTxt)interacaoTxt=seta+" "+guia.nome+" · "+Math.round(d)+" m"+(d<18&&!ape?" · Desça do veículo":"");
      if(d<3 && ape)guia=null;
    }
    const porta=ape && Interiores.perto(portas,ape);
    if(porta)interacaoTxt="Enter · "+porta.nome+(porta.casa && porta.chave!=="an-Casa" && !porta.b.terreno && porta.tipo!=="proprio"?" (visita)":"");
    $("hInteracao").classList.toggle("escondida", !interacaoTxt);
    $("hInteracao").textContent = interacaoTxt;
  }
  function etaSeg() {
    if (!progresso || !rota) return 0;
    return rota.total > 0 ? rota.tempo * (progresso.falta / rota.total) : 0;
  }

  // ---------- pedais no teclado: sobem aos poucos (acelerar suave), soltam rápido ----------
  const pedais = { acel: 0, freio: 0 };
  function pedal(qual, apertado, dt) {
    const sobe = qual === "acel" ? (pedais.acel < 0.5 ? 1.6 : 0.9) : 3.5;
    pedais[qual] = apertado ? Math.min(1, pedais[qual] + sobe * dt) : Math.max(0, pedais[qual] - 6 * dt);
    return pedais[qual];
  }

  // ---------- laço principal ----------
  let ultimo = performance.now(), tSalvar = 0, tMini = 0, tGps = 0;
  const ultimaBatida = {};
  function quadro(agora) {
    const dt = Math.min(0.05, Math.max(0, (agora - ultimo) / 1000));
    ultimo = agora;
    if (rodando && cena) {
      if(rede){
        celular.atualizar();
        if(rede.pronto){
          const t=rede.agora()/1000;
          const diaSala=Math.floor(t/1440);
          if(ultimoDiaOnline!==null&&diaSala>ultimoDiaOnline)Calendario.avancar(J,1);
          ultimoDiaOnline=diaSala;J.minutos=t%1440;
          trafego.estado.tempo=t%86400-dt;
          if($("celHora").textContent!==hora())$("celHora").textContent=hora();
        }
        if(telaAberta()==="telaMapa" && agora>tempoMapa){desenharMapa();tempoMapa=agora+300;}
        if(ape?.carona && (pausado||telaAberta()))seguirCarona(rede.lista());
        rede.enviar(carro,{custom:{...acabamento(),compras:undefined},fm:celular.emitindo(),altura:altura(),baixo:baixo(),policia:busca.viaturas.map(({x,z,ang,v})=>({x,z,ang,v})),nome:nomeOnline,cor:corDoVeiculo(carro.modeloId),aPe:!!ape,px:ape?.x,pz:ape?.z,carona:ape?.carona?.id});
      }
      if(!rede?.pronto&&!urna.open&&!dormindo&&(interior||(!emGaragem&&!pausado&&!telaAberta()))){
        const dia=Math.floor(J.minutos/1440);J.minutos+=dt*2.4;
        if(Math.floor(J.minutos/1440)>dia)Calendario.avancar(J,1);
      }
      diaEleitoral();
      if(interior){
        interior.quadro(urna.open||dormindo?0:dt,seg,teclas,J.minutos);
        const acao=interior.alvo();
        if(interior.a.casa||interior.a.loja==="prefeitura"){
          const ajuda=acao?"Enter · "+acao:interior.a.casa?"Vá até uma porta, sofá ou cama":"Aproxime-se da urna";
          const txt=Calendario.data(J.calendario.dia)+" · "+hora()+" · "+ajuda+" · WASD andar · ← → girar · Esc sair";
          if($("visita").textContent!==txt)$("visita").textContent=txt;
        }
        agendar(quadro);return;
      }
      if (emGaragem && garagem3d) {
        Som.atualizar(carro, { ape: true, pausado: true });
        const digitando = document.activeElement === $("gBusca");
        const entPe = digitando ? {} : {
          frente: seg("peFrente") || !!teclas.ArrowUp, tras: seg("peTras") || !!teclas.ArrowDown,
          esquerda: seg("peEsq"), direita: seg("peDir"),
          girar: (teclas.ArrowRight ? 1 : 0) - (teclas.ArrowLeft ? 1 : 0),
          correr: seg("correr"), pular: seg("pular"),
        };
        garagem3d.atualizar(dt, entPe, J.perfil.cor, (corr) => Som.passo(corr));
        const perto = garagem3d.modo === "pe" && garagem3d.pertoDoCarro();
        $("gInteracao").classList.toggle("escondida", !perto);
        if (perto) $("gInteracao").textContent = T("{sair} — entrar e sair dirigindo") + (garagem3d.temPorta ? " · F — " + (garagem3d.portaAberta ? "fechar porta" : "abrir porta") : "");
        diag.quadros++;
        agendar(quadro);
        return;
      }
      const c = carro;
      const ativo = !pausado && !telaAberta() && !urna.open;
      interacaoTxt = "";
      const chuva=clima(),fase=(J.minutos+80)%240;
      const alvoAgua=climaManual===null||rede?.pronto?Math.max(0,Math.min(1,fase/18,(170-fase)/86)):chuva;
      if(pista===null||rede?.pronto)pista=alvoAgua;
      else if(ativo)pista+=Math.max(-dt/55,Math.min(dt/12,alvoAgua-pista));
      const pad = lerControle();
      btnGiro.hidden=!!ape;
      const girar=ativo&&!ape&&(teclas.Digit0||giroToque);
      c.cortando=!!(girar&&c.motorLigado&&(c.marcha==="N"||Math.abs(c.v)<.65||seg("embreagem")));
      btnGiro.classList.toggle("aceso",c.cortando);
      if(girar&&!c.cortando)avisar(c.motorLigado?"Pare ou segure a embreagem":"Ligue o motor","erro","corte",1800);
      const textoTempo=(chuva>.1?"🌧 ":"☀ ")+(rede?.pronto?"Online":climaManual===null?"Auto":chuva?"Chuva":"Seco");
      if($("tempoRua").textContent!==textoTempo)$("tempoRua").textContent=textoTempo;
      if (ativo) {
        relogio += dt;

        J.stats.tempo += dt;
        const eventoAntes=J.vida.evento;
        const noticia=Vida.atualizar(J,M,c,!J.trabalho && !manobra && !ape);
        if (noticia) {
          if (!J.vida.evento) limparEvento(eventoAntes);
          avisar(noticia,"ok","vida",1000);
          salvarJogo(true);
        }
        const evento=J.vida.evento;
        $("hCelular").textContent=evento?.aceito ? "📱 Tab · "+Math.ceil(evento.fim-J.stats.tempo)+" s" : evento ? "📱 Tab · Convite" : "📱 Celular · Tab";
        const ent = {
          grau: !ape && teclas.grau,
          acelerar: pedal("acel", seg("acelerar"), dt), frear: pedal("freio", seg("frear"), dt),
          esquerda: seg("esquerda"), direita: seg("direita"), embreagem: seg("embreagem"),
        };
        if (ape) { ent.acelerar = 0; ent.frear = 0; ent.esquerda = ent.direita = false; ent.embreagem = false; }
        else if (pad) { ent.acelerar = Math.max(ent.acelerar, pad.acelerar); ent.frear = Math.max(ent.frear, pad.frear); ent.embreagem = ent.embreagem || pad.embreagem; if (pad.analogico) { ent.volante = pad.volante; ent.analogico = true; } }
        c.caido = c.caidoAte > relogio;            // moto no chão: só levanta depois de uns segundos
        if (c.caido) { c.v = 0; c.motorLigado = false; }
        const Srodas=Fisica.ficha(c), frente=Srodas.entreEixos*.5, lateral=Srodas.larg*.36;
        const ca=Math.cos(c.ang),sa=Math.sin(c.ang);
        const alturaRodas=[[-frente,1],[-frente,-1],[frente,1],[frente,-1]].map(([long,side])=>{
          const x=c.x+ca*long-sa*lateral*side,z=c.z+sa*long+ca*lateral*side;
          return M.altura(x,z)+M.relevoLombada(x,z);
        });
        const onde0 = M.ondeEsta(c.x, c.z);
        const amb = { oleo:!manobra && J.vida.oleo?.[c.modeloId]>c.odometro, toneladas:J.trabalho?.etapa==="entregar"?J.trabalho.toneladas:0, pecas: manobra ? null : J.vida.pecas[c.modeloId], aderencia: onde0.asfalto ? 8.5-1.65*pista : 5.5-pista, terra: !onde0.asfalto, alturaRodas };
        const odo0 = c.odometro,rpmAntes=c.rpm;
        for (let k = 0; k < 2; k++) Fisica.atualizarCarro(c, ent, dt / 2, amb);
        if(c.cortando){
          const limite=Fisica.ficha(c).corte;
          c.rpm=Math.min(limite*(.968+.032*Math.sin(relogio*52)),rpmAntes+dt*limite*2.8);
        }
        if(!ape)impactoRua(c);
        J.stats.km += (c.odometro - odo0) / 1000;
        // contaminado (diesel): o motor morre em seguida
        if (c.contaminado && c.motorLigado) { c.motorLigado = false; avisar("O motor engasgou e morreu: tem diesel no tanque!", "erro"); }
        // eventos do carro
        while (c.eventos.length) {
          const e = c.eventos.shift();
          if (e.tipo === "sobregiro") avisar(e.msg, "erro", "sobregiro", 2500);
          else if (e.tipo === "partida" || e.tipo === "freioMaoSolto") { avisar(T(e.msg), "ok", e.tipo, 1000); if (e.tipo === "freioMaoSolto") Som.clique(); }
          else { avisar(T(e.msg), "erro", e.tipo, 1000); Som.erro(); }
        }
        // trânsito, online e colisões
        const quantos = trafego.carga(Math.floor(J.minutos / 60) % 24);
        if(rede?.compartilhado)rede.aplicarMundo(trafego,gente);
        else trafego.atualizar(dt, ape ? { x: ape.x, z: ape.z, ang: ape.ang, v: ape.v, comp: 0.7, larg: 0.7 } : { x: c.x, z: c.z, ang: c.ang, v: c.v, comp: Fisica.ficha(c).comp, larg: Fisica.ficha(c).larg, partes:Fisica.ficha(c).articulacao?Fisica.corpos(c):null }, modoTeste && params.has("semTrafego") ? 0 : quantos);
        const remotos = rede ? rede.lista() : [];
        if(!rede?.compartilhado)gente.atualizar(dt, ape || c, (J.minutos / 60) % 24, trafego.estado.tempo);
        if(ape?.carona) seguirCarona(remotos);
        else if (ape) {
          // o mouse gira a câmera; as setas também (←/→ giram, ↑/↓ andam) para quem joga só no teclado
          ape.camAng = Fisica.normalizarAng((ape.camAng === undefined ? ape.ang : ape.camAng) + olhar.yaw); olhar.yaw = 0;
          const pisou = ape.y === 0;
          const r = Ape.atualizar(ape, {
            frente: seg("peFrente") || !!teclas.ArrowUp, tras: seg("peTras") || !!teclas.ArrowDown, esquerda: seg("peEsq"), direita: seg("peDir"),
            girar: (teclas.ArrowRight ? 1 : 0) - (teclas.ArrowLeft ? 1 : 0), correr: seg("correr"), pular: seg("pular"),
          }, dt, noclip?vazio:colisor,
            noclip?[]:Fisica.corpos(c).concat(trafego.carros, estacionadosHotel(), rede ? rede.lista() : []), relogio);
          if (ape.cam === 0 && ape.v < 0.1) ape.ang = ape.camAng;             // em 1ª pessoa o corpo acompanha o olhar
          if (ape.y === 0 && !ape.caido) { const passo = Math.floor(ape.andou / (ape.v > 3 ? 1.25 : 0.75)); if (passo !== ape.ultimoPasso) { if (ape.ultimoPasso !== undefined) Som.passo(ape.v > 3); ape.ultimoPasso = passo; } }
          if (!pisou && ape.y === 0) Som.passo(true);
          if (r.atropelado) { Som.batida(4); cena.sacudir(0.8); avisar("🤕 Um carro te derrubou! Cuidado ao andar na pista.", "erro", "derrubado", 1500); }
          if (Ape.pertoDoVeiculo(ape, c)) mostrarInteracao(T("{sair} — " + (Fisica.ehMoto(c.modeloId) ? "subir na moto" : "entrar no carro")));
        }
        perseguir(dt,c);
        const vAntes = Math.abs(c.v);
        const evs = noclip&&!ape ? [] : Fisica.colisoes(c, colisor, trafego.carros.concat(remotos.flatMap(r=>r.modelo==="gigante"?Fisica.corpos(r).map(b=>({...b,id:r.id})):r), estacionadosHotel(), gente.lista.filter((p) => !p.caido)), relogio, ultimaBatida);
        // atropelou alguém?
        for (const p of gente.lista) if (p.batido === relogio && !p.caido && vAntes > 1.2) {
          rede?.mundo("queda",p.id);gente.derrubar(p);
          J.stats.atropelamentos = (J.stats.atropelamentos || 0) + 1;
          multar({ valor: Economia.MULTA.gravissima * 3, texto: "Atropelamento de " + (p.tipo === "bike" ? "ciclista" : "pedestre"), pontos: 7 }, "a " + Math.round(vAntes * 3.6) + " km/h");
          avisar("🚑 Você atropelou " + (p.tipo === "bike" ? "um ciclista" : "um pedestre") + "! A ambulância já foi chamada.", "multa", "atropelou", 1500);
          diag.eventos.push("atropelou:" + p.tipo);
        }
        for (const e of evs) {
          if (e.em === "pedestre" || e.em === "bike") continue;        // atropelamento tem aviso próprio
          J.stats.batidas++;
          Som.batida(e.impacto); cena.sacudir(Math.min(1, e.impacto / 8));
          if (e.impacto > 2.5) cena.estilhacos(e.x, e.z, e.impacto);
          avisar("💥 Batida" + (e.em === "carro" ? " com outro veículo" : e.em === "arvore" ? " numa árvore" : e.em === "predio" ? " num prédio" : "") + "! Dano +" + Math.round(e.dano) + "%", "erro", "batida", 600);
          if (Fisica.ehMoto(c.modeloId) && e.impacto > 5) {
            Object.assign(c, { v: 0, motorLigado: false, marcha: "N", direcao: 0, grau: 0, caidoAte: relogio + 3.5 });
            avisar(T("🤕 Você caiu da moto! Levante, ligue de novo ({ignicao}) e vá com calma"), "erro", "caiu", 1500);
          }
          diag.eventos.push("batida:" + e.em);
        }
        for (const t of trafego.carros) if (t.batido === relogio){
          t.batido=trafego.estado.tempo;
          rede?.mundo("batida",t.id,{vbx:t.vbx,vbz:t.vbz,giroBat:t.giroBat,impacto:vAntes});
        }
        if (c.dano >= 100 && c.motorLigado) { c.motorLigado = false; avisar("O carro ficou muito danificado. Chame o guincho (Esc).", "erro"); }
        // seta desliga sozinha depois da curva
        if (c.luzes.seta) { if (Math.abs(c.direcao) > 0.12) setaVirou = true; else if (setaVirou && Math.abs(c.direcao) < 0.03) { c.luzes.seta = 0; setaVirou = false; } }
        pisca = Math.floor(relogio * 2.8) % 2 === 0;
        if ((c.luzes.seta || c.luzes.alerta) && pisca !== ultimoPisca) Som.seta(pisca);
        ultimoPisca = pisca;
        if (c.luzes.limpador) { tLimp += dt * [0, 0.55, 1.1][c.luzes.limpador]; if (tLimp >= 1) { tLimp -= 1; Som.limpador(); } }
        // regras, posto, trabalho, GPS
        const loc = onde0.tipo === "estrada" ? onde0.loc : null;
        const limite = loc ? M.limite(loc.e, loc.s) : onde0.tipo === "rua" ? onde0.rua.vel : onde0.tipo === "rotatoria" ? 40 : onde0.tipo === "hotel" ? Economia.MANOBRA.limite : null;
        const kmh = Math.abs(c.v) * 3.6;
        regras(loc, kmh, limite || 999);
        sentirPassageiro(dt, kmh, limite, evs.length > 0);
        atualizarAbastecimento(dt);
        const oficina=noBox();
        if(oficina)mostrarInteracao(T(c.motorLigado || Math.abs(c.v)>.1?oficina.nome+" · Pare e desligue o motor ({ignicao})":"{interagir} — "+oficina.nome+(oficina.cat==="custom"?" · Personalizar":" · Óleo e garagem")));
        if (onde0.tipo === "posto" && !abastecendo) mostrarInteracao(Math.abs(c.v) < 0.3 && !c.motorLigado ? T("{interagir} — abastecer / oficina") : T("Posto: pare e desligue o motor ({ignicao}) para abastecer"));
        atualizarTrabalho(dt);
        atualizarManobra(dt, kmh);
        if (onde0.tipo === "hotel" && !manobra && Math.abs(c.v) < 0.3 && !J.trabalho) mostrarInteracao(T("{interagir} — trampo de manobrista no " + onde0.hotel.nome));
        atualizarGps(dt);
        if (rede) {

          const perto=pertoParaCarona(), passageiros=remotos.filter(r=>r.carona===rede.meuId);
          const btn=$("hAcaoOnline");
          const texto=ape?.carona ? "Descer" : perto ? "Pegar carona · "+perto.nome : ape ? "Entrar" : "Garagem";
          if(btn.textContent!==texto) btn.textContent=texto;
          if(ape?.carona) mostrarInteracao("Carona com "+ape.carona.nome+" · "+K("sair")+" para descer ao parar");
          else if(perto) mostrarInteracao(K("sair")+" · Pegar carona com "+perto.nome+(Ape.pertoDoVeiculo(ape,c)?" · Shift + "+K("sair")+" · seu carro":""));
          else if(passageiros.length) mostrarInteracao("Carona "+passageiros.length+"/3 · "+passageiros.map(p=>p.nome).join(", "));
        }
        // câmera volta para trás do carro
        if (cfg.op.recentrar && agora / 1000 - ultimoMouse > 1.5 && Math.abs(c.v) > 2 && !arrastando && document.pointerLockElement !== palco) { const k = Math.exp(-dt * 1.5); olhar.yaw *= k; olhar.pitch *= k; }
        tSalvar += dt;
        if (tSalvar > 30) { tSalvar = 0; salvarJogo(true); }
        estadoHud = { onde: onde0, limite, kmh };
      }
      const vizinhos=rede?.lista()||[],ouvinte=ape||c;
      let grave=acabamento().som?Math.max(0,1-Math.hypot(c.x-ouvinte.x,c.z-ouvinte.z)/36):0;
      let externo=0,ronco=0;
      for(const v of vizinhos){
        const perto=Math.max(0,1-Math.hypot(v.x-ouvinte.x,v.z-ouvinte.z)/36);
        if(v.custom?.som&&v.fm)externo=Math.max(externo,perto);
        if(v.cortando)ronco=Math.max(ronco,perto);
      }
      const distancia=Math.hypot(c.x-ouvinte.x,c.z-ouvinte.z);
      const local=ape&&!ape.carona?(acabamento().som?grave:Math.max(0,1-distancia/7)):1;
      grave=Math.max(grave,externo);
      const pulso=celular.pulso(grave,local,Math.max(local,externo));
      batidaRua=batidaRua*.75+pulso*grave*.25;
      if(batidaRua>.32&&ativo)cena.sacudir(batidaRua*dt*.85);
      Som.atualizar(c, { chuva,ronco,distancia,escape:acabamento().escape||0,modelo: c.modeloId, tom: Som.VOZES[c.modeloId] ? 1 : Fisica.ficha(c).somGrave ? 0.62 : Fisica.ehMoto(c.modeloId) ? 1.25 : 1, hora: (J.minutos / 60) % 24, ape: !!ape, pausado: !ativo, interna: !ape && cena.CAMERAS[modoCam].id === "interna", buzina: ativo && seg("buzina"), sirene: sireneMaisPerto() });
        const agoraSom=Date.now();if(agoraSom-ultimoTickManifestacao>180){ultimoTickManifestacao=agoraSom;const eventoSom=ativo&&(M.manifestacoes||[]).map(e=>({e,d:Math.hypot(ouvinte.x-e.x,ouvinte.z-e.z)})).filter(v=>v.d<180).sort((a,b)=>a.d-b.d)[0];if(eventoSom){Som.manifestacao(1-eventoSom.d/180,passoSomManifestacao++,eventoSom.e.tipo);}else Som.manifestacao(0,passoSomManifestacao++);}
      const est = estadoHud || { onde: M.ondeEsta(c.x, c.z), limite: null, kmh: 0 };
      const modo = ape ? "pe" + ape.cam : cena.CAMERAS[modoCam].id;
      const remotos = vizinhos;
      // O menu principal cobre toda a tela: não há motivo para atualizar e
      // desenhar o mundo 3D atrás dele. Retoma normalmente ao fechar o menu.
      if ($("telaMenu").classList.contains("escondida")) {
        if(cena.jogador.cargaVisual){
          const t=J.trabalho;
          cena.jogador.cargaVisual(t?.toneladas && t.etapa==="entregar" ? (t.item.includes("cana-de-açúcar")?"cana":"caixas") : null);
        }
        cena.atualizar({ ape, custom:acabamento(),chuva,molhado:pista,pulso,altura:altura(),baixo:baixo(), relogio, meuId:rede?.meuId, corPessoa: J.perfil.aparencia?.camisa||J.perfil.cor,aparenciaPessoa:J.perfil.aparencia||{}, estacionados: estacionadosHotel(), gente: gente.lista, carro: c, dt: ativo ? dt : 0, hora: (J.minutos / 60) % 24, horaTxt: hora(), modo, olhar, olharTras: ativo && seg("olharTras"), pisca, trafego: comPatrulha(), remotos, tempoSemaforo: trafego.estado.tempo, limite: est.limite });
        tGps -= dt;
        if (tGps <= 0 && (cena.cockpit.moto || cena.cockpit.multimidia)) { tGps = 0.25; GPS.desenharTela(cena.cockpit.cvGps, M, c, rota, progresso, { instrucao: destino && progresso ? GPS.instrucao(progresso, destino.nome).curta : "", estrada: est.onde.e ? (est.onde.e.sigla || est.onde.e.nome) : est.onde.cidade ? est.onde.cidade.nome : "", limite: est.limite, eta: etaSeg() }); cena.cockpit.texGps.needsUpdate = true; }
        const desenhar = !pularQuadros || diag.quadros % pularQuadros === 0 || diag.quadros < 3;
        if (desenhar) cena.renderizar(modo, c);
      }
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
    for (const t of comPatrulha()) if (t.giroflex) d = Math.min(d, Math.hypot(t.x - carro.x, t.z - carro.z));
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
      M,portas,get interior(){return interior;}, get busca() { return busca; }, get carro() { return carro; }, get J() { return J; }, get cena() { return cena; }, get trafego() { return trafego; }, get gente() { return gente; }, get rota() { return rota; }, get progresso() { return progresso; }, get destino() { return destino; },
      get rede() { return rede; }, get relogio() { return relogio; }, teclas, trocarVeiculo, abrirGaragem, olhar, diag, acao, iniciarJogo, novaPartida, definirDestino, salvarJogo, chamarGuincho, abrirPosto, abrirTrabalhos, abrirMapa, abrirGps, trocarCamera, ACOES_PAINEL,
      get manobra() { return manobra; }, get ape() { return ape; }, alternarApe, fotografar, abrirHotel, iniciarTurno, encerrarTurno, parados, interagir,
      get modoCam() { return cena.CAMERAS[modoCam].id; }, mostrar, abrirMenu,
      get garagem3d() { return garagem3d; }, get emGaragem() { return emGaragem; }, fecharGaragem, entrarESairGaragem, aplicarCorGaragem,
    };
  }
  window.menuPronto=true;
  document.getElementById("boot").style.display="none";
  abrirMenu().catch(falhaInicial);
})();
