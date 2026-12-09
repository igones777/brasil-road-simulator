// =====================================================================
//  CONFIG — teclas (todas trocáveis), mouse e opções do jogo, salvas no
//  navegador. As teclas do câmbio seguem o Estaciona Aí:
//  Q embreagem · E sobe marcha · W reduz · R ré.
// =====================================================================
(function (global) {
  "use strict";
  const CHAVE = "brs.config.v1";

  const ACOES = [
    { id: "acelerar",   nome: "Acelerar",                        padrao: "ArrowUp" },
    { id: "frear",      nome: "Frear",                           padrao: "ArrowDown" },
    { id: "esquerda",   nome: "Volante para a esquerda",         padrao: "ArrowLeft" },
    { id: "direita",    nome: "Volante para a direita",          padrao: "ArrowRight" },
    { id: "embreagem",  nome: "Embreagem (segurar)",             padrao: "KeyQ" },
    { id: "subir",      nome: "Subir marcha (com embreagem)",    padrao: "KeyE" },
    { id: "reduzir",    nome: "Reduzir marcha (com embreagem)",  padrao: "KeyW" },
    { id: "re",         nome: "Marcha à ré (com embreagem)",     padrao: "KeyR" },
    { id: "freioMao",   nome: "Freio de mão",                    padrao: "Space" },
    { id: "ignicao",    nome: "Ligar / desligar o motor",        padrao: "KeyI" },
    { id: "setaEsq",    nome: "Seta para a esquerda",            padrao: "KeyZ" },
    { id: "setaDir",    nome: "Seta para a direita",             padrao: "KeyX" },
    { id: "alerta",     nome: "Pisca-alerta",                    padrao: "KeyB" },
    { id: "farol",      nome: "Faróis (desligado / baixo)",      padrao: "KeyL" },
    { id: "alto",       nome: "Farol alto",                      padrao: "KeyK" },
    { id: "buzina",     nome: "Buzina (segurar)",                padrao: "KeyH" },
    { id: "limpador",   nome: "Limpador de para-brisa",          padrao: "KeyP" },
    { id: "camera",     nome: "Trocar câmera",                   padrao: "KeyC" },
    { id: "olharTras",  nome: "Olhar para trás (segurar)",       padrao: "KeyV" },
    { id: "mapa",       nome: "Mapa grande",                     padrao: "KeyM" },
    { id: "gps",        nome: "Escolher destino no GPS",         padrao: "KeyG" },
    { id: "interagir",  nome: "Interagir (posto, entrega)",      padrao: "KeyF" },
    { id: "trabalhos",  nome: "Trabalhos disponíveis",           padrao: "KeyJ" },
    { id: "som",        nome: "Ligar / desligar som",            padrao: "KeyO" },
    { id: "pausar",     nome: "Pausar / menu",                   padrao: "Escape" },
  ];
  const OPCOES_PADRAO = {
    sensibilidade: 1.0, inverterY: false, recentrar: true,
    automatico: false, assistencia: true, graficos: "medio", volume: 0.7, vozGps: true, nome: "Motorista", cor: "#c0392b",
  };

  function padrao() {
    const teclas = {};
    ACOES.forEach((a) => (teclas[a.id] = a.padrao));
    return { teclas, op: Object.assign({}, OPCOES_PADRAO) };
  }
  function carregar() {
    const cfg = padrao();
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE));
      if (salvo && salvo.teclas) Object.assign(cfg.teclas, salvo.teclas);
      if (salvo && salvo.op) Object.assign(cfg.op, salvo.op);
    } catch (e) { /* sem armazenamento: usa o padrão */ }
    return cfg;
  }
  function salvar(cfg) { try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch (e) { /* ignora */ } }

  // Troca a tecla de um comando; se outra ação usava essa tecla, as duas trocam de lugar
  function definirTecla(cfg, acao, codigo) {
    const antiga = cfg.teclas[acao];
    let trocou = null;
    for (const a of ACOES) if (a.id !== acao && cfg.teclas[a.id] === codigo) { cfg.teclas[a.id] = antiga; trocou = a.id; }
    cfg.teclas[acao] = codigo;
    salvar(cfg);
    return trocou;
  }
  function restaurar(cfg) { const p = padrao(); cfg.teclas = p.teclas; salvar(cfg); return cfg; }
  function acaoDaTecla(cfg, codigo) { for (const a of ACOES) if (cfg.teclas[a.id] === codigo) return a.id; return null; }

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

  global.Config = { tipoCambio, definirCambio, ACOES, OPCOES_PADRAO, padrao, carregar, salvar, definirTecla, restaurar, acaoDaTecla, nomeTecla, textoComTeclas };
})(typeof window !== "undefined" ? window : globalThis);
