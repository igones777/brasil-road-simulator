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
        R: { vmax: 30 / 3.6, forca: 3.0 },
        1: { vmax: 40 / 3.6, forca: 3.6 },
        2: { vmax: 72 / 3.6, forca: 2.7 },
        3: { vmax: 108 / 3.6, forca: 1.9 },
        4: { vmax: 145 / 3.6, forca: 1.45 },
        5: { vmax: 178 / 3.6, forca: 1.15 },
      },
      marchas: 5, tanque: 50,
    },
  };

  const MOTOR = {
    freio: 7.5,              // desaceleração máxima do pedal de freio (m/s²)
    freioMao: 4.5,
    rolamento: 0.15,         // atrito dos pneus
    arrasto: 0.0004,         // resistência do ar (× v²)
    terra: 1.6,              // resistência extra fora do asfalto
    creepVel: 1.6, creepAcel: 0.9,     // 1ª/ré sem acelerar: o carro anda devagar
    volanteVel: 0.9,         // rad/s das rodas segurando a seta
    volanteRetorno: 0.45, volanteRetornoPorVel: 0.06,
    giroVolanteMax: 7.5,     // quanto o VOLANTE gira no batente (rad ≈ 430°)
    embreagemSolta: 2.2,     // velocidade com que a embreagem acopla ao soltar (/s)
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
    return 0.55 + 0.45 * Math.sin(PI * Math.min(1, r * 1.05));
  }

  // ---------------- o carro ----------------
  function criarCarro(ini) {
    const S = CARROS[ini.modelo || "hatch"];
    return {
      modeloId: ini.modelo || "hatch",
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
      luzes: { farol: 0, alto: false, seta: 0, alerta: false, limpador: 0 },
      eventos: [],
    };
  }

  const ficha = (c) => CARROS[c.modeloId];

  // ---------- câmbio (tecla de subir / reduzir / ré) ----------
  function subirMarcha(c) {
    const S = ficha(c);
    if (c.automatico) {
      if (c.marcha === "N" || c.marcha === "R") {
        if (c.marcha === "R" && Math.abs(c.v) > 0.5) return { ok: false, arranhou: true, msg: "Pare o carro antes de sair da ré" };
        c.marcha = "1"; return { ok: true, msg: "D — Drive", marcha: "D" };
      }
      return { ok: false, msg: "Já está em D" };
    }
    if (!c.embreagem) return { ok: false, arranhou: true, msg: "Segure a embreagem para trocar de marcha" };
    let prox;
    if (c.marcha === "N") prox = "1";
    else if (c.marcha === "R") {
      if (Math.abs(c.v) > 0.5) return { ok: false, arranhou: true, msg: "Pare o carro antes de sair da ré" };
      prox = "1";
    } else if (Number(c.marcha) >= S.marchas) return { ok: false, msg: "Já está na " + S.marchas + "ª marcha" };
    else prox = String(Number(c.marcha) + 1);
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
    if (!c.embreagem) return { ok: false, arranhou: true, msg: "Segure a embreagem para reduzir a marcha" };
    if (c.marcha === "N") return { ok: false, msg: "Já está em neutro" };
    const prox = c.marcha === "R" || c.marcha === "1" ? "N" : String(Number(c.marcha) - 1);
    c.marcha = prox;
    const rel = S.relacoes[prox];
    const aviso = rel && Math.abs(c.v) > rel.vmax * (S.corte / S.rpmMax) ? " — CUIDADO: rápido demais para essa marcha!" : "";
    return { ok: true, msg: "Marcha " + nomeMarcha(prox) + aviso, marcha: prox, perigo: !!aviso };
  }

  function engatarRe(c) {
    if (c.marcha === "R") return { ok: false, msg: "Já está em ré" };
    if (!c.automatico && !c.embreagem) return { ok: false, arranhou: true, msg: "Segure a embreagem para engatar a ré" };
    if (Math.abs(c.v) > 0.5) return { ok: false, arranhou: true, msg: "Pare o carro antes de engatar a ré" };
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
    if (!c.automatico && c.marcha !== "N" && !c.embreagem) {
      c.v += c.marcha === "R" ? -0.4 : 0.4;   // tranco
      return { ok: false, arranhou: true, msg: "Tranco! Para dar partida engatado, segure a embreagem (ou coloque em N)" };
    }
    if (c.automatico && c.marcha !== "N") return { ok: false, msg: "No automático, coloque em N para dar partida" };
    c.partida = 0.7;     // motor de arranque girando
    return { ok: true, msg: "Dando partida…", partida: true };
  }

  // ---------- câmbio automático ----------
  function cambioAutomatico(c, S, acel, dt) {
    c.embreagem = false;
    c.trocaAuto = Math.max(0, c.trocaAuto - dt);
    if (!S.relacoes[c.marcha] || c.marcha === "R" || c.trocaAuto > 0) return;
    const n = Number(c.marcha), rpm = (Math.abs(c.v) / S.relacoes[c.marcha].vmax) * S.rpmMax;
    const sobe = acel > 0.6 ? 5700 : 2400 + acel * 2400, desce = acel > 0.6 ? 2900 : 1300;
    if (rpm > sobe && n < S.marchas) { c.marcha = String(n + 1); c.trocaAuto = 0.45; c.acoplamento = 0.35; }
    else if (n > 1 && rpm < desce) {
      const rpmAbaixo = (Math.abs(c.v) / S.relacoes[n - 1].vmax) * S.rpmMax;
      if (rpmAbaixo < 5300) { c.marcha = String(n - 1); c.trocaAuto = 0.45; c.acoplamento = 0.5; }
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
    else c.acoplamento = Math.min(1, c.acoplamento + (c.automatico ? 3 : MOTOR.embreagemSolta) * dt);

    // --- partida ---
    if (c.partida > 0) {
      c.partida -= dt;
      c.rpm = 250 + Math.random() * 80;
      if (c.partida <= 0) { c.partida = 0; c.motorLigado = true; c.rpm = S.marchaLenta + 400; c.eventos.push({ tipo: "partida", msg: "Motor ligado" }); }
    }

    // --- volante (sensível à velocidade) ---
    const av = Math.abs(c.v);
    const maxDir = S.direcaoMax / (1 + Math.pow(av / 14, 2) * 0.9);
    const taxa = MOTOR.volanteVel / (1 + av / 14);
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

    if (c.motorLigado && !c.automatico && engatado && !c.embreagem && c.acoplamento > 0.9) {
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
        const preso = Math.max(S.marchaLenta * (c.automatico ? 1.2 : 1), rpmRodas);
        const acop = c.automatico && marchaDeSaida && av < 3 ? Math.min(c.acoplamento, 0.35 + av / 5) : c.acoplamento;
        alvoRpm = rel ? livre * (1 - acop) + preso * acop : livre;
        if (alvoRpm > S.corte && !c.sobregiro) alvoRpm = S.corte - Math.random() * 250;   // corte de giro
      }
      c.rpm += (Math.min(S.corte + 2500, alvoRpm) - c.rpm) * Math.min(1, dt * 7);
    }

    let a = 0, freioMotor = 0;
    if (engatado) {
      const r = rpmRodas / S.rpmMax;
      let fator = torque(Math.max(r, c.rpm / S.rpmMax));
      if (rpmRodas > S.corte) fator = 0;                                    // no corte não há força
      if (!marchaDeSaida && rpmRodas < 1300 && !c.automatico) fator *= 0.4;  // marcha alta devagar: carro "afoga"
      if (acelPedal > 0) a = sentido * rel.forca * fator * acelPedal * c.acoplamento * (1 - c.danoMotor / 250);
      else if (marchaDeSaida && freioPedal < 0.05 && c.v * sentido < MOTOR.creepVel) a = sentido * MOTOR.creepAcel * c.acoplamento;
      else freioMotor = (0.12 + Math.min(rpmRodas, S.corte + 2500) / S.rpmMax * 0.55) * c.acoplamento;
    }
    c.acelerando = acelPedal > 0.05;
    c.freando = freioPedal > 0.05;

    const ader = amb.aderencia || 8.5;
    c.v += Math.max(-ader, Math.min(ader, a)) * dt;
    let desacel = MOTOR.rolamento + MOTOR.arrasto * c.v * c.v + freioMotor + (amb.terra ? MOTOR.terra + av * 0.03 : 0);
    desacel += Math.min(ader, MOTOR.freio * freioPedal);
    if (c.freioMao) desacel += Math.min(ader * 0.6, MOTOR.freioMao);
    const q = desacel * dt;
    c.v = Math.abs(c.v) <= q ? 0 : c.v - Math.sign(c.v) * q;

    // --- combustível (litros), temperatura e hodômetro ---
    if (amb.consumo !== false && c.motorLigado) {
      c.combustivel -= ((0.25 + (c.rpm / 1000) * (0.15 + 0.85 * acelPedal)) / 3600) * MOTOR.consumoK * dt;
      if (c.combustivel <= 0) {
        c.combustivel = 0; c.motorLigado = false;
        c.eventos.push({ tipo: "semCombustivel", msg: "Acabou o combustível! Chame o guincho ou empurre até o posto" });
      }
    }
    const alvoTemp = c.motorLigado ? 90 + Math.max(0, c.rpm - 5200) / 60 + c.danoMotor * 0.25 : 25;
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
    const resolver = (m, chave, tipo) => {
      c.x += m.nx * (m.prof + 0.002);
      c.z += m.nz * (m.prof + 0.002);
      const vn = c.v * (Math.cos(c.ang) * m.nx + Math.sin(c.ang) * m.nz);
      A = cantos(c.x, c.z, c.ang, S.comp, S.larg);
      if (vn >= 0) return;
      const impacto = -vn;
      const fator = Math.min(1, impacto / Math.max(Math.abs(c.v), 1e-6));
      c.v *= 1 - 1.3 * fator;
      const ultima = ultimaBatida[chave];
      if (impacto > 0.4 && (ultima === undefined || relogio - ultima > 0.8)) {
        ultimaBatida[chave] = relogio;
        const dano = Math.min(100 - c.dano, impacto * 4 + 1);
        c.dano += dano; c.batidas++;
        ev.push({ tipo: "batida", em: tipo, impacto, dano });
      }
    };
    for (const o of colisor.vizinhos(c.x, c.z)) {
      if (o.circulo) {
        const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), lim = o.r + S.larg / 2;
        if (d >= lim || d === 0) continue;
        resolver({ nx: dx / d, nz: dz / d, prof: lim - d }, o.id, o.tipo || "obstaculo");
      } else {
        const dx = o.x - c.x, dz = o.z - c.z, r = Math.hypot(o.comp, o.larg) / 2 + 3;
        if (dx * dx + dz * dz > r * r) continue;
        const m = sat(A, o.cantos);
        if (m) resolver(m, o.id, o.tipo || "obstaculo");
      }
    }
    for (const mv of moveis) {
      const dx = mv.x - c.x, dz = mv.z - c.z;
      if (dx * dx + dz * dz > 100) continue;
      const m = sat(A, cantos(mv.x, mv.z, mv.ang, mv.comp, mv.larg));
      if (m) {
        resolver(m, "m" + mv.id, "carro");
        mv.batido = relogio;
      }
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
    CARROS, MOTOR, normalizarAng, cantos, sat, paraLocal, pontoNaCaixa, torque, nomeMarcha,
    criarCarro, ficha, atualizarCarro, subirMarcha, reduzirMarcha, engatarRe, alternarFreioMao, ignicao,
    criarColisor, colisoes, naVaga,
  };
})(typeof window !== "undefined" ? window : globalThis);
