// =====================================================================
//  MAPA — o interior paulista em escala reduzida (1:6).
//  Cidades nas posições reais (latitude/longitude), ligadas por
//  rodovias com curvas, faixas, acostamento, rotatórias, semáforos,
//  postos, radares, placas, prédios, canaviais, laranjais e eucaliptos.
//  Este arquivo só gera DADOS (nada de 3D): física, GPS, trânsito e
//  cena leem daqui.
// =====================================================================
(function (global) {
  "use strict";
  const PI = Math.PI;
  const ESCALA = 6;
  const LAT0 = -22.57, LON0 = -47.2;
  const LW = 3.6;          // largura da faixa
  const ACOST = 2.5;       // acostamento
  const R_ROT = 26;        // raio da área da rotatória (onde as estradas terminam)
  const ILHA = 9;          // canteiro central da rotatória
  const ANEL = 13.5;       // raio da faixa de quem circula na rotatória
  const PASSO = 6;         // distância entre pontos da estrada (m)
  const CALCADA = 3.0;     // largura da calçada nas ruas e trechos urbanos

  const CIDADES = [
    { id: "an", nome: "Artur Nogueira", lat: -22.5727, lon: -47.1727, porte: 1 },
    { id: "co", nome: "Cosmópolis", lat: -22.6458, lon: -47.1961, porte: 1 },
    { id: "pa", nome: "Paulínia", lat: -22.7612, lon: -47.1543, porte: 2 },
    { id: "ca", nome: "Campinas", lat: -22.9056, lon: -47.0608, porte: 3 },
    { id: "ho", nome: "Holambra", lat: -22.6331, lon: -47.0553, porte: 1 },
    { id: "ja", nome: "Jaguariúna", lat: -22.7059, lon: -46.9857, porte: 2 },
  ];
  const ESTRADAS = [
    { id: "zv1", nome: "Rod. Zeferino Vaz", sigla: "SP-332", de: "an", para: "co", faixas: 1, vel: 80, curva: 0.06 },
    { id: "zv2", nome: "Rod. Zeferino Vaz", sigla: "SP-332", de: "co", para: "pa", faixas: 1, vel: 80, curva: 0.05 },
    { id: "zv3", nome: "Rod. Zeferino Vaz", sigla: "SP-332", de: "pa", para: "ca", faixas: 2, vel: 100, curva: 0.04 },
    { id: "ad", nome: "Rod. Adhemar de Barros", sigla: "SP-340", de: "ca", para: "ja", faixas: 2, vel: 110, curva: 0.035 },
    { id: "jh", nome: "Estrada Jaguariúna–Holambra", sigla: "", de: "ja", para: "ho", faixas: 1, vel: 70, curva: 0.07 },
    { id: "ha", nome: "Estrada Holambra–Artur Nogueira", sigla: "", de: "ho", para: "an", faixas: 1, vel: 70, curva: 0.07 },
    { id: "pj", nome: "Estrada Paulínia–Jaguariúna", sigla: "", de: "pa", para: "ja", faixas: 1, vel: 80, curva: 0.05 },
  ];

  function gerador(semente) {
    let s = semente >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const xy = (lat, lon) => ({ x: ((lon - LON0) * 102600) / ESCALA, z: ((LAT0 - lat) * 111000) / ESCALA });

  // Catmull-Rom pelos pontos de controle, reamostrado a cada PASSO metros
  function spline(ctrl) {
    const denso = [];
    const P = [ctrl[0]].concat(ctrl, [ctrl[ctrl.length - 1]]);
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      for (let k = 0; k < 80; k++) {
        const t = k / 80, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        denso.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
      }
    }
    denso.push(ctrl[ctrl.length - 1]);
    const r = [denso[0]];
    let acc = 0;
    for (let i = 1; i < denso.length; i++) {
      const a = denso[i - 1], b = denso[i], d = Math.hypot(b.x - a.x, b.z - a.z);
      acc += d;
      while (acc >= PASSO) {
        acc -= PASSO;
        const t = 1 - acc / d;
        r.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      }
    }
    r.push(denso[denso.length - 1]);
    return r;
  }

  function criar() {
    const rand = gerador(1977);
    const M = {
      ESCALA, LW, ACOST, R_ROT, ILHA, ANEL,
      cidades: [], estradas: [], porId: {},
      predios: [], campos: [], arvores: [], placas: [], radares: [], postos: [], lotes: [], vagas: [], hoteis: [],
      semaforos: [], postes: [], estacionados: [], caixas: [], circulos: [], reservas: [], ruas: [], empresas: [], plaquinhas: [],
      limites: null,
    };

    // ---------- cidades ----------
    for (const c of CIDADES) {
      const p = xy(c.lat, c.lon);
      const cid = Object.assign({}, c, p, { urbano: 220 + c.porte * 110, estradas: [] });
      M.cidades.push(cid); M.porId[c.id] = cid;
    }

    // ---------- estradas ----------
    for (const def of ESTRADAS) {
      const A = M.porId[def.de], B = M.porId[def.para];
      const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
      const nx = -dz / L, nz = dx / L;
      const ctrl = [{ x: A.x, z: A.z }];
      [0.22, 0.5, 0.78].forEach((t) => {
        const off = (rand() * 2 - 1) * L * def.curva;
        ctrl.push({ x: A.x + dx * t + nx * off, z: A.z + dz * t + nz * off });
      });
      ctrl.push({ x: B.x, z: B.z });
      let pts = spline(ctrl);
      // corta as pontas dentro das rotatórias
      pts = pts.filter((p) => Math.hypot(p.x - A.x, p.z - A.z) >= R_ROT && Math.hypot(p.x - B.x, p.z - B.z) >= R_ROT);
      let s = 0;
      pts.forEach((p, i) => {
        if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
        p.s = s;
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l;
        p.nx = -p.tz; p.nz = p.tx;                  // direita de quem vai de A para B
      });
      const med = def.faixas > 1 ? 2 : 0;
      const e = Object.assign({}, def, {
        idx: M.estradas.length, A, B, pts, L: s, med,
        hw: def.faixas * LW + med + ACOST,        // meia-largura (até a borda do acostamento)
        hwPista: def.faixas * LW + med,           // meia-largura só das faixas
      });
      M.estradas.push(e);
      M.porId[e.id] = e;
      const p0 = pts[0], p1 = pts[pts.length - 1];
      A.estradas.push({ e, ponta: "ini", ang: Math.atan2(p0.z - A.z, p0.x - A.x) });
      B.estradas.push({ e, ponta: "fim", ang: Math.atan2(p1.z - B.z, p1.x - B.x) });
    }

    // ---------- índice espacial dos pontos das estradas ----------
    const CEL = 50, grade = new Map();
    const ch = (i, j) => i * 100003 + j;
    M.estradas.forEach((e) => e.pts.forEach((p, i) => {
      const k = ch(Math.floor(p.x / CEL), Math.floor(p.z / CEL));
      if (!grade.has(k)) grade.set(k, []);
      grade.get(k).push([e, i]);
    }));
    // ponto de estrada mais próximo (busca nas células vizinhas)
    M.localizar = function (x, z, raioCelulas) {
      const ci = Math.floor(x / CEL), cj = Math.floor(z / CEL), r = raioCelulas || 1;
      let melhor = null, md = Infinity;
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
        const l = grade.get(ch(i, j));
        if (!l) continue;
        for (const [e, k] of l) {
          const p = e.pts[k], d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
          if (d < md) { md = d; melhor = [e, k]; }
        }
      }
      if (!melhor) return null;
      const [e, k] = melhor, p = e.pts[k];
      // projeta no segmento para ter s e deslocamento lateral precisos
      const lat = (x - p.x) * p.nx + (z - p.z) * p.nz;
      const lon = (x - p.x) * p.tx + (z - p.z) * p.tz;
      return { e, i: k, s: Math.max(0, Math.min(e.L, p.s + lon)), lat, dist: Math.abs(lat), p };
    };
    M.cidadeEm = (x, z, raio) => M.cidades.find((c) => Math.hypot(c.x - x, c.z - z) < (raio || R_ROT));
    // distância (descontada a meia-largura) até a estrada mais próxima
    M.folgaEstrada = function (x, z) {
      const l = M.localizar(x, z, 2);
      let f = l ? l.dist - l.e.hw : 999;
      for (const c of M.cidades) f = Math.min(f, Math.hypot(c.x - x, c.z - z) - R_ROT);
      const r = M.localizarRua(x, z);
      if (r) f = Math.min(f, r.dist - r.e.hw - CALCADA);
      return f;
    };
    // rua da cidade mais próxima (as ruas são retas: projeta direto no segmento)
    M.localizarRua = function (x, z) {
      let melhor = null;
      for (const r of M.ruas) {
        const dx = x - r.x0, dz = z - r.z0, lon = dx * r.tx + dz * r.tz;
        if (lon < -3 || lon > r.L + r.balao.r + 3) continue;
        const lat = dx * r.nx + dz * r.nz;
        let dist = Math.abs(lat);
        if (lon > r.L) dist = Math.max(0, Math.hypot(x - r.balao.x, z - r.balao.z) - (r.balao.r - r.hw));   // no balão de retorno
        if (!melhor || dist < melhor.dist) melhor = { e: r, s: Math.max(0, Math.min(r.L, lon)), lat, dist, rua: true };
      }
      return melhor;
    };
    M.pontoEm = function (e, s) {
      const pts = e.pts;
      s = Math.max(0, Math.min(e.L, s));
      let lo = 0, hi = pts.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s <= s) lo = m; else hi = m; }
      const a = pts[lo], b = pts[hi], t = (s - a.s) / Math.max(1e-6, b.s - a.s);
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: a.tx + (b.tx - a.tx) * t, tz: a.tz + (b.tz - a.tz) * t, nx: a.nx + (b.nx - a.nx) * t, nz: a.nz + (b.nz - a.nz) * t };
    };
    // centro da faixa k (0 = faixa da direita) para quem anda no sentido dir (+1: A→B, -1: B→A)
    M.offsetFaixa = (e, k) => e.med + (e.faixas - 0.5 - k) * LW;
    M.pontoFaixa = function (e, s, dir, k) {
      const p = M.pontoEm(e, s), off = M.offsetFaixa(e, k) * dir;
      return { x: p.x + p.nx * off, z: p.z + p.nz * off, ang: Math.atan2(p.tz * dir, p.tx * dir) };
    };
    // limite de velocidade num ponto da estrada (dentro da cidade: 50; Campinas: 60)
    M.limite = function (e, s) {
      if (s < e.A.urbano - R_ROT) return e.A.porte >= 3 ? 60 : 50;
      if (e.L - s < e.B.urbano - R_ROT) return e.B.porte >= 3 ? 60 : 50;
      return e.vel;
    };
    M.urbano = (e, s) => s < e.A.urbano - R_ROT || e.L - s < e.B.urbano - R_ROT;

    const reservar = (x, z, r) => M.reservas.push({ x, z, r });
    const livre = (x, z, r) => M.reservas.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + r);
    const caixa = (o) => { M.caixas.push(o); return o; };

    // ---------- semáforos (com faixa de pedestre) na entrada de cada cidade ----------
    for (const e of M.estradas) {
      for (const [cid, sBase, dirChegada] of [[e.A, 140, -1], [e.B, e.L - 140, 1]]) {
        if (e.L < 700) continue;
        const sm = { e, s: sBase, cidade: cid, atraso: Math.floor(rand() * 40), linhas: { 1: sBase - 7, "-1": sBase + 7 } };
        M.semaforos.push(sm);
        void dirChegada;
      }
    }

    // ---------- postos (um por cidade, à direita de quem sai da cidade) ----------
    M.cidades.forEach((c, ci) => {
      const ref = c.estradas[ci % c.estradas.length];
      const e = ref.e, saindo = ref.ponta === "ini" ? 1 : -1;
      const s = ref.ponta === "ini" ? 210 : e.L - 210;
      const p = M.pontoEm(e, s);
      const lado = saindo;                         // direita de quem sai
      const off = e.hw + 14;
      const cx = p.x + p.nx * off * lado, cz = p.z + p.nz * off * lado;
      const ang = Math.atan2(p.tz, p.tx);
      const posto = { cidade: c, nome: "Posto " + c.nome, x: cx, z: cz, ang, comp: 40, larg: 22, e, s, lado };
      M.postos.push(posto);
      reservar(cx, cz, 30);
      // bombas (ilhas) e loja: obstáculos
      const loc = (a, b) => ({ x: cx + Math.cos(ang) * a - Math.sin(ang) * b * lado, z: cz + Math.sin(ang) * a + Math.cos(ang) * b * lado });
      posto.bombas = [-7, 7].map((a) => { const q = loc(a, 0); return caixa({ tipo: "bomba", x: q.x, z: q.z, ang, comp: 4, larg: 1.2, alt: 1.6 }); });
      const lj = loc(0, 8.5);
      posto.loja = caixa({ tipo: "loja", x: lj.x, z: lj.z, ang, comp: 16, larg: 5, alt: 4.2, letreiro: "CONVENIÊNCIA" });
      // pontos de parada ao lado das bombas
      posto.paradas = [-7, 7].flatMap((a) => [-2.6, 2.6].map((b) => ({ ...loc(a, b), ang })));
    });

    // ---------- pontos de entrega (estacionamento com vagas) do outro lado ----------
    M.cidades.forEach((c, ci) => {
      const ref = c.estradas[(ci + 1) % c.estradas.length];
      const e = ref.e;
      const s = ref.ponta === "ini" ? 300 : e.L - 300;
      const lado = ref.ponta === "ini" ? -1 : 1;    // esquerda de quem sai = direita de quem chega
      const p = M.pontoEm(e, s), ang = Math.atan2(p.tz, p.tx);
      const off = e.hw + 13;
      const cx = p.x + p.nx * off * lado, cz = p.z + p.nz * off * lado;
      const lote = { cidade: c, nome: "Centro de entregas " + c.nome, x: cx, z: cz, ang, comp: 34, larg: 20, e, s, lado };
      M.lotes.push(lote);
      reservar(cx, cz, 26);
      const fx = Math.cos(ang), fz = Math.sin(ang), rx = -fz * lado, rz = fx * lado;   // r aponta para longe da estrada
      const angVaga = Math.atan2(rz, rx);
      for (let k = 0; k < 5; k++) {
        const a = -11.2 + k * 5.6;
        const vx = cx + fx * a + rx * 4, vz = cz + fz * a + rz * 4;
        const vaga = { cidade: c, lote, x: vx, z: vz, ang: angVaga, comp: 5.4, larg: 2.9, n: k + 1 };
        if (k === 1 || k === 3) {
          M.estacionados.push({ x: vx, z: vz, ang: angVaga + (rand() < 0.5 ? 0 : PI), modelo: rand() < 0.5 ? "sedan" : "hatch", cor: ["#c0392b", "#7f8c8d", "#ecf0f1", "#2c3e50"][k % 4] });
          caixa({ tipo: "carro", x: vx, z: vz, ang: angVaga, comp: 4.3, larg: 1.8, alt: 1.4, invisivel: true });
        } else M.vagas.push(vaga);
      }
      const gx = cx + rx * 12.5, gz = cz + rz * 12.5;
      lote.galpao = caixa({ tipo: "galpao", x: gx, z: gz, ang, comp: 30, larg: 6, alt: 6, letreiro: "ENTREGAS" });
    });

    // ---------- hotéis (manobrista): na estrada do posto, do outro lado da pista ----------
    const NOMES_HOTEL = { an: "Hotel Nogueirense", co: "Cosmópolis Plaza Hotel", pa: "Paulínia Palace Hotel", ca: "Grand Hotel Campinas", ho: "Pousada das Flores", ja: "Jaguariúna Park Hotel" };
    M.cidades.forEach((c, ci) => {
      const ref = c.estradas[ci % c.estradas.length];
      const e = ref.e;
      const s = ref.ponta === "ini" ? 235 : e.L - 235;
      const lado = ref.ponta === "ini" ? -1 : 1;        // oposto ao posto
      const p = M.pontoEm(e, s), ang = Math.atan2(p.tz, p.tx);
      const off = e.hw + 14;
      const cx = p.x + p.nx * off * lado, cz = p.z + p.nz * off * lado;
      const fx = Math.cos(ang), fz = Math.sin(ang), rx = -fz * lado, rz = fx * lado;   // r: para longe da estrada
      const loc = (a, b) => ({ x: cx + fx * a + rx * b, z: cz + fz * a + rz * b });
      const hotel = { cidade: c, nome: NOMES_HOTEL[c.id] || "Hotel " + c.nome, x: cx, z: cz, ang, comp: 44, larg: 22, e, s, lado, rx, rz, vagas: [] };
      reservar(cx, cz, 32);
      // portaria: embarque e desembarque, paralela à estrada, na frente da porta
      hotel.entrada = Object.assign(loc(-11, 6), { ang, comp: 6.6, larg: 3.3, hotel, entrada: true });
      // vagas dos clientes (perpendiculares e apertadas) e a vaga do manobrista
      const angVaga = Math.atan2(rz, rx);
      for (let k = 0; k < 5; k++) hotel.vagas.push(Object.assign(loc(4 + k * 3.4, 5.6), { ang: angVaga, comp: 5.4, larg: 2.9, n: k + 1, hotel }));
      hotel.vagaFunc = Object.assign(loc(-19.2, 5.6), { ang: angVaga, comp: 5.4, larg: 2.9, n: 0, hotel });
      const pr = loc(-2, 16);
      hotel.predio = caixa({ tipo: "hotel", x: pr.x, z: pr.z, ang, comp: 36, larg: 9, alt: c.porte >= 3 ? 26 : c.porte === 2 ? 19 : 13, letreiro: "HOTEL" });
      M.hoteis.push(hotel);
    });

    // ---------- radares ----------
    for (const e of M.estradas) {
      if (e.L < 1500) continue;
      M.radares.push({ e, s: e.L * 0.5, dir: 1 }, { e, s: e.L * 0.62, dir: -1 });
    }

    // ---------- placas ----------
    // distância (m) entre cidades pela rede (para as placas de direção)
    const distCid = {};
    M.cidades.forEach((c) => {
      const d = {}; d[c.id] = 0;
      const fila = [c];
      const viz = (x) => x.estradas.map((r) => [r.ponta === "ini" ? r.e.B : r.e.A, r.e.L + 2 * R_ROT]);
      while (fila.length) {
        fila.sort((a, b) => d[a.id] - d[b.id]);
        const u = fila.shift();
        for (const [v, l] of viz(u)) if (d[v.id] === undefined || d[u.id] + l < d[v.id]) { d[v.id] = d[u.id] + l; fila.push(v); }
      }
      distCid[c.id] = d;
    });
    M.distCid = distCid;
    for (const e of M.estradas) {
      for (const dir of [1, -1]) {
        const orig = dir > 0 ? e.A : e.B, dest = dir > 0 ? e.B : e.A;
        const sEm = (d) => (dir > 0 ? d : e.L - d);
        const placa = (tipo, d, extra) => {
          const s = sEm(d);
          if (s < 20 || s > e.L - 20) return;
          const p = M.pontoEm(e, s), off = (e.hw + 2.2) * dir;
          M.placas.push(Object.assign({ tipo, e, s, dir, x: p.x + p.nx * off, z: p.z + p.nz * off, ang: Math.atan2(p.tz * dir, p.tx * dir) }, extra));
        };
        // placa de direção: próxima cidade e a seguinte pelo melhor caminho
        const restante = e.L - (orig.urbano + 40) + R_ROT;
        const km = (m) => Math.round(m / 100) / 10;
        const linhas = [{ nome: dest.nome, km: km(restante) }];
        const depois = M.cidades.filter((c) => c !== dest && c !== orig && distCid[orig.id][c.id] > distCid[orig.id][dest.id] && Math.abs(distCid[dest.id][c.id] + distCid[orig.id][dest.id] - distCid[orig.id][c.id]) < 1)
          .sort((a, b) => distCid[orig.id][a.id] - distCid[orig.id][b.id])[0];
        if (depois) linhas.push({ nome: depois.nome, km: km(restante + distCid[dest.id][depois.id]) });
        placa("direcao", orig.urbano + 40, { linhas, sigla: e.sigla, rodovia: e.nome });
        placa("velocidade", orig.urbano + 90, { valor: e.vel });
        placa("velocidade", e.L - (dest.urbano - R_ROT) - 20 + R_ROT, { valor: dest.porte >= 3 ? 60 : 50 });
        placa("cidade", e.L - (dest.urbano - R_ROT) - 5 + R_ROT, { nome: dest.nome });
        if (e.L > 1400) placa("km", e.L / 2, { texto: (e.sigla || "Estrada") + " · " + dest.nome + " " + (Math.round(e.L / 200) / 10).toLocaleString("pt-BR") + " km" });
      }
    }
    for (const r of M.radares) {
      const p = M.pontoEm(r.e, r.s), off = (r.e.hw + 1.8) * r.dir;
      r.x = p.x + p.nx * off; r.z = p.z + p.nz * off; r.ang = Math.atan2(p.tz * r.dir, p.tx * r.dir);
      const sAviso = r.s - r.dir * 150;
      const q = M.pontoEm(r.e, sAviso);
      M.placas.push({ tipo: "radar", e: r.e, s: sAviso, dir: r.dir, x: q.x + q.nx * off, z: q.z + q.nz * off, ang: r.ang, valor: r.e.vel });
    }
    M.placas.forEach((p) => reservar(p.x, p.z, 2));

    // ---------- ruas das cidades: saem da rodovia, têm calçada e terminam num balão de retorno ----------
    const NOMES_RUA = ["Rua XV de Novembro", "Rua Sete de Setembro", "Av. Brasil", "Rua Tiradentes", "Rua Dom Pedro II", "Rua das Flores", "Av. Independência",
      "Rua São Paulo", "Rua Santos Dumont", "Rua José Bonifácio", "Rua Rui Barbosa", "Rua Treze de Maio", "Rua Floriano Peixoto", "Rua Duque de Caxias",
      "Rua Marechal Deodoro", "Rua Campos Sales", "Av. Santa Isabel", "Rua Barão do Rio Branco", "Rua Quintino Bocaiúva", "Rua Bento Gonçalves",
      "Rua Padre Anchieta", "Rua General Osório", "Av. Ipiranga", "Rua Visconde de Mauá", "Rua Princesa Isabel", "Rua Benjamin Constant", "Rua Cel. Silva Teles", "Rua do Comércio"];
    let nRua = 0;
    const longeDeRuas = (x, z, folga) => { const q = M.localizarRua(x, z); return !q || q.dist > folga; };
    for (const c of M.cidades) {
      let nomes = NOMES_RUA.slice().sort(() => rand() - 0.5), usados = 0;
      for (const ref of c.estradas) {
        const e = ref.e;
        for (let d = 75, k = 0; d < c.urbano - 45; d += 70 + rand() * 40, k++) {
          for (const lado of (c.porte >= 2 ? [1, -1] : [k % 2 ? 1 : -1])) {
            const s0 = ref.ponta === "ini" ? d : e.L - d;
            if (M.semaforos.some((sm) => sm.e === e && Math.abs(sm.s - s0) < 30)) continue;
            const q = M.pontoEm(e, s0);
            const tx = q.nx * lado, tz = q.nz * lado, x0 = q.x + tx * e.hw, z0 = q.z + tz * e.hw;
            const L = 95 + rand() * 55 + c.porte * 22;
            let ok = true;
            for (let t = 6; t <= L + 10 && ok; t += 6) {
              const x = x0 + tx * t, z = z0 + tz * t;
              const l = M.localizar(x, z, 2);
              if (l && l.e !== e && l.dist < l.e.hw + 10) ok = false;                     // cruza outra rodovia
              else if (l && l.e === e && t > 12 && l.dist < e.hw + 4) ok = false;         // volta para a mesma
              else if (M.cidades.some((cc) => Math.hypot(cc.x - x, cc.z - z) < R_ROT + 12)) ok = false;
              else if (!livre(x, z, 6)) ok = false;                                         // posto, hotel, placas...
              else if (!longeDeRuas(x, z, 16)) ok = false;
            }
            if (!ok) continue;
            const nx = -tz, nz = tx, pts = [];
            for (let t = 0; t <= L + 0.01; t += Math.min(PASSO, L - t || PASSO)) { pts.push({ x: x0 + tx * t, z: z0 + tz * t, s: t, tx, tz, nx, nz }); if (L - t < 1e-6) break; }
            if (pts[pts.length - 1].s < L - 0.01) pts.push({ x: x0 + tx * L, z: z0 + tz * L, s: L, tx, tz, nx, nz });
            const nome = nomes[usados++ % nomes.length];
            const rua = { id: "r" + nRua++, tipo: "rua", nome, sigla: "", cidade: c, A: c, B: c, e0: e, s0, lado, x0, z0, tx, tz, nx, nz, pts, L,
              faixas: 1, med: 0, hwPista: 3.3, hw: 3.6, vel: 40, curva: 0,
              balao: { x: x0 + tx * (L + 6), z: z0 + tz * (L + 6), r: 9 } };
            M.ruas.push(rua);
            for (let t = 0; t <= L; t += 8) reservar(x0 + tx * t, z0 + tz * t, rua.hw + CALCADA);
            reservar(rua.balao.x, rua.balao.z, rua.balao.r + CALCADA);
            // placa com o nome da rua na esquina e postes dos dois lados
            M.plaquinhas.push({ x: x0 + tx * 3 + nx * (rua.hw + 1.2), z: z0 + tz * 3 + nz * (rua.hw + 1.2), ang: Math.atan2(tz, tx), nome });
            for (let t = 20, i = 0; t < L; t += 34, i++) {
              const ld = i % 2 ? 1 : -1, off = rua.hw + 1.1;
              M.postes.push({ x: x0 + tx * t + nx * off * ld, z: z0 + tz * t + nz * off * ld, ang: Math.atan2(-nz * ld, -nx * ld) });
            }
          }
        }
      }
    }
    M.plaquinhas.forEach((p) => M.circulos.push({ x: p.x, z: p.z, r: 0.12, tipo: "placa" }));

    // ---------- delegacia, empresas e o marco de cada cidade (na beira das ruas) ----------
    // nomes próprios do jogo, inspirados nos tipos de empresa que todo mundo conhece
    const EMPRESAS = [
      { cat: "mercado", nome: "Supermercado Bom Preço", comp: 34, larg: 20, alt: 7, cor: 0xe9e4d8, letra: "#ffe600", fundo: "#0f7a3a" },
      { cat: "lanche", nome: "Mega Burguer", comp: 16, larg: 12, alt: 5, cor: 0xf2e2c4, letra: "#ffd200", fundo: "#c8161d" },
      { cat: "banco", nome: "Banco Paulistano", comp: 16, larg: 12, alt: 8, cor: 0xd9dde3, letra: "#ffffff", fundo: "#0d3c8c" },
      { cat: "farmacia", nome: "Drogaria Saúde+", comp: 14, larg: 11, alt: 5, cor: 0xf4f4f4, letra: "#ffffff", fundo: "#0a8f4c" },
      { cat: "loja", nome: "Magazine Popular", comp: 24, larg: 15, alt: 8, cor: 0xe8e8ec, letra: "#ffffff", fundo: "#1b4fbf" },
      { cat: "padaria", nome: "Padaria Pão Quente", comp: 13, larg: 10, alt: 5, cor: 0xf3dfb5, letra: "#5a2d0c", fundo: "#f6c453" },
      { cat: "pecas", nome: "Auto Peças Nacional", comp: 18, larg: 12, alt: 6, cor: 0xcfcfcf, letra: "#ffffff", fundo: "#e0601b" },
      { cat: "academia", nome: "Academia Força Total", comp: 18, larg: 12, alt: 7, cor: 0x3a3a3f, letra: "#111111", fundo: "#ffcc00" },
    ];
    const MARCOS = {
      an: { cat: "ceramica", nome: "Cerâmica Nogueirense", comp: 40, larg: 22, alt: 9, cor: 0xb5653a, letra: "#ffffff", fundo: "#7a3418" },
      co: { cat: "usina", nome: "Usina de Açúcar e Etanol", comp: 46, larg: 24, alt: 12, cor: 0xc8c2b4, letra: "#ffffff", fundo: "#2f7d32" },
      pa: { cat: "refinaria", nome: "Refinaria de Petróleo", comp: 50, larg: 30, alt: 8, cor: 0xb9bec6, letra: "#ffffff", fundo: "#0e5c2f" },
      ca: { cat: "shopping", nome: "Shopping Campinas", comp: 52, larg: 30, alt: 14, cor: 0xe9e9ee, letra: "#ffffff", fundo: "#7a1fa2" },
      ho: { cat: "flores", nome: "Cooperativa de Flores", comp: 40, larg: 22, alt: 7, cor: 0xf4ecdc, letra: "#ffffff", fundo: "#c2185b" },
      ja: { cat: "fabrica", nome: "Fábrica de Bebidas", comp: 46, larg: 26, alt: 11, cor: 0xd5d8dc, letra: "#ffffff", fundo: "#b71c1c" },
    };
    // lote na beira de uma rua: s ao longo dela, lado ±1
    function lote(rua, s, lado, def, recuo) {
      const off = rua.hw + CALCADA + 1.5 + (recuo || 0) + def.larg / 2;
      const x = rua.x0 + rua.tx * s + rua.nx * off * lado, z = rua.z0 + rua.tz * s + rua.nz * off * lado;
      const raio = Math.hypot(def.comp, def.larg) / 2;
      if (!livre(x, z, raio * 0.75)) return null;
      const ql = M.localizar(x, z, 2);
      if (ql && ql.dist < ql.e.hw + raio * 0.6 + 4) return null;
      const qr = M.localizarRua(x, z);
      if (qr && qr.e !== rua && qr.dist < qr.e.hw + raio * 0.6 + 3) return null;
      // frente virada para a rua (-r aponta para a calçada)
      const rx = rua.nx * lado, rz = rua.nz * lado;
      return { x, z, ang: Math.atan2(rua.tz, rua.tx), rx, rz, raio };
    }
    for (const c of M.cidades) {
      const ruas = M.ruas.filter((r) => r.cidade === c).sort((a, b) => b.L - a.L);
      if (!ruas.length) continue;
      const lista = [{ cat: "delegacia", nome: "Delegacia de Polícia", comp: 22, larg: 13, alt: 7, cor: 0xeef1f6, letra: "#ffffff", fundo: "#14306b" }];
      if (MARCOS[c.id]) lista.push(MARCOS[c.id]);
      const sorteio = EMPRESAS.slice().sort(() => rand() - 0.5).slice(0, 2 + c.porte);
      lista.push(...sorteio);
      let iRua = 0;
      for (const def of lista) {
        let colocado = null;
        for (let t = 0; t < 24 && !colocado; t++) {
          const rua = ruas[(iRua + t) % ruas.length];
          const s = Math.min(rua.L - def.comp / 2 - 4, 22 + def.comp / 2 + rand() * Math.max(1, rua.L - def.comp - 30));
          if (s < def.comp / 2 + 10) continue;
          const lado = rand() < 0.5 ? 1 : -1;
          const q = lote(rua, s, lado, def, def.cat === "delegacia" ? 6 : def.comp > 30 ? 6 : 2);
          if (q) colocado = { rua, s, lado, q };
        }
        iRua++;
        if (!colocado) continue;
        const { rua, s, lado, q } = colocado;
        const emp = Object.assign({}, def, { cidade: c, rua, s, lado, x: q.x, z: q.z, ang: q.ang, rx: q.rx, rz: q.rz });
        emp.predio = caixa({ tipo: "empresa", x: q.x, z: q.z, ang: q.ang, comp: def.comp, larg: def.larg, alt: def.alt });
        const nRes = M.reservas.length;
        reservar(q.x, q.z, q.raio * 0.8);
        // delegacia: duas viaturas paradas na frente (no recuo)
        if (def.cat === "delegacia") for (const a of [-4, 3]) {
          const vx = q.x - q.rx * (def.larg / 2 + 3) + rua.tx * a, vz = q.z - q.rz * (def.larg / 2 + 3) + rua.tz * a;
          M.estacionados.push({ x: vx, z: vz, ang: q.ang, modelo: "sedan", cor: "#f4f4f4", giroflex: "policia" });
          caixa({ tipo: "carro", x: vx, z: vz, ang: q.ang, comp: 4.5, larg: 1.85, alt: 1.4, invisivel: true });
        }
        // marcos: tanques, chaminés e o moinho ficam atrás do prédio (e também batem)
        const atras = (d, lat) => ({ x: q.x + q.rx * (def.larg / 2 + d) + rua.tx * lat, z: q.z + q.rz * (def.larg / 2 + d) + rua.tz * lat });
        const ex = [];
        if (def.cat === "refinaria") { for (const l of [-16, -5, 6]) ex.push(Object.assign(atras(8, l), { tipo: "tanque", r: 4.6, h: 9 })); ex.push(Object.assign(atras(7, 17), { tipo: "tocha", r: 0.8, h: 30 })); }
        if (def.cat === "usina") { ex.push(Object.assign(atras(5, -12), { tipo: "chamine", r: 1.3, h: 30 }), Object.assign(atras(5, -6), { tipo: "chamine", r: 1.3, h: 26 }), Object.assign(atras(8, 10), { tipo: "tanque", r: 4, h: 10 })); }
        if (def.cat === "ceramica") ex.push(Object.assign(atras(4, 12), { tipo: "chamine", r: 1.5, h: 22, tijolo: true }));
        if (def.cat === "fabrica") for (const l of [-12, -5, 2]) ex.push(Object.assign(atras(6, l), { tipo: "silo", r: 2.8, h: 14 }));
        if (def.cat === "flores") ex.push(Object.assign(atras(8, 13), { tipo: "moinho", r: 3, h: 15 }));
        for (const o of ex) {
          if (!M.reservas.slice(0, nRes).every((r) => Math.hypot(r.x - o.x, r.z - o.z) > r.r + o.r * 0.5)) continue;   // ignora o próprio prédio
          if (M.localizar(o.x, o.z, 2) && M.localizar(o.x, o.z, 2).dist < M.localizar(o.x, o.z, 2).e.hw + o.r + 2) continue;
          reservar(o.x, o.z, o.r + 3);
          M.circulos.push({ x: o.x, z: o.z, r: o.r, tipo: "predio" });
          (emp.extras = emp.extras || []).push(o);
        }
        M.empresas.push(emp);
      }
    }

    // ---------- postes de luz (zonas urbanas) ----------
    for (const e of M.estradas) {
      for (let s = 15; s < e.L; s += 40) {
        if (!M.urbano(e, s)) continue;
        const p = M.pontoEm(e, s), lado = Math.floor(s / 40) % 2 ? 1 : -1, off = (e.hw + 1.2) * lado;
        if (M.hoteis.some((h) => h.e === e && h.lado === lado && Math.abs(h.s - s) < h.comp / 2 + 3)) continue;   // entrada do hotel livre
        M.postes.push({ x: p.x + p.nx * off, z: p.z + p.nz * off, ang: Math.atan2(-p.nz * lado, -p.nx * lado) });
      }
    }
    // rotatórias também iluminadas
    for (const c of M.cidades) for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 2 * PI + 0.3;
      if (c.estradas.some((r) => Math.abs(Math.atan2(Math.sin(a - r.ang), Math.cos(a - r.ang))) < 0.45)) continue;
      M.postes.push({ x: c.x + Math.cos(a) * (R_ROT + 2), z: c.z + Math.sin(a) * (R_ROT + 2), ang: a + PI });
    }

    // ---------- prédios das cidades ----------
    for (const c of M.cidades) {
      const alturaMax = c.porte === 3 ? 42 : c.porte === 2 ? 18 : 10;
      const passo = 26;
      for (let r = R_ROT + 22; r < c.urbano * 0.9; r += passo) {
        const n = Math.floor((2 * PI * r) / passo);
        for (let k = 0; k < n; k++) {
          if (rand() > 0.72) continue;
          const a = (k / n) * 2 * PI + r * 0.01;
          const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
          const comp = 10 + rand() * 9, larg = 9 + rand() * 7;
          const raio = Math.hypot(comp, larg) / 2;
          if (M.folgaEstrada(x, z) < raio + 6 || !livre(x, z, raio + 2)) continue;
          const perto = 1 - r / c.urbano;
          const alt = 4 + rand() * 3 + (rand() < perto ? rand() * alturaMax * perto : 0);
          // vira de frente para a estrada mais próxima
          const l = M.localizar(x, z, 2);
          const ang = l ? Math.atan2(l.p.tz, l.p.tx) : a;
          M.predios.push(caixa({ tipo: "predio", x, z, ang, comp, larg, alt, variante: Math.floor(rand() * 5), cidade: c.id }));
          reservar(x, z, raio * 0.6);
        }
      }
    }

    // ---------- limites do mapa ----------
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    M.cidades.forEach((c) => { x0 = Math.min(x0, c.x); z0 = Math.min(z0, c.z); x1 = Math.max(x1, c.x); z1 = Math.max(z1, c.z); });
    M.limites = { x0: x0 - 700, z0: z0 - 700, x1: x1 + 700, z1: z1 + 700 };

    // ---------- zona rural: canaviais, laranjais, eucaliptais, pastos ----------
    const L = M.limites, CAMPO = 150;
    for (let gx = L.x0; gx < L.x1; gx += CAMPO) {
      for (let gz = L.z0; gz < L.z1; gz += CAMPO) {
        const x = gx + CAMPO / 2 + (rand() - 0.5) * 20, z = gz + CAMPO / 2 + (rand() - 0.5) * 20;
        if (M.cidades.some((c) => Math.hypot(c.x - x, c.z - z) < c.urbano + 60)) continue;
        const folga = M.folgaEstrada(x, z);
        if (folga < 30 || folga > 520) continue;      // longe das estradas ninguém vê (neblina)
        const w = Math.min(CAMPO - 14, (folga - 8) * 2), d = CAMPO - 14 - rand() * 20;
        if (w < 40) continue;
        const sorteio = rand();
        let tipo = sorteio < 0.55 ? "cana" : sorteio < 0.67 ? "laranja" : sorteio < 0.78 ? "eucalipto" : "pasto";
        if ((tipo === "laranja" || tipo === "eucalipto") && folga > 260) tipo = "pasto";
        const campo = { tipo, x, z, comp: w, larg: Math.min(d, (folga - 8) * 2), ang: 0 };
        M.campos.push(campo);
        if (tipo === "eucalipto" || tipo === "laranja") {
          const esp = tipo === "eucalipto" ? 8 : 9;
          for (let a = -campo.comp / 2 + 3; a < campo.comp / 2 - 3; a += esp) for (let b = -campo.larg / 2 + 3; b < campo.larg / 2 - 3; b += esp) {
            M.arvores.push({ tipo, x: x + a + (rand() - 0.5) * 1.2, z: z + b + (rand() - 0.5) * 1.2, s: 0.8 + rand() * 0.45 });
          }
        }
      }
    }
    // árvores soltas na beira das estradas (zona rural)
    for (const e of M.estradas) for (let s = 30; s < e.L - 30; s += 23 + rand() * 40) {
      if (M.urbano(e, s) || rand() < 0.45) continue;
      const p = M.pontoEm(e, s), lado = rand() < 0.5 ? 1 : -1, off = (e.hw + 7 + rand() * 12) * lado;
      const x = p.x + p.nx * off, z = p.z + p.nz * off;
      if (M.folgaEstrada(x, z) < 5 || !livre(x, z, 3)) continue;
      M.arvores.push({ tipo: "comum", x, z, s: 0.9 + rand() * 0.6 });
    }
    // árvores de tronco grosso são obstáculos (as dos pomares/eucaliptais também)
    M.arvores.forEach((a) => M.circulos.push({ x: a.x, z: a.z, r: a.tipo === "laranja" ? 0.9 : 0.45, tipo: "arvore" }));
    // canteiro das rotatórias
    M.cidades.forEach((c) => M.circulos.push({ x: c.x, z: c.z, r: ILHA, tipo: "rotatoria" }));
    // postes também batem
    M.postes.forEach((p) => M.circulos.push({ x: p.x, z: p.z, r: 0.18, tipo: "poste" }));
    M.placas.forEach((p) => M.circulos.push({ x: p.x, z: p.z, r: 0.15, tipo: "placa" }));

    // ---------- pontos para saber onde o carro está ----------
    M.ondeEsta = function (x, z) {
      const c = M.cidadeEm(x, z, R_ROT + 2);
      if (c) return { tipo: "rotatoria", cidade: c, asfalto: true };
      for (const p of M.postos) if (Fisica.pontoNaCaixa(x, z, p, 2)) return { tipo: "posto", posto: p, asfalto: true, cidade: p.cidade };
      for (const l of M.lotes) if (Fisica.pontoNaCaixa(x, z, l, 2)) return { tipo: "lote", lote: l, asfalto: true, cidade: l.cidade };
      for (const h of M.hoteis) if (Fisica.pontoNaCaixa(x, z, h, 2)) return { tipo: "hotel", hotel: h, asfalto: true, cidade: h.cidade };
      const l = M.localizar(x, z, 1);
      if (l && l.dist <= l.e.hw + 0.6) {
        const cid = M.cidades.find((cc) => Math.hypot(cc.x - x, cc.z - z) < cc.urbano);
        return { tipo: "estrada", loc: l, e: l.e, s: l.s, asfalto: true, acostamento: l.dist > l.e.hwPista, contramao: l.e.faixas === 1 ? null : null, cidade: cid };
      }
      const lr = M.localizarRua(x, z);
      if (lr && lr.dist <= lr.e.hw + 0.4) return { tipo: "rua", rua: lr.e, loc: lr, s: lr.s, asfalto: true, cidade: lr.e.cidade };
      if (lr && lr.dist <= lr.e.hw + CALCADA) return { tipo: "calcada", rua: lr.e, asfalto: true, cidade: lr.e.cidade };
      const cid = M.cidades.find((cc) => Math.hypot(cc.x - x, cc.z - z) < cc.urbano);
      return { tipo: "terra", asfalto: false, cidade: cid, loc: l };
    };

    // ponto de partida: na rotatória de saída de Artur Nogueira, no acostamento da SP-332 sentido Cosmópolis
    const e0 = M.porId.zv1, p0 = M.pontoFaixa(e0, 70, 1, 0), q0 = M.pontoEm(e0, 70);
    M.inicio = { x: q0.x + q0.nx * (e0.hwPista + 1.2), z: q0.z + q0.nz * (e0.hwPista + 1.2), ang: p0.ang };
    return M;
  }

  // estado do semáforo: ciclo de 40 s (26 verde, 4 amarelo, 10 vermelho para os carros)
  function estadoSemaforo(sm, t) {
    const tt = (((t + sm.atraso) % 40) + 40) % 40;
    return tt < 26 ? "verde" : tt < 30 ? "amarelo" : "vermelho";
  }

  global.Mapa = { criar, estadoSemaforo, CIDADES, ESTRADAS, xy, CALCADA };
})(typeof window !== "undefined" ? window : globalThis);
