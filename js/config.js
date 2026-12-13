// =====================================================================
//  CONFIG — teclas (todas trocáveis), mouse e opções do jogo, salvas no
//  navegador. Dois perfis prontos: WASD (padrão) e Setas (o antigo).
// =====================================================================
(function (global) {
  "use strict";
  const CHAVE = "brs.config.v1";

  // ctx: "carro" (dirigindo), "pe" (andando) ou "geral" (os dois). Teclas de contextos
  // diferentes podem ser iguais: W acelera no carro e anda para frente a pé.
  // [id, nome, ctx, tecla no perfil WASD, tecla no perfil Setas]
  const LISTA = [
    ["acelerar",  "Acelerar",                          "carro", "KeyW",       "ArrowUp"],
    ["frear",     "Frear",                             "carro", "KeyS",       "ArrowDown"],
    ["esquerda",  "Volante para a esquerda",           "carro", "KeyA",       "ArrowLeft"],
    ["direita",   "Volante para a direita",            "carro", "KeyD",       "ArrowRight"],
    ["embreagem", "Embreagem (segurar)",               "carro", "KeyQ",       "KeyQ"],
    ["subir",     "Subir marcha (com embreagem)",      "carro", "KeyY",       "KeyY"],
    ["reduzir",   "Reduzir marcha (com embreagem)",    "carro", "KeyT",       "KeyT"],
    ["re",        "Marcha à ré (com embreagem)",       "carro", "KeyR",       "KeyR"],
    ["freioMao",  "Freio de mão",                      "carro", "Space",      "Space"],
    ["ignicao",   "Ligar / desligar o motor",          "carro", "ArrowUp",    "KeyI"],
    ["setaEsq",   "Seta para a esquerda",              "carro", "KeyG",       "KeyZ"],
    ["setaDir",   "Seta para a direita",               "carro", "KeyH",       "KeyX"],
    ["alerta",    "Pisca-alerta",                      "carro", "KeyJ",       "KeyB"],
    ["farol",     "Faróis (desligado / baixo)",        "carro", "KeyL",       "KeyL"],
    ["alto",      "Farol alto",                        "carro", "KeyK",       "KeyK"],
    ["buzina",    "Buzina (segurar)",                  "carro", "KeyB",       "KeyH"],
    ["limpador",  "Limpador de para-brisa",            "carro", "KeyP",       "KeyP"],
    ["olharTras", "Olhar para trás (segurar)",         "carro", "KeyC",       "KeyV"],
    ["interagir", "Interagir (posto, entrega, hotel)", "carro", "Enter",      "KeyF"],
    ["peFrente",  "Andar para frente",                 "pe",    "KeyW",       "KeyW"],
    ["peTras",    "Andar para trás",                   "pe",    "KeyS",       "KeyS"],
    ["peEsq",     "Andar para a esquerda",             "pe",    "KeyA",       "KeyA"],
    ["peDir",     "Andar para a direita",              "pe",    "KeyD",       "KeyD"],
    ["correr",    "Correr (segurar)",                  "pe",    "ShiftLeft",  "ShiftLeft"],
    ["pular",     "Pular",                             "pe",    "Space",      "Space"],
    ["sair",      "Entrar / sair do veículo (abre a porta)", "geral", "KeyE", "KeyE"],
    ["camera",    "Trocar câmera / visão",             "geral", "KeyV",       "KeyC"],
    ["mapa",      "Mapa grande",                       "geral", "KeyM",       "KeyM"],
    ["gps",       "Escolher destino no GPS",           "geral", "KeyN",       "KeyG"],
    ["trabalhos", "Trabalhos disponíveis",             "geral", "KeyU",       "KeyJ"],
    ["som",       "Ligar / desligar som",              "geral", "KeyO",       "KeyO"],
    ["pausar",    "Pausar / menu",                     "geral", "Escape",     "Escape"],
  ];
  const ACOES = LISTA.map(([id, nome, ctx, wasd, setas]) => ({ id, nome, ctx, padrao: wasd, perfis: { wasd, setas } }));
  const PERFIS = { wasd: "WASD (W acelera, E entra/sai, V câmera)", setas: "Setas (↑ acelera, E entra/sai, C câmera)" };
  const VERSAO = 3;
  const OPCOES_PADRAO = {
    sensibilidade: 1.0, inverterY: false, recentrar: true,
    automatico: false, assistencia: true, graficos: "medio", volume: 0.7, vozGps: true, nome: "Motorista", cor: "#c0392b",
  };

  function teclasDoPerfil(perfil) {
    const teclas = {};
    ACOES.forEach((a) => (teclas[a.id] = a.perfis[perfil] || a.padrao));
    return teclas;
  }
  function padrao() { return { versao: VERSAO, perfil: "wasd", teclas: teclasDoPerfil("wasd"), op: Object.assign({}, OPCOES_PADRAO) }; }
  function carregar() {
    const cfg = padrao();
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE));
      // configuração antiga (antes dos perfis): as teclas mudam para o perfil novo, as opções ficam
      if (salvo && salvo.teclas && salvo.versao === VERSAO) { Object.assign(cfg.teclas, salvo.teclas); cfg.perfil = salvo.perfil || "wasd"; }
      if (salvo?.versao === 2 && salvo.teclas) {
        cfg.perfil = salvo.perfil || "wasd";
        cfg.teclas = teclasDoPerfil(cfg.perfil);
        if (cfg.perfil === "personalizado") {
          Object.assign(cfg.teclas, salvo.teclas);
          // Desloca apenas comandos que disputam os novos atalhos.
          for (const id of ["embreagem", "subir", "reduzir", "re"]) {
            trocarTecla(cfg, id, ACOES.find(a => a.id === id).padrao);
          }
        }
      }
      if (salvo && salvo.op) Object.assign(cfg.op, salvo.op);
    } catch (e) { /* sem armazenamento: usa o padrão */ }
    return cfg;
  }
  function salvar(cfg) { cfg.versao = VERSAO; try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch (e) { /* ignora */ } }

  // duas ações brigam pela mesma tecla se valem no mesmo momento (mesmo contexto, ou uma é "geral")
  const ctxDe = (id) => ACOES.find((a) => a.id === id).ctx;
  const conflitam = (a, b) => a === b || a === "geral" || b === "geral";
  // Troca a tecla de um comando; se outra ação do mesmo contexto usava essa tecla, as duas trocam de lugar
  function trocarTecla(cfg, acao, codigo) {
    const antiga = cfg.teclas[acao], ctx = ctxDe(acao);
    let trocou = null;
    for (const a of ACOES) if (a.id !== acao && cfg.teclas[a.id] === codigo && conflitam(a.ctx, ctx)) { cfg.teclas[a.id] = antiga; trocou = a.id; }
    cfg.teclas[acao] = codigo;
    return trocou;
  }
  function definirTecla(cfg, acao, codigo) {
    const trocou = trocarTecla(cfg, acao, codigo);
    cfg.perfil = "personalizado";
    salvar(cfg);
    return trocou;
  }
  function usarPerfil(cfg, perfil) { cfg.teclas = teclasDoPerfil(perfil); cfg.perfil = perfil; salvar(cfg); return cfg; }
  function restaurar(cfg) { return usarPerfil(cfg, "wasd"); }
  // ctx: "carro" ou "pe" — devolve a ação dessa tecla que vale agora
  function acaoDaTecla(cfg, codigo, ctx) {
    for (const a of ACOES) if (cfg.teclas[a.id] === codigo && (!ctx || a.ctx === ctx || a.ctx === "geral")) return a.id;
    return null;
  }

  const NOMES = {
    ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", Space: "Espaço", Backspace: "Backspace",
    Escape: "Esc", Enter: "Enter", Tab: "Tab", ShiftLeft: "Shift esq.", ShiftRight: "Shift dir.",
    ControlLeft: "Ctrl esq.", ControlRight: "Ctrl dir.", AltLeft: "Alt", AltRight: "AltGr", CapsLock: "Caps Lock",
  };
  function nomeTecla(codigo) {
    if (!codigo) return "—";
    if (NOMES[codigo]) return NOMES[codigo];
    if (/^Key[A-Z]$/.test(codigo)) return codigo.slice(3);
    if (/^Digit\d$/.test(codigo)) return codigo.slice(5);
    if (/^Numpad/.test(codigo)) return "Num " + codigo.slice(6);
    return codigo;
  }
  const textoComTeclas = (cfg, texto) => texto.replace(/\{(\w+)\}/g, (m, id) => (cfg.teclas[id] ? nomeTecla(cfg.teclas[id]) : m));

  // Câmbio: "facil" (manual com embreagem automática), "manual" (completo) ou "auto"
  const tipoCambio = (op) => (op.automatico ? "auto" : op.assistencia ? "facil" : "manual");
  function definirCambio(op, tipo) { op.automatico = tipo === "auto"; op.assistencia = tipo === "facil"; }

  global.Config = { tipoCambio, definirCambio, ACOES, PERFIS, OPCOES_PADRAO, padrao, carregar, salvar, definirTecla, restaurar, usarPerfil, teclasDoPerfil, conflitam, acaoDaTecla, nomeTecla, textoComTeclas };
})(typeof window !== "undefined" ? window : globalThis);
