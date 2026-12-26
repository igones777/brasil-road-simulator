// =====================================================================
//  GPS — calcula a rota pela rede de estradas (Dijkstra), dá as
//  instruções ("na rotatória, pegue a 2ª saída…"), distância, tempo
//  estimado, recalcula quando o motorista sai da rota e fala (voz do
//  navegador, em português). Também desenha a telinha do painel.
// =====================================================================
(function (global) {
  "use strict";
  const PI = Math.PI;
  const normal = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // Onde o carro está na rede: {cidade} (rotatória) ou {e, s, dir}
  function posicaoNaRede(M, x, z, ang) {
    const m=M.morroEm?.(x,z);
    if(m){
      const [u,v]=m.local(x,z);
      if(u>=-10 && u<=190 && Math.abs(v)<=48)return {e:m.rua,s:m.rua.L,dir:-1,x,z,lat:v};
    }
    const c = M.cidadeEm(x, z, M.R_ROT + 3);
    if (c) return { cidade: c, x, z };
    const l = M.localizar(x, z, 3);
    if (!l) return null;
    const dir = Math.cos(ang) * l.p.tx + Math.sin(ang) * l.p.tz >= 0 ? 1 : -1;
    return { e: l.e, s: l.s, dir, x, z, lat: l.lat };
  }

  // destino: {cidade} ou {e, s, nome, x, z}
  function calcular(M, origem, destino) {
    if (!origem || !destino) return null;
    const R = M.R_ROT * 2;               // custo aproximado de atravessar uma rotatória
    const RETORNO = 400;                 // penalidade por fazer o retorno
    const dist = {}, veio = {}, fila = [];
    const empurrar = (id, d, de) => { if (dist[id] === undefined || d < dist[id]) { dist[id] = d; veio[id] = de; fila.push(id); } };
    let direto = null;
    if (origem.cidade) empurrar(origem.cidade.id, 0, null);
    else {
      const e = origem.e, frente = origem.dir > 0 ? e.L - origem.s : origem.s, tras = origem.dir > 0 ? origem.s : e.L - origem.s;
      empurrar((origem.dir > 0 ? e.B : e.A).id, frente, { tipo: "inicio", e, dir: origem.dir, s0: origem.s, retorno: false });
      empurrar((origem.dir > 0 ? e.A : e.B).id, tras + RETORNO, { tipo: "inicio", e, dir: -origem.dir, s0: origem.s, retorno: true });
      if (destino.e === e) {
        const d = destino.s - origem.s;
        if (d * origem.dir >= -5) direto = { custo: Math.abs(d), dir: origem.dir };
        else direto = { custo: Math.abs(d) + RETORNO, dir: -origem.dir, retorno: true };
      }
    }
    while (fila.length) {
      fila.sort((a, b) => dist[a] - dist[b]);
      const u = fila.shift(), cu = M.porId[u];
      for (const r of cu.estradas) {
        const outra = r.ponta === "ini" ? r.e.B : r.e.A;
        empurrar(outra.id, dist[u] + r.e.L + R, { tipo: "estrada", de: u, e: r.e, dir: r.ponta === "ini" ? 1 : -1 });
      }
    }
    // custo final para o destino
    let melhor = null;
    if (destino.cidade) {
      if (dist[destino.cidade.id] !== undefined) melhor = { custo: dist[destino.cidade.id], no: destino.cidade.id, ultimo: null };
    } else {
      for (const [no, sFinal, dir] of [[destino.e.A.id, destino.s, 1], [destino.e.B.id, destino.e.L - destino.s, -1]]) {
        // A avenida começa na rotatória e acaba no bairro. Só a ponta A é acesso.
        if (destino.e.acessoRodovia && dir===-1) continue;
        if (dist[no] === undefined) continue;
        const custo = dist[no] + sFinal + R / 2;
        if (!melhor || custo < melhor.custo) melhor = { custo, no, ultimo: { e: destino.e, dir } };
      }
    }
    if (direto && (!melhor || direto.custo <= melhor.custo)) {
      const passos = [{ tipo: "estrada", e: origem.e, dir: direto.dir, s0: origem.s, s1: destino.s, retorno: !!direto.retorno }];
      return montar(M, passos, destino);
    }
    if (!melhor) return null;
    // reconstrói o caminho
    const nos = [];
    let u = melhor.no;
    while (true) {
      const v = veio[u];
      nos.unshift({ no: u, via: v });
      if (!v || v.tipo === "inicio") break;
      u = v.de;
    }
    const passos = [];
    const primeiro = nos[0].via;
    if (primeiro && primeiro.tipo === "inicio") {
      passos.push({ tipo: "estrada", e: primeiro.e, dir: primeiro.dir, s0: primeiro.s0, s1: primeiro.dir > 0 ? primeiro.e.L : 0, retorno: primeiro.retorno });
    }
    nos.forEach((n, i) => {
      if (i > 0) { const v = n.via; passos.push({ tipo: "estrada", e: v.e, dir: v.dir, s0: v.dir > 0 ? 0 : v.e.L, s1: v.dir > 0 ? v.e.L : 0 }); }
      const prox = i + 1 < nos.length ? nos[i + 1].via : melhor.ultimo;
      if (prox) passos.push({ tipo: "rotatoria", cidade: M.porId[n.no], entrada: passos.length ? passos[passos.length - 1] : null, saida: prox });
    });
    if (melhor.ultimo) passos.push({ tipo: "estrada", e: melhor.ultimo.e, dir: melhor.ultimo.dir, s0: melhor.ultimo.dir > 0 ? 0 : melhor.ultimo.e.L, s1: destino.s });
    return montar(M, passos, destino);
  }

  // número da saída na rotatória (sentido anti-horário no mapa: o ângulo diminui)
  function numeroSaida(cidade, eEntrada, eSaida) {
    const refE = cidade.estradas.find((r) => r.e === eEntrada), refS = cidade.estradas.find((r) => r.e === eSaida);
    if (!refS) return 1;
    const aE = refE ? refE.ang : refS.ang + PI;
    const lista = cidade.estradas.filter((r) => r !== refE).map((r) => ({ r, d: ((aE - r.ang) % (2 * PI) + 2 * PI) % (2 * PI) })).sort((a, b) => a.d - b.d);
    return Math.max(1, lista.findIndex((o) => o.r === refS) + 1);
  }

  function montar(M, passos, destino) {
    let total = 0, tempo = 0;
    const pontos = [];
    passos.forEach((p, i) => {
      if (p.tipo === "estrada") {
        const comp = Math.abs(p.s1 - p.s0);
        p.comp = comp;
        total += comp;
        // tempo: trecho a trecho com o limite de cada parte
        const n = Math.max(1, Math.ceil(comp / 100));
        for (let k = 0; k < n; k++) {
          const s = p.s0 + (p.s1 - p.s0) * ((k + 0.5) / n);
          tempo += comp / n / (M.limite(p.e, s) / 3.6 * 0.92);
        }
        const passo = (p.s1 - p.s0 >= 0 ? 1 : -1) * 12;
        for (let s = p.s0; (passo > 0 ? s < p.s1 : s > p.s1); s += passo) pontos.push(M.pontoEm(p.e, s));
        pontos.push(M.pontoEm(p.e, p.s1));
      } else {
        total += M.R_ROT * 2; tempo += 8;
        const ant = passos[i - 1], prox = passos[i + 1];
        p.numero = numeroSaida(p.cidade, ant && ant.e, prox && prox.e);
        p.saidaNome = prox ? (prox.e.sigla ? prox.e.sigla + " " : "") + "sentido " + (prox.dir > 0 ? prox.e.B : prox.e.A).nome : "";
        if (!prox) p.saidaNome = "";
        pontos.push({ x: p.cidade.x, z: p.cidade.z });
      }
    });
    return { passos, total, tempo, pontos, destino, criadaEm: Date.now() };
  }

  // Quanto falta, qual a próxima manobra e se o carro ainda está na rota
  function progresso(M, rota, pos) {
    if (!rota || !pos) return null;
    // acha o passo atual
    let idx = -1;
    for (let i = 0; i < rota.passos.length; i++) {
      const p = rota.passos[i];
      if (pos.cidade && p.tipo === "rotatoria" && p.cidade === pos.cidade) { idx = i; break; }
      if (!pos.cidade && p.tipo === "estrada" && p.e === pos.e) {
        const lo = Math.min(p.s0, p.s1) - 30, hi = Math.max(p.s0, p.s1) + 30;
        if (pos.s >= lo && pos.s <= hi) { idx = i; break; }
      }
    }
    if (idx < 0) return { foraDaRota: true };
    const atual = rota.passos[idx];
    let falta = 0, ateManobra = 0;
    if (atual.tipo === "estrada") {
      const contra = !atual.retorno && pos.dir !== atual.dir;
      ateManobra = Math.abs(atual.s1 - pos.s);
      if ((atual.s1 - pos.s) * atual.dir < -20) return { foraDaRota: true };
      falta = ateManobra;
      for (let i = idx + 1; i < rota.passos.length; i++) falta += rota.passos[i].tipo === "estrada" ? rota.passos[i].comp : M.R_ROT * 2;
      const prox = rota.passos[idx + 1];
      return { idx, atual, prox, falta, ateManobra, contra, retorno: atual.retorno && pos.dir !== atual.dir, chegando: !prox };
    }
    for (let i = idx + 1; i < rota.passos.length; i++) falta += rota.passos[i].tipo === "estrada" ? rota.passos[i].comp : 0;
    return { idx, atual, prox: atual, falta, ateManobra: 0, naRotatoria: true };
  }

  const fmtDist = (m) => (m >= 1000 ? (Math.round(m / 100) / 10).toLocaleString("pt-BR") + " km" : Math.max(10, Math.round(m / 10) * 10) + " m");
  const ordinal = (n) => n + "ª";

  // Texto da instrução
  function instrucao(pr, destinoNome) {
    if (!pr) return { curta: "Sem rota", fala: "" };
    if (pr.foraDaRota) return { curta: "Recalculando rota…", fala: "Recalculando a rota." };
    if (pr.retorno) return { curta: "Faça o retorno quando possível", fala: "Faça o retorno quando for possível." };
    if (pr.naRotatoria) {
      const p = pr.atual;
      return { curta: "Pegue a " + ordinal(p.numero) + " saída" + (p.saidaNome ? " — " + p.saidaNome : ""), fala: "Na rotatória, pegue a " + p.numero + "ª saída." };
    }
    if (pr.chegando) return { curta: "Destino em " + fmtDist(pr.ateManobra) + (destinoNome ? " — " + destinoNome : ""), fala: "Em " + fmtDist(pr.ateManobra).replace("km", "quilômetros").replace(" m", " metros") + ", você chegará ao destino." };
    const p = pr.prox;
    const onde = "rotatória de " + p.cidade.nome;
    return {
      curta: "Em " + fmtDist(pr.ateManobra) + ": " + onde + ", " + ordinal(p.numero) + " saída" + (p.saidaNome ? " (" + p.saidaNome + ")" : ""),
      fala: "Em " + fmtDist(pr.ateManobra).replace("km", "quilômetros").replace(" m", " metros") + ", na rotatória de " + p.cidade.nome + ", pegue a " + p.numero + "ª saída" + (p.saidaNome ? ", " + p.saidaNome.replace("SP-", "S P ") : "") + ".",
    };
  }

  // ---------- voz ----------
  let voz = null;
  function falar(texto, ligado) {
    if (!ligado || !texto || typeof speechSynthesis === "undefined") return false;
    try {
      if (!voz) voz = speechSynthesis.getVoices().find((v) => /pt[-_]BR/i.test(v.lang)) || speechSynthesis.getVoices().find((v) => /^pt/i.test(v.lang)) || null;
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = "pt-BR"; if (voz) u.voice = voz; u.rate = 1.05;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  // ---------- a telinha do painel ----------
  function desenharTela(cv, M, carro, rota, pr, info) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height;
    g.fillStyle = "#0e1a12"; g.fillRect(0, 0, W, H);
    const esc = 0.22, cx = W / 2, cy = H * 0.62;
    const a = -carro.ang - PI / 2;           // mapa gira com o carro (frente para cima)
    const ca = Math.cos(a), sa = Math.sin(a);
    const tr = (x, z) => { const dx = (x - carro.x) * esc, dz = (z - carro.z) * esc; return [cx + dx * ca - dz * sa, cy + dx * sa + dz * ca]; };
    g.lineCap = "round"; g.lineJoin = "round";
    for (const e of M.estradas) {
      g.strokeStyle = e.faixas > 1 ? "#d9c27a" : "#9aa5b1"; g.lineWidth = e.faixas > 1 ? 7 : 5;
      g.beginPath();
      let dentro = false;
      for (let i = 0; i < e.pts.length; i += 3) {
        const p = e.pts[i];
        if (Math.abs(p.x - carro.x) > 1400 || Math.abs(p.z - carro.z) > 1400) { dentro = false; continue; }
        const [X, Y] = tr(p.x, p.z);
        if (!dentro) g.moveTo(X, Y); else g.lineTo(X, Y);
        dentro = true;
      }
      g.stroke();
    }
    if (rota) {
      g.strokeStyle = "#2f8cff"; g.lineWidth = 5; g.beginPath();
      rota.pontos.forEach((p, i) => { const [X, Y] = tr(p.x, p.z); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
      g.stroke();
    }
    g.font = "bold 13px Arial"; g.textAlign = "center";
    for (const c of M.cidades) {
      const [X, Y] = tr(c.x, c.z);
      if (X < -50 || X > W + 50 || Y < -20 || Y > H + 20) continue;
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fill();
      g.fillText(c.nome, X, Y - 9);
    }
    // Atos políticos destacados diretamente no GPS.
    for (const ev of (M.manifestacoes || [])) {
      const [X, Y] = tr(ev.x, ev.z);
      if (X < -30 || X > W + 30 || Y < -30 || Y > H + 30) continue;
      g.beginPath(); g.arc(X, Y, 9, 0, 7);
      g.fillStyle = ev.tipo === "pl" ? "#244b91" : "#c62835"; g.fill();
      g.lineWidth = 2; g.strokeStyle = "#ffffff"; g.stroke();
      g.fillStyle = "#ffffff"; g.font = "bold 10px Arial"; g.fillText(ev.tipo === "pl" ? "PL" : "PT", X, Y + 3);
      g.font = "bold 13px Arial";
    }
    // carro
    g.fillStyle = "#ffcc00"; g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 8, cy + 8); g.lineTo(cx, cy + 4); g.lineTo(cx - 8, cy + 8); g.closePath(); g.fill();
    // faixa de cima: instrução
    g.fillStyle = "rgba(0,0,0,0.75)"; g.fillRect(0, 0, W, 54);
    g.fillStyle = "#fff"; g.textAlign = "left"; g.font = "bold 17px Arial";
    const linhas = quebrar(g, info.instrucao || "Sem destino — aperte G", W - 20);
    linhas.slice(0, 2).forEach((l, i) => g.fillText(l, 10, 22 + i * 21));
    // rodapé: velocidade/limite/estrada/ETA
    g.fillStyle = "rgba(0,0,0,0.75)"; g.fillRect(0, H - 30, W, 30);
    g.font = "14px Arial"; g.fillStyle = "#cfe1ff";
    g.fillText((info.estrada || "") .slice(0, 34), 10, H - 10);
    g.textAlign = "right";
    if (pr && !pr.foraDaRota) g.fillText(fmtDist(pr.falta) + " · " + Math.max(1, Math.round(info.eta / 60)) + " min", W - 10, H - 10);
    if (info.limite) {
      g.fillStyle = "#fff"; g.strokeStyle = "#d01818"; g.lineWidth = 4;
      g.beginPath(); g.arc(W - 28, 82, 20, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#111"; g.textAlign = "center"; g.font = "bold 16px Arial"; g.fillText(info.limite, W - 28, 88);
    }
  }
  function quebrar(g, texto, larg) {
    const palavras = texto.split(" "), linhas = [];
    let l = "";
    for (const p of palavras) { const t = l ? l + " " + p : p; if (g.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; }
    if (l) linhas.push(l);
    return linhas;
  }

  global.GPS = { posicaoNaRede, calcular, progresso, instrucao, falar, desenharTela, fmtDist, numeroSaida, normal };
})(typeof window !== "undefined" ? window : globalThis);
