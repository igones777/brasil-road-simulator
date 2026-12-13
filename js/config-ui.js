// =====================================================================
//  TELA DE CONFIGURAÇÕES — teclas, mouse, câmbio, gráficos, som, GPS
//  e o nome/cor usados no modo online.
// =====================================================================
(function (global) {
  "use strict";
  let aberta = false;

  function abrir(cfg, aoFechar) {
    if (aberta) return;
    aberta = true;
    const fundo = document.createElement("div");
    fundo.className = "tela";
    fundo.id = "telaConfig";
    fundo.innerHTML = `
      <div class="caixa larga">
        <h1>⚙️ Configurações</h1>
        <p class="sub">Tudo fica salvo automaticamente neste navegador.</p>
        <h2>Direção</h2>
        <div class="cfgLinha"><span>Câmbio</span><select id="cfgCambio"><option value="facil">Manual fácil (a embreagem é automática)</option><option value="manual">Manual completo (você segura a embreagem)</option><option value="auto">Automático</option></select></div>
        <h2>Gráficos</h2>
        <div class="cfgLinha"><span>Qualidade</span><select id="cfgGraf"><option value="baixo">Básico (PC fraco: sem sombras, vista curta)</option><option value="medio">Médio</option><option value="alto">Alto (sombras de tudo e reflexos nos carros)</option><option value="ultra">Ultra (PC forte: sombras nítidas, vista longe, reflexos)</option></select></div>
        <div class="cfgLinha"><span>Tela cheia</span><button class="cfgTecla" id="cfgTela">Alternar</button></div>
        <h2>Som e GPS</h2>
        <div class="cfgLinha"><span>Volume: <b id="cfgVolTxt"></b></span><input type="range" id="cfgVol" min="0" max="1" step="0.05"></div>
        <div class="cfgLinha"><span>Voz do GPS</span><input type="checkbox" id="cfgVoz"></div>
        <h2>Mouse (câmera)</h2>
        <div class="cfgLinha"><span>Sensibilidade: <b id="cfgSensTxt"></b></span><input type="range" id="cfgSens" min="0.2" max="3" step="0.1"></div>
        <div class="cfgLinha"><span>Inverter eixo vertical</span><input type="checkbox" id="cfgInv"></div>
        <div class="cfgLinha"><span>Câmera volta para trás do carro sozinha</span><input type="checkbox" id="cfgRec"></div>
        <h2>Online</h2>
        <div class="cfgLinha"><span>Seu nome</span><input type="text" id="cfgNome" maxlength="16"></div>
        <div class="cfgLinha"><span>Cor do seu carro</span><input type="color" id="cfgCor"></div>
        <h2>Teclas <small>(clique e aperte a nova tecla)</small></h2>
        <div class="cfgLinha"><span>Perfil: <b id="cfgPerfil"></b></span><span><button class="cfgTecla" id="cfgWasd">WASD</button> <button class="cfgTecla" id="cfgSetas">Setas</button></span></div>
        <div id="cfgTeclas"></div>
        <div class="cfgAviso" id="cfgAviso"></div>
        <div class="botoes">
          <button class="botao sec" id="cfgPadrao">Restaurar teclas padrão</button>
          <button class="botao" id="cfgFechar">Salvar e fechar</button>
        </div>
      </div>`;
    document.body.appendChild(fundo);
    const $ = (id) => fundo.querySelector("#" + id);
    let esperando = null;

    function desenhar() {
      $("cfgTeclas").innerHTML = "";
      $("cfgPerfil").textContent = Config.PERFIS[cfg.perfil] || "personalizado";
      let ctxAnt = null;
      for (const a of Config.ACOES) {
        if (a.ctx !== ctxAnt) {
          ctxAnt = a.ctx;
          const h = document.createElement("h3");
          h.className = "cfgGrupo";
          h.textContent = { carro: "🚗 Dirigindo", pe: "🚶 A pé", geral: "🔁 Nos dois" }[a.ctx];
          $("cfgTeclas").appendChild(h);
        }
        const linha = document.createElement("div");
        linha.className = "cfgLinha";
        linha.innerHTML = "<span>" + a.nome + "</span>";
        const b = document.createElement("button");
        b.className = "cfgTecla" + (esperando === a.id ? " esperando" : "");
        b.dataset.acao = a.id;
        b.textContent = esperando === a.id ? "Aperte uma tecla…" : Config.nomeTecla(cfg.teclas[a.id]);
        b.onclick = () => { esperando = a.id; desenhar(); };
        linha.appendChild(b);
        $("cfgTeclas").appendChild(linha);
      }
      const o = cfg.op;
      $("cfgCambio").value = Config.tipoCambio(o);
      $("cfgGraf").value = o.graficos;
      $("cfgVol").value = o.volume; $("cfgVolTxt").textContent = Math.round(o.volume * 100) + "%";
      $("cfgVoz").checked = !!o.vozGps;
      $("cfgSens").value = o.sensibilidade; $("cfgSensTxt").textContent = Number(o.sensibilidade).toFixed(1) + "x";
      $("cfgInv").checked = !!o.inverterY;
      $("cfgRec").checked = !!o.recentrar;
      $("cfgNome").value = o.nome; $("cfgCor").value = o.cor;
    }

    function capturar(e) {
      if (!esperando) {
        if (e.code === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); fechar(); }
        return;
      }
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.code === "Escape") { esperando = null; desenhar(); $("cfgAviso").textContent = "Cancelado."; return; }
      if (e.code === "Tab") { $("cfgAviso").textContent = "Tab abre o celular. Escolha outra tecla."; return; }
      const acao = esperando;
      const trocou = Config.definirTecla(cfg, acao, e.code);
      const nome = Config.ACOES.find((a) => a.id === acao).nome;
      $("cfgAviso").textContent = nome + " agora é " + Config.nomeTecla(e.code) +
        (trocou ? ". (" + Config.ACOES.find((a) => a.id === trocou).nome + " passou para " + Config.nomeTecla(cfg.teclas[trocou]) + ")" : ".");
      esperando = null;
      desenhar();
    }
    const bloquear = (e) => { if (e.target.tagName !== "INPUT") e.stopImmediatePropagation(); };
    window.addEventListener("keydown", capturar, true);
    window.addEventListener("keyup", bloquear, true);

    const s = () => Config.salvar(cfg);
    $("cfgCambio").onchange = () => { Config.definirCambio(cfg.op, $("cfgCambio").value); s(); };
    $("cfgGraf").onchange = () => { cfg.op.graficos = $("cfgGraf").value; s(); };
    $("cfgVol").oninput = () => { cfg.op.volume = Number($("cfgVol").value); s(); desenhar(); };
    $("cfgVoz").onchange = () => { cfg.op.vozGps = $("cfgVoz").checked; s(); };
    $("cfgSens").oninput = () => { cfg.op.sensibilidade = Number($("cfgSens").value); s(); desenhar(); };
    $("cfgInv").onchange = () => { cfg.op.inverterY = $("cfgInv").checked; s(); };
    $("cfgRec").onchange = () => { cfg.op.recentrar = $("cfgRec").checked; s(); };
    $("cfgNome").oninput = () => { cfg.op.nome = $("cfgNome").value.trim() || "Motorista"; s(); };
    $("cfgCor").oninput = () => { cfg.op.cor = $("cfgCor").value; s(); };
    $("cfgTela").onclick = () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => { $("cfgAviso").textContent = "O navegador não deixou entrar em tela cheia aqui."; });
      } catch (e) { $("cfgAviso").textContent = "Tela cheia não disponível."; }
    };
    $("cfgWasd").onclick = () => { Config.usarPerfil(cfg, "wasd"); esperando = null; desenhar(); $("cfgAviso").textContent = "Perfil WASD: W/A/S/D dirigem e andam, E entra e sai, V troca a câmera, ↑ liga o motor."; };
    $("cfgSetas").onclick = () => { Config.usarPerfil(cfg, "setas"); esperando = null; desenhar(); $("cfgAviso").textContent = "Perfil Setas: as setas dirigem, T entra e sai, C troca a câmera, I liga o motor."; };
    $("cfgPadrao").onclick = () => { Config.restaurar(cfg); esperando = null; desenhar(); $("cfgAviso").textContent = "Teclas padrão restauradas."; };
    $("cfgFechar").onclick = fechar;

    function fechar() {
      window.removeEventListener("keydown", capturar, true);
      window.removeEventListener("keyup", bloquear, true);
      Config.salvar(cfg);
      fundo.remove();
      aberta = false;
      if (aoFechar) aoFechar(cfg);
    }
    desenhar();
  }

  global.ConfigUI = { abrir, aberta: () => aberta };
})(window);
