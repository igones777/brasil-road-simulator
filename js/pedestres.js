// =====================================================================
//  PEDESTRES E CICLISTAS — gente andando na calçada das cidades (e
//  atravessando na faixa quando o sinal fecha para os carros) e
//  bicicletas no acostamento das estradas. Só existem perto do jogador.
//  Só dados e movimento (nada de 3D): a cena desenha, a física colide.
// =====================================================================
(function (global) {
  "use strict";
  const CORES_ROUPA = ["#c0392b", "#2980b9", "#27ae60", "#f1c40f", "#8e44ad", "#ecf0f1", "#111111", "#e67e22", "#16a085", "#d35400", "#7f8c8d", "#e84393"];
  const CORES_BIKE = ["#c0392b", "#111111", "#2980b9", "#f1c40f", "#ecf0f1", "#27ae60"];
  const PELES=["#f3d1b1","#d9a47d","#a96f4e","#75452f","#42291f","#c98d65"];
  const CABELOS=["#241a15","#4a2d20","#171717","#8b5a2b","#b88a4b"];
  const CALCAS=["#26364c","#41464c","#272727","#72533d","#344b68"];

  function criar(M, opcoes) {
    opcoes = opcoes || {};
    const rand = opcoes.rand || Math.random;
    const lista = [];
    let proxId = 1;
    const sortear = (l) => l[Math.floor(rand() * l.length)];

    // lugar na estrada: pedestre na calçada (depois do acostamento), bicicleta no acostamento
    function posicionar(p) {
      const q = M.pontoEm(p.e, p.s);
      if (p.tipo === "bike") {
        const off = (p.e.hwPista + 1.0) * p.dir;
        p.x = q.x + q.nx * off; p.z = q.z + q.nz * off;
        p.ang = Math.atan2(q.tz * p.dir, q.tx * p.dir);
      } else {
        const off = p.lat * p.lado;
        p.x = q.x + q.nx * off; p.z = q.z + q.nz * off;
        p.ang = p.fase === "atravessando" ? Math.atan2(-q.nz * p.lado, -q.nx * p.lado) : Math.atan2(q.tz * p.dir, q.tx * p.dir);
      }
    }

    // Cada trecho de calçada termina antes do asfalto da transversal.
    const esquina = (e, s) => e.cortes?.some(k => Math.abs(s-k.s) < k.hw + 3.5);

    function criarPessoa(tipo, e, s, dir) {
      const p = {
        id: "p" + (Pedestres.serie = (Pedestres.serie || 0) + 1), tipo, e, s, dir, v: 0, x: 0, z: 0, ang: 0, andou: rand() * 10,
        cor: sortear(CORES_ROUPA), corBike: sortear(CORES_BIKE),
        aparencia:{pele:sortear(PELES),camisa:sortear(CORES_ROUPA),calca:sortear(CALCAS),tenis:sortear(["#eeeeee","#222222","#c6c6c6"]),cabelo:sortear(CABELOS),corte:sortear(["curto","raspado","cacheado","comprido"]),rosto:sortear(["oval","redondo","quadrado"])},
        caido: 0, batido: -99, fase: "andando",
        comp: tipo === "bike" ? 1.75 : 0.5, larg: tipo === "bike" ? 0.6 : 0.5,
      };
      if (tipo === "bike") {
        if (lista.some((o) => o.tipo === "bike" && o.e === e && o.dir === dir && Math.abs(o.s - s) < 20)) return null;
        p.v = 4 + rand() * 2.5;                  // 15 a 23 km/h
      } else {
        p.v = 1.1 + rand() * 0.5;                // passo de gente
        p.lado = rand() < 0.5 ? 1 : -1;
        p.lat = e.hw + 2.0 + rand() * 0.9;       // calçada
        p.calcada = p.lat;
      }
      posicionar(p);
      lista.push(p);
      return p;
    }

    function nascer(tipo, perto, min, max) {
      // Ao entrar numa cidade, inclua um pedestre perto de uma faixa visível.
      if (tipo === "pedestre" && !lista.some(p => p.tipo === tipo)) {
        for (const sm of M.semaforos) {
          const q = M.pontoEm(sm.e, sm.s);
          const d = Math.hypot(q.x-perto.x, q.z-perto.z);
          if (d < min || d > max) continue;
          const p = criarPessoa(tipo, sm.e, sm.s, 1);
          p.fase = "esperando"; p.sm = sm; p.ultimaFaixa = sm;
          return p;
        }
      }
      for (let t = 0; t < 30; t++) {
        // pedestres também andam nas calçadas das ruas da cidade
        const naRua = tipo === "pedestre" && M.ruas && M.ruas.length && rand() < 0.78;
        const e = naRua ? M.ruas[Math.floor(rand() * M.ruas.length)] : M.estradas[Math.floor(rand() * M.estradas.length)];
        const s = 20 + rand() * (e.L - 40);
        if (tipo === "pedestre" && (!M.urbano(e, s) || esquina(e, s))) continue;
        const q = M.pontoEm(e, s), d = Math.hypot(q.x - perto.x, q.z - perto.z);
        if (d < min || d > max) continue;
        const dir = rand() < 0.5 ? 1 : -1;
        const p = criarPessoa(tipo, e, s, dir);
        if (p) return p;
      }
      return null;
    }

    // sinal vermelho para os carros = verde para quem atravessa
    function vermelhoParaCarros(sm, tempo) { return Mapa.estadoSemaforo(sm, tempo) === "vermelho"; }

    function atualizar(dt, jogador, hora, tempoSemaforo,todos=[jogador]) {
      const dia = hora > 6 && hora < 20;
      const alvoPed = Math.round((dia ? 24 : 8) * (opcoes.densidade === undefined ? 1 : opcoes.densidade));
      const alvoBike = Math.round((dia ? 9 : 3) * (opcoes.densidade === undefined ? 1 : opcoes.densidade));
      // some quem ficou longe; nasce gente nova fora da vista
      for (let i = lista.length - 1; i >= 0; i--) {
        const p = lista[i];
        if (todos.every(j=>Math.hypot(p.x-j.x,p.z-j.z)>380) || (p.caido && p.caido > 8)) lista.splice(i, 1);
      }
      const locais=lista.filter(p=>Math.hypot(p.x-jogador.x,p.z-jogador.z)<=380);
      let nPed=locais.filter(p=>p.tipo==="pedestre").length,nBike=locais.length-nPed;
      for (let k = 0; k < 3 && nPed < alvoPed; k++) if (nascer("pedestre", jogador, 90, 330)) nPed++;
      for (let k = 0; k < 2 && nBike < alvoBike; k++) if (nascer("bike", jogador, 120, 340)) nBike++;

      for (const p of lista) {
        if (p.caido) { p.caido += dt; continue; }
        if (p.tipo === "bike") {
          p.s += p.v * p.dir * dt;
          p.andou += p.v * dt;
          if (p.s < 8 || p.s > p.e.L - 8) { p.caido = 99; continue; }      // chegou na rotatória: some
          posicionar(p);
          continue;
        }
        // pedestre
        if (p.fase === "andando") {
          p.s += p.v * p.dir * dt;
          p.andou += p.v * dt;
          const margem = p.e.tipo === "rua" ? 4 : 30;
          if (esquina(p.e, p.s) || !M.urbano(p.e, p.s) || p.s < margem || p.s > p.e.L - margem) { p.dir = -p.dir; p.s += p.v * p.dir * dt * 2; }
          // chegou numa faixa de pedestre: às vezes atravessa
          const sm = M.semaforos.find((x) => x.e === p.e && Math.abs(x.s - p.s) < 0.8);
          if (sm && p.ultimaFaixa !== sm && rand() < 0.6) { p.fase = "esperando"; p.sm = sm; p.s = sm.s; }
          p.ultimaFaixa = sm;
        } else if (p.fase === "esperando") {
          if (vermelhoParaCarros(p.sm, tempoSemaforo)) p.fase = "atravessando";
        } else if (p.fase === "atravessando") {
          // anda para o outro lado; se o sinal abrir no meio, apressa o passo
          const pressa = vermelhoParaCarros(p.sm, tempoSemaforo) ? 1 : 1.8;
          p.lat -= p.v * pressa * dt;
          p.andou += p.v * pressa * dt;
          if (p.lat <= -p.calcada) { p.lado = -p.lado; p.lat = p.calcada; p.fase = "andando"; }
        }
        posicionar(p);
      }
    }

    // o jogador atropelou: a pessoa cai e some depois de uns segundos
    function derrubar(p) { if (!p.caido) p.caido = 0.001; }

    return { lista, atualizar, derrubar };
  }

  global.Pedestres = { criar };
})(typeof window !== "undefined" ? window : globalThis);
