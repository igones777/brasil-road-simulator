// =====================================================================
//  A PÉ — sair do veículo e andar: W/A/S/D andam em relação à câmera
//  (o mouse gira a câmera), Shift corre, Espaço pula. Esbarra em prédios,
//  postes, árvores e carros, e pode ser derrubado por um carro.
//  Só dados e física (nada de 3D): a cena desenha.
// =====================================================================
(function (global) {
  "use strict";
  const ANDAR = 1.6, CORRER = 5.4, RAIO = 0.32, GIRO = 2.8, PULO = 4.2, GRAV = 9.8;
  const norm = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  // porta do motorista: do lado esquerdo do veículo, um pouco à frente do meio
  function porta(c) {
    const S = Fisica.ficha(c), d = S.larg / 2 + 0.75, frente=S.capacidade?S.comp/2-1.2:.2;
    return { x: c.x + Math.sin(c.ang) * d + Math.cos(c.ang) * frente, z: c.z - Math.cos(c.ang) * d + Math.sin(c.ang) * frente };
  }
  function sair(c) {
    const p = porta(c);
    return { x: p.x, z: p.z, ang: c.ang, camAng: c.ang, v: 0, vx: 0, vz: 0, y: 0, vy: 0, andou: 0, caidoAte: -1, caido: false, cam: 2 };
  }
  // perto o bastante para entrar? (até ~2,8 m da lataria)
  function pertoDoVeiculo(pe, c) {
    const S = Fisica.ficha(c);
    if(S.articulacao)return Fisica.corpos(c).some(b=>Fisica.pontoNaCaixa(pe.x,pe.z,b,2.2));
    const dx = pe.x - c.x, dz = pe.z - c.z;
    const lx = dx * Math.cos(c.ang) + dz * Math.sin(c.ang), lz = -dx * Math.sin(c.ang) + dz * Math.cos(c.ang);
    return Math.abs(lx) < S.comp / 2 + 2.2 && Math.abs(lz) < S.larg / 2 + 2.2;
  }

  // empurra o círculo da pessoa para fora de uma caixa {x, z, ang, comp, larg}
  function sairDaCaixa(pe, o) {
    const ca = Math.cos(o.ang), sa = Math.sin(o.ang);
    const dx = pe.x - o.x, dz = pe.z - o.z;
    const lx = dx * ca + dz * sa, lz = -dx * sa + dz * ca;
    const hx = o.comp / 2 + RAIO, hz = o.larg / 2 + RAIO;
    if (Math.abs(lx) >= hx || Math.abs(lz) >= hz) return false;
    const px = hx - Math.abs(lx), pz = hz - Math.abs(lz);
    let nx = 0, nz = 0;
    if (px < pz) nx = Math.sign(lx) * px; else nz = Math.sign(lz) * pz;
    pe.x += nx * ca - nz * sa; pe.z += nx * sa + nz * ca;
    return true;
  }

  // ent = {frente, tras, esquerda, direita, correr, pular, girar (-1..1, teclado), camAng}
  // camAng: para onde a câmera olha. Frente/trás/lados são em relação a ela, e o corpo
  // vira suave para o lado em que anda. moveis = carros (caixas que se mexem)
  function atualizar(pe, ent, dt, colisor, moveis, relogio) {
    pe.caido = pe.caidoAte > relogio;
    if (pe.vx === undefined) { pe.vx = pe.vz = pe.y = pe.vy = 0; }
    let atropelado = null;
    if (ent.girar) pe.camAng = norm((pe.camAng === undefined ? pe.ang : pe.camAng) + ent.girar * GIRO * dt);
    const ref = ent.camAng !== undefined ? ent.camAng : pe.camAng !== undefined ? pe.camAng : pe.ang;
    const noChao = pe.y <= 0.001;
    if (!pe.caido) {
      const f = (ent.frente ? 1 : 0) - (ent.tras ? 1 : 0), l = (ent.direita ? 1 : 0) - (ent.esquerda ? 1 : 0);
      let ax = 0, az = 0;
      if (f || l) {
        const dir = ref + Math.atan2(l, f);
        const vel = ent.correr ? CORRER : ANDAR;
        ax = Math.cos(dir) * vel; az = Math.sin(dir) * vel;
        // o corpo vira para onde anda (rápido, mas não de estalo)
        const d = norm(dir - pe.ang); pe.ang = norm(pe.ang + Math.sign(d) * Math.min(Math.abs(d), 11 * dt));
      }
      const k = noChao ? 12 : 2.5;                       // no ar quase não dá para mudar a direção
      pe.vx += (ax - pe.vx) * Math.min(1, k * dt); pe.vz += (az - pe.vz) * Math.min(1, k * dt);
      if (ent.pular && noChao) { pe.vy = PULO; pe.pulos = (pe.pulos || 0) + 1; }
    } else { pe.vx *= Math.exp(-8 * dt); pe.vz *= Math.exp(-8 * dt); }
    pe.x += pe.vx * dt; pe.z += pe.vz * dt;
    if (pe.y > 0 || pe.vy > 0) { pe.vy -= GRAV * dt; pe.y = Math.max(0, pe.y + pe.vy * dt); if (pe.y === 0) { pe.vy = 0; pe.pousou = relogio; } }
    pe.v = Math.hypot(pe.vx, pe.vz);
    pe.andou += pe.v * dt;
    // obstáculos fixos
    for (const o of colisor.vizinhos(pe.x, pe.z)) {
      if (o.circulo) {
        const dx = pe.x - o.x, dz = pe.z - o.z, d = Math.hypot(dx, dz), lim = o.r + RAIO;
        if (d < lim && d > 0) { pe.x = o.x + (dx / d) * lim; pe.z = o.z + (dz / d) * lim; }
      } else if (o.cantos !== undefined || o.comp) sairDaCaixa(pe, o);
    }
    // carros: esbarra; se vier rápido, derruba
    for (const m of moveis) {
      if (!m || Math.abs(m.x - pe.x) > 8 || Math.abs(m.z - pe.z) > 8) continue;
      if (sairDaCaixa(pe, m) && Math.abs(m.v || 0) > 2.5 && !pe.caido) { pe.caidoAte = relogio + 3.2; pe.caido = true; atropelado = m; }
    }
    return { atropelado };
  }

  global.Ape = { sair, porta, pertoDoVeiculo, atualizar, ANDAR, CORRER };
})(typeof window !== "undefined" ? window : globalThis);
