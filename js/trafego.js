// =====================================================================
//  TRÂNSITO — carros, caminhões, ônibus, motos, polícia e ambulância
//  controlados pelo computador. Andam na faixa da direita, mantêm
//  distância de quem vai à frente (inclusive do jogador), respeitam o
//  semáforo, dão preferência na rotatória, usam a seta, ultrapassam pela
//  esquerda nas pistas duplas e voltam para a direita.
//  Só existem carros perto do jogador (nascem e somem longe da vista).
// =====================================================================
(function (global) {
  "use strict";
  const PI = Math.PI;
  const TIPOS = [
    // modelo, comp, larg, peso no sorteio, fator de velocidade
    ["hatch", 4.0, 1.75, 30, 1], ["sedan", 4.5, 1.82, 22, 1.03], ["suv", 4.7, 1.92, 10, 1], ["picape", 5.3, 1.95, 8, 0.97],
    ["van", 5.0, 2.0, 5, 0.92], ["caminhao", 9.5, 2.45, 12, 0.8], ["onibus", 12, 2.5, 5, 0.85], ["moto", 2.1, 0.8, 6, 1.05],
    ["policia", 4.5, 1.82, 1.2, 1.05], ["ambulancia", 5.0, 2.0, 0.8, 1.1],
    ["cupe", 4.4, 1.85, 1.6, 1.12], ["muscle", 4.8, 1.92, 1, 1.1], ["super", 4.5, 1.95, 0.5, 1.15],
    ["trail", 2.15, 0.85, 2.5, 1.02], ["esportiva", 2.05, 0.75, 1.2, 1.12],
    ["besouro", 4.08, 1.55, 3, 0.9], ["quadrado", 3.69, 1.55, 5, 0.98], ["classico", 4.8, 1.76, 1.5, 1], ["kombi", 4.3, 1.72, 2, 0.85],
    ["turbojp", 4.6, 1.8, 0.8, 1.1], ["hothatch", 4.25, 1.8, 1.5, 1.08], ["mini", 3.55, 1.63, 2, 1],
  ];
  const CORES = ["#ecf0f1", "#bdc3c7", "#7f8c8d", "#2c3e50", "#111111", "#c0392b", "#2980b9", "#27ae60", "#f39c12", "#8e44ad", "#d35400", "#95a5a6"];
  const SOMA = TIPOS.reduce((a, t) => a + t[3], 0);

  function criar(M, opcoes) {
    opcoes = opcoes || {};
    const rand = opcoes.rand || Math.random;
    const carros = [];
    let proxId = 1;
    const estado = { tempo: 0 };

    function sortearTipo() {
      let r = rand() * SOMA;
      for (const t of TIPOS) { r -= t[3]; if (r <= 0) return t; }
      return TIPOS[0];
    }

    function posicionar(car) {
      if (car.fase === "via" || car.fase === "rua") {
        const p = M.pontoEm(car.e, car.s), off = car.off * car.dir;
        car.x = p.x + p.nx * off; car.z = p.z + p.nz * off;
        car.ang = Math.atan2(p.tz * car.dir, p.tx * car.dir) + car.desvio;
      } else {
        const pt = pontoNoCaminho(car.cam, car.cs);
        car.x = pt.x; car.z = pt.z; car.ang = pt.ang;
      }
    }

    function nascer(perto, longeMin, longeMax) {
      for (let tent = 0; tent < 25; tent++) {
        const e = M.estradas[Math.floor(rand() * M.estradas.length)];
        const s = 30 + rand() * (e.L - 60);
        const p = M.pontoEm(e, s);
        const d = Math.hypot(p.x - perto.x, p.z - perto.z);
        if (d < longeMin || d > longeMax) continue;
        const dir = rand() < 0.5 ? 1 : -1;
        const k = e.faixas > 1 && rand() < 0.3 ? 1 : 0;
        if (carros.some((o) => o.fase === "via" && o.e === e && o.dir === dir && Math.abs(o.s - s) < 30)) continue;
        const t = sortearTipo();
        const especial = t[0] === "policia" || t[0] === "ambulancia";
        const car = {
          id: proxId++, tipo: t[0], modelo: especial ? (t[0] === "policia" ? "sedan" : "van") : t[0], comp: t[1], larg: t[2],
          cor: t[0] === "policia" ? "#f4f4f4" : t[0] === "ambulancia" ? "#ffffff" : t[0] === "onibus" ? ["#1f6fb2", "#d8d8d8", "#c0392b"][Math.floor(rand() * 3)] : CORES[Math.floor(rand() * CORES.length)],
          giroflex: t[0] === "policia" ? "policia" : t[0] === "ambulancia" ? "ambulancia" : null,
          fator: t[4] * (0.88 + rand() * 0.2),
          e, s, dir, k, off: M.offsetFaixa(e, k), alvoOff: M.offsetFaixa(e, k), desvio: 0,
          fase: "via", cam: null, cs: 0, v: 0, x: 0, z: 0, ang: 0,
          seta: 0, freando: false, andou: 0, parado: 0, esperando: 0, batido: -99, comprometido: false,
        };
        car.v = Math.min(M.limite(e, s) / 3.6, 25) * car.fator * 0.8;
        posicionar(car);
        carros.push(car);
        return car;
      }
      return null;
    }

    // ---------- trânsito das ruas da cidade ----------
    const TIPOS_RUA = TIPOS.filter((t) => !["caminhao", "onibus", "ambulancia", "policia"].includes(t[0]));
    const SOMA_RUA = TIPOS_RUA.reduce((a, t) => a + t[3], 0);
    function nascerRua(ruas, perto) {
      for (let tent = 0; tent < 12; tent++) {
        const r = ruas[Math.floor(rand() * ruas.length)];
        const s = 8 + rand() * (r.L - 14), dir = rand() < 0.5 ? 1 : -1;
        const p = M.pontoEm(r, s);
        if (Math.hypot(p.x - perto.x, p.z - perto.z) < 45) continue;
        if (carros.some((o) => o.e === r && Math.abs(o.s - s) < 14)) continue;
        let q = rand() * SOMA_RUA, t = TIPOS_RUA[0];
        for (const tt of TIPOS_RUA) { q -= tt[3]; if (q <= 0) { t = tt; break; } }
        const car = {
          id: proxId++, tipo: t[0], modelo: t[0], comp: t[1], larg: t[2], cor: CORES[Math.floor(rand() * CORES.length)], giroflex: null,
          fator: 0.75 + rand() * 0.25, e: r, s, dir, k: 0, off: M.offsetFaixa(r, 0), alvoOff: M.offsetFaixa(r, 0), desvio: 0,
          fase: "rua", cam: null, cs: 0, v: 3, x: 0, z: 0, ang: 0, seta: 0, freando: false, andou: 0, parado: 0, esperando: 0, batido: -99, comprometido: false,
        };
        posicionar(car); carros.push(car);
        return car;
      }
      return null;
    }
    // volta no balão de retorno (anti-horário, como numa rotatória) e desce a rua de novo
    function montarBalao(car) {
      const r = car.e, B = r.balao, rr = B.r - 3.4;
      const ent = M.pontoFaixa(r, r.L, 1, 0), sai = M.pontoFaixa(r, r.L, -1, 0);
      const tIn = Math.atan2(ent.z - B.z, ent.x - B.x), tOut = Math.atan2(sai.z - B.z, sai.x - B.x);
      let delta = (((tIn - tOut) % (2 * PI)) + 2 * PI) % (2 * PI);
      if (delta < 0.6) delta += 2 * PI;
      const pts = [{ x: ent.x, z: ent.z }];
      for (let a = tIn - 0.35; a >= tIn - delta + 0.35; a -= 0.2) pts.push({ x: B.x + Math.cos(a) * rr, z: B.z + Math.sin(a) * rr });
      pts.push({ x: sai.x, z: sai.z });
      let s = 0;
      pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; });
      return { pts, total: s, e2: r, dir2: -1, s2: r.L, fase2: "rua", balao: true };
    }

    // ---------- caminhos pela rotatória ----------
    function montarRotatoria(car) {
      const e = car.e, cid = car.dir > 0 ? e.B : e.A;
      const opcoes = cid.estradas.filter((r) => r.e !== e);
      const escolha = opcoes.length ? opcoes[Math.floor(rand() * opcoes.length)] : cid.estradas[0];
      const e2 = escolha.e, dir2 = escolha.ponta === "ini" ? 1 : -1, s2 = dir2 > 0 ? 0 : e2.L;
      const ent = M.pontoFaixa(e, car.dir > 0 ? e.L : 0, car.dir, 0);
      const sai = M.pontoFaixa(e2, s2, dir2, 0);
      const tIn = Math.atan2(ent.z - cid.z, ent.x - cid.x), tOut = Math.atan2(sai.z - cid.z, sai.x - cid.x);
      let delta = (((tIn - tOut) % (2 * PI)) + 2 * PI) % (2 * PI);
      if (delta < 0.6) delta += 2 * PI;
      const pts = [{ x: ent.x, z: ent.z }];
      const a0 = tIn - 0.3, a1 = tIn - delta + 0.3;
      for (let a = a0; a >= a1; a -= 0.12) pts.push({ x: cid.x + Math.cos(a) * M.ANEL, z: cid.z + Math.sin(a) * M.ANEL });
      pts.push({ x: sai.x, z: sai.z });
      let s = 0;
      pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; });
      // seta: direita se a saída é a primeira (curva curta), esquerda se dá a volta
      car.seta = delta < 2.2 ? 1 : -1;
      return { pts, total: s, cid, tIn, e2, dir2, s2 };
    }
    function pontoNoCaminho(cam, s) {
      const pts = cam.pts;
      for (let k = 1; k < pts.length; k++) if (pts[k].s >= s) {
        const a = pts[k - 1], b = pts[k], t = (s - a.s) / Math.max(1e-6, b.s - a.s);
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, ang: Math.atan2(b.z - a.z, b.x - a.x) };
      }
      const a = pts[pts.length - 2], b = pts[pts.length - 1];
      return { x: b.x, z: b.z, ang: Math.atan2(b.z - a.z, b.x - a.x) };
    }
    // a rotatória está livre perto da minha entrada? (quem já circula tem preferência)
    function rotatoriaLivre(car, jogador) {
      const e = car.e, cid = car.dir > 0 ? e.B : e.A;
      const ent = M.pontoFaixa(e, car.dir > 0 ? e.L : 0, car.dir, 0);
      const tIn = Math.atan2(ent.z - cid.z, ent.x - cid.x);
      const ocupa = (x, z) => {
        const d = Math.hypot(x - cid.x, z - cid.z);
        if (d > M.R_ROT + 1) return false;
        const t = Math.atan2(z - cid.z, x - cid.x);
        const atras = (((t - tIn) % (2 * PI)) + 2 * PI) % (2 * PI);   // quanto "antes" da minha entrada
        return atras < 1.3 || atras > 2 * PI - 0.35;
      };
      for (const o of carros) if (o !== car && o.fase === "rot" && o.cam.cid === cid && ocupa(o.x, o.z)) return false;
      if (jogador && ocupa(jogador.x, jogador.z)) return false;
      return true;
    }

    // ---------- semáforo à frente ----------
    function semaforoAFrente(car) {
      let melhor = null;
      for (const sm of M.semaforos) {
        if (sm.e !== car.e) continue;
        const linha = sm.linhas[car.dir];
        const d = (linha - car.s) * car.dir;
        if (d > -1 && d < 90 && (!melhor || d < melhor.d)) melhor = { sm, d };
      }
      return melhor;
    }

    // ---------- líder (quem está à frente na mesma faixa) ----------
    function lider(car, jogador) {
      let melhor = null;
      const por = (o, gap, v) => { if (!melhor || gap < melhor.gap) melhor = { o, gap, v }; };
      const fx = Math.cos(car.ang), fz = Math.sin(car.ang);
      // perto (rotatória, mudança de estrada): olha uma caixa à frente
      const geometrico = (o, x, z, v, comp, larg) => {
        const dx = x - car.x, dz = z - car.z;
        const frente = dx * fx + dz * fz, lado = Math.abs(-dx * fz + dz * fx);
        if (frente <= 0 || frente > 30 || lado > (larg + car.larg) / 2 + 0.3) return;
        por(o, frente - (comp + car.comp) / 2, v);
      };
      for (const o of carros) {
        if (o === car || Math.abs(o.x - car.x) > 130 || Math.abs(o.z - car.z) > 130) continue;
        if (car.fase === "via" && o.fase === "via" && o.e === car.e) {
          if (o.dir !== car.dir || Math.abs(o.off - car.off) > (o.larg + car.larg) / 2 + 0.2) continue;
          const d = (o.s - car.s) * car.dir;
          if (d > 0 && d < 130) por(o, d - (o.comp + car.comp) / 2, o.v);
        } else geometrico(o, o.x, o.z, o.v * Math.cos(o.ang - car.ang), o.comp, o.larg);
      }
      if (jogador) for(const J of jogador.partes || [jogador]) {
        const l = J.loc;
        if (car.fase === "via" && l && l.e === car.e && l.dist < l.e.hw + 1) {
          if (Math.abs(l.lat * car.dir - car.off) < (J.larg + car.larg) / 2 + 0.3) {
            const d = (l.s - car.s) * car.dir;
            if (d > 0 && d < 130) por(null, d - (J.comp + car.comp) / 2, J.v * Math.cos(J.ang - car.ang));
          }
        } else geometrico(null, J.x, J.z, J.v * Math.cos(J.ang - car.ang), J.comp, J.larg);
      }
      return melhor;
    }

    function faixaLivre(car, k, jogador) {
      const off = M.offsetFaixa(car.e, k);
      for (const o of carros) {
        if (o === car || o.fase !== "via" || o.e !== car.e || o.dir !== car.dir) continue;
        if (Math.abs(o.off - off) > 2.5) continue;
        const d = (o.s - car.s) * car.dir;
        if (d > -30 && d < 45) return false;
      }
      if (jogador) {
        const l = jogador.loc;
        if (l && l.e === car.e && Math.abs(l.lat * car.dir - off) < 2.6) {
          const d = (l.s - car.s) * car.dir;
          if (d > -35 && d < 45) return false;
        }
      }
      return true;
    }

    // jogador = {x, z, ang, v, comp, larg}
    function atualizar(dt, jogador, quantidade, todos=[jogador]) {
      const perto=(c,r)=>Math.hypot(c.x-jogador.x,c.z-jogador.z)<r;
      for(const j of todos)j.loc=M.localizar(j.x,j.z,1);
      estado.tempo += dt;

      // nasce/some perto do jogador
      for (let i = carros.length - 1; i >= 0; i--) {
        const c = carros[i];
        if (todos.every(j=>Math.hypot(c.x-j.x,c.z-j.z)>1200)) carros.splice(i, 1);
      }
      let novos = 0;
      const naVia = carros.filter((c) => perto(c,1201) && c.fase !== "rua" && !(c.cam && c.cam.balao)).length;
      while (naVia + novos < quantidade && novos < 3) { if (!nascer(jogador, estado.tempo < 1 ? 60 : 450, 1000)) break; novos++; }
      // ruas da cidade: alguns carros subindo e descendo perto do jogador
      if (M.ruas && quantidade > 0) {
        const ruasPerto = M.ruas.filter((r) => Math.hypot(r.x0 - jogador.x, r.z0 - jogador.z) < 420);
        let nRua = carros.filter((c) => perto(c,1201) && (c.fase === "rua" || (c.cam && c.cam.balao))).length;
        const alvo = Math.min(12, Math.round(ruasPerto.length * 1.6 * (quantidade / 28)));
        for (let k = 0; k < 2 && nRua < alvo && ruasPerto.length; k++) if (nascerRua(ruasPerto, jogador)) nRua++;
        for (let i = carros.length - 1; i >= 0; i--) if (carros[i].remover) carros.splice(i, 1);
      }

      for (const car of carros) {
        const jogador=todos.reduce((a,b)=>Math.hypot(a.x-car.x,a.z-car.z)<Math.hypot(b.x-car.x,b.z-car.z)?a:b);
        let vAlvo;
        if (car.fase === "via") {
          vAlvo = (M.limite(car.e, car.s) / 3.6) * car.fator;
          const fim = car.dir > 0 ? car.e.L : 0, dist = (fim - car.s) * car.dir;
          // chegando na rotatória: reduz e dá preferência
          if (dist < 70) vAlvo = Math.min(vAlvo, 7 + dist * 0.25);
          if (dist < 8 && !rotatoriaLivre(car, jogador)) vAlvo = Math.min(vAlvo, Math.sqrt(Math.max(0, 2 * 3 * (dist - 1.5))));
          // semáforo
          const sf = semaforoAFrente(car);
          if (sf) {
            const cor = Mapa.estadoSemaforo(sf.sm, estado.tempo);
            if (cor === "verde") car.comprometido = false;
            if (cor === "amarelo" && !car.comprometido) car.comprometido = sf.d < (car.v * car.v) / (2 * 3.5) + 1;
            if (cor === "vermelho" || (cor === "amarelo" && !car.comprometido)) vAlvo = Math.min(vAlvo, Math.sqrt(Math.max(0, 2 * 3.5 * (sf.d - 1))));
          }
          // ultrapassagem (pista dupla) e volta para a direita
          if (car.e.faixas > 1 && Math.abs(car.off - car.alvoOff) < 0.1) {
            const l = lider(car, jogador);
            if (car.k === 0 && l && l.gap < 50 && l.v < vAlvo - 3 && faixaLivre(car, 1, jogador)) { car.k = 1; car.alvoOff = M.offsetFaixa(car.e, 1); car.seta = -1; car.tSeta = 3; }
            else if (car.k === 1 && (!l || l.gap > 60) && faixaLivre(car, 0, jogador) && estado.tempo % 2 < dt * 2) { car.k = 0; car.alvoOff = M.offsetFaixa(car.e, 0); car.seta = 1; car.tSeta = 3; }
          }
        } else if (car.fase === "rua") {
          vAlvo = (car.e.vel / 3.6) * car.fator;
          let pare;
          for(const s of car.e.paradas?.[car.dir] || []){
            if((s-car.s)*car.dir-car.comp/2 >= -1 && (pare===undefined || (s-pare)*car.dir<0)) pare=s;
          }
          if(car.ultimoPare!==pare || car.sentidoPare!==car.dir){
            car.ultimoPare=pare; car.sentidoPare=car.dir; car.tempoPare=0; car.pareCumprido=false;
          }
          if (pare !== undefined && !car.pareCumprido) {
            const falta = (pare-car.s)*car.dir - car.comp/2;
            if (falta >= -1 && falta < 30) {
              vAlvo = Math.min(vAlvo,Math.sqrt(7*Math.max(0,falta-0.35)));
              if (car.v < 0.1 && falta < 1) {
                car.tempoPare = (car.tempoPare || 0) + dt;
                if (car.tempoPare >= 1) { car.pareCumprido = true; car.tempoPare = 0; }
              }
            }
          }
          const fim = car.dir > 0 ? car.e.L : 0, dist = (fim - car.s) * car.dir;
          if (dist < 25) vAlvo = Math.min(vAlvo, 4 + dist * 0.3);            // chegando no balão ou na esquina
        } else vAlvo = car.cam && car.cam.balao ? 4.5 : 8;

        // segue quem vai à frente (também o jogador)
        const l = lider(car, jogador);
        if (l) {
          const seguro = 4 + car.v * 1.1;
          if (l.gap < seguro) vAlvo = Math.min(vAlvo, Math.max(0, l.v) * 0.9 + Math.max(0, (l.gap - 3)) * 0.35);
          if (l.gap < 2.5) vAlvo = 0;
        }
        // depois de uma batida fica parado um pouco (pisca-alerta)
        if (estado.tempo - car.batido < 6) { vAlvo = 0; car.alerta = true; } else car.alerta = false;
        // moto derrubada: piloto no chão por uns segundos
        if (car.derrubar) { car.derrubar = false; car.caidoAte = estado.tempo + 9; car.v = 0; }
        car.caido = car.caidoAte > estado.tempo;
        if (car.caido) { vAlvo = 0; car.v = 0; }

        const vAntes = car.v;
        if (car.v < vAlvo) car.v = Math.min(vAlvo, car.v + (car.tipo === "caminhao" || car.tipo === "onibus" ? 1.1 : 2.2) * dt);
        else car.v = Math.max(vAlvo, car.v - 6.5 * dt);
        car.freando = car.v < vAntes - 0.02 || car.v < 0.2;
        const anda = car.v * dt;
        car.andou += anda;
        if (car.tSeta > 0) { car.tSeta -= dt; if (car.tSeta <= 0 && car.fase === "via") car.seta = 0; }

        if (car.fase === "rua") {
          car.s += anda * car.dir;
          if (car.dir > 0 && car.s >= car.e.L) { car.s = car.e.L; car.cam = montarBalao(car); car.cs = 0; car.fase = "balao"; car.seta = -1; }
          else if (car.dir < 0 && car.s <= 1) {
            // chegou na esquina da rodovia: entra nela (some) se ninguém estiver vendo de perto; senão espera
            if (Math.hypot(car.x - jogador.x, car.z - jogador.z) > 70) car.remover = true;
            else { car.s = 1; car.v = 0; }
          }
        } else if (car.fase === "via") {
          // troca de faixa suave
          const dOff = car.alvoOff - car.off, passo = 1.1 * dt;
          car.off += Math.abs(dOff) < passo ? dOff : Math.sign(dOff) * passo;
          car.desvio = Math.abs(dOff) > 0.05 ? -Math.sign(dOff) * 0.06 * car.dir * car.dir : 0;
          car.s += anda * car.dir;
          const fim = car.dir > 0 ? car.e.L : 0;
          if ((fim - car.s) * car.dir <= 0) {
            car.s = fim;
            if (rotatoriaLivre(car, jogador) || car.esperando > 8) {
              car.cam = montarRotatoria(car); car.cs = 0; car.fase = "rot"; car.esperando = 0;
            } else { car.v = 0; car.esperando += dt; }
          }
        } else {
          car.cs += anda;
          if (car.cs >= car.cam.total) {
            const c = car.cam;
            car.e = c.e2; car.dir = c.dir2; car.s = c.s2 + (car.cs - c.total) * c.dir2;
            car.k = 0; car.off = car.alvoOff = M.offsetFaixa(car.e, 0);
            car.fase = c.fase2 || "via"; car.cam = null; car.tSeta = 1.2;
          }
        }
        posicionar(car);
        // efeito da batida: o carro é empurrado e roda; depois volta devagar para a faixa
        if (car.vbx || car.vbz || car.giroBat || car.dx || car.dz || car.angBat) {
          car.dx = (car.dx || 0) + (car.vbx || 0) * dt; car.dz = (car.dz || 0) + (car.vbz || 0) * dt;
          car.angBat = (car.angBat || 0) + (car.giroBat || 0) * dt;
          const at = Math.exp(-3 * dt);
          car.vbx = (car.vbx || 0) * at; car.vbz = (car.vbz || 0) * at; car.giroBat = (car.giroBat || 0) * at;
          if (estado.tempo - car.batido > 6 && !car.caido) {             // voltando para a faixa
            const volta = Math.exp(-0.9 * dt);
            car.dx *= volta; car.dz *= volta; car.angBat *= volta;
            if (Math.hypot(car.dx, car.dz) < 0.03 && Math.abs(car.angBat) < 0.01) car.dx = car.dz = car.angBat = 0;
          }
          car.x += car.dx; car.z += car.dz; car.ang += car.angBat;
        }
      }
    }

    function carga(hora) {
      // horário de pico: 7–9 h e 17–19 h; madrugada vazia
      if ((hora >= 7 && hora < 9) || (hora >= 17 && hora < 19)) return 44;
      if (hora >= 23 || hora < 5) return 12;
      return 28;
    }

    return { carros, estado, atualizar, carga, semaforo: (sm) => Mapa.estadoSemaforo(sm, estado.tempo) };
  }

  global.Trafego = { criar, TIPOS };
})(typeof window !== "undefined" ? window : globalThis);
