// =====================================================================
//  FÍSICA — carro com motor (curva de torque), embreagem, câmbio manual
//  de 5 marchas (ou automático), direção sensível à velocidade, aderência
//  dos pneus (seco/molhado/terra), combustível em litros, temperatura,
//  hodômetro e colisões. Não desenha nada: pode ser testado sozinho.
//
//  Coordenadas (vista de cima): x → leste, z → sul. Ângulo 0 = apontando
//  para +x. A frente do carro aponta para (cos(ang), sin(ang)).
//  A direita do motorista é (-sin(ang), cos(ang)).
// =====================================================================
(function (global) {
  "use strict";
  const PI = Math.PI;

  // Ficha técnica do carro do jogador (velocidades em m/s no giro máximo)
  const CARROS = {
    hatch: {
      nome: "Hatch 1.0 (inspirado no Gol)", modelo: "hatch",
      comp: 4.0, larg: 1.75, entreEixos: 2.47, raioRoda: 0.3, direcaoMax: 0.6,
      marchaLenta: 850, rpmMax: 6200, corte: 6500,
      relacoes: {
        R: { vmax: 30 / 3.6, forca: 3.4 },
        1: { vmax: 40 / 3.6, forca: 4.2 },
        2: { vmax: 72 / 3.6, forca: 3.0 },
        3: { vmax: 108 / 3.6, forca: 1.9 },
        4: { vmax: 145 / 3.6, forca: 1.45 },
        5: { vmax: 178 / 3.6, forca: 1.15 },
      },
      marchas: 5, tanque: 50,
    },
    // ---- esportivos (genéricos: nenhuma marca) ----
    // grip: multiplica a aderência dos pneus · arrasto: multiplica a resistência do ar · terra: penalidade fora do asfalto
    cupe: {
      nome: "Cupê GT 2.0 Turbo", modelo: "cupe", tipo: "esportivo", desc: "Cupê esportivo leve e equilibrado. 0–100 em ~6 s, máxima de ~250 km/h.",
      comp: 4.4, larg: 1.85, entreEixos: 2.6, raioRoda: 0.33, direcaoMax: 0.56,
      marchaLenta: 900, rpmMax: 6800, corte: 7200, grip: 1.18, arrasto: 0.8, terra: 1.3,
      relacoes: {
        R: { vmax: 35 / 3.6, forca: 5 },
        1: { vmax: 62 / 3.6, forca: 7.4 },
        2: { vmax: 102 / 3.6, forca: 5.6 },
        3: { vmax: 145 / 3.6, forca: 4.1 },
        4: { vmax: 188 / 3.6, forca: 3.2 },
        5: { vmax: 228 / 3.6, forca: 2.7 },
        6: { vmax: 268 / 3.6, forca: 2.5 },
      },
      marchas: 6, tanque: 55, consumo: 1.5,
    },
    muscle: {
      nome: "Muscle V8 5.0", modelo: "muscle", tipo: "esportivo", desc: "Muito torque e ronco grosso. Sai de lado se pisar demais. Máxima de ~255 km/h.",
      comp: 4.8, larg: 1.92, entreEixos: 2.75, raioRoda: 0.34, direcaoMax: 0.54,
      marchaLenta: 750, rpmMax: 6000, corte: 6400, grip: 1.06, arrasto: 0.95, terra: 1.4,
      relacoes: {
        R: { vmax: 35 / 3.6, forca: 5.5 },
        1: { vmax: 70 / 3.6, forca: 9 },
        2: { vmax: 112 / 3.6, forca: 6.4 },
        3: { vmax: 155 / 3.6, forca: 4.6 },
        4: { vmax: 198 / 3.6, forca: 3.6 },
        5: { vmax: 236 / 3.6, forca: 3.1 },
        6: { vmax: 275 / 3.6, forca: 2.95 },
      },
      marchas: 6, tanque: 65, somGrave: true, consumo: 2.1,
    },
    super: {
      nome: "Superesportivo V10", modelo: "super", tipo: "esportivo", desc: "Motor central, baixíssimo e grudado no chão. 0–100 em ~3 s, máxima de ~320 km/h.",
      comp: 4.5, larg: 1.95, entreEixos: 2.65, raioRoda: 0.34, direcaoMax: 0.52,
      marchaLenta: 1000, rpmMax: 8200, corte: 8700, grip: 1.38, arrasto: 0.62, terra: 2.2,
      relacoes: {
        R: { vmax: 35 / 3.6, forca: 6 },
        1: { vmax: 80 / 3.6, forca: 12 },
        2: { vmax: 130 / 3.6, forca: 8.4 },
        3: { vmax: 180 / 3.6, forca: 6.2 },
        4: { vmax: 228 / 3.6, forca: 5 },
        5: { vmax: 280 / 3.6, forca: 4.2 },
        6: { vmax: 326 / 3.6, forca: 3.9 },
      },
      marchas: 6, tanque: 80, consumo: 2.4,
    },
    // ---- carros nacionais e importados (genéricos: nenhuma marca, só a inspiração) ----
    // origem: bandeira na garagem
    besouro: {
      nome: "Besouro 1300 (inspirado no Fusca)", modelo: "besouro", tipo: "carro", origem: "🇧🇷", desc: "O clássico de motor a ar: lento, mas valente na terra. Máxima de ~125 km/h.",
      comp: 4.08, larg: 1.55, entreEixos: 2.4, raioRoda: 0.3, direcaoMax: 0.62,
      marchaLenta: 800, rpmMax: 4600, corte: 5000, grip: 0.9, arrasto: 1.15, terra: 0.75,
      relacoes: {
        R: { vmax: 25 / 3.6, forca: 3.0 },
        1: { vmax: 35 / 3.6, forca: 3.3 },
        2: { vmax: 62 / 3.6, forca: 2.4 },
        3: { vmax: 95 / 3.6, forca: 1.6 },
        4: { vmax: 128 / 3.6, forca: 1.05 },
      },
      marchas: 4, tanque: 40, consumo: 1.0,
    },
    quadrado: {
      nome: "Quadradinho 1.0 (inspirado no Uno)", modelo: "quadrado", tipo: "carro", origem: "🇧🇷", desc: "Pequeno, quadrado e econômico: o rei das ruas. Máxima de ~150 km/h.",
      comp: 3.69, larg: 1.55, entreEixos: 2.36, raioRoda: 0.28, direcaoMax: 0.64,
      marchaLenta: 850, rpmMax: 6000, corte: 6300, grip: 0.95, terra: 0.9,
      relacoes: {
        R: { vmax: 28 / 3.6, forca: 3.2 },
        1: { vmax: 38 / 3.6, forca: 4.0 },
        2: { vmax: 66 / 3.6, forca: 2.9 },
        3: { vmax: 98 / 3.6, forca: 1.9 },
        4: { vmax: 128 / 3.6, forca: 1.35 },
        5: { vmax: 152 / 3.6, forca: 1.15 },
      },
      marchas: 5, tanque: 48, consumo: 0.85,
    },
    classico: {
      nome: "Sedã clássico 4.1 6 cil. (inspirado no Opala)", modelo: "classico", tipo: "carro", origem: "🇧🇷", desc: "Seis cilindros, ronco grosso e muito torque. A traseira escapa fácil. Máxima de ~180 km/h.",
      comp: 4.8, larg: 1.76, entreEixos: 2.67, raioRoda: 0.33, direcaoMax: 0.56,
      marchaLenta: 700, rpmMax: 4800, corte: 5200, grip: 0.92, arrasto: 1.05, terra: 1.2,
      relacoes: {
        R: { vmax: 30 / 3.6, forca: 4.0 },
        1: { vmax: 55 / 3.6, forca: 5.2 },
        2: { vmax: 95 / 3.6, forca: 3.8 },
        3: { vmax: 140 / 3.6, forca: 2.6 },
        4: { vmax: 185 / 3.6, forca: 1.8 },
      },
      marchas: 4, tanque: 65, somGrave: true, consumo: 1.7,
    },
    perua: {
      nome: "Perua de carga (inspirada na Kombi)", modelo: "kombi", tipo: "carro", origem: "🇧🇷", desc: "Alta, lenta e cheia de espaço. Sofre com o vento na estrada. Máxima de ~115 km/h.",
      comp: 4.3, larg: 1.72, entreEixos: 2.4, raioRoda: 0.33, direcaoMax: 0.6,
      marchaLenta: 800, rpmMax: 4400, corte: 4800, grip: 0.85, arrasto: 1.6, terra: 0.9,
      relacoes: {
        R: { vmax: 22 / 3.6, forca: 2.8 },
        1: { vmax: 30 / 3.6, forca: 3.0 },
        2: { vmax: 55 / 3.6, forca: 2.2 },
        3: { vmax: 85 / 3.6, forca: 1.5 },
        4: { vmax: 118 / 3.6, forca: 1.0 },
      },
      marchas: 4, tanque: 45, consumo: 1.3,
    },
    sedajp: {
      nome: "Sedã japonês 2.0 (inspirado no Corolla)", modelo: "sedan", tipo: "carro", origem: "🇯🇵", desc: "Confortável, silencioso e confiável. Bom para corrida de app. Máxima de ~195 km/h.",
      comp: 4.63, larg: 1.78, entreEixos: 2.7, raioRoda: 0.32, direcaoMax: 0.57,
      marchaLenta: 750, rpmMax: 6400, corte: 6800, grip: 1.02, arrasto: 0.75, terra: 1.1,
      relacoes: {
        R: { vmax: 30 / 3.6, forca: 3.4 },
        1: { vmax: 50 / 3.6, forca: 4.6 },
        2: { vmax: 85 / 3.6, forca: 3.4 },
        3: { vmax: 120 / 3.6, forca: 2.5 },
        4: { vmax: 155 / 3.6, forca: 1.9 },
        5: { vmax: 180 / 3.6, forca: 1.6 },
        6: { vmax: 198 / 3.6, forca: 1.45 },
      },
      marchas: 6, tanque: 50, consumo: 1.05,
    },
    turbojp: {
      nome: "Esportivo japonês turbo (inspirado no Supra/Skyline)", modelo: "turbojp", tipo: "esportivo", origem: "🇯🇵", desc: "Seis em linha turbo e aerofólio grande: lenda das ruas. Máxima de ~265 km/h.",
      comp: 4.6, larg: 1.8, entreEixos: 2.65, raioRoda: 0.33, direcaoMax: 0.55,
      marchaLenta: 900, rpmMax: 7200, corte: 7600, grip: 1.2, arrasto: 0.75, terra: 1.4,
      relacoes: {
        R: { vmax: 35 / 3.6, forca: 5.0 },
        1: { vmax: 65 / 3.6, forca: 8.0 },
        2: { vmax: 108 / 3.6, forca: 6.0 },
        3: { vmax: 152 / 3.6, forca: 4.4 },
        4: { vmax: 196 / 3.6, forca: 3.4 },
        5: { vmax: 236 / 3.6, forca: 2.9 },
        6: { vmax: 268 / 3.6, forca: 2.6 },
      },
      marchas: 6, tanque: 65, consumo: 1.8,
    },
    hothatch: {
      nome: "Hot hatch alemão 2.0 turbo (inspirado no Golf GTI)", modelo: "hothatch", tipo: "esportivo", origem: "🇩🇪", desc: "Hatch de família com alma de esportivo: ágil e rápido. Máxima de ~245 km/h.",
      comp: 4.25, larg: 1.8, entreEixos: 2.62, raioRoda: 0.32, direcaoMax: 0.57,
      marchaLenta: 850, rpmMax: 6600, corte: 7000, grip: 1.15, arrasto: 0.85, terra: 1.1,
      relacoes: {
        R: { vmax: 33 / 3.6, forca: 4.6 },
        1: { vmax: 58 / 3.6, forca: 6.6 },
        2: { vmax: 98 / 3.6, forca: 5.0 },
        3: { vmax: 138 / 3.6, forca: 3.7 },
        4: { vmax: 178 / 3.6, forca: 2.9 },
        5: { vmax: 215 / 3.6, forca: 2.5 },
        6: { vmax: 248 / 3.6, forca: 2.3 },
      },
      marchas: 6, tanque: 50, consumo: 1.4,
    },
    picapeus: {
      nome: "Picape americana V8 (inspirada na F-150)", modelo: "picape", tipo: "carro", origem: "🇺🇸", desc: "Enorme, pesada e forte: anda bem na terra. Gasta muito. Máxima de ~190 km/h.",
      comp: 5.3, larg: 1.95, entreEixos: 3.1, raioRoda: 0.38, direcaoMax: 0.5,
      marchaLenta: 700, rpmMax: 5600, corte: 6000, grip: 0.95, arrasto: 1.1, terra: 0.5,
      relacoes: {
        R: { vmax: 30 / 3.6, forca: 4.5 },
        1: { vmax: 45 / 3.6, forca: 6.0 },
        2: { vmax: 80 / 3.6, forca: 4.5 },
        3: { vmax: 115 / 3.6, forca: 3.2 },
        4: { vmax: 150 / 3.6, forca: 2.4 },
        5: { vmax: 175 / 3.6, forca: 1.8 },
        6: { vmax: 195 / 3.6, forca: 1.75 },
      },
      marchas: 6, tanque: 98, somGrave: true, consumo: 2.2,
    },
    mini: {
      nome: "Mini italiano 1.4 (inspirado no Fiat 500)", modelo: "mini", tipo: "carro", origem: "🇮🇹", desc: "Pequenininho e charmoso: estaciona em qualquer vaga. Máxima de ~160 km/h.",
      comp: 3.55, larg: 1.63, entreEixos: 2.3, raioRoda: 0.29, direcaoMax: 0.66,
      marchaLenta: 850, rpmMax: 6200, corte: 6500, grip: 1.0, terra: 1.0,
      relacoes: {
        R: { vmax: 28 / 3.6, forca: 3.4 },
        1: { vmax: 40 / 3.6, forca: 4.3 },
        2: { vmax: 70 / 3.6, forca: 3.1 },
        3: { vmax: 103 / 3.6, forca: 2.1 },
        4: { vmax: 135 / 3.6, forca: 1.55 },
        5: { vmax: 160 / 3.6, forca: 1.2 },
      },
      marchas: 5, tanque: 35, consumo: 0.8,
    },
    // ---- motos (mantidas na garagem) ----
    moto: {
      nome: "Street 160", marca: "Moto", modeloNome: "Street 160", modelo: "moto", tipo: "moto", grupo: "motos", naGaragem: true,
      corPadrao: "#c0392b", peso: 122, potencia: "14,7 cv",
      desc: "A moto do dia a dia: econômica, leve e ágil no trânsito. Máxima de ~120 km/h.",
      comp: 2.0, larg: 0.8, entreEixos: 1.33, raioRoda: 0.3, direcaoMax: 0.72,
      marchaLenta: 1300, rpmMax: 8500, corte: 9000, grip: 0.95, arrasto: 0.75, terra: 1.2,
      relacoes: {
        R: { vmax: 6 / 3.6, forca: 1.2 },
        1: { vmax: 42 / 3.6, forca: 4.6 },
        2: { vmax: 66 / 3.6, forca: 3.3 },
        3: { vmax: 88 / 3.6, forca: 2.5 },
        4: { vmax: 108 / 3.6, forca: 2 },
        5: { vmax: 122 / 3.6, forca: 1.7 },
      },
      marchas: 5, tanque: 14, consumo: 0.35,
    },
    trail: {
      nome: "Trail 300", marca: "Moto", modeloNome: "Trail 300", modelo: "trail", tipo: "moto", grupo: "motos", naGaragem: true,
      corPadrao: "#d35400", peso: 148, potencia: "25,4 cv",
      desc: "Alta, de suspensão longa: anda bem na terra e no asfalto. Máxima de ~150 km/h.",
      comp: 2.15, larg: 0.85, entreEixos: 1.45, raioRoda: 0.34, direcaoMax: 0.72,
      marchaLenta: 1300, rpmMax: 9500, corte: 10000, grip: 0.95, arrasto: 0.85, terra: 0.35,
      relacoes: {
        R: { vmax: 6 / 3.6, forca: 1.2 },
        1: { vmax: 48 / 3.6, forca: 5.6 },
        2: { vmax: 74 / 3.6, forca: 4.2 },
        3: { vmax: 98 / 3.6, forca: 3.2 },
        4: { vmax: 120 / 3.6, forca: 2.6 },
        5: { vmax: 140 / 3.6, forca: 2.2 },
        6: { vmax: 153 / 3.6, forca: 2 },
      },
      marchas: 6, tanque: 13, consumo: 0.45,
    },
    esportiva: {
      nome: "Esportiva 1000", marca: "Moto", modeloNome: "Esportiva 1000", modelo: "esportiva", tipo: "moto", grupo: "motos", naGaragem: true,
      corPadrao: "#1f618d", peso: 198, potencia: "190 cv",
      desc: "Superbike de 1000 cc com carenagem. 0–100 em ~3 s e máxima de ~290 km/h. Cuidado!",
      comp: 2.05, larg: 0.75, entreEixos: 1.42, raioRoda: 0.31, direcaoMax: 0.6,
      marchaLenta: 1400, rpmMax: 12500, corte: 13200, grip: 1.12, arrasto: 0.55, terra: 1.8,
      relacoes: {
        R: { vmax: 6 / 3.6, forca: 1.2 },
        1: { vmax: 115 / 3.6, forca: 11 },
        2: { vmax: 155 / 3.6, forca: 8.2 },
        3: { vmax: 190 / 3.6, forca: 6.4 },
        4: { vmax: 225 / 3.6, forca: 5.2 },
        5: { vmax: 262 / 3.6, forca: 4.3 },
        6: { vmax: 294 / 3.6, forca: 3.7 },
      },
      marchas: 6, tanque: 17, consumo: 0.6,
    },
  };
  // Massa e potência de referência dos modelos legados (usados também em colisões e telemetria).
  // Os valores de desempenho do motor continuam definidos pelas relações de cada modelo.
  const FICHA_BASE = {
    hatch: [980, "70 cv"], cupe: [1450, "220 cv"], muscle: [1650, "350 cv"], super: [1500, "600 cv"],
    besouro: [780, "46 cv"], quadrado: [850, "60 cv"], classico: [1340, "121 cv"], perua: [1250, "50 cv"],
    sedajp: [1350, "150 cv"], turbojp: [1550, "330 cv"], hothatch: [1450, "245 cv"],
    picapeus: [2200, "360 cv"], mini: [1050, "100 cv"]
  };
  for (const [id, ficha] of Object.entries(FICHA_BASE)) {
    CARROS[id].peso = CARROS[id].peso || ficha[0];
    CARROS[id].potencia = CARROS[id].potencia || ficha[1];
  }
  // Carros antigos da Etapa 1 ficam só para trânsito, manobrista, saves antigos e testes
  for (const [id, f] of Object.entries(CARROS)) if (f.naGaragem === undefined) f.naGaragem = false;

  // Helper para montar as marchas (escalonamento realista de 4 ou 5 marchas)
  function montarRelacoes(vmaxKmh, forca1, marchas, vmaxRe) {
    const f = marchas === 4 ? [0.28, 0.50, 0.75, 1.0] : [0.23, 0.42, 0.63, 0.83, 1.0];
    const k = marchas === 4 ? [1.0, 0.70, 0.48, 0.33] : [1.0, 0.72, 0.50, 0.37, 0.28];
    const rel = { R: { vmax: (vmaxRe || 28) / 3.6, forca: +(forca1 * 0.88).toFixed(2) } };
    for (let i = 0; i < marchas; i++) rel[i + 1] = { vmax: (vmaxKmh * f[i]) / 3.6, forca: +(forca1 * k[i]).toFixed(2) };
    return rel;
  }

  // ---- Catálogo: 20 Clássicos Brasileiros ----
  const CLASSICOS_BR = [
    { id: "fusca_1975", marca: "Volkswagen", modeloNome: "Fusca 1300", ano: 1975, tipo: "carro", corPadrao: "#dfd6b8", peso: 780, potencia: "46 cv",
      comp: 4.07, larg: 1.54, entreEixos: 2.40, raioRoda: 0.30, direcaoMax: 0.62, marchaLenta: 800, rpmMax: 4600, corte: 5000,
      grip: 0.90, arrasto: 1.15, terra: 0.75, tracao: "traseira", freio: 0.80, suspensao: 1.4, tanque: 40, consumo: 0.95,
      marchas: 4, vmax: 126, forca1: 3.3, desc: "Boxer 1300 refrigerado a ar. Lento no asfalto, mas valente na estrada de terra." },
    { id: "gol_gti_1993", marca: "Volkswagen", modeloNome: "Gol GTI Quadrado", ano: 1993, tipo: "esportivo", corPadrao: "#1b4f9c", peso: 980, potencia: "120 cv",
      comp: 3.85, larg: 1.62, entreEixos: 2.36, raioRoda: 0.30, direcaoMax: 0.60, marchaLenta: 900, rpmMax: 6500, corte: 6900,
      grip: 1.12, arrasto: 0.92, terra: 1.1, tracao: "dianteira", freio: 1.08, suspensao: 0.78, tanque: 47, consumo: 1.25,
      marchas: 5, vmax: 196, forca1: 5.6, desc: "O primeiro nacional com injeção eletrônica. Motor AP 2.0 esperto e bancos Recaro." },
    { id: "parati_gls_1994", marca: "Volkswagen", modeloNome: "Parati GLS", ano: 1994, tipo: "carro", corPadrao: "#7a2026", peso: 1020, potencia: "99 cv",
      comp: 4.08, larg: 1.62, entreEixos: 2.36, raioRoda: 0.30, direcaoMax: 0.60, marchaLenta: 850, rpmMax: 6000, corte: 6400,
      grip: 0.98, arrasto: 0.98, terra: 0.95, tracao: "dianteira", freio: 0.95, suspensao: 1.05, tanque: 47, consumo: 1.1,
      marchas: 5, vmax: 176, forca1: 4.6, desc: "Perua clássica de motor AP 1.8: espaçosa, firme e ótima de estrada." },
    { id: "saveiro_summer_1997", marca: "Volkswagen", modeloNome: "Saveiro Summer", ano: 1997, tipo: "carro", corPadrao: "#e6b800", peso: 990, potencia: "99 cv",
      comp: 4.17, larg: 1.63, entreEixos: 2.47, raioRoda: 0.31, direcaoMax: 0.60, marchaLenta: 850, rpmMax: 6000, corte: 6400,
      grip: 0.97, arrasto: 1.05, terra: 0.70, tracao: "dianteira", freio: 0.94, suspensao: 1.10, tanque: 53, consumo: 1.15,
      marchas: 5, vmax: 172, forca1: 4.7, desc: "Picape leve da família quadrada: leve atrás e valente em estradas de terra." },
    { id: "santana_gls_1991", marca: "Volkswagen", modeloNome: "Santana GLS", ano: 1991, tipo: "carro", corPadrao: "#4a535c", peso: 1110, potencia: "112 cv",
      comp: 4.54, larg: 1.70, entreEixos: 2.55, raioRoda: 0.31, direcaoMax: 0.57, marchaLenta: 820, rpmMax: 6100, corte: 6500,
      grip: 1.02, arrasto: 0.88, terra: 1.05, tracao: "dianteira", freio: 1.0, suspensao: 0.95, tanque: 72, consumo: 1.2,
      marchas: 5, vmax: 186, forca1: 4.9, desc: "Sedã executivo dos anos 90 com motor AP 2.0 de ótimo torque em estrada." },
    { id: "brasilia_1978", marca: "Volkswagen", modeloNome: "Brasília", ano: 1978, tipo: "carro", corPadrao: "#d67b27", peso: 890, potencia: "60 cv",
      comp: 4.01, larg: 1.61, entreEixos: 2.40, raioRoda: 0.30, direcaoMax: 0.62, marchaLenta: 800, rpmMax: 4800, corte: 5200,
      grip: 0.91, arrasto: 1.10, terra: 0.82, tracao: "traseira", freio: 0.84, suspensao: 1.32, tanque: 46, consumo: 1.0,
      marchas: 4, vmax: 138, forca1: 3.7, desc: "Linhas retas, vidros amplos e motor boxer 1600 traseiro refrigerado a ar." },
    { id: "kombi_1975", marca: "Volkswagen", modeloNome: "Kombi", ano: 1975, tipo: "carro", corPadrao: "#f2efe4", peso: 1250, potencia: "50 cv",
      comp: 4.42, larg: 1.72, entreEixos: 2.40, raioRoda: 0.33, direcaoMax: 0.60, marchaLenta: 800, rpmMax: 4400, corte: 4800,
      grip: 0.85, arrasto: 1.60, terra: 0.90, tracao: "traseira", freio: 0.75, suspensao: 1.6, tanque: 45, consumo: 1.3,
      marchas: 4, vmax: 115, forca1: 3.1, desc: "Corujinha clássica de cabine avançada, volante quase horizontal e muita história." },
    { id: "passat_gts_1988", marca: "Volkswagen", modeloNome: "Passat GTS Pointer", ano: 1988, tipo: "esportivo", corPadrao: "#b82323", peso: 1010, potencia: "99 cv",
      comp: 4.29, larg: 1.62, entreEixos: 2.47, raioRoda: 0.30, direcaoMax: 0.58, marchaLenta: 850, rpmMax: 6200, corte: 6600,
      grip: 1.08, arrasto: 0.86, terra: 1.1, tracao: "dianteira", freio: 1.04, suspensao: 0.82, tanque: 60, consumo: 1.2,
      marchas: 5, vmax: 182, forca1: 5.0, desc: "Fastback esportivo dos anos 80 com faróis auxiliares e câmbio curto." },
    { id: "opala_diplomata_1992", marca: "Chevrolet", modeloNome: "Opala Diplomata", ano: 1992, tipo: "carro", corPadrao: "#242930", peso: 1340, potencia: "121 cv",
      comp: 4.78, larg: 1.76, entreEixos: 2.67, raioRoda: 0.33, direcaoMax: 0.56, marchaLenta: 700, rpmMax: 4800, corte: 5200,
      grip: 0.93, arrasto: 1.04, terra: 1.2, tracao: "traseira", freio: 0.86, suspensao: 1.25, tanque: 84, consumo: 1.75, somGrave: true,
      marchas: 5, vmax: 186, forca1: 5.4, desc: "6 cilindros em linha 4.1 com ronco grave, luxo de época e traseira solta." },
    { id: "chevette_sl_1988", marca: "Chevrolet", modeloNome: "Chevette SL", ano: 1988, tipo: "carro", corPadrao: "#8ea0ad", peso: 880, potencia: "72 cv",
      comp: 4.16, larg: 1.57, entreEixos: 2.40, raioRoda: 0.29, direcaoMax: 0.62, marchaLenta: 850, rpmMax: 5800, corte: 6200,
      grip: 0.94, arrasto: 0.98, terra: 0.95, tracao: "traseira", freio: 0.90, suspensao: 1.12, tanque: 45, consumo: 0.95,
      marchas: 5, vmax: 156, forca1: 4.0, desc: "Leve, ágil e com tração traseira divertida nas curvas e saídas." },
    { id: "monza_classic_1990", marca: "Chevrolet", modeloNome: "Monza Classic SE", ano: 1990, tipo: "carro", corPadrao: "#2b4257", peso: 1120, potencia: "110 cv",
      comp: 4.49, larg: 1.67, entreEixos: 2.57, raioRoda: 0.31, direcaoMax: 0.57, marchaLenta: 800, rpmMax: 6000, corte: 6400,
      grip: 1.02, arrasto: 0.88, terra: 1.05, tracao: "dianteira", freio: 1.0, suspensao: 0.96, tanque: 57, consumo: 1.2,
      marchas: 5, vmax: 184, forca1: 4.9, desc: "Sedã clássico confortável, macio e estável em rodovias duplicadas." },
    { id: "kadett_gsi_1993", marca: "Chevrolet", modeloNome: "Kadett GSi", ano: 1993, tipo: "esportivo", corPadrao: "#c82829", peso: 1020, potencia: "121 cv",
      comp: 4.00, larg: 1.66, entreEixos: 2.52, raioRoda: 0.31, direcaoMax: 0.58, marchaLenta: 880, rpmMax: 6500, corte: 6900,
      grip: 1.14, arrasto: 0.82, terra: 1.15, tracao: "dianteira", freio: 1.10, suspensao: 0.76, tanque: 52, consumo: 1.3,
      marchas: 5, vmax: 198, forca1: 5.8, desc: "Hatch esportivo aerodinâmico, entradas no capô e famoso painel digital." },
    { id: "caravan_comodoro_1988", marca: "Chevrolet", modeloNome: "Caravan Comodoro", ano: 1988, tipo: "carro", corPadrao: "#5c2429", peso: 1380, potencia: "121 cv",
      comp: 4.76, larg: 1.76, entreEixos: 2.67, raioRoda: 0.33, direcaoMax: 0.56, marchaLenta: 700, rpmMax: 4800, corte: 5200,
      grip: 0.91, arrasto: 1.12, terra: 1.1, tracao: "traseira", freio: 0.84, suspensao: 1.30, tanque: 65, consumo: 1.8, somGrave: true,
      marchas: 5, vmax: 180, forca1: 5.2, desc: "A perua clássica 6 cilindros derivada do Opala: pesada, longa e imponente." },
    { id: "uno_turbo_1994", marca: "Fiat", modeloNome: "Uno Turbo", ano: 1994, tipo: "esportivo", corPadrao: "#d62828", peso: 925, potencia: "118 cv",
      comp: 3.69, larg: 1.56, entreEixos: 2.36, raioRoda: 0.29, direcaoMax: 0.63, marchaLenta: 900, rpmMax: 6600, corte: 7000,
      grip: 1.10, arrasto: 0.94, terra: 1.0, tracao: "dianteira", freio: 1.08, suspensao: 0.78, tanque: 50, consumo: 1.35,
      marchas: 5, vmax: 196, forca1: 6.0, desc: "Pequeno foguete de bolso 1.4 turbo: leve, arisco e com assobio da turbina." },
    { id: "tempra_turbo_1995", marca: "Fiat", modeloNome: "Tempra Turbo", ano: 1995, tipo: "esportivo", corPadrao: "#2d343d", peso: 1260, potencia: "165 cv",
      comp: 4.35, larg: 1.70, entreEixos: 2.54, raioRoda: 0.31, direcaoMax: 0.57, marchaLenta: 900, rpmMax: 6700, corte: 7100,
      grip: 1.14, arrasto: 0.80, terra: 1.15, tracao: "dianteira", freio: 1.12, suspensao: 0.78, tanque: 65, consumo: 1.5,
      marchas: 5, vmax: 215, forca1: 6.6, desc: "Sedã 2.0 turbo italiano-brasileiro: dispara forte nas retas da SP-332." },
    { id: "fiat_147_1980", marca: "Fiat", modeloNome: "147", ano: 1980, tipo: "carro", corPadrao: "#d6c89a", peso: 740, potencia: "56 cv",
      comp: 3.63, larg: 1.54, entreEixos: 2.22, raioRoda: 0.28, direcaoMax: 0.65, marchaLenta: 850, rpmMax: 5800, corte: 6200,
      grip: 0.94, arrasto: 1.02, terra: 0.85, tracao: "dianteira", freio: 0.90, suspensao: 1.18, tanque: 38, consumo: 0.8,
      marchas: 4, vmax: 140, forca1: 3.8, desc: "Subcompacto valente e econômico que cabe em qualquer vaga da cidade." },
    { id: "marea_turbo_1999", marca: "Fiat", modeloNome: "Marea Turbo", ano: 1999, tipo: "esportivo", corPadrao: "#263b59", peso: 1310, potencia: "182 cv",
      comp: 4.39, larg: 1.74, entreEixos: 2.54, raioRoda: 0.31, direcaoMax: 0.57, marchaLenta: 880, rpmMax: 6800, corte: 7200,
      grip: 1.16, arrasto: 0.76, terra: 1.2, tracao: "dianteira", freio: 1.15, suspensao: 0.76, tanque: 63, consumo: 1.65,
      marchas: 5, vmax: 228, forca1: 7.1, desc: "5 cilindros 20V turbo com ronco inconfundível e fôlego de sobra." },
    { id: "escort_xr3_1993", marca: "Ford", modeloNome: "Escort XR3", ano: 1993, tipo: "esportivo", corPadrao: "#c4242b", peso: 1030, potencia: "116 cv",
      comp: 4.04, larg: 1.69, entreEixos: 2.52, raioRoda: 0.31, direcaoMax: 0.58, marchaLenta: 880, rpmMax: 6400, corte: 6800,
      grip: 1.13, arrasto: 0.85, terra: 1.1, tracao: "dianteira", freio: 1.08, suspensao: 0.78, tanque: 55, consumo: 1.25,
      marchas: 5, vmax: 193, forca1: 5.5, desc: "Esportivo dos anos 90 com aerofólio traseiro, faróis auxiliares e teto solar." },
    { id: "maverick_gt_1974", marca: "Ford", modeloNome: "Maverick GT V8", ano: 1974, tipo: "esportivo", corPadrao: "#b8251e", peso: 1330, potencia: "197 cv",
      comp: 4.55, larg: 1.79, entreEixos: 2.61, raioRoda: 0.33, direcaoMax: 0.54, marchaLenta: 750, rpmMax: 5800, corte: 6200,
      grip: 1.02, arrasto: 0.96, terra: 1.35, tracao: "traseira", freio: 0.94, suspensao: 0.95, tanque: 61, consumo: 2.1, somGrave: true,
      marchas: 4, vmax: 212, forca1: 7.8, desc: "Muscle brasileiro com motor V8 302, faixas de corrida e duas tomadas no capô." },
    { id: "del_rey_1989", marca: "Ford", modeloNome: "Del Rey Ghia", ano: 1989, tipo: "carro", corPadrao: "#6c4f3d", peso: 1110, potencia: "90 cv",
      comp: 4.50, larg: 1.67, entreEixos: 2.44, raioRoda: 0.31, direcaoMax: 0.58, marchaLenta: 820, rpmMax: 5600, corte: 6000,
      grip: 0.98, arrasto: 0.95, terra: 0.95, tracao: "dianteira", freio: 0.94, suspensao: 1.10, tanque: 57, consumo: 1.15,
      marchas: 5, vmax: 165, forca1: 4.3, desc: "Clássico sedã de luxo nacional: macio, elegante e confortável na rodovia." },
  ];

  for (const c of CLASSICOS_BR) {
    CARROS[c.id] = Object.assign({
      nome: c.marca + " " + c.modeloNome + " (" + c.ano + ")",
      modelo: c.id,
      grupo: "brasileiros",
      origem: "🇧🇷",
      naGaragem: true,
      relacoes: montarRelacoes(c.vmax, c.forca1, c.marchas, 30),
    }, c);
  }
  // Caminhões rígidos. Capacidade em toneladas, peso vazio em kg.
  for(const [id,nome,comp,larg,entreEixos,peso,capacidade,corPadrao,potencia] of [
    ["carga34","Paulista 3/4",6.1,2.15,3.4,3200,3,"#237b9e","160 cv"],
    ["toco","Estradeiro Toco",7.65,2.36,4.6,5200,7,"#ce422b","240 cv"],
    ["gigante","Gigante 540 Baú",16.8,2.58,3.46,14700,30,"#ffcf18","540 cv"],
    ["truck","Canavieiro Truck",9,2.45,5.45,7600,13,"#e8af24","330 cv"]
  ]){
    const relacoes={R:{vmax:16/3.6,forca:2.4}};
    [19,33,51,72,94,115].forEach((v,i)=>relacoes[i+1]={vmax:v/3.6,forca:[3.6,2.95,2.35,1.95,1.65,1.45][i]*(1-capacidade*.012)});
    CARROS[id]={nome,modelo:id,modeloNome:nome,marca:"Rodobras",grupo:"carga",naGaragem:true,tipo:"carga",diesel:true,
      comp,larg,entreEixos,peso,capacidade,corPadrao,potencia,desc:"Diesel · "+capacidade+" t · fretes nos centros de entrega",
      raioRoda:.46,direcaoMax:.63,marchaLenta:700,rpmMax:3300,corte:3600,grip:.96,arrasto:1.15,terra:.8,
      relacoes,marchas:6,tanque:100+capacidade*10,somGrave:true,consumo:2.35,freio:.8,suspensao:.8,tracao:"traseira"};
  }
  // Tração: com tração dianteira o peso vai para trás na arrancada e as rodas da frente patinam
  // antes; a traseira aproveita a transferência de peso; a integral usa as quatro rodas.
  const TRACAO = { besouro: "traseira", classico: "traseira", perua: "traseira", turbojp: "traseira", cupe: "traseira", muscle: "traseira",
    picapeus: "traseira", super: "integral", moto: "traseira", trail: "traseira", esportiva: "traseira" };
  const FATOR_TRACAO = { dianteira: 0.82, traseira: 0.95, integral: 1.12 };
  for (const [id, f] of Object.entries(CARROS)) f.tracao = f.tracao || TRACAO[id] || "dianteira";
  CARROS.hatch.tipo = "carro";
  CARROS.hatch.origem = "🇧🇷";
  // freio: multiplica a força do freio (pesado freia pior, esportivo freia melhor)
  // suspensão: quanto a carroceria mergulha/inclina (mole > 1, firme < 1)
  const AJUSTES = {
    hatch: [1, 1], quadrado: [0.95, 1.1], besouro: [0.8, 1.4], classico: [0.85, 1.3], perua: [0.75, 1.6],
    sedajp: [1, 1], mini: [1, 1], picapeus: [0.82, 1.3],
    cupe: [1.12, 0.7], muscle: [1, 0.9], super: [1.25, 0.5], turbojp: [1.12, 0.7], hothatch: [1.1, 0.75],
    moto: [0.9, 1], trail: [0.9, 1], esportiva: [1.15, 1],
  };
  for (const id in AJUSTES) if (CARROS[id]) [CARROS[id].freio, CARROS[id].suspensao] = AJUSTES[id];
  CARROS.hatch.desc = "O hatch 1.0 de todo dia: econômico e fácil de dirigir. Máxima de ~160 km/h.";
  // Dimensões em metros e desempenho aproximado para a simulação.
  // id, marca, versão, segmento, comprimento, largura, altura, eixos, raio, kg, cv, km/h, cor, tração
  const modernos=[
    ["sahara300","Honda","XRE 300 Sahara","trail",2.19,.82,1.78,1.43,.345,149,25,149,"#ed3924","traseira"],
    ["mt07","Yamaha","MT-07","street",2.08,.78,1.65,1.40,.31,184,73,210,"#224ddd","traseira"],
    ["r1300gs","BMW","R 1300 GS","trail",2.21,1,1.81,1.52,.34,237,145,225,"#ebedf0","traseira"],
    ["ram3500","RAM","3500","picape",6.35,2.03,2.05,4.03,.43,3900,377,170,"#f0f0ed","integral"],
    ["raptor","Ford","Ranger Raptor","picape",5.38,2.03,1.93,3.27,.42,2450,397,180,"#ea561d","integral"],
    ["strada","Fiat","Strada Ultra","picape",4.48,1.73,1.60,2.74,.326,1250,130,180,"#a32a2b","dianteira"],
    ["saveiro_extreme","Volkswagen","Saveiro Extreme","picape",4.49,1.72,1.56,2.75,.32,1150,116,177,"#e3e5e4","dianteira"],
    ["amarokv6","Volkswagen","Amarok V6","picape",5.25,1.95,1.84,3.10,.39,2180,258,205,"#214e77","integral"],
    ["jetta","Volkswagen","Jetta","seda",4.74,1.80,1.46,2.69,.321,1340,150,210,"#abb6bf","dianteira"],
    ["jetta_gli","Volkswagen","Jetta GLI","esporte",4.75,1.80,1.46,2.69,.326,1480,231,249,"#cb1826","dianteira"],
    ["m2","BMW","M2","cupe",4.58,1.89,1.40,2.75,.342,1730,480,250,"#74c1ea","traseira"],
    ["m3","BMW","M3 Competition","esporte",4.79,1.90,1.44,2.86,.349,1780,510,250,"#1c725c","traseira"],
    ["m4","BMW","M4 Competition","cupe",4.79,1.89,1.39,2.86,.346,1750,510,250,"#dbcf2e","traseira"],
    ["m5","BMW","M5","esporte",5.10,1.97,1.51,3.01,.362,2440,727,250,"#28364d","integral"],
    ["golf_gti","Volkswagen","Golf GTI","hatch",4.29,1.79,1.46,2.63,.323,1430,265,250,"#fafafa","dianteira"],
    ["corolla_cross","Toyota","Corolla Cross","suv",4.46,1.83,1.62,2.64,.352,1450,175,195,"#49606e","dianteira"],
    ["civic_g10","Honda","Civic G10","seda",4.64,1.80,1.43,2.70,.32,1320,173,210,"#555e6a","dianteira"],
    ["clio_2004","Renault","Clio 2004 1.6 16V","hatch",3.81,1.64,1.42,2.47,.288,930,100,190,"#103959","dianteira"],
    ["polo_gts","Volkswagen","Polo GTS","hatch",4.08,1.75,1.47,2.56,.312,1210,150,206,"#214899","dianteira"]
  ];
  for(const [id,marca,modeloNome,forma,comp,larg,altura,entreEixos,raioRoda,peso,cv,vmax,corPadrao,tracao] of modernos){
    const moto=["trail","street"].includes(forma),picape=forma==="picape",alto=picape||forma==="suv";
    const sport=id!=="clio_2004"&&["cupe","esporte","hatch"].includes(forma),diesel=id==="ram3500"||id==="amarokv6";
    const grupo=moto?"motos":marca==="BMW"||marca==="Volkswagen"?"alemaes":marca==="RAM"||marca==="Ford"?"americanos":(marca==="Fiat"||marca==="Renault")?"brasileiros":"japoneses";
    const forca=Math.min(13,3.3+cv/peso*(moto?16:31)),corte=moto?9900:diesel?4400:sport?7250:6600;
    const relacoes=montarRelacoes(vmax,forca,5,moto?6:28);
    [.2,.36,.53,.69,.85,1].forEach((v,i)=>relacoes[i+1]={vmax:vmax*v/3.6,forca:forca*[1,.77,.6,.49,.41,.36][i]});
    if(id==="clio_2004"){
      delete relacoes[6];
      // Escalonamento próximo ao câmbio manual do Clio 1.6 16V: 1ª curta e 5ª longa.
      [.24,.43,.64,.84,1].forEach((v,i)=>relacoes[i+1].vmax=v*vmax/3.6);
    }
    CARROS[id]={modelo:id,nome:marca+" "+modeloNome,marca,modeloNome,grupo,forma,altura,comp,larg,entreEixos,raioRoda,peso,corPadrao,tracao,
      tipo:moto?"moto":sport?"esportivo":"carro",potencia:cv+" cv",desc:cv+" cv · "+tracao+" · máxima simulada de "+vmax+" km/h",
      naGaragem:true,relacoes,marchas:id==="clio_2004"?5:6,corte,rpmMax:corte-480,marchaLenta:moto?1300:800,direcaoMax:moto? .72:alto? .59:.56,
      grip:sport?1.17:1,terra:forma==="trail"? .36:alto? .68:1.13,arrasto:alto?1.08:.78,freio:sport?1.16:1,
      suspensao:alto?1.18:sport? .79:1,tanque:moto?17:alto?78:54,consumo:moto? .48:peso/1190,somGrave:cv>240,diesel};
  }
  // RAM 3500 HD: direção mais pesada, suspensão de carga firme e frenagem dimensionada para 3,9 t.
  Object.assign(CARROS.ram3500,{direcaoMax:.48,grip:.96,arrasto:1.12,freio:.84,suspensao:1.12,alturaCG:1.02});
  // Clio 1.6 16V 2004: 100 cv, leve, tração dianteira e suspensão de hatch compacto.
  Object.assign(CARROS.clio_2004,{grip:1.02,arrasto:.82,freio:1.04,suspensao:.96});
  for(const rel of Object.values(CARROS.clio_2004.relacoes)) rel.forca*=.72; // calibra 0–100 para um hatch 1.6 aspirado de época.
  // Completa parâmetros físicos ausentes nos modelos antigos sem sobrescrever calibrações individuais.
  for (const [id, f] of Object.entries(CARROS)) {
    if (!Number.isFinite(f.grip)) f.grip = 1;
    if (!Number.isFinite(f.arrasto)) f.arrasto = 1;
    if (!Number.isFinite(f.terra)) f.terra = 1;
    if (!Number.isFinite(f.freio)) f.freio = 1;
    if (!Number.isFinite(f.suspensao)) f.suspensao = 1;
    if (!Number.isFinite(f.direcaoMax)) f.direcaoMax = f.tipo === "moto" ? 0.72 : 0.56;
  }
  const ehMoto = (id) => !!(CARROS[id] && CARROS[id].tipo === "moto");

  const MOTOR = {
    freio: 7.5,              // desaceleração máxima do pedal de freio (m/s²)
    freioMao: 4.5,
    rolamento: 0.15,         // atrito dos pneus
    arrasto: 0.0004,         // resistência do ar (× v²)
    terra: 1.6,              // resistência extra fora do asfalto
    creepVel: 1.6, creepAcel: 0.9,     // 1ª/ré sem acelerar: o carro anda devagar
    volanteVel: 1.32,        // resposta progressiva da direcao, sem esterco exagerado
    volanteRetorno: 1.25, volanteRetornoPorVel: 0.075,
    giroVolanteMax: 7.5,     // quanto o VOLANTE gira no batente (rad ≈ 430°)
    embreagemSolta: 2.2,     // velocidade com que a embreagem acopla ao soltar (/s)
    embreagemAssist: 3.2,    // com assistência: a embreagem automática acopla mais rápido
    consumoK: 18,            // calibra o consumo (litros)
  };

  const nomeMarcha = (m) => (m === "R" ? "ré" : m === "N" ? "neutro" : m + "ª");

  // ---------------- utilidades ----------------
  function normalizarAng(a) {
    a = a % (2 * PI);
    if (a > PI) a -= 2 * PI;
    if (a < -PI) a += 2 * PI;
    return a;
  }
  function cantos(x, z, ang, comp, larg) {
    const c = Math.cos(ang), s = Math.sin(ang), hc = comp / 2, hl = larg / 2;
    return [[hc, hl], [hc, -hl], [-hc, -hl], [-hc, hl]].map(([a, b]) => ({ x: x + a * c - b * s, z: z + a * s + b * c }));
  }
  function paraLocal(px, pz, o) {
    const c = Math.cos(o.ang || 0), s = Math.sin(o.ang || 0), dx = px - o.x, dz = pz - o.z;
    return { lx: dx * c + dz * s, lz: -dx * s + dz * c };
  }
  function pontoNaCaixa(px, pz, o, margem) {
    const p = paraLocal(px, pz, o);
    margem = margem || 0;
    return Math.abs(p.lx) <= o.comp / 2 + margem && Math.abs(p.lz) <= o.larg / 2 + margem;
  }
  // Teste dos eixos separadores: null ou o menor empurrão {nx,nz,prof} que tira A de B
  function sat(A, B) {
    let menor = Infinity, nx = 0, nz = 0;
    for (const forma of [A, B]) {
      for (let i = 0; i < 2; i++) {
        const p1 = forma[i], p2 = forma[i + 1];
        let ax = -(p2.z - p1.z), az = p2.x - p1.x;
        const len = Math.hypot(ax, az) || 1;
        ax /= len; az /= len;
        let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
        for (const p of A) { const v = p.x * ax + p.z * az; if (v < minA) minA = v; if (v > maxA) maxA = v; }
        for (const p of B) { const v = p.x * ax + p.z * az; if (v < minB) minB = v; if (v > maxB) maxB = v; }
        const sobre = Math.min(maxA, maxB) - Math.max(minA, minB);
        if (sobre <= 0) return null;
        if (sobre < menor) {
          menor = sobre;
          const sinal = (minA + maxA) / 2 >= (minB + maxB) / 2 ? 1 : -1;
          nx = ax * sinal; nz = az * sinal;
        }
      }
    }
    return { nx, nz, prof: menor };
  }

  // Curva de torque: fraco perto da marcha lenta, máximo no meio, cai no fim
  function torque(r) {
    if (r <= 0) return 0.55;
    if (r > 1) return Math.max(0, 1 - (r - 1) * 12) * 0.62;
    return 0.7 + 0.3 * Math.sin(PI * Math.min(1, r * 1.05));
  }

  // ---------------- o carro ----------------
  function criarCarro(ini) {
    const id = CARROS[ini.modelo] ? ini.modelo : "hatch", S = CARROS[id];
    return {
      modeloId: id, dobra:S.articulacao?limitarDobra(ini.dobra):0, giroBau:0, tracaoAtual:ini.tracaoAtual||S.tracao,
      x: ini.x, z: ini.z, ang: ini.ang, v: 0, direcao: 0, grau: 0,
      marcha: ini.marcha || "N",
      freioMao: ini.freioMao !== undefined ? ini.freioMao : true,
      embreagem: false, acoplamento: 1,
      motorLigado: !!ini.motorLigado, partida: 0,
      rpm: 0, acelerador: 0, freando: false, acelerando: false,
      combustivel: ini.combustivel !== undefined ? ini.combustivel : S.tanque * 0.6,   // litros
      contaminado: false,                   // abasteceu diesel num carro flex
      dano: ini.dano || 0, danoMotor: ini.danoMotor || 0, batidas: 0,
      temperatura: ini.temperatura || 25, odometro: ini.odometro || 0, parcial: 0,
      giroRodas: 0, derrapando: false, sobregiro: false, velLateral:0, deriva:0, suspensaoRodas:[0,0,0,0], velocidadeSuspensao:[0,0,0,0],
      automatico: !!ini.automatico, trocaAuto: 0,
      assistencia: !!ini.assistencia,       // embreagem automática no câmbio manual (fácil no teclado)
      luzes: { farol: 0, alto: false, seta: 0, alerta: false, limpador: 0 },
      eventos: [],
    };
  }

  // Origem do modelo preservada para as partidas antigas. A quinta roda
  // fica no centro do tandem do cavalo. Distâncias em metros.
  const articulacao = CARROS.gigante.articulacao = {
    pino: 3.64, eixo: 9.44, frenteBau: 5.02, limite: 75 * PI / 180
  };
  function limitarDobra(a) {
    return Math.max(-articulacao.limite, Math.min(articulacao.limite, Number.isFinite(a) ? a : 0));
  }
  function corpos(c) {
    const S=CARROS[c.modeloId || c.modelo];
    const caixa=(x,z,ang,comp)=>({x,z,ang,comp,larg:S.larg,v:c.v});
    if(!S.articulacao) return [caixa(c.x,c.z,c.ang,S.comp)];
    const {pino,frenteBau}=S.articulacao, fr=S.comp/2;
    const a=c.ang+limitarDobra(c.dobra), fx=Math.cos(c.ang), fz=Math.sin(c.ang);
    const centro=fr-3.1, recuo=pino+(fr-frenteBau)/2;
    return [caixa(c.x+centro*fx,c.z+centro*fz,c.ang,6.2),
      caixa(c.x+pino*fx-recuo*Math.cos(a),c.z+pino*fz-recuo*Math.sin(a),a,fr+frenteBau)];
  }
  const ficha = (c) => CARROS[c.modeloId];
  function alternarTracao(c) {
    const S=ficha(c);
    if(!S || S.tipo==="moto" || S.articulacao) return {ok:false,msg:"Este veículo não permite alterar a tração"};
    const modos=["dianteira","traseira","integral"];
    const atual=c.tracaoAtual||S.tracao;
    const proximo=modos[(modos.indexOf(atual)+1)%modos.length];
    c.tracaoAtual=proximo;
    return {ok:true,msg:"Tração alterada para "+(proximo==="integral"?"4x4":proximo==="traseira"?"4x2 traseira":"4x2 dianteira")};
  }

  // ---------- câmbio (tecla de subir / reduzir / ré) ----------
  // Com assistência, a troca aperta a embreagem sozinha por um instante.
  const precisaEmbreagem = (c) => !c.embreagem && !c.assistencia;
  const pisarEmbreagem = (c) => { if (c.assistencia && !c.embreagem) c.acoplamento = Math.min(c.acoplamento, 0.1); };
  function subirMarcha(c) {
    const S = ficha(c);
    if (c.automatico) {
      if (c.marcha === "N" || c.marcha === "R") {
        if (c.marcha === "R" && Math.abs(c.v) > 0.5) return { ok: false, arranhou: true, msg: "Pare o carro antes de sair da ré" };
        c.marcha = "1"; return { ok: true, msg: "D — Drive", marcha: "D" };
      }
      return { ok: false, msg: "Já está em D" };
    }
    if (precisaEmbreagem(c)) return { ok: false, arranhou: true, msg: "Segure a embreagem para trocar de marcha" };
    let prox;
    if (c.marcha === "N") prox = "1";
    else if (c.marcha === "R") {
      if (Math.abs(c.v) > 0.5) return { ok: false, arranhou: true, msg: "Pare o carro antes de sair da ré" };
      prox = "1";
    } else if (Number(c.marcha) >= S.marchas) return { ok: false, msg: "Já está na " + S.marchas + "ª marcha" };
    else prox = String(Number(c.marcha) + 1);
    pisarEmbreagem(c);
    c.marcha = prox;
    return { ok: true, msg: "Marcha " + nomeMarcha(prox), marcha: prox };
  }

  // Reduzir: permitido mesmo rápido demais — aí o motor passa do corte (sobregiro) e sofre dano
  function reduzirMarcha(c) {
    const S = ficha(c);
    if (c.automatico) {
      if (c.marcha === "N") return { ok: false, msg: "Já está em N" };
      if (c.marcha !== "R" && Math.abs(c.v) > 1) return { ok: false, arranhou: true, msg: "Pare antes de colocar em N" };
      c.marcha = "N"; return { ok: true, msg: "N — neutro", marcha: "N" };
    }
    if (precisaEmbreagem(c)) return { ok: false, arranhou: true, msg: "Segure a embreagem para reduzir a marcha" };
    if (c.marcha === "N") return { ok: false, msg: "Já está em neutro" };
    const prox = c.marcha === "R" || c.marcha === "1" ? "N" : String(Number(c.marcha) - 1);
    pisarEmbreagem(c);
    c.marcha = prox;
    const rel = S.relacoes[prox];
    const aviso = rel && Math.abs(c.v) > rel.vmax * (S.corte / S.rpmMax) ? " — CUIDADO: rápido demais para essa marcha!" : "";
    return { ok: true, msg: "Marcha " + nomeMarcha(prox) + aviso, marcha: prox, perigo: !!aviso };
  }

  function engatarRe(c) {
    if (c.marcha === "R") return { ok: false, msg: "Já está em ré" };
    if (!c.automatico && precisaEmbreagem(c)) return { ok: false, arranhou: true, msg: "Segure a embreagem para engatar a ré" };
    if (Math.abs(c.v) > 0.5) return { ok: false, arranhou: true, msg: "Pare o carro antes de engatar a ré" };
    pisarEmbreagem(c);
    c.marcha = "R";
    return { ok: true, msg: "Ré engatada", marcha: "R" };
  }

  function alternarFreioMao(c) {
    c.freioMao = !c.freioMao;
    return { ok: true, msg: c.freioMao ? "Freio de mão puxado" : "Freio de mão solto" };
  }

  // Ignição: liga só com embreagem apertada ou em neutro (senão o carro dá um tranco e morre)
  function ignicao(c) {
    if (c.motorLigado) { c.motorLigado = false; c.partida = 0; return { ok: true, msg: "Motor desligado" }; }
    if (c.combustivel <= 0) return { ok: false, msg: "Sem combustível! Chame o guincho ou vá até um posto" };
    if (c.contaminado) return { ok: false, msg: "O motor não pega: tanque com diesel! Chame o guincho (G no posto/menu)" };
    if (c.danoMotor >= 100) return { ok: false, msg: "Motor fundido! Chame o guincho" };
    if (!c.automatico && c.marcha !== "N" && precisaEmbreagem(c)) {
      c.v += c.marcha === "R" ? -0.4 : 0.4;   // tranco
      return { ok: false, arranhou: true, msg: "Tranco! Para dar partida engatado, segure a embreagem (ou coloque em N)" };
    }
    if (c.automatico && c.marcha !== "N" && Math.abs(c.v) > 0.3) return { ok: false, msg: "No automático, pare o carro para dar partida" };
    c.partida = 0.7;     // motor de arranque girando
    return { ok: true, msg: "Dando partida…", partida: true };
  }

  // ---------- câmbio automático ----------
  function cambioAutomatico(c, S, acel, dt) {
    c.embreagem = false;
    c.trocaAuto = Math.max(0, c.trocaAuto - dt);
    if (!S.relacoes[c.marcha] || c.marcha === "R" || c.trocaAuto > 0) return;
    const n = Number(c.marcha), rpm = (Math.abs(c.v) / S.relacoes[c.marcha].vmax) * S.rpmMax;
    // pontos de troca proporcionais ao giro do motor (no hatch de 6200 rpm: 5700 / 2900 / 1300)
    const g = S.rpmMax / 6200;
    const sobe = (acel > 0.6 ? 5700 : 2400 + acel * 2400) * g, desce = (acel > 0.6 ? 2900 : 1300) * g;
    if (rpm > sobe && n < S.marchas) { c.marcha = String(n + 1); c.trocaAuto = 0.45; c.acoplamento = 0.35; }
    else if (n > 1 && rpm < desce) {
      const rpmAbaixo = (Math.abs(c.v) / S.relacoes[n - 1].vmax) * S.rpmMax;
      if (rpmAbaixo < 5300 * g) { c.marcha = String(n - 1); c.trocaAuto = 0.45; c.acoplamento = 0.5; }
    }
  }

  // Um passo da física.  ent = {acelerar 0..1, frear 0..1, volante -1..1 (ou esquerda/direita), embreagem}
  // amb = {aderencia (m/s²), terra (bool), consumo (bool)}
  function atualizarCarro(c, ent, dt, amb) {
    amb = amb || {};
    const S = ficha(c), R = S.relacoes;
    const acelPedal = c.motorLigado && c.combustivel > 0 ? Math.max(0, Math.min(1, +ent.acelerar || 0)) : 0;
    const pesoCarga=S.capacidade ? Math.min(1,(amb.toneladas||0)/S.capacidade) : 0;
    const freioPedal = Math.max(0, Math.min(1, +ent.frear || 0));
    c.acelerador = acelPedal;
    c.pedalFreio = freioPedal;

    // --- embreagem ---
    if (c.automatico) cambioAutomatico(c, S, acelPedal, dt);
    else c.embreagem = !!ent.embreagem;
    c.pedalEmbreagem = c.embreagem ? 1 : 0;
    if (c.embreagem) c.acoplamento = Math.max(0, c.acoplamento - 8 * dt);
    else c.acoplamento = Math.min(1, c.acoplamento + (c.automatico ? 3 : c.assistencia ? MOTOR.embreagemAssist : MOTOR.embreagemSolta) * dt);

    // --- partida ---
    if (c.partida > 0) {
      c.partida -= dt;
      c.rpm = 250 + Math.random() * 80;
      if (c.partida <= 0) { c.partida = 0; c.motorLigado = true; c.rpm = S.marchaLenta + 400; c.eventos.push({ tipo: "partida", msg: "Motor ligado" }); }
    }

    // --- volante (sensível à velocidade) ---
    const av = Math.abs(c.v);
    // O auxílio urbano desaparece gradualmente até 72 km/h.
    const urbano = Math.max(0, Math.min(1, (20 - av) / 9));
    const moto = S.tipo === "moto";
    const maxDir = S.direcaoMax * (moto ? 0.76 : 0.91) * (1 + urbano * (moto ? 0.16 : 0.22)) / (1 + Math.pow(av / (moto ? 20 : 23), 2) * 0.52);
    const taxa = MOTOR.volanteVel * (moto ? 0.78 : 0.9) * (1 + 1.1 * urbano) / (1 + av / (moto ? 10 : 14));
    if (moto) {
      // L puxa a frente, soltar deixa a gravidade baixar. O freio interrompe a manobra.
      const pode = c.motorLigado && !c.caido && !c.freioMao && c.v > 1.5 &&
        c.marcha !== "R" && freioPedal < 0.05;
      if (!ent.grau) c.bloqueioGrau = false;
      if (!pode || c.bloqueioGrau) {
        c.grau = c.caido ? 0 : Math.max(0,c.grau - 2.4 * dt);
        c.velGrau = 0;
      } else {
        const alvo = ent.grau ? 0.88 + acelPedal * 0.22 : -1.12;
        c.velGrau = alvo + ((c.velGrau || 0) - alvo) * Math.exp(-7 * dt);
        c.grau = Math.max(0, c.grau + c.velGrau * dt);
        if (!c.grau) c.velGrau = 0;
        if (c.grau > 1.12) {
          c.bloqueioGrau = true;
          c.perdeuGrau = true;
          c.velGrau = 0;
          c.v *= 0.65;
        }
      }
    }
    if (typeof ent.volante === "number" && ent.analogico) {
      const alvo = Math.max(-1, Math.min(1, ent.volante)) * maxDir;
      const d = alvo - c.direcao, passo = taxa * 2.5 * dt;
      c.direcao += Math.abs(d) < passo ? d : Math.sign(d) * passo;
    } else {
      const comando = (ent.direita ? 1 : 0) - (ent.esquerda ? 1 : 0);
      if (comando !== 0) c.direcao += comando * taxa * dt * (comando*c.direcao < 0 ? 1 + urbano : 1);
      else {
        const r = (MOTOR.volanteRetorno + av * MOTOR.volanteRetornoPorVel) * (1 + 1.6 * urbano) * dt;
        c.direcao = Math.abs(c.direcao) <= r ? 0 : c.direcao - Math.sign(c.direcao) * r;
      }
    }
    c.direcao = Math.max(-maxDir, Math.min(maxDir, c.direcao));
    c.limiteDirecao = maxDir; // limite instantâneo para sincronizar o volante da cabine com as rodas

    // --- motor e câmbio ---
    const rel = R[c.marcha];
    const sentido = c.marcha === "R" ? -1 : 1;
    const engatado = !!rel && c.motorLigado && c.acoplamento > 0.05;
    const rpmRodas = rel ? (av / rel.vmax) * S.rpmMax : 0;
    const marchaDeSaida = c.marcha === "1" || c.marcha === "R";
    // embreagem "inteligente": patina sozinha na saída e em giro baixo (o carro não morre)
    const patina = (c.automatico || c.assistencia) && !!rel && rpmRodas < 1500;

    // acelerou engatado com o freio de mão puxado: solta sozinho (como o botão do freio eletrônico)
    if (c.freioMao && rel && c.motorLigado && acelPedal > 0.3 && !c.embreagem) {
      c.freioMao = false;
      c.eventos.push({ tipo: "freioMaoSolto", msg: "Freio de mão solto automaticamente" });
    }

    if (c.motorLigado && !c.automatico && !c.assistencia && engatado && !c.embreagem && c.acoplamento > 0.9) {
      // motor morre: marcha alta quase parado, ou 1ª/ré com o carro segurado no freio
      const morreu = (!marchaDeSaida && rpmRodas < 520) || (marchaDeSaida && av < 0.3 && (freioPedal > 0.3 || c.freioMao) && acelPedal < 0.2);
      if (morreu) {
        c.motorLigado = false;
        c.eventos.push({ tipo: "morreu", msg: "O motor morreu! Segure a embreagem e dê partida de novo (I)" });
      }
    }

    // sobregiro: as rodas forçam o motor acima do corte (redução errada)
    c.sobregiro = c.motorLigado && engatado && c.acoplamento > 0.6 && rpmRodas > S.corte + 150;
    if (c.sobregiro) {
      c.danoMotor = Math.min(100, c.danoMotor + dt * 120 * (rpmRodas / S.corte - 1));
      c.eventos.push({ tipo: "sobregiro", msg: "GIRO EXCESSIVO! O motor está sofrendo — suba a marcha" });
      if (c.danoMotor >= 100) { c.motorLigado = false; c.eventos.push({ tipo: "fundiu", msg: "O motor fundiu! Chame o guincho" }); }
    }

    if (c.partida <= 0) {
      let alvoRpm;
      if (!c.motorLigado) alvoRpm = 0;
      else {
        const livre = S.marchaLenta + acelPedal * (S.corte - S.marchaLenta);
        const preso = Math.max(S.marchaLenta * (c.automatico || c.assistencia ? 1.2 : 1), rpmRodas);
        const acop = patina ? Math.min(c.acoplamento, 0.3 + rpmRodas / 2000) : c.acoplamento;
        alvoRpm = rel ? livre * (1 - acop) + preso * acop : livre;
        if (alvoRpm > S.corte && !c.sobregiro) alvoRpm = S.corte - Math.random() * 250;   // corte de giro
      }
      c.rpm += (Math.min(S.corte + 2500, alvoRpm) - c.rpm) * Math.min(1, dt * 7);
    }

    let a = 0, freioMotor = 0;
    if (engatado) {
      const r = rpmRodas / S.rpmMax;
      // patinando, a força vem do giro do motor (a embreagem transmite o torque)
      let fator = torque(patina ? c.rpm / S.rpmMax : Math.max(r, c.rpm / S.rpmMax));
      if (rpmRodas > S.corte) fator = 0;                                    // no corte não há força
      if (!marchaDeSaida && rpmRodas < 1300 && !c.automatico) fator *= c.assistencia ? 0.6 : 0.4;  // marcha alta devagar: carro "afoga"
      if (acelPedal > 0) a = sentido * rel.forca * (1-.32*pesoCarga) * (amb.pecas?.motor ? 1.12 : 1) * fator * acelPedal * c.acoplamento * (1 - c.danoMotor / 250);
      else if (marchaDeSaida && freioPedal < 0.05 && c.v * sentido < MOTOR.creepVel) a = sentido * MOTOR.creepAcel * c.acoplamento;
      else freioMotor = (0.12 + Math.min(rpmRodas, S.corte + 2500) / S.rpmMax * 0.55) * c.acoplamento;
    }
    c.acelerando = acelPedal > 0.05;
    c.freando = freioPedal > 0.05;

    const ader = (amb.aderencia || 8.5) * (S.grip || 1) * (amb.pecas?.pneus && !amb.terra ? 1.1 : 1);
    const tracaoAtual=c.tracaoAtual||S.tracao;
    // A carga dinâmica muda a aderência do eixo que transmite a força:
    // FWD perde tração ao acelerar (peso vai para trás); RWD ganha.
    // No 4x4, a força é dividida entre os dois eixos.
    const cargaEixoTracao = tracaoAtual==="dianteira" ? (c.cargaDianteira||0.5) :
      tracaoAtual==="traseira" ? (c.cargaTraseira||0.5) : 0.5;
    const fatorCargaTracao = tracaoAtual==="integral" ? 1 :
      Math.sqrt(Math.max(0.2,cargaEixoTracao)/0.5);
    const limTracao = ader * (FATOR_TRACAO[tracaoAtual] || 0.9) * fatorCargaTracao;
    c.limiteTracao = limTracao;
    c.patinando = a > limTracao * 1.02 && av < 25;
    c.v += Math.max(-ader, Math.min(limTracao, a)) * dt;
    const terra = S.terra === undefined ? 1 : S.terra;
    let desacel = MOTOR.rolamento + MOTOR.arrasto * (S.arrasto || 1) * c.v * c.v + freioMotor + (amb.terra ? (MOTOR.terra + av * 0.03) * terra : 0);
    desacel += Math.min(ader, MOTOR.freio * (1-.23*pesoCarga) * (S.freio || 1) * (amb.pecas?.freios ? 1.15 : 1) * freioPedal);
    if (c.freioMao) desacel += Math.min(ader * 0.6, MOTOR.freioMao);
    // A aderência dos pneus controla a curva; sem freio invisível ao virar o volante.
    // Guarda a velocidade anterior para calcular a transferência dinâmica de carga.
    const velocidadeAntes = c.v;
    const q = desacel * dt;
    c.v = Math.abs(c.v) <= q ? 0 : c.v - Math.sign(c.v) * q;
    const aceleracaoLongitudinal = dt > 0 ? (c.v - velocidadeAntes) / dt : 0;

    // --- combustível (litros), temperatura e hodômetro ---
    if (amb.consumo !== false && c.motorLigado) {
      c.combustivel -= ((0.25 + (c.rpm / 1000) * (0.15 + 0.85 * acelPedal)) / 3600) * MOTOR.consumoK * (amb.oleo ? .95 : 1) * (1+.25*pesoCarga) * (S.consumo || 1) * (S.rpmMax ? 6200 / S.rpmMax : 1) * dt;
      if (c.combustivel <= 0) {
        c.combustivel = 0; c.motorLigado = false;
        c.eventos.push({ tipo: "semCombustivel", msg: "Acabou o combustível! Chame o guincho ou empurre até o posto" });
      }
    }
    const alvoTemp = c.motorLigado ? 90 + Math.max(0, c.rpm - S.rpmMax * 0.84) / (S.rpmMax / 100) + c.danoMotor * 0.25 : 25;
    c.temperatura += (alvoTemp - c.temperatura) * Math.min(1, dt * (c.motorLigado ? 0.025 : 0.006));
    c.odometro += av * dt;
    c.parcial += av * dt;

    // --- movimento com pneu combinado: acelerar/frear também consome aderência ---
    let giro = (c.v / S.entreEixos) * Math.tan(c.direcao);
    giro *= 1 - 0.65 * c.grau;

    // Transferência de carga: frear carrega a dianteira; acelerar carrega a traseira.
    const alturaCG = S.alturaCG || (S.altura ? S.altura * 0.48 : (S.tipo === "moto" ? 0.72 : 0.56));
    const transferencia = Math.max(-0.22, Math.min(0.22,
      -aceleracaoLongitudinal * alturaCG / (9.81 * Math.max(1.2, S.entreEixos)) * (S.suspensao || 1)));
    c.transferenciaPeso = transferencia;
    c.cargaDianteira = 0.5 + transferencia;
    c.cargaTraseira = 0.5 - transferencia;

    // Círculo de atrito: acelerar e frear também consome a aderência disponível.
    const forcaAceleracao = Math.min(limTracao, Math.abs(a));
    const forcaFreio = Math.min(ader, MOTOR.freio * (1 - .23 * pesoCarga) *
      (S.freio || 1) * (amb.pecas?.freios ? 1.15 : 1) * freioPedal);
    const forcaFreioMao = c.freioMao ? Math.min(ader * .6, MOTOR.freioMao) : 0;
    const demandaLongitudinal = Math.min(.96, (forcaAceleracao + forcaFreio + forcaFreioMao) / Math.max(.1, ader));
    const reservaLateral = Math.sqrt(Math.max(.08, 1 - demandaLongitudinal * demandaLongitudinal));
    const limiteCurva = ader * reservaLateral *
      (1 + (amb.terra ? 0 : urbano * (moto ? 0.12 : 0.08))) * (1 - 0.55 * c.grau);
    const lateral = Math.abs(c.v * giro);
    const razaoAderencia = lateral / Math.max(.1, limiteCurva);
    c.derrapando = razaoAderencia > .92;
    c.perdaAderencia = Math.max(0, Math.min(1, (razaoAderencia - .82) / .78));
    if (razaoAderencia > 1) {
      // A direção perde força progressivamente, sem corte brusco de trajetória.
      const fatorPneu = Math.max(.32, Math.pow(1 / razaoAderencia, .72));
      giro *= fatorPneu;
    }
    // Drift controlável: tração traseira permite que o eixo traseiro deslize
    // sob torque; o 4x4 reduz o ângulo e a dianteira tende a puxar o carro.
    const rwd=tracaoAtual==="traseira",awd=tracaoAtual==="integral";
    const comandoDrift=Math.max(Math.abs(c.direcao)/Math.max(.01,maxDir),c.freioMao?0.95:0);
    const torqueDrift=acelPedal*(engatado?1:0)*(rwd?1:awd ? .48 : 0);
    // Só inicia deriva de potência com esterço significativo; tração dianteira não ganha drift artificial.
    // Freio de mão pode soltar a traseira apenas em velocidade suficiente.
    const alvoDeriva=av>3.5?Math.min(.30,Math.max(0,(comandoDrift-.55)*torqueDrift*.55 + (c.freioMao&&av>8?comandoDrift*.18:0))):0;
    const taxaDeriva=alvoDeriva>(c.deriva||0)?5.2:3.1;
    c.deriva=(c.deriva||0)+(alvoDeriva-(c.deriva||0))*Math.min(1,dt*taxaDeriva);
    const ladoDeriva=-Math.sign(c.direcao||0)*Math.abs(c.v)*c.deriva;
    c.velLateral=(c.velLateral||0)+(ladoDeriva-(c.velLateral||0))*Math.min(1,dt*(rwd?4.5:7));
    c.velLateral=Math.max(-Math.abs(c.v)*.32,Math.min(Math.abs(c.v)*.32,c.velLateral));
    if(c.deriva>.045)c.derrapando=true;

    // Suspensão independente: quatro molas/amortecedores integram o curso
    // de cada roda separadamente, usando a altura do terreno em cada contato.
    if(S.tipo!=="moto" && Array.isArray(amb.alturaRodas) && amb.alturaRodas.length>=4){
      const alturas=amb.alturaRodas, centro=alturas.reduce((a,b)=>a+b,0)/4;
      for(let i=0;i<4;i++){
        const alvo=Math.max(-.19,Math.min(.19,(alturas[i]-centro)*.82));
        const pos=c.suspensaoRodas[i]||0,vel=c.velocidadeSuspensao[i]||0;
        const mola=58/Math.max(.62,S.suspensao||1), amortecedor=13/Math.sqrt(Math.max(.62,S.suspensao||1));
        const aceleracao=(alvo-pos)*mola-vel*amortecedor;
        c.velocidadeSuspensao[i]=Math.max(-2.8,Math.min(2.8,vel+aceleracao*dt));
        c.suspensaoRodas[i]=Math.max(-.19,Math.min(.19,pos+c.velocidadeSuspensao[i]*dt));
      }
    }
    if(S.articulacao && dt>0){
      // No batente, impeça a cabine de atravessar o baú. Na ré, freie
      // somente se a manobra fechar ainda mais o ângulo.
      const {limite,eixo}=S.articulacao;
      const livre=c.dobra-c.v*dt*Math.sin(c.dobra)/eixo;
      if(Math.abs(livre-giro*dt)>limite){
        if(c.v<0){ c.v=0; giro=0; }
        else giro=(livre-limitarDobra(livre-giro*dt))/dt;
      }
    }
    // O eixo traseiro guia o cavalo. O centro original fica atrás do engate.
    const meio = S.articulacao ? -S.articulacao.pino : S.entreEixos / 2;
    const anterior=c.ang;
    let fx = Math.cos(c.ang), fz = Math.sin(c.ang);
    const rx = c.x - fx * meio + fx * c.v * dt, rz = c.z - fz * meio + fz * c.v * dt;
    c.ang = normalizarAng(c.ang + giro * dt);
    fx = Math.cos(c.ang); fz = Math.sin(c.ang);
    const lateralX=-Math.sin(c.ang), lateralZ=Math.cos(c.ang);
    c.x = rx + fx * meio + lateralX * c.velLateral * dt; c.z = rz + fz * meio + lateralZ * c.velLateral * dt;
    c.giroRodas += (c.v * dt) / S.raioRoda;

    // --- depois de uma batida: o carro roda e desliza até a borracha segurar ---
    if (c.giroImpacto) {
      c.ang += c.giroImpacto * dt;
      c.giroImpacto *= Math.exp(-3.2 * dt);
      if (Math.abs(c.giroImpacto) < 0.02) c.giroImpacto = 0;
    }
    if (c.empX || c.empZ) {
      c.x += c.empX * dt; c.z += c.empZ * dt;
      const atrito = Math.exp(-4.5 * dt);
      c.empX *= atrito; c.empZ *= atrito;
      if (Math.hypot(c.empX, c.empZ) < 0.05) c.empX = c.empZ = 0;
    }

    if(S.articulacao){
      // Projeta o eixo da carreta na direção do novo engate. Deslocamento
      // assinado: em ré a diferença cresce até o batente da quinta roda.
      const ds=c.v*dt, d=c.dobra, eixo=S.articulacao.eixo;
      const delta=Math.atan2(-ds*Math.sin(d),eixo+ds*Math.cos(d));
      c.dobra=limitarDobra(normalizarAng(anterior-c.ang+d+delta));
      c.giroBau+=ds*Math.cos(d+delta/2)/S.raioRoda;
    }

    // --- suspensão: mergulha na freada, agacha na arrancada, inclina para fora na curva ---
    if (S.tipo !== "moto" && dt > 0) {
      const mola = S.suspensao || 1;
      const dv = (c.v - (c.vAnt === undefined ? c.v : c.vAnt)) / dt;
      c.vAnt = c.v;
      const alvoArf = Math.max(-0.045, Math.min(0.045, dv * 0.0045 * mola));
      const alvoRol = Math.max(-0.07, Math.min(0.07, -c.v * giro * 0.015 * mola));
      const k = Math.min(1, dt * 7);
      c.arfagem = (c.arfagem || 0) + (alvoArf - (c.arfagem || 0)) * k;
      c.rolagem = (c.rolagem || 0) + (alvoRol - (c.rolagem || 0)) * k;
    }
  }

  // ---------------- colisões ----------------
  // Mundo físico: caixas e círculos fixos num "hash" espacial de células de 40 m
  function criarColisor(caixas, circulos) {
    const CEL = 40, grade = new Map();
    const chave = (i, j) => i * 100003 + j;
    function inserir(o, x0, z0, x1, z1) {
      for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++)
        for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++) {
          const k = chave(i, j);
          if (!grade.has(k)) grade.set(k, []);
          grade.get(k).push(o);
        }
    }
    caixas.forEach((o, i) => {
      o.id = "c" + i;
      o.cantos = cantos(o.x, o.z, o.ang || 0, o.comp, o.larg);
      const r = Math.hypot(o.comp, o.larg) / 2;
      inserir(o, o.x - r, o.z - r, o.x + r, o.z + r);
    });
    (circulos || []).forEach((o, i) => { o.id = "r" + i; o.circulo = true; inserir(o, o.x - o.r, o.z - o.r, o.x + o.r, o.z + o.r); });
    function perto(x, z) {
      const lista = grade.get(chave(Math.floor(x / CEL), Math.floor(z / CEL)));
      return lista || [];
    }
    function vizinhos(x, z) {
      const vistos = new Set(), r = [];
      for (const dx of [-12, 12]) for (const dz of [-12, 12]) for (const o of perto(x + dx, z + dz)) if (!o.retirado && !vistos.has(o)) { vistos.add(o); r.push(o); }
      return r;
    }
    return { vizinhos, total: caixas.length + (circulos || []).length };
  }

  // Resolve as colisões do carro do jogador. moveis = carros do trânsito/online {x,z,ang,comp,larg}
  function colisoes(c, colisor, moveis, relogio, ultimaBatida) {
    if(!ficha(c).articulacao) return colidirCorpo(c,ficha(c),colisor,moveis,relogio,ultimaBatida);
    const eventos=[];
    for(let i=0;i<2;i++){
      const parte=corpos(c)[i], x=parte.x, z=parte.z;
      const local={...c,...parte};
      eventos.push(...colidirCorpo(local,parte,colisor,moveis,relogio,ultimaBatida));
      // Uma correção de penetração desloca o conjunto sem soltar o pino.
      c.x+=local.x-x; c.z+=local.z-z;
      for(const k of ["v","dano","batidas","giroImpacto","empX","empZ"]) c[k]=local[k];
    }
    return eventos;
  }
  function colidirCorpo(c,S,colisor,moveis,relogio,ultimaBatida){
    const ev = [];
    let A = cantos(c.x, c.z, c.ang, S.comp, S.larg);
    // px/pz: centro do que bateu (para saber de que lado veio o golpe e girar o carro)
    const resolver = (m, chave, tipo, px, pz, outro) => {
      c.x += m.nx * (m.prof + 0.002);
      c.z += m.nz * (m.prof + 0.002);
      const vn = c.v * (Math.cos(c.ang) * m.nx + Math.sin(c.ang) * m.nz);
      A = cantos(c.x, c.z, c.ang, S.comp, S.larg);
      if (vn >= 0) return;
      const impacto = -vn;
      const fator = Math.min(1, impacto / Math.max(Math.abs(c.v), 1e-6));
      c.v *= 1 - 1.3 * fator;
      // giro e empurrão: batida fora do centro faz o carro rodar; parte da energia vira deslizamento
      if (impacto > 1.2 && px !== undefined) {
        let rx = px - c.x, rz = pz - c.z; const rl = Math.hypot(rx, rz) || 1, lim = S.comp / 2;
        if (rl > lim) { rx *= lim / rl; rz *= lim / rl; }
        const torque = rx * m.nz - rz * m.nx;
        const massa = S.massa || Math.max(0.55, (S.peso || 1000) / 1000);
        c.giroImpacto = Math.max(-2.6, Math.min(2.6, (c.giroImpacto || 0) + (torque * impacto * 0.32) / (S.comp * massa)));
        c.empX = (c.empX || 0) + m.nx * impacto * 0.3; c.empZ = (c.empZ || 0) + m.nz * impacto * 0.3;
        // o outro veículo é jogado para o lado oposto (mais leve = vai mais longe)
        if (outro) {
          const massaOutro = Math.max(0.55, (outro.peso || 1000) / 1000);
          const aJ = S.comp * S.larg * massa, aO = outro.comp * outro.larg * massaOutro;
          const k = Math.min(1.4, (1.6 * aJ) / (aJ + aO));
          outro.vbx = (outro.vbx || 0) - m.nx * impacto * k; outro.vbz = (outro.vbz || 0) - m.nz * impacto * k;
          const ox = c.x - outro.x, oz = c.z - outro.z;
          outro.giroBat = Math.max(-3, Math.min(3, (outro.giroBat || 0) - ((ox * m.nz - oz * m.nx) * impacto * k * 0.12) / outro.comp));
          if ((outro.tipo === "moto" || outro.tipo === "trail" || outro.tipo === "esportiva") && impacto > 2.2) outro.derrubar = true;
        }
      }
      const ultima = ultimaBatida[chave];
      if (impacto > 0.4 && (ultima === undefined || relogio - ultima > 0.8)) {
        ultimaBatida[chave] = relogio;
        const dano = Math.min(100 - c.dano, impacto * 4 + 1);
        c.dano += dano; c.batidas++;
        ev.push({ tipo: "batida", em: tipo, impacto, dano, x: c.x - m.nx * S.larg * 0.5, z: c.z - m.nz * S.larg * 0.5 });
      }
    };
    for (const o of colisor.vizinhos(c.x, c.z)) {
      if (o.circulo) {
        const eixo=Math.max(0,(S.comp-S.larg)/2);
        const t=c.modeloId==="gigante"?Math.max(-eixo,Math.min(eixo,paraLocal(o.x,o.z,c).lx)):0;
        const dx = c.x+t*Math.cos(c.ang)-o.x, dz = c.z+t*Math.sin(c.ang)-o.z, d = Math.hypot(dx, dz), lim = o.r + S.larg / 2;
        if (d >= lim || d === 0) continue;
        resolver({ nx: dx / d, nz: dz / d, prof: lim - d }, o.id, o.tipo || "obstaculo", o.x, o.z);
      } else {
        const dx = o.x - c.x, dz = o.z - c.z, r = Math.hypot(o.comp, o.larg) / 2 + Math.hypot(S.comp,S.larg)/2;
        if (dx * dx + dz * dz > r * r) continue;
        const m = sat(A, o.cantos);
        if (m) resolver(m, o.id, o.tipo || "obstaculo", c.x - m.nx * S.comp * 0.4, c.z - m.nz * S.comp * 0.4);
      }
    }
    for (const mv of moveis) {
      const dx = mv.x - c.x, dz = mv.z - c.z;
      if (dx * dx + dz * dz > ((Math.hypot(S.comp,S.larg)+Math.hypot(mv.comp,mv.larg))/2)**2) continue;
      const m = sat(A, cantos(mv.x, mv.z, mv.ang, mv.comp, mv.larg));
      if (!m) continue;
      if (mv.tipo === "pedestre" || mv.tipo === "bike") {
        // gente é leve: o carro só perde um pouco de velocidade (não bate como num muro)
        if (mv.batido !== undefined && relogio - mv.batido < 1.5) continue;
        const vn = -c.v * (Math.cos(c.ang) * m.nx + Math.sin(c.ang) * m.nz);
        if (vn > 0.4) {
          c.v *= mv.tipo === "bike" ? 0.86 : 0.9;
          if (ultimaBatida["m" + mv.id] === undefined || relogio - ultimaBatida["m" + mv.id] > 0.8) {
            ultimaBatida["m" + mv.id] = relogio;
            const dano = Math.min(100 - c.dano, vn * 0.6);
            c.dano += dano;
            ev.push({ tipo: "batida", em: mv.tipo, impacto: vn, dano, x: mv.x, z: mv.z });
          }
        }
        mv.batido = relogio;
        continue;
      }
      resolver(m, "m" + mv.id, "carro", mv.x, mv.z, mv);
      mv.batido = relogio;
    }
    return ev;
  }

  // O carro está dentro de uma vaga {x,z,ang,comp,larg}, alinhado (qualquer sentido)?
  function naVaga(c, vaga) {
    const partes=corpos(c);
    const dentro=partes.every(b=>cantos(b.x,b.z,b.ang,b.comp,b.larg).every(p=>pontoNaCaixa(p.x,p.z,vaga,.05)));
    const erro=Math.max(...partes.map(b=>Math.abs(normalizarAng(2*(b.ang-vaga.ang)))/2));
    return { dentro, alinhado: erro < 0.2, dist: Math.hypot(c.x - vaga.x, c.z - vaga.z), ok: dentro && erro < 0.2 };
  }

  global.Fisica = {
    CARROS, MOTOR, TRACAO, FATOR_TRACAO, ehMoto, normalizarAng, cantos, sat, paraLocal, pontoNaCaixa, torque, nomeMarcha,
    criarCarro, ficha, atualizarCarro, alternarTracao, subirMarcha, reduzirMarcha, engatarRe, alternarFreioMao, ignicao,
    criarColisor, colisoes, naVaga, corpos,
  };
})(typeof window !== "undefined" ? window : globalThis);
