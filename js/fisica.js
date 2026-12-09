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
    // ---- motos ----
    moto: {
      nome: "Street 160", modelo: "moto", tipo: "moto", desc: "A moto do dia a dia: econômica, leve e ágil no trânsito. Máxima de ~120 km/h.",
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
      nome: "Trail 300", modelo: "trail", tipo: "moto", desc: "Alta, de suspensão longa: anda bem na terra e no asfalto. Máxima de ~150 km/h.",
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
      nome: "Esportiva 1000", modelo: "esportiva", tipo: "moto", desc: "Superbike de 1000 cc com carenagem. 0–100 em ~3 s e máxima de ~290 km/h. Cuidado!",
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
  const ehMoto = (id) => !!(CARROS[id] && CARROS[id].tipo === "moto");

  const MOTOR = {
    freio: 7.5,              // desaceleração máxima do pedal de freio (m/s²)
    freioMao: 4.5,
    rolamento: 0.15,         // atrito dos pneus
    arrasto: 0.0004,         // resistência do ar (× v²)
    terra: 1.6,              // resistência extra fora do asfalto
    creepVel: 1.6, creepAcel: 0.9,     // 1ª/ré sem acelerar: o carro anda devagar
    volanteVel: 1.5,         // rad/s das rodas segurando a seta (parado; diminui com a velocidade)
    volanteRetorno: 1.1, volanteRetornoPorVel: 0.07,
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
      modeloId: id,
      x: ini.x, z: ini.z, ang: ini.ang, v: 0, direcao: 0,
      marcha: ini.marcha || "N",
      freioMao: ini.freioMao !== undefined ? ini.freioMao : true,
      embreagem: false, acoplamento: 1,
      motorLigado: !!ini.motorLigado, partida: 0,
      rpm: 0, acelerador: 0, freando: false, acelerando: false,
      combustivel: ini.combustivel !== undefined ? ini.combustivel : S.tanque * 0.6,   // litros
      contaminado: false,                   // abasteceu diesel num carro flex
      dano: ini.dano || 0, danoMotor: ini.danoMotor || 0, batidas: 0,
      temperatura: ini.temperatura || 25, odometro: ini.odometro || 0, parcial: 0,
      giroRodas: 0, derrapando: false, sobregiro: false,
      automatico: !!ini.automatico, trocaAuto: 0,
      assistencia: !!ini.assistencia,       // embreagem automática no câmbio manual (fácil no teclado)
      luzes: { farol: 0, alto: false, seta: 0, alerta: false, limpador: 0 },
      eventos: [],
    };
  }

  const ficha = (c) => CARROS[c.modeloId];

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
    const maxDir = S.direcaoMax / (1 + Math.pow(av / 14, 2) * 0.9);
    const taxa = MOTOR.volanteVel / (1 + av / 12);
    if (typeof ent.volante === "number" && ent.analogico) {
      const alvo = Math.max(-1, Math.min(1, ent.volante)) * maxDir;
      const d = alvo - c.direcao, passo = taxa * 2.5 * dt;
      c.direcao += Math.abs(d) < passo ? d : Math.sign(d) * passo;
    } else {
      const comando = (ent.direita ? 1 : 0) - (ent.esquerda ? 1 : 0);
      if (comando !== 0) c.direcao += comando * taxa * dt;
      else {
        const r = (MOTOR.volanteRetorno + av * MOTOR.volanteRetornoPorVel) * dt;
        c.direcao = Math.abs(c.direcao) <= r ? 0 : c.direcao - Math.sign(c.direcao) * r;
      }
    }
    c.direcao = Math.max(-maxDir, Math.min(maxDir, c.direcao));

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
      if (acelPedal > 0) a = sentido * rel.forca * fator * acelPedal * c.acoplamento * (1 - c.danoMotor / 250);
      else if (marchaDeSaida && freioPedal < 0.05 && c.v * sentido < MOTOR.creepVel) a = sentido * MOTOR.creepAcel * c.acoplamento;
      else freioMotor = (0.12 + Math.min(rpmRodas, S.corte + 2500) / S.rpmMax * 0.55) * c.acoplamento;
    }
    c.acelerando = acelPedal > 0.05;
    c.freando = freioPedal > 0.05;

    const ader = (amb.aderencia || 8.5) * (S.grip || 1);
    const limTracao = ader * (FATOR_TRACAO[S.tracao] || 0.9);       // na arrancada, quem limita é a tração
    c.patinando = a > limTracao * 1.02 && av < 25;
    c.v += Math.max(-ader, Math.min(limTracao, a)) * dt;
    const terra = S.terra === undefined ? 1 : S.terra;
    let desacel = MOTOR.rolamento + MOTOR.arrasto * (S.arrasto || 1) * c.v * c.v + freioMotor + (amb.terra ? (MOTOR.terra + av * 0.03) * terra : 0);
    desacel += Math.min(ader, MOTOR.freio * (S.freio || 1) * freioPedal);
    if (c.freioMao) desacel += Math.min(ader * 0.6, MOTOR.freioMao);
    const q = desacel * dt;
    c.v = Math.abs(c.v) <= q ? 0 : c.v - Math.sign(c.v) * q;

    // --- combustível (litros), temperatura e hodômetro ---
    if (amb.consumo !== false && c.motorLigado) {
      c.combustivel -= ((0.25 + (c.rpm / 1000) * (0.15 + 0.85 * acelPedal)) / 3600) * MOTOR.consumoK * (S.consumo || 1) * (S.rpmMax ? 6200 / S.rpmMax : 1) * dt;
      if (c.combustivel <= 0) {
        c.combustivel = 0; c.motorLigado = false;
        c.eventos.push({ tipo: "semCombustivel", msg: "Acabou o combustível! Chame o guincho ou empurre até o posto" });
      }
    }
    const alvoTemp = c.motorLigado ? 90 + Math.max(0, c.rpm - S.rpmMax * 0.84) / (S.rpmMax / 100) + c.danoMotor * 0.25 : 25;
    c.temperatura += (alvoTemp - c.temperatura) * Math.min(1, dt * (c.motorLigado ? 0.025 : 0.006));
    c.odometro += av * dt;
    c.parcial += av * dt;

    // --- movimento (modelo de bicicleta) com limite de aderência ---
    let giro = (c.v / S.entreEixos) * Math.tan(c.direcao);
    const lateral = Math.abs(c.v * giro);
    c.derrapando = lateral > ader;
    if (c.derrapando) giro *= ader / lateral;           // sai de frente: o carro não vira tudo
    const meio = S.entreEixos / 2;
    let fx = Math.cos(c.ang), fz = Math.sin(c.ang);
    const rx = c.x - fx * meio + fx * c.v * dt, rz = c.z - fz * meio + fz * c.v * dt;
    c.ang = normalizarAng(c.ang + giro * dt);
    fx = Math.cos(c.ang); fz = Math.sin(c.ang);
    c.x = rx + fx * meio; c.z = rz + fz * meio;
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
      for (const dx of [-12, 12]) for (const dz of [-12, 12]) for (const o of perto(x + dx, z + dz)) if (!vistos.has(o)) { vistos.add(o); r.push(o); }
      return r;
    }
    return { vizinhos, total: caixas.length + (circulos || []).length };
  }

  // Resolve as colisões do carro do jogador. moveis = carros do trânsito/online {x,z,ang,comp,larg}
  function colisoes(c, colisor, moveis, relogio, ultimaBatida) {
    const S = ficha(c), ev = [];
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
        const massa = S.massa || 1;
        c.giroImpacto = Math.max(-2.6, Math.min(2.6, (c.giroImpacto || 0) + (torque * impacto * 0.32) / (S.comp * massa)));
        c.empX = (c.empX || 0) + m.nx * impacto * 0.3; c.empZ = (c.empZ || 0) + m.nz * impacto * 0.3;
        // o outro veículo é jogado para o lado oposto (mais leve = vai mais longe)
        if (outro) {
          const aJ = S.comp * S.larg * massa, aO = outro.comp * outro.larg * (outro.tipo === "caminhao" || outro.tipo === "onibus" ? 3 : 1);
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
        const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), lim = o.r + S.larg / 2;
        if (d >= lim || d === 0) continue;
        resolver({ nx: dx / d, nz: dz / d, prof: lim - d }, o.id, o.tipo || "obstaculo", o.x, o.z);
      } else {
        const dx = o.x - c.x, dz = o.z - c.z, r = Math.hypot(o.comp, o.larg) / 2 + 3;
        if (dx * dx + dz * dz > r * r) continue;
        const m = sat(A, o.cantos);
        if (m) resolver(m, o.id, o.tipo || "obstaculo", c.x - m.nx * S.comp * 0.4, c.z - m.nz * S.comp * 0.4);
      }
    }
    for (const mv of moveis) {
      const dx = mv.x - c.x, dz = mv.z - c.z;
      if (dx * dx + dz * dz > 100) continue;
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
    const S = ficha(c);
    const A = cantos(c.x, c.z, c.ang, S.comp, S.larg);
    const dentro = A.every((p) => pontoNaCaixa(p.x, p.z, vaga, 0.05));
    const dif = Math.abs(normalizarAng(c.ang - vaga.ang));
    const erro = Math.min(dif, PI - dif);
    return { dentro, alinhado: erro < 0.2, dist: Math.hypot(c.x - vaga.x, c.z - vaga.z), ok: dentro && erro < 0.2 };
  }

  global.Fisica = {
    CARROS, MOTOR, TRACAO, FATOR_TRACAO, ehMoto, normalizarAng, cantos, sat, paraLocal, pontoNaCaixa, torque, nomeMarcha,
    criarCarro, ficha, atualizarCarro, subirMarcha, reduzirMarcha, engatarRe, alternarFreioMao, ignicao,
    criarColisor, colisoes, naVaga,
  };
})(typeof window !== "undefined" ? window : globalThis);
