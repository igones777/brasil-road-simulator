// =====================================================================
//  MODELOS 3D — texturas desenhadas na hora, materiais e os veículos
//  (todos feitos aqui por código: nenhum modelo de terceiros).
//  Base vinda do Estaciona Aí, com setas, faróis, giroflex, caminhão,
//  ônibus e moto.
// =====================================================================
(function (global) {
  "use strict";
  const T = THREE, PI = Math.PI;

  // -----------------------------------------------------------------
  //  Utilidades
  // -----------------------------------------------------------------
  function texturaCanvas(w, h, desenhar, repetir) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    desenhar(cv.getContext("2d"), w, h);
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    if (repetir) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }

  function ruido(g, w, h, base, variacao, qtd) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < qtd; i++) {
      const v = Math.floor((Math.random() - 0.5) * variacao);
      g.fillStyle = "rgba(" + (v > 0 ? "255,255,255," : "0,0,0,") + Math.abs(v) / 255 + ")";
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  }

  // Junta várias geometrias em uma só (menos chamadas de desenho = mais FPS)
  function fundir(lista) {
    const partes = lista.map((g) => (g.index ? g.toNonIndexed() : g));
    let n = 0;
    partes.forEach((g) => (n += g.attributes.position.count));
    const comCor = partes.length > 0 && partes.every((g) => g.attributes.color);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    const cor = comCor ? new Float32Array(n * 3) : null;
    let o = 0;
    for (const g of partes) {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      if (comCor) cor.set(g.attributes.color.array, o * 3);
      o += g.attributes.position.count;
    }
    const r = new T.BufferGeometry();
    r.setAttribute("position", new T.BufferAttribute(pos, 3));
    r.setAttribute("normal", new T.BufferAttribute(nor, 3));
    r.setAttribute("uv", new T.BufferAttribute(uv, 2));
    if (comCor) r.setAttribute("color", new T.BufferAttribute(cor, 3));
    r.computeBoundingSphere();
    return r;
  }

  // Pinta uma geometria inteira com uma cor (para juntar peças de cores diferentes numa malha só)
  function colorir(geo, cor) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const c = new T.Color(cor), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    return g;
  }

  // Coordenadas de textura pelo mundo (a textura não estica em caixas de tamanhos diferentes).
  // topoFixo: as faces de cima usam um único ponto da textura (telhado liso, sem janelas)
  function uvMundo(geo, tile, topoFixo) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position, nr = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i));
      if (ay > 0.5) { if (topoFixo) uv.setXY(i, 0.02, 0.02); else uv.setXY(i, x / tile, z / tile); }
      else if (ax > 0.5) uv.setXY(i, z / tile, y / tile);
      else uv.setXY(i, x / tile, y / tile);
    }
    uv.needsUpdate = true;
    return g;
  }

  function caixaGeo(w, h, d, x, y, z, rotZ, rotY) {
    const g = new T.BoxGeometry(w, h, d);
    if (rotZ) g.rotateZ(rotZ);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    return g;
  }

  // Barra entre dois pontos (para colunas do carro)
  function barraGeo(x1, y1, x2, y2, z, esp) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    return caixaGeo(len, esp, esp, (x1 + x2) / 2, (y1 + y2) / 2, z, Math.atan2(y2 - y1, x2 - x1));
  }

  // -----------------------------------------------------------------
  //  Texturas (feitas na hora, desenhando em canvas)
  // -----------------------------------------------------------------
  const TX = {};
  function tex(nome) {
    if (TX[nome]) return TX[nome];
    let t;
    switch (nome) {
      case "asfalto": t = texturaCanvas(256, 256, (g, w, h) => ruido(g, w, h, "#3b3f45", 40, 9000), true); break;
      case "concreto": t = texturaCanvas(256, 256, (g, w, h) => {
        ruido(g, w, h, "#7d8186", 30, 7000);
        g.fillStyle = "rgba(0,0,0,0.06)";
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 0, 7); g.fill(); }
      }, true); break;
      case "calcada": t = texturaCanvas(128, 128, (g, w, h) => {
        ruido(g, w, h, "#b4afa6", 30, 2500);
        g.strokeStyle = "rgba(60,60,60,0.35)"; g.lineWidth = 2;
        for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); }
      }, true); break;
      case "muro": t = texturaCanvas(128, 64, (g, w, h) => {
        ruido(g, w, h, "#d9d0bd", 25, 2500);
        g.fillStyle = "#b9ae98"; g.fillRect(0, 0, w, 6);
      }, true); break;
      case "parede": t = texturaCanvas(256, 128, (g, w, h) => {
        ruido(g, w, h, "#9ea3a8", 25, 5000);
        g.fillStyle = "#2f6fb3"; g.fillRect(0, h * 0.55, w, h * 0.12);
        g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(0, h - 10, w, 10);
      }, true); break;
      case "listras": t = texturaCanvas(128, 128, (g, w, h) => {
        g.fillStyle = "#f2c200"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#1a1a1a";
        for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 16 + h, 0); g.lineTo(i * 32 + h, 0); g.fill(); }
      }, true); break;
      case "barreira": t = texturaCanvas(128, 64, (g, w, h) => {
        g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#d12b2b";
        for (let i = 0; i < 4; i += 2) g.fillRect(i * 32, 0, 32, h);
      }, true); break;
      case "grama": t = texturaCanvas(256, 256, (g, w, h) => ruido(g, w, h, "#4f7a3a", 50, 12000), true); break;
      case "cerca": t = texturaCanvas(128, 128, (g, w, h) => ruido(g, w, h, "#2f5a2a", 80, 6000), true); break;
      case "telhas": t = texturaCanvas(128, 128, (g, w, h) => {
        ruido(g, w, h, "#9c4a2f", 40, 3000);
        g.strokeStyle = "rgba(0,0,0,0.25)";
        for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      }, true); break;
      case "aro": t = texturaCanvas(128, 128, (g, w, h) => {
        g.fillStyle = "#151515"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#9aa1a8"; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.fill();
        g.fillStyle = "#3a3f44"; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill();
        g.strokeStyle = "#c9ced3"; g.lineWidth = 9;
        for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 36, 64 + Math.sin(a) * 36); g.stroke(); }
        g.fillStyle = "#c9ced3"; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill();
      }); break;
      case "ceu": t = texturaCanvas(4, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "#3d7cc9"); gr.addColorStop(0.5, "#a9cbee"); gr.addColorStop(0.52, "#dfe9f2"); gr.addColorStop(1, "#dfe9f2");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }); break;
      case "ceuNoite": t = texturaCanvas(512, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "#02040c"); gr.addColorStop(0.5, "#0d1630"); gr.addColorStop(0.52, "#141a2a"); gr.addColorStop(1, "#141a2a");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = "#fff";
        for (let i = 0; i < 300; i++) { g.globalAlpha = Math.random(); g.fillRect(Math.random() * w, Math.random() * h * 0.45, 1, 1); }
      }); break;
      case "feixe": t = texturaCanvas(4, 128, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,0.9)");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }); break;
      case "placaP": t = texturaCanvas(128, 128, (g, w, h) => {
        g.fillStyle = "#1d5fbf"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "#fff"; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = "#fff"; g.font = "bold 96px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("E", 64, 70);
      }); break;
      case "saida": t = texturaCanvas(256, 96, (g, w, h) => {
        g.fillStyle = "#0b8a3e"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#fff"; g.font = "bold 54px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SAÍDA ➜", w / 2, h / 2 + 3);
      }); break;
      case "elevador": t = texturaCanvas(128, 256, (g, w, h) => {
        g.fillStyle = "#6d7378"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#b9c0c6"; g.fillRect(14, 30, 48, 220); g.fillRect(66, 30, 48, 220);
        g.fillStyle = "#222"; g.fillRect(63, 30, 2, 220);
        g.fillStyle = "#ffd34d"; g.font = "bold 22px Arial"; g.textAlign = "center"; g.fillText("ELEVADOR", 64, 22);
      }); break;
      case "cana": t = texturaCanvas(256, 128, (g, w, h) => {
        ruido(g, w, h, "#5d8f3a", 60, 5000);
        for (let i = 0; i < 160; i++) { g.strokeStyle = Math.random() < 0.5 ? "rgba(30,60,20,0.6)" : "rgba(170,200,90,0.5)"; g.lineWidth = 1 + Math.random() * 2; const x = Math.random() * w; g.beginPath(); g.moveTo(x, h); g.lineTo(x + (Math.random() - 0.5) * 30, Math.random() * h * 0.4); g.stroke(); }
      }, true); break;
      case "canaTopo": t = texturaCanvas(256, 256, (g, w, h) => {
        ruido(g, w, h, "#6a9a3f", 70, 9000);
        g.strokeStyle = "rgba(40,70,25,0.45)"; g.lineWidth = 3;
        for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      }, true); break;
      case "pasto": t = texturaCanvas(256, 256, (g, w, h) => ruido(g, w, h, "#8a9a4e", 60, 12000), true); break;
      case "terra": t = texturaCanvas(256, 256, (g, w, h) => ruido(g, w, h, "#8d5a3b", 50, 9000), true); break;
      default: throw new Error("textura desconhecida " + nome);
    }
    TX[nome] = t;
    return t;
  }

  // Fachada de prédio com janelas (acesas à noite)
  function texFachada(variante, noite) {
    const chave = "fachada" + variante + (noite ? "n" : "d");
    if (TX[chave]) return TX[chave];
    const cores = ["#c9b79c", "#8e9aa6", "#b5643f", "#d8d3c8", "#6b7d8c"];
    const par = { map: null, emissiveMap: null };
    const desenhar = (emissivo) => (g, w, h) => {
      g.fillStyle = emissivo ? "#000" : cores[variante % cores.length];
      g.fillRect(0, 0, w, h);
      if (!emissivo) ruido(g, w, h, cores[variante % cores.length], 20, 1500);
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const acesa = noite && Math.random() < 0.45;
          if (emissivo) g.fillStyle = acesa ? (Math.random() < 0.5 ? "#ffd98a" : "#fff1c9") : "#000";
          else g.fillStyle = noite ? "#1b2333" : "#5f7f9e";
          g.fillRect(x * 64 + 14, y * 64 + 12, 36, 40);
          if (!emissivo) { g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 6); }
        }
      }
    };
    par.map = texturaCanvas(256, 256, desenhar(false), true);
    if (noite) par.emissiveMap = texturaCanvas(256, 256, desenhar(true), true);
    TX[chave] = par;
    return par;
  }

  function texTexto(texto, cor, fundo, w, h, tamanho) {
    return texturaCanvas(w || 256, h || 128, (g, W, H) => {
      if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, W, H); }
      g.fillStyle = cor; g.font = "bold " + (tamanho || 80) + "px Arial";
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(texto, W / 2, H / 2 + 4);
    });
  }

  // -----------------------------------------------------------------
  //  Materiais
  // -----------------------------------------------------------------
  const MAT = {};
  function mat(nome) {
    if (MAT[nome]) return MAT[nome];
    const S = (o) => new T.MeshStandardMaterial(o);
    let m;
    switch (nome) {
      case "vidro": m = S({ color: 0x1b2833, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.55 }); break;
      case "escuro": m = S({ color: 0x1c1d20, roughness: 0.7 }); break;
      case "farol": m = S({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 1.2 }); break;
      case "lanterna": m = S({ color: 0x7a0b0b, emissive: 0xff1a1a, emissiveIntensity: 0.5 }); break;
      case "re": m = S({ color: 0xbbbbbb, emissive: 0xffffff, emissiveIntensity: 0 }); break;
      case "placa": m = S({ color: 0xf2f2f2, roughness: 0.5 }); break;
      case "interior": m = S({ color: 0x141518, roughness: 0.9 }); break;
      case "pneu": m = S({ color: 0x141414, roughness: 0.95 }); break;
      case "aro": m = S({ map: tex("aro"), roughness: 0.5, metalness: 0.3 }); break;
      case "asfalto": m = S({ map: tex("asfalto"), roughness: 0.95 }); break;
      case "concreto": m = S({ map: tex("concreto"), roughness: 0.9 }); break;
      case "calcada": m = S({ map: tex("calcada"), roughness: 0.9 }); break;
      case "muro": m = S({ map: tex("muro"), roughness: 0.9 }); break;
      case "parede": m = S({ map: tex("parede"), roughness: 0.85 }); break;
      case "listras": m = S({ map: tex("listras"), roughness: 0.7 }); break;
      case "barreira": m = S({ map: tex("barreira"), roughness: 0.6 }); break;
      case "grama": m = S({ map: tex("grama"), roughness: 1 }); break;
      case "cerca": m = S({ map: tex("cerca"), roughness: 1 }); break;
      case "telhas": m = S({ map: tex("telhas"), roughness: 0.8 }); break;
      case "linha": m = S({ color: 0xf2f2f2, roughness: 0.6, emissive: 0x222222 }); break;
      case "linhaAmarela": m = S({ color: 0xf2c200, roughness: 0.6, emissive: 0x332200 }); break;
      case "cone": m = S({ color: 0xff6a00, roughness: 0.6 }); break;
      case "branco": m = S({ color: 0xf5f5f5, roughness: 0.5 }); break;
      case "metal": m = S({ color: 0x8c949c, metalness: 0.6, roughness: 0.4 }); break;
      case "metalEscuro": m = S({ color: 0x3b4046, metalness: 0.5, roughness: 0.5 }); break;
      case "madeira": m = S({ color: 0x9b7448, roughness: 0.8 }); break;
      case "papelao": m = S({ color: 0xb08a5a, roughness: 0.9 }); break;
      case "verde": m = S({ color: 0x2e6b3a, roughness: 0.8 }); break;
      case "tronco": m = S({ color: 0x5b3f2a, roughness: 1 }); break;
      case "folhas": m = S({ color: 0x3f7d34, roughness: 0.9 }); break;
      case "lampada": m = S({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: 2 }); break;
      case "painelInterno": m = S({ color: 0x23252a, roughness: 0.8 }); break;
      case "volante": m = S({ color: 0x18191c, roughness: 0.55 }); break;
      case "seta": m = S({ color: 0x6b3a00, emissive: 0xff9a00, emissiveIntensity: 0 }); break;
      case "bau": m = S({ color: 0xe9ecef, roughness: 0.6 }); break;
      case "cana": m = S({ map: tex("cana"), roughness: 1 }); break;
      case "canaTopo": m = S({ map: tex("canaTopo"), roughness: 1 }); break;
      case "pasto": m = S({ map: tex("pasto"), roughness: 1 }); break;
      case "terra": m = S({ map: tex("terra"), roughness: 1 }); break;
      case "laranjeira": m = S({ color: 0x2f6b2a, roughness: 0.9 }); break;
      case "eucalipto": m = S({ color: 0x5f7f55, roughness: 0.9 }); break;
      case "troncoClaro": m = S({ color: 0xcfc3ad, roughness: 1 }); break;
      case "painel": m = S({ color: 0x34373e, roughness: 0.75 }); break;
      case "couro": m = S({ color: 0x1d1e22, roughness: 0.75 }); break;
      case "tecido": m = S({ color: 0x34373d, roughness: 1 }); break;
      case "cromado": m = S({ color: 0xd9dde2, metalness: 0.9, roughness: 0.25 }); break;
      case "borracha": m = S({ color: 0x0c0c0c, roughness: 0.9 }); break;
      default: throw new Error("material desconhecido " + nome);
    }
    MAT[nome] = m;
    return m;
  }
  function matPintura(cor) {
    const k = "pintura" + cor;
    if (!MAT[k]) MAT[k] = new T.MeshStandardMaterial({ color: new T.Color(cor), metalness: 0.35, roughness: 0.35 });
    return MAT[k];
  }

  // -----------------------------------------------------------------
  //  Modelos de carro (perfil lateral extrudado + detalhes)
  // -----------------------------------------------------------------
  const PERFIS = {
    hatch:  { L: 4.0, W: 1.75, eixo: 2.5,  r: 0.31, nariz: 0.70, capo: 0.92, xPB: 0.85, xTF: 0.12, xTT: -1.35, xVT: -1.78, yVT: 1.0,  mala: 1.0,  teto: 1.47 },
    sedan:  { L: 4.5, W: 1.82, eixo: 2.7,  r: 0.33, nariz: 0.68, capo: 0.95, xPB: 0.95, xTF: 0.18, xTT: -0.95, xVT: -1.55, yVT: 1.0,  mala: 0.98, teto: 1.42 },
    suv:    { L: 4.7, W: 1.92, eixo: 2.75, r: 0.37, nariz: 0.88, capo: 1.12, xPB: 1.0,  xTF: 0.35, xTT: -1.9,  xVT: -2.12, yVT: 1.2,  mala: 1.2,  teto: 1.72 },
    van:    { L: 5.0, W: 2.0,  eixo: 3.0,  r: 0.35, nariz: 0.95, capo: 1.15, xPB: 1.7,  xTF: 1.1,  xTT: -2.2,  xVT: -2.28, yVT: 1.25, mala: 1.25, teto: 2.0 },
    picape: { L: 5.3, W: 1.95, eixo: 3.1,  r: 0.38, nariz: 0.88, capo: 1.1,  xPB: 1.15, xTF: 0.55, xTT: -0.6,  xVT: -0.75, yVT: 1.12, mala: 1.12, teto: 1.8 },
  };
  const GEO_CARRO = {};

  function geometriasCarro(modelo) {
    if (GEO_CARRO[modelo]) return GEO_CARRO[modelo];
    const p = PERFIS[modelo];
    const { L, W } = p, B = 0.3, ra = p.r + 0.07, xr = -p.eixo / 2, xf = p.eixo / 2, rc = p.r;

    // lataria inferior (perfil com caixas de roda)
    const s = new T.Shape();
    s.moveTo(-L / 2 + 0.15, B);
    s.lineTo(xr - ra, B); s.lineTo(xr - ra, rc); s.absarc(xr, rc, ra, PI, 0, true); s.lineTo(xr + ra, B);
    s.lineTo(xf - ra, B); s.lineTo(xf - ra, rc); s.absarc(xf, rc, ra, PI, 0, true); s.lineTo(xf + ra, B);
    s.lineTo(L / 2 - 0.15, B);
    s.quadraticCurveTo(L / 2, B, L / 2, B + 0.15);
    s.lineTo(L / 2, p.nariz);
    s.quadraticCurveTo(L / 2 - 0.04, p.nariz + 0.14, L / 2 - 0.4, p.nariz + 0.17);
    s.lineTo(p.xPB, p.capo);
    s.lineTo(p.xVT, p.yVT);
    s.lineTo(-L / 2 + 0.2, p.mala);
    s.quadraticCurveTo(-L / 2, p.mala, -L / 2, p.mala - 0.18);
    s.lineTo(-L / 2, B + 0.15);
    s.quadraticCurveTo(-L / 2, B, -L / 2 + 0.15, B);
    const prof = W - 0.06;
    const corpo = new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 });
    corpo.translate(0, 0, -prof / 2);

    // cabine de vidro
    const c = new T.Shape();
    c.moveTo(p.xPB, p.capo); c.lineTo(p.xTF, p.teto); c.lineTo(p.xTT, p.teto); c.lineTo(p.xVT, p.yVT); c.lineTo(p.xPB, p.capo);
    const larguraCab = W - 0.2;
    const vidro = new T.ExtrudeGeometry(c, { depth: larguraCab, bevelEnabled: false });
    vidro.translate(0, 0, -larguraCab / 2);

    const zc = larguraCab / 2;
    const pintura = fundir([
      corpo,
      caixaGeo(p.xTF - p.xTT + 0.08, 0.06, larguraCab + 0.05, (p.xTF + p.xTT) / 2, p.teto, 0),     // teto
      barraGeo(p.xPB, p.capo, p.xTF, p.teto, zc, 0.05), barraGeo(p.xPB, p.capo, p.xTF, p.teto, -zc, 0.05), // colunas A
      barraGeo(p.xVT, p.yVT, p.xTT, p.teto, zc, 0.09), barraGeo(p.xVT, p.yVT, p.xTT, p.teto, -zc, 0.09), // colunas C
      caixaGeo(0.1, p.teto - p.capo, 0.04, (p.xTF + p.xTT) / 2 + 0.1, (p.teto + p.capo) / 2, zc),        // colunas B
      caixaGeo(0.1, p.teto - p.capo, 0.04, (p.xTF + p.xTT) / 2 + 0.1, (p.teto + p.capo) / 2, -zc),
      caixaGeo(0.12, 0.1, 0.16, p.xPB - 0.05, p.capo + 0.08, W / 2 + 0.08),                            // retrovisores
      caixaGeo(0.12, 0.1, 0.16, p.xPB - 0.05, p.capo + 0.08, -W / 2 - 0.08),
    ]);
    const escuro = fundir([
      caixaGeo(0.12, 0.2, W - 0.04, L / 2 - 0.03, B + 0.1, 0),
      caixaGeo(0.12, 0.22, W - 0.04, -L / 2 + 0.03, B + 0.12, 0),
      caixaGeo(0.06, 0.14, W * 0.45, L / 2 - 0.01, p.nariz - 0.2, 0),
      caixaGeo(p.L - 1.6, 0.08, W + 0.005, 0, B + 0.06, 0),                                         // saia lateral
    ]);
    const farol = fundir([
      caixaGeo(0.08, 0.12, 0.38, L / 2 - 0.02, p.nariz - 0.08, W / 2 - 0.32),
      caixaGeo(0.08, 0.12, 0.38, L / 2 - 0.02, p.nariz - 0.08, -W / 2 + 0.32),
    ]);
    const lanterna = fundir([
      caixaGeo(0.06, 0.13, 0.33, -L / 2 + 0.02, p.mala - 0.15, W / 2 - 0.25),
      caixaGeo(0.06, 0.13, 0.33, -L / 2 + 0.02, p.mala - 0.15, -W / 2 + 0.25),
    ]);
    const re = fundir([
      caixaGeo(0.06, 0.08, 0.12, -L / 2 + 0.01, p.mala - 0.15, W / 2 - 0.5),
      caixaGeo(0.06, 0.08, 0.12, -L / 2 + 0.01, p.mala - 0.15, -W / 2 + 0.5),
    ]);
    const placa = fundir([
      caixaGeo(0.02, 0.12, 0.4, L / 2 + 0.01, B + 0.26, 0),
      caixaGeo(0.02, 0.12, 0.4, -L / 2 - 0.01, p.mala - 0.36, 0),
    ]);
    const interior = caixaGeo(p.xPB - p.xVT - 0.35, p.teto - p.capo - 0.12, W - 0.4, (p.xPB + p.xVT) / 2, (p.capo + p.teto) / 2 - 0.05, 0);
    const roda = new T.CylinderGeometry(p.r, p.r, 0.22, 22);
    roda.rotateX(PI / 2);

    GEO_CARRO[modelo] = { p, pintura, vidro, escuro, farol, lanterna, re, placa, interior, roda };
    return GEO_CARRO[modelo];
  }


  // -----------------------------------------------------------------
  //  Veículos grandes (caminhão, ônibus) e moto: caixas juntas
  // -----------------------------------------------------------------
  const PERFIS_EXTRA = {
    caminhao: { L: 9.5, W: 2.45, eixo: 5.6, r: 0.5, capo: 1.4, teto: 3.4, mala: 1.2, nariz: 1.2, xPB: 3.6 },
    onibus:   { L: 12,  W: 2.5,  eixo: 6.2, r: 0.5, capo: 1.2, teto: 3.2, mala: 1.2, nariz: 1.2, xPB: 5.8 },
    moto:     { L: 2.1, W: 0.8,  eixo: 1.4, r: 0.32, capo: 0.9, teto: 1.6, mala: 0.8, nariz: 0.8, xPB: 0.5 },
  };
  const GEO_EXTRA = {};
  function geometriasExtra(modelo) {
    if (GEO_EXTRA[modelo]) return GEO_EXTRA[modelo];
    const p = PERFIS_EXTRA[modelo], L = p.L, W = p.W;
    let G;
    if (modelo === "caminhao") {
      const xc = L / 2 - 1.1;               // centro da cabine
      G = {
        pintura: fundir([caixaGeo(2.2, 1.9, W, xc, 1.85, 0), caixaGeo(0.5, 0.6, W, L / 2 - 0.25, 1.1, 0)]),
        carga: fundir([caixaGeo(6.6, 2.9, W + 0.05, -1.1, 2.35, 0)]),
        vidro: fundir([caixaGeo(0.06, 0.8, W - 0.3, L / 2 + 0.01, 2.3, 0), caixaGeo(1.1, 0.7, 0.04, xc + 0.3, 2.3, W / 2 + 0.01), caixaGeo(1.1, 0.7, 0.04, xc + 0.3, 2.3, -W / 2 - 0.01)]),
        escuro: fundir([caixaGeo(L - 0.4, 0.35, W - 0.5, 0, 0.75, 0), caixaGeo(0.15, 0.3, W, L / 2, 0.65, 0), caixaGeo(0.1, 0.4, W, -L / 2 + 0.2, 0.75, 0)]),
        farol: fundir([caixaGeo(0.06, 0.18, 0.35, L / 2 + 0.01, 1.05, W / 2 - 0.3), caixaGeo(0.06, 0.18, 0.35, L / 2 + 0.01, 1.05, -W / 2 + 0.3)]),
        lanterna: fundir([caixaGeo(0.06, 0.18, 0.3, -L / 2 + 0.14, 0.95, W / 2 - 0.3), caixaGeo(0.06, 0.18, 0.3, -L / 2 + 0.14, 0.95, -W / 2 + 0.3)]),
        rodas: [[L / 2 - 1.3], [-1.9], [-3.2]],
      };
    } else if (modelo === "onibus") {
      G = {
        pintura: fundir([caixaGeo(L, 2.4, W, 0, 1.95, 0), caixaGeo(L, 0.4, W - 0.1, 0, 0.75, 0)]),
        vidro: fundir([caixaGeo(L - 1.4, 0.95, W + 0.02, -0.4, 2.35, 0), caixaGeo(0.06, 1.3, W - 0.3, L / 2 + 0.01, 2.2, 0)]),
        escuro: fundir([caixaGeo(0.12, 0.3, W, L / 2, 0.75, 0), caixaGeo(0.12, 0.3, W, -L / 2, 0.75, 0)]),
        farol: fundir([caixaGeo(0.06, 0.16, 0.35, L / 2 + 0.03, 0.95, W / 2 - 0.3), caixaGeo(0.06, 0.16, 0.35, L / 2 + 0.03, 0.95, -W / 2 + 0.3)]),
        lanterna: fundir([caixaGeo(0.06, 0.3, 0.2, -L / 2 - 0.03, 1.2, W / 2 - 0.2), caixaGeo(0.06, 0.3, 0.2, -L / 2 - 0.03, 1.2, -W / 2 + 0.2)]),
        rodas: [[L / 2 - 2.6], [-L / 2 + 3.2]],
      };
    } else {
      G = {
        pintura: fundir([caixaGeo(0.9, 0.35, 0.32, 0.15, 0.75, 0), caixaGeo(0.5, 0.15, 0.28, -0.4, 0.82, 0), caixaGeo(0.25, 0.4, 0.3, 0.75, 0.95, 0, -0.3)]),
        vidro: fundir([caixaGeo(0.05, 0.2, 0.25, 0.86, 1.2, 0, -0.3)]),
        escuro: fundir([caixaGeo(1.3, 0.1, 0.1, 0, 0.5, 0), caixaGeo(0.06, 0.06, 0.7, 0.62, 1.15, 0)]),
        farol: fundir([caixaGeo(0.06, 0.12, 0.14, 0.9, 0.98, 0)]),
        lanterna: fundir([caixaGeo(0.05, 0.08, 0.14, -0.68, 0.85, 0)]),
        rodas: [[0.7], [-0.7]], moto: true,
      };
    }
    G.p = p;
    G.roda = new T.CylinderGeometry(p.r, p.r, G.moto ? 0.12 : 0.35, 20);
    G.roda.rotateX(PI / 2);
    GEO_EXTRA[modelo] = G;
    return G;
  }

  // -----------------------------------------------------------------
  //  Criar um veículo pronto para a cena
  //  op.jogador: sem caixa de interior (o cockpit entra no lugar)
  //  op.proprios: materiais de luz só deste veículo (freio/seta piscam)
  //  op.giroflex: "policia" | "ambulancia"
  // -----------------------------------------------------------------
  function criarVeiculo(modelo, cor, op) {
    op = op || {};
    const extra = !!PERFIS_EXTRA[modelo];
    const G = extra ? geometriasExtra(modelo) : geometriasCarro(modelo), p = G.p;
    const grupo = new T.Group();
    const add = (geo, m, sombra) => { const me = new T.Mesh(geo, m); me.castShadow = sombra !== false; grupo.add(me); return me; };
    const proprio = (nome) => (op.proprios ? mat(nome).clone() : mat(nome));
    const mats = { lanterna: proprio("lanterna"), re: proprio("re"), farol: proprio("farol"), setaE: proprio("seta"), setaD: proprio("seta") };
    add(G.pintura, matPintura(cor));
    if (G.carga) add(G.carga, mat("bau"));
    add(G.vidro, mat("vidro"), false);
    add(G.escuro, mat("escuro"));
    add(G.farol, mats.farol, false);
    add(G.lanterna, mats.lanterna, false);
    if (G.re) add(G.re, mats.re, false);
    if (G.placa) add(G.placa, mat("placa"), false);
    if (!extra && !op.jogador) add(G.interior, mat("interior"), false);
    // setas: cantos da frente e de trás (esquerda = -z)
    const hl = p.L / 2, hw = p.W / 2, ys = (p.nariz || 0.7) - 0.02, yt = (p.mala || 1) - 0.12;
    for (const [lado, m] of [[-1, mats.setaE], [1, mats.setaD]]) {
      add(fundir([
        caixaGeo(0.05, 0.07, 0.12, hl + 0.005, ys - (G.moto ? 0.0 : 0.0), lado * (hw - 0.1)),
        caixaGeo(0.05, 0.07, 0.12, -hl - 0.005, yt, lado * (hw - 0.1)),
        caixaGeo(0.12, 0.05, 0.03, (p.xPB || 0) - 0.05, (p.capo || 1) + 0.03, lado * (hw + 0.13)),
      ]), m, false);
    }
    // giroflex
    let giro = null;
    if (op.giroflex) {
      const a = op.giroflex === "policia" ? 0xff2020 : 0xff2020, b = op.giroflex === "policia" ? 0x2050ff : 0xffffff;
      const mA = new T.MeshStandardMaterial({ color: 0x330000, emissive: a, emissiveIntensity: 0 });
      const mB = new T.MeshStandardMaterial({ color: 0x000022, emissive: b, emissiveIntensity: 0 });
      const yTeto = p.teto + (extra ? 0.05 : 0.07), xT = extra ? p.L / 2 - 0.8 : ((p.xTF || 0) + (p.xTT || 0)) / 2;
      const ba = new T.Mesh(new T.BoxGeometry(0.25, 0.12, p.W * 0.35), mA); ba.position.set(xT, yTeto, -p.W * 0.2); grupo.add(ba);
      const bb = new T.Mesh(new T.BoxGeometry(0.25, 0.12, p.W * 0.35), mB); bb.position.set(xT, yTeto, p.W * 0.2); grupo.add(bb);
      giro = { mA, mB };
    }
    const rodas = [], pivos = [];
    const matsRoda = [mat("pneu"), mat("aro"), mat("aro")];
    const eixos = G.rodas ? G.rodas.map((r) => r[0]) : [p.eixo / 2, -p.eixo / 2];
    eixos.forEach((x, i) => {
      for (const lado of G.moto ? [0] : [1, -1]) {
        const pivo = new T.Group();
        pivo.position.set(x, p.r, lado * (p.W / 2 - (extra ? 0.25 : 0.13)));
        const r = new T.Mesh(G.roda, matsRoda);
        r.castShadow = true;
        pivo.add(r); grupo.add(pivo); rodas.push(r);
        if (i === 0) pivos.push(pivo);
      }
    });
    if (G.moto) {   // piloto
      const corpo = new T.Mesh(new T.BoxGeometry(0.3, 0.6, 0.4), new T.MeshStandardMaterial({ color: 0x223344, roughness: 0.8 }));
      corpo.position.set(-0.1, 1.3, 0); corpo.rotation.z = -0.25; grupo.add(corpo);
      const capacete = new T.Mesh(new T.SphereGeometry(0.16, 12, 10), matPintura(cor)); capacete.position.set(0.05, 1.72, 0); grupo.add(capacete);
    }
    return { grupo, rodas, pivos, mats, giro, perfil: p, modelo };
  }

  // Pedestre simples (usado ao sair do carro)
  function criarPessoa(cor) {
    const g = new T.Group();
    const mPele = new T.MeshStandardMaterial({ color: 0xc68642, roughness: 0.8 });
    const mRoupa = new T.MeshStandardMaterial({ color: new T.Color(cor), roughness: 0.8 });
    const mCalca = new T.MeshStandardMaterial({ color: 0x2b3a55, roughness: 0.9 });
    const membro = (w, h, d, material, px, py, pz) => {
      const piv = new T.Group(); piv.position.set(px, py, pz);
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), material); m.position.y = -h / 2; m.castShadow = true;
      piv.add(m); g.add(piv); return piv;
    };
    const pernas = [membro(0.15, 0.86, 0.16, mCalca, 0, 0.88, 0.1), membro(0.15, 0.86, 0.16, mCalca, 0, 0.88, -0.1)];
    const tronco = new T.Mesh(new T.BoxGeometry(0.26, 0.62, 0.44), mRoupa); tronco.position.y = 1.2; tronco.castShadow = true; g.add(tronco);
    const cabeca = new T.Mesh(new T.SphereGeometry(0.12, 12, 10), mPele); cabeca.position.y = 1.66; g.add(cabeca);
    const bracos = [membro(0.1, 0.6, 0.1, mRoupa, 0, 1.48, 0.28), membro(0.1, 0.6, 0.1, mRoupa, 0, 1.48, -0.28)];
    return { grupo: g, pernas, bracos };
  }

  global.Modelos = {
    T, texturaCanvas, ruido, fundir, colorir, uvMundo, caixaGeo, barraGeo, tex, texFachada, texTexto, mat, matPintura,
    PERFIS, PERFIS_EXTRA, geometriasCarro, criarVeiculo, criarPessoa,
  };
})(window);
