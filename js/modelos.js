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
      case "asfalto": t = texturaCanvas(256, 256, (g, w, h) => {
        ruido(g, w, h, "#414349", 58, 16500);
        // Faixas suaves de desgaste longitudinal, sem emendas entre trechos.
        const desgaste = g.createLinearGradient(0, 0, w, 0);
        for (let i = 0; i <= 32; i++) {
          const alpha = 0.055 * (1 - Math.cos(i * Math.PI / 4));
          desgaste.addColorStop(i/32, "rgba(16,18,24," + alpha + ")");
        }
        g.fillStyle = desgaste;
        g.fillRect(0, 0, w, h);
        g.strokeStyle="rgba(13,14,17,.36)";g.lineWidth=.8;
        for(let j=0;j<4;j++){
          let x=18+j*53,y=24+(j*87)%150;
          g.beginPath();g.moveTo(x,y);
          for(let i=0;i<11;i++)g.lineTo(x+=Math.sin(i*5+j)*5,y+=3+Math.cos(i));
          g.stroke();
        }
      }, true); break;
      case "concreto": t = texturaCanvas(256, 256, (g, w, h) => {
        ruido(g, w, h, "#7d8186", 30, 7000);
        g.fillStyle = "rgba(0,0,0,0.06)";
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 0, 7); g.fill(); }
      }, true); break;
      case "calcada": t = texturaCanvas(128, 128, (g, w, h) => {
        ruido(g, w, h, "#b4afa6", 36, 3000);
        for(let i=0;i<16;i++){
          g.fillStyle="rgba(80,56,33,"+((i*7)%9*.021)+")";g.fillRect(i%4*32,(i>>2)*32,32,32);
        }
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
      case "placaMercosul": t = texturaCanvas(256, 80, (g, w, h) => {
        g.fillStyle = "#f5f6f6"; g.fillRect(0, 0, w, h);
        g.strokeStyle = "#303943"; g.lineWidth = 5; g.strokeRect(2.5, 2.5, w - 5, h - 5);
        g.fillStyle = "#164b91"; g.fillRect(5, 5, w - 10, 17);
        g.fillStyle = "#fff"; g.font = "bold 10px Arial"; g.textAlign = "left"; g.fillText("BRASIL", 13, 17);
        g.textAlign = "right"; g.fillText("BR", w - 13, 17);
        g.fillStyle = "#101820"; g.font = "bold 43px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("BRA2S24", w / 2, 51);
        g.fillStyle = "#b9c1c8"; g.fillRect(12, 30, 3, 3); g.fillRect(w - 15, 30, 3, 3);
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
    const cores = ["#c9b79c", "#8e9aa6", "#b5643f", "#d8d3c8", "#6b7d8c", "#36566c"];
    const par = { map: null, emissiveMap: null };
    const desenhar = (emissivo) => (g, w, h) => {
      g.fillStyle = emissivo ? "#000" : cores[variante % cores.length];
      g.fillRect(0, 0, w, h);
      if (!emissivo) ruido(g, w, h, cores[variante % cores.length], 20, 1500);
      const colunas = variante === 5 ? 7 : 4, andares = variante === 5 ? 9 : 4;
      for (let y = 0; y < andares; y++) {
        for (let x = 0; x < colunas; x++) {
          const acesa = noite && Math.random() < 0.45;
          if (emissivo) g.fillStyle = acesa ? (Math.random() < 0.5 ? "#ffd98a" : "#fff1c9") : "#000";
          else g.fillStyle = variante === 5 ? (noite ? "#142c3d" : "#80b8cf") : noite ? "#1b2333" : "#5f7f9e";
          const cw = 256 / colunas, ch = 256 / andares, pad = variante === 5 ? 5 : 14;
          g.fillRect(x * cw + pad, y * ch + 5, cw - pad * 2, ch - 10);
          if (!emissivo) { g.fillStyle = variante === 5 ? "rgba(220,245,255,0.34)" : "rgba(255,255,255,0.25)"; g.fillRect(x * cw + pad, y * ch + 5, cw - pad * 2, 3); }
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
      case "placa": m = S({ map: tex("placaMercosul"), color: 0xffffff, metalness: 0.08, roughness: 0.48 }); break;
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
      case "vidroPorta": m = S({ color: 0x1b2833, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.5, side: T.DoubleSide }); break;
      case "borracha": m = S({ color: 0x0c0c0c, roughness: 0.9 }); break;
      default: throw new Error("material desconhecido " + nome);
    }
    MAT[nome] = m;
    if (COM_REFLEXO[nome]) reflexoEm(m, COM_REFLEXO[nome]);
    return m;
  }
  function matPintura(cor) {
    const k = "pintura" + cor;
    // Verniz automotivo: reflexo largo na lataria e brilho concentrado no clearcoat.
    if (!MAT[k]) {
      MAT[k] = new T.MeshPhysicalMaterial({
        color: new T.Color(cor), metalness: 0.48, roughness: 0.24,
        clearcoat: 0.82, clearcoatRoughness: 0.19,
        envMapIntensity: 1
      });
      reflexoEm(MAT[k], 1);
    }
    return MAT[k];
  }

  // Reflexos (gráficos alto/ultra): um "céu" pré-filtrado espelhado na pintura, cromados e vidros.
  // A força acompanha a luz do dia (à noite quase não reflete).
  let REFLEXO = null, forcaReflexo = 1;
  const COM_REFLEXO = { vidro: 1.4, vidroPorta: 1.4, cromado: 1.2, aro: 0.8, metalEscuro: 0.5 };
  function reflexoEm(m, k) {
    if (!REFLEXO) return;
    m.envMap = REFLEXO; m.userData.reflexo = k; m.envMapIntensity = k * forcaReflexo; m.needsUpdate = true;
  }
  function definirReflexo(tex) {
    REFLEXO = tex;
    for (const [nome, m] of Object.entries(MAT)) {
      if (nome.startsWith("pintura")) reflexoEm(m, 1);
      else if (COM_REFLEXO[nome]) reflexoEm(m, COM_REFLEXO[nome]);
    }
  }
  function luzReflexo(f) {
    if (!REFLEXO || Math.abs(f - forcaReflexo) < 0.02) return;
    forcaReflexo = f;
    for (const m of Object.values(MAT)) if (m.userData && m.userData.reflexo) m.envMapIntensity = m.userData.reflexo * f;
  }

  // -----------------------------------------------------------------
  //  Modelos de carro (perfil lateral extrudado + detalhes)
  // -----------------------------------------------------------------
  const PERFIS = {
    hatch:  { L: 4.0, W: 1.75, eixo: 2.5,  r: 0.31, nariz: 0.70, capo: 0.92, xPB: 0.85, xTF: 0.12, xTT: -1.35, xVT: -1.78, yVT: 1.0,  mala: 1.0,  teto: 1.47 },
    sedan:  { L: 4.5, W: 1.82, eixo: 2.7,  r: 0.33, nariz: 0.68, capo: 0.95, xPB: 0.95, xTF: 0.18, xTT: -0.95, xVT: -1.55, yVT: 1.0,  mala: 0.98, teto: 1.42 },
    suv:    { L: 4.7, W: 1.92, eixo: 2.75, r: 0.37, nariz: 0.88, capo: 1.12, xPB: 1.0,  xTF: 0.35, xTT: -1.9,  xVT: -2.12, yVT: 1.2,  mala: 1.2,  teto: 1.72 },
    van:    { L: 5.0, W: 2.0,  eixo: 3.0,  r: 0.35, nariz: 0.95, capo: 1.15, xPB: 1.7,  xTF: 1.1,  xTT: -2.2,  xVT: -2.28, yVT: 1.25, mala: 1.25, teto: 2.0 },
    // nacionais e importados
    besouro:  { L: 4.08, W: 1.55, eixo: 2.4,  r: 0.3,  nariz: 0.74, capo: 0.93, xPB: 0.55, xTF: 0.02, xTT: -0.9,  xVT: -1.62, yVT: 0.96, mala: 0.84, teto: 1.5 },
    quadrado: { L: 3.69, W: 1.55, eixo: 2.36, r: 0.28, nariz: 0.72, capo: 0.9,  xPB: 0.78, xTF: 0.36, xTT: -1.45, xVT: -1.8,  yVT: 0.96, mala: 0.96, teto: 1.45 },
    classico: { L: 4.8,  W: 1.76, eixo: 2.67, r: 0.33, nariz: 0.7,  capo: 0.86, xPB: 0.62, xTF: -0.02, xTT: -1.05, xVT: -1.62, yVT: 0.92, mala: 0.92, teto: 1.36, escap: 2 },
    kombi:    { L: 4.3,  W: 1.72, eixo: 2.4,  r: 0.33, nariz: 0.95, capo: 1.08, xPB: 1.68, xTF: 1.55, xTT: -1.88, xVT: -2.08, yVT: 1.22, mala: 1.22, teto: 1.95 },
    turbojp:  { L: 4.6,  W: 1.8,  eixo: 2.65, r: 0.33, B: 0.2,  lr: 0.26, nariz: 0.6,  capo: 0.82, xPB: 0.5,  xTF: -0.22, xTT: -1.1,  xVT: -1.78, yVT: 0.95, mala: 0.95, teto: 1.33,
                aero: [-2.15, 1.16, "pintura", 0.04], escap: 2, splitter: true },
    hothatch: { L: 4.25, W: 1.8,  eixo: 2.62, r: 0.32, B: 0.24, lr: 0.24, nariz: 0.66, capo: 0.88, xPB: 0.75, xTF: 0.05, xTT: -1.45, xVT: -1.98, yVT: 1.0,  mala: 1.0,  teto: 1.44, escap: 2, splitter: true },
    mini:     { L: 3.55, W: 1.63, eixo: 2.3,  r: 0.29, nariz: 0.72, capo: 0.9,  xPB: 0.72, xTF: 0.22, xTT: -1.22, xVT: -1.6,  yVT: 1.0,  mala: 1.0,  teto: 1.5 },
    picape: { cacamba:true, L: 5.3, W: 1.95, eixo: 3.1,  r: 0.38, nariz: 0.88, capo: 1.1,  xPB: 1.15, xTF: 0.55, xTT: -0.6,  xVT: -0.75, yVT: 1.12, mala: 1.12, teto: 1.8 },
    // esportivos: B = altura da lataria do chão, lr = largura dos pneus, aero = aerofólio [x, altura, cor], escap = nº de ponteiras
    cupe:   { L: 4.4, W: 1.85, eixo: 2.6,  r: 0.33, B: 0.2,  lr: 0.27, nariz: 0.56, capo: 0.8,  xPB: 0.55, xTF: -0.12, xTT: -0.9,  xVT: -1.72, yVT: 0.93, mala: 0.92, teto: 1.32,
              aero: [-2.02, 1.02, "pintura"], escap: 2, splitter: true },
    muscle: { L: 4.8, W: 1.92, eixo: 2.75, r: 0.34, B: 0.24, lr: 0.29, nariz: 0.68, capo: 0.88, xPB: 0.32, xTF: -0.38, xTT: -1.18, xVT: -1.62, yVT: 0.97, mala: 0.96, teto: 1.38,
              aero: [-2.3, 1.0, "pintura", 0.05], escap: 4, tomada: true, faixas: true },
    super:  { L: 4.5, W: 1.95, eixo: 2.65, r: 0.34, B: 0.16, lr: 0.31, nariz: 0.46, capo: 0.68, xPB: 0.78, xTF: -0.04, xTT: -0.74, xVT: -1.85, yVT: 0.98, mala: 0.92, teto: 1.19, olhoY: 1.0,
              aero: [-2.0, 1.18, "escuro"], escap: 2, splitter: true, entradas: true, doisLugares: true },
    // ---- 20 Clássicos Brasileiros ----
    fusca_1975: { L: 4.07, W: 1.54, eixo: 2.40, r: 0.30, B: 0.30, lr: 0.18, nariz: 0.68, capo: 0.94, xPB: 0.56, xTF: 0.04, xTT: -0.88, xVT: -1.62, yVT: 0.96, mala: 0.80, teto: 1.50,
                  cromadoParachoque: true, farolRedondo: 2, gradeMotor: true, fuscaParalama: true, escap: 2 },
    gol_gti_1993: { L: 3.85, W: 1.62, eixo: 2.36, r: 0.30, B: 0.25, lr: 0.21, nariz: 0.68, capo: 0.88, xPB: 0.78, xTF: 0.24, xTT: -1.32, xVT: -1.78, yVT: 0.96, mala: 0.94, teto: 1.38,
                    saiaPreta: true, farolAux: true, aero: [-1.74, 1.24, "escuro", 0.04], escap: 1, splitter: true },
    parati_gls_1994: { L: 4.08, W: 1.62, eixo: 2.36, r: 0.30, B: 0.27, lr: 0.20, nariz: 0.68, capo: 0.88, xPB: 0.82, xTF: 0.28, xTT: -1.72, xVT: -1.96, yVT: 0.98, mala: 0.96, teto: 1.42,
                       saiaPreta: true, farolAux: true, escap: 1 },
    saveiro_summer_1997: { L: 4.17, W: 1.63, eixo: 2.47, r: 0.31, B: 0.28, lr: 0.21, nariz: 0.69, capo: 0.90, xPB: 0.84, xTF: 0.32, xTT: -0.84, xVT: -0.93, yVT: 0.98, mala: 0.96, teto: 1.44,
                           cacamba: true, saiaPreta: true, farolAux: true, escap: 1 },
    santana_gls_1991: { L: 4.54, W: 1.70, eixo: 2.55, r: 0.31, B: 0.26, lr: 0.21, nariz: 0.66, capo: 0.90, xPB: 0.88, xTF: 0.16, xTT: -1.04, xVT: -1.62, yVT: 0.96, mala: 0.94, teto: 1.40,
                        farolAux: true, escap: 1 },
    brasilia_1978: { L: 4.01, W: 1.61, eixo: 2.40, r: 0.30, B: 0.28, lr: 0.19, nariz: 0.70, capo: 0.90, xPB: 0.76, xTF: 0.28, xTT: -1.42, xVT: -1.88, yVT: 0.98, mala: 0.94, teto: 1.41,
                     cromadoParachoque: true, farolRedondo: 4, gradeMotor: true, escap: 2 },
    kombi_1975: { L: 4.42, W: 1.72, eixo: 2.40, r: 0.33, B: 0.32, lr: 0.20, nariz: 0.95, capo: 1.08, xPB: 1.72, xTF: 1.56, xTT: -1.94, xVT: -2.14, yVT: 1.22, mala: 1.22, teto: 1.95,
                  cromadoParachoque: true, farolRedondo: 2, gradeMotor: true, escap: 1 },
    passat_gts_1988: { L: 4.29, W: 1.62, eixo: 2.47, r: 0.30, B: 0.25, lr: 0.21, nariz: 0.65, capo: 0.86, xPB: 0.72, xTF: 0.10, xTT: -1.06, xVT: -1.92, yVT: 0.94, mala: 0.92, teto: 1.36,
                       saiaPreta: true, farolAux: true, aero: [-2.0, 0.98, "escuro", 0.03], escap: 1 },
    opala_diplomata_1992: { L: 4.78, W: 1.76, eixo: 2.67, r: 0.33, B: 0.26, lr: 0.22, nariz: 0.68, capo: 0.87, xPB: 0.62, xTF: -0.02, xTT: -1.06, xVT: -1.66, yVT: 0.93, mala: 0.92, teto: 1.37,
                            cromadoParachoque: true, farolAux: true, escap: 2 },
    chevette_sl_1988: { L: 4.16, W: 1.57, eixo: 2.40, r: 0.29, B: 0.27, lr: 0.19, nariz: 0.66, capo: 0.85, xPB: 0.64, xTF: 0.06, xTT: -0.96, xVT: -1.52, yVT: 0.90, mala: 0.89, teto: 1.35,
                        cromadoParachoque: true, escap: 1 },
    monza_classic_1990: { L: 4.49, W: 1.67, eixo: 2.57, r: 0.31, B: 0.26, lr: 0.21, nariz: 0.66, capo: 0.88, xPB: 0.82, xTF: 0.14, xTT: -1.00, xVT: -1.60, yVT: 0.95, mala: 0.94, teto: 1.39,
                          farolAux: true, escap: 1 },
    kadett_gsi_1993: { L: 4.00, W: 1.66, eixo: 2.52, r: 0.31, B: 0.23, lr: 0.22, nariz: 0.62, capo: 0.85, xPB: 0.72, xTF: 0.04, xTT: -1.26, xVT: -1.82, yVT: 0.96, mala: 0.94, teto: 1.38,
                       saiaPreta: true, farolAux: true, capoEntradas: true, tetoSolar: true, aero: [-1.84, 1.24, "pintura", 0.03], escap: 2 },
    caravan_comodoro_1988: { L: 4.76, W: 1.76, eixo: 2.67, r: 0.33, B: 0.27, lr: 0.22, nariz: 0.68, capo: 0.87, xPB: 0.62, xTF: -0.02, xTT: -1.96, xVT: -2.22, yVT: 0.96, mala: 0.95, teto: 1.41,
                             cromadoParachoque: true, escap: 2 },
    uno_turbo_1994: { L: 3.69, W: 1.56, eixo: 2.36, r: 0.29, B: 0.24, lr: 0.21, nariz: 0.70, capo: 0.90, xPB: 0.78, xTF: 0.34, xTT: -1.42, xVT: -1.76, yVT: 0.96, mala: 0.95, teto: 1.43,
                      saiaPreta: true, farolAux: true, aero: [-1.70, 1.38, "pintura", 0.03], escap: 1, splitter: true },
    tempra_turbo_1995: { L: 4.35, W: 1.70, eixo: 2.54, r: 0.31, B: 0.24, lr: 0.22, nariz: 0.64, capo: 0.88, xPB: 0.84, xTF: 0.14, xTT: -0.96, xVT: -1.56, yVT: 0.96, mala: 0.95, teto: 1.39,
                         farolAux: true, aero: [-2.02, 1.02, "pintura", 0.03], escap: 2 },
    fiat_147_1980: { L: 3.63, W: 1.54, eixo: 2.22, r: 0.28, B: 0.27, lr: 0.17, nariz: 0.70, capo: 0.88, xPB: 0.76, xTF: 0.32, xTT: -1.38, xVT: -1.72, yVT: 0.94, mala: 0.92, teto: 1.39,
                     cromadoParachoque: true, farolRedondo: 2, escap: 1 },
    marea_turbo_1999: { L: 4.39, W: 1.74, eixo: 2.54, r: 0.31, B: 0.22, lr: 0.23, nariz: 0.62, capo: 0.88, xPB: 0.82, xTF: 0.10, xTT: -0.96, xVT: -1.62, yVT: 0.97, mala: 0.96, teto: 1.39,
                        farolAux: true, splitter: true, aero: [-2.06, 1.01, "pintura", 0.03], escap: 2 },
    escort_xr3_1993: { L: 4.04, W: 1.69, eixo: 2.52, r: 0.31, B: 0.23, lr: 0.22, nariz: 0.63, capo: 0.86, xPB: 0.74, xTF: 0.08, xTT: -1.22, xVT: -1.80, yVT: 0.96, mala: 0.95, teto: 1.38,
                       saiaPreta: true, farolAux: true, tetoSolar: true, aero: [-1.88, 1.18, "pintura", 0.04], escap: 2 },
    maverick_gt_1974: { L: 4.55, W: 1.79, eixo: 2.61, r: 0.33, B: 0.25, lr: 0.25, nariz: 0.68, capo: 0.88, xPB: 0.36, xTF: -0.30, xTT: -1.10, xVT: -1.88, yVT: 0.93, mala: 0.91, teto: 1.34,
                        cromadoParachoque: true, farolRedondo: 2, capoEntradas: true, faixas: true, escap: 2 },
    del_rey_1989: { L: 4.50, W: 1.67, eixo: 2.44, r: 0.31, B: 0.27, lr: 0.20, nariz: 0.68, capo: 0.88, xPB: 0.76, xTF: 0.14, xTT: -0.96, xVT: -1.52, yVT: 0.95, mala: 0.93, teto: 1.39,
                    cromadoParachoque: true, farolAux: true, escap: 1 },
  };
  // Formato das lanternas, frisos da grade e acabamento lateral de cada carro.
  const ACABAMENTOS = {
    hatch:["barra",2,"preto"], cupe:["dupla",3,"saia"], muscle:["tripla",5,"cromo"],
    super:["fenda",1,"saia"], besouro:["gota",1,"cromo"], quadrado:["vertical",2,"preto"],
    classico:["dupla",5,"cromo"], kombi:["vertical",3,"rack"], sedan:["fenda",4,"cromo"],
    turbojp:["dupla",1,"saia"], hothatch:["barra",3,"saia"], picape:["vertical",5,"estribo"],
    mini:["gota",3,"cromo"], fusca_1975:["gota",0,"cromo"], gol_gti_1993:["barra",2,"saia"],
    parati_gls_1994:["vertical",2,"rack"], saveiro_summer_1997:["vertical",3,"preto"],
    santana_gls_1991:["barra",5,"cromo"], brasilia_1978:["tripla",0,"cromo"],
    kombi_1975:["gota",2,"rack"], passat_gts_1988:["tripla",3,"saia"],
    opala_diplomata_1992:["barra",6,"cromo"], chevette_sl_1988:["dupla",4,"cromo"],
    monza_classic_1990:["fenda",5,"cromo"], kadett_gsi_1993:["fenda",2,"saia"],
    caravan_comodoro_1988:["dupla",5,"rack"], uno_turbo_1994:["vertical",1,"saia"],
    tempra_turbo_1995:["barra",4,"preto"], fiat_147_1980:["gota",2,"preto"],
    marea_turbo_1999:["fenda",3,"preto"], escort_xr3_1993:["tripla",2,"saia"],
    maverick_gt_1974:["tripla",4,"preto"], del_rey_1989:["barra",4,"cromo"]
  };
  // Colunas e linha de cintura em coordenadas locais de cada versão.
  // capô, início e fim do teto, vidro traseiro, altura do capô, tampa e grade.
  const linhas={
    ram3500:[1.25,.63,-.83,-.98,1.43,1.42,1.27],
    raptor:[1.19,.61,-1.02,-1.19,1.22,1.24,1.08],
    strada:[1.02,.37,-.94,-1.06,1.0,1.05,.83],
    saveiro_extreme:[.98,.31,-.86,-.96,.96,.99,.77],
    amarokv6:[1.18,.55,-1.02,-1.17,1.17,1.21,1],
    jetta:[.98,.17,-1.06,-1.78,.91,.98,.72],
    jetta_gli:[.98,.17,-1.06,-1.78,.91,.98,.71],
    m2:[.83,.08,-.88,-1.59,.91,.99,.73],
    m3:[.89,.08,-1.11,-1.81,.93,1.01,.74],
    m4:[.86,.04,-1,-1.91,.9,1,.73],
    m5:[.99,.16,-1.22,-1.95,.99,1.06,.8],
    golf_gti:[1.03,.28,-1.55,-1.99,.92,1.01,.74],
    corolla_cross:[1.07,.34,-1.52,-2.06,1.05,1.11,.88],
    civic_g10:[1.12,.17,-.93,-1.9,.89,1,.71],
    clio_2004:[.89,.24,-1.36,-1.75,.86,.93,.704],
    polo_gts:[.96,.27,-1.48,-1.88,.91,.98,.72]
  };
  for(const [id,[xPB,xTF,xTT,xVT,capo,mala,nariz]] of Object.entries(linhas)){
    const f=Fisica.CARROS[id],cacamba=f.forma==="picape",sport=f.tipo==="esportivo",suv=f.forma==="suv";
    PERFIS[id]={novo:true,L:f.comp,W:f.larg,eixo:f.entreEixos,r:f.raioRoda,lr:sport? .265:cacamba? .28:.222,
      B:cacamba?f.raioRoda-.025:suv? .29:sport? .205:.246,xPB,xTF,xTT,xVT,capo,mala,nariz,teto:f.altura-.03,
      yVT:cacamba?mala:mala+.025,cacamba,dupla:cacamba&&id!=="saveiro_extreme",
      doisLugares:f.forma==="cupe",splitter:sport,capoEntradas:id==="raptor",tetoSolar:id==="jetta_gli"};
    ACABAMENTOS[id]=[cacamba?"vertical":id==="civic_g10"?"tripla":id==="jetta"||id==="polo_gts"?"barra":"fina",0,cacamba?"estribo":suv?"rack":"saia"];
  }
  ACABAMENTOS.clio_2004=["vertical",2,"preto"];
  // Clio II 5 portas: propor??es compactas e rodas mais estreitas.
  ACABAMENTOS.ram3500=["vertical",0,"preto"]; // sem estribo lateral, como na versão de referência
  PERFIS.clio_2004.lr=.175;
  // RAM 3500 Crew Cab longa: rodagem simples, pneus 4x4 de uso misto e caçamba longa.
  Object.assign(PERFIS.ram3500,{lr:.27,B:.43,dupla:true}); // Crew Cab com banco traseiro
  PERFIS.clio_2004.B=.255;
  PERFIS.clio_2004.nariz=.704;
  PERFIS.clio_2004.capo=.86;
  PERFIS.clio_2004.teto=Fisica.CARROS.clio_2004.altura-.015;
  PERFIS.clio_2004.yVT=.955;
  const GEO_CARRO = {};

  Object.assign(PERFIS.besouro,{fuscaParalama:true,farolRedondo:2,cromadoParachoque:true});
  Object.assign(PERFIS.kombi,{farolRedondo:2,cromadoParachoque:true});
  PERFIS.mini.farolRedondo=2;

  // Medidas visuais independentes da colisão. Recuo do teto, queda dos
  // ombros, inclinação da assinatura luminosa e número de raios.
  const desenho = {
    jetta:[.115,.035,.043,10],jetta_gli:[.115,.038,.051,5],
    m2:[.14,.046,.012,8],m3:[.115,.041,.056,10],m4:[.15,.046,.061,10],m5:[.11,.038,.035,7],
    civic_g10:[.135,.045,.079,5],corolla_cross:[.083,.034,.056,9],
    clio_2004:[.12,.063,.071,5],
    golf_gti:[.095,.039,.048,5],polo_gts:[.089,.033,.035,6],
    ram3500:[.055,.022,.004,8],raptor:[.068,.032,.008,6],amarokv6:[.066,.029,.022,7],
    strada:[.087,.035,.053,5],saveiro_extreme:[.075,.031,.031,6],
    besouro:[.13,.067,0,5],fusca_1975:[.13,.067,0,5],mini:[.071,.045,0,8],
    kombi:[.026,.027,0,5],kombi_1975:[.026,.027,0,5],van:[.045,.024,.016,6],
    super:[.18,.055,.09,10],cupe:[.135,.043,.07,5],turbojp:[.144,.041,.072,6],
    muscle:[.13,.04,.018,5],maverick_gt_1974:[.13,.047,0,5],
    gol_gti_1993:[.066,.018,0,4],parati_gls_1994:[.063,.018,0,12],
    saveiro_summer_1997:[.064,.024,.02,5],opala_diplomata_1992:[.08,.019,0,12],
    caravan_comodoro_1988:[.075,.02,0,6],monza_classic_1990:[.083,.024,.015,12],
    passat_gts_1988:[.068,.018,0,8],santana_gls_1991:[.083,.023,.01,12],
    chevette_sl_1988:[.081,.022,0,4],kadett_gsi_1993:[.086,.025,.026,5],
    uno_turbo_1994:[.058,.016,0,4],fiat_147_1980:[.055,.02,0,4],
    tempra_turbo_1995:[.088,.025,.023,5],marea_turbo_1999:[.095,.032,.045,5],
    escort_xr3_1993:[.085,.024,.021,6],del_rey_1989:[.065,.018,0,12],
    brasilia_1978:[.062,.016,0,4],quadrado:[.058,.016,0,4],classico:[.093,.025,0,6],
    hatch:[.08,.028,.025,5],sedan:[.106,.034,.044,7],suv:[.07,.034,.036,8],
    hothatch:[.09,.034,.044,5],picape:[.066,.03,.019,6]
  };
  function estiloVisual(id){return desenho[id]||[.074,.024,.02,6];}

  // A mesma transformação nas colunas, vidros, molduras e teto impede frestas.
  function esculpir(g,p,recuo,queda){
    const a=g.attributes.position,base=Math.max(p.capo,p.yVT);
    for(let i=0;i<a.count;i++){
      const y=a.getY(i),z=a.getZ(i);
      const t=Math.max(0,Math.min(1,(y-base)/(p.teto-base)));
      const borda=Math.min(1,Math.abs(z)/(p.W*.5));
      a.setZ(i,z*(1-t*recuo));
      a.setY(i,y-queda*borda*borda*Math.min(1,Math.max(0,(y-p.capo+.15)/.15)));
    }
    g.computeVertexNormals();g.computeBoundingSphere();
  }

  // Frisos, vincos e lentes compartilham os lotes de material da carroceria.
  function acabamento3D(id,p,cor,preto,metal,lentes){
    const {W,L,capo,teto,xPB,xVT,xTF,xTT,yVT,nariz}=p,x=L/2;
    const [,,inclinacao]=estiloVisual(id);
    const y=nariz-.098, zc=W/2-.1, redondo=p.farolRedondo;
    const jetta=id==="jetta"||id==="jetta_gli",gli=id==="jetta_gli";
    const classico=!!p.cromadoParachoque||!!redondo;
    const largura=p.cacamba ? .44:.423;
    for(const l of [-1,1]){
      const z=l*zc, a=p.eixo/2-p.r-.105;
      preto.push(barra3([xPB,capo+.021,z],[xVT,yVT+.021,z],.048,.044));
      metal.push(barra3([xPB,capo+.035,z+l*.024],[xVT,yVT+.035,z+l*.024],.018));
      preto.push(barra3([xPB-.04,capo+.044,z],[xPB-.052,capo+.078,l*(W/2+.075)],.049));
      // Face espelhada e borracha da janela.
      metal.push(caixaGeo(.014,.069,.127,xPB-.111,capo+.083,l*(W/2+.08)));
      preto.push(barra3([xTF,teto-.034,z],[xTT,teto-.034,z],.04));
      if(!p.novo){
        const centro=(xTF+xTT)/2+.10;
        for(const d of [a,...(p.doisLugares||p.cacamba||p.fuscaParalama?[]:[centro])]){
          const h=capo+(yVT-capo)*(xPB-d)/(xPB-xVT)-.04,b=(p.B||.3)+.12;
          preto.push(caixaGeo(.011,h-b,.009,d,(h+b)/2,l*W*.50));
        }
        metal.push(caixaGeo(.16,.03,.027,centro+.115,capo-.085,l*W*.502));
      }
      if(id==="clio_2004"){
        const lado=l*W*.339;
        // Far?is arredondados e grandes, caracter?sticos do Clio II.
        lentes.push(elipse(.064,.112,.183,x+.008,y+.018,lado),
          elipse(.039,.049,.049,x+.016,p.B+.118,l*.588));
        metal.push(barra3([x+.069,y+.115,0],[x+.069,y,l*.072],.026),
          barra3([x+.069,y,l*.072],[x+.069,y-.115,0],.026));
        preto.push(caixaGeo(.044,.205,.177,x+.035,y,0));
        // Grade central curta, moldura e losango Renault.
        preto.push(caixaGeo(.052,.112,.405,x+.055,y-.012,0));
        metal.push(caixaGeo(.018,.012,.382,x+.086,y+.041,0),
          caixaGeo(.018,.012,.382,x+.086,y-.064,0),
          caixaGeo(.018,.085,.012,x+.086,y-.011,-.194),
          caixaGeo(.018,.085,.012,x+.086,y-.011,.194));
        for(let k=-2;k<=2;k++)preto.push(caixaGeo(.012,.012,.34,x+.088,y-.012+k*.021,0));
        metal.push(caixaGeo(.026,.092,.058,x+.105,y-.012,0,0,Math.PI/4));
        // Entrada inferior e far?is de neblina integrados ao para-choque.
        preto.push(caixaGeo(.048,.075,.59,x+.047,p.B+.105,0),
          caixaGeo(.052,.032,.78,x+.028,p.B+.035,0));
        for(const zFog of [-.62,.62]){
          metal.push(cilindro(.047,.047,.024,x+.055,p.B+.145,zFog,PI/2,0,16));
          lentes.push(cilindro(.034,.034,.027,x+.071,p.B+.145,zFog,PI/2,0,16));
        }
      }else if(!redondo){
        const zi=l*W*.239,zo=l*W*largura;
        const linha=(lista,xx,h,esp,parte=1)=>lista.push(barra3([xx,y+h,zi],[xx,y+h+inclinacao*parte,zi+(zo-zi)*parte],esp));
        linha(preto,x-.008,0,.135);
        linha(lentes,x+.065,.032,p.novo ? .024:.037);
        linha(metal,x+.062,-.052,.014);
        for(const t of [.29,.72]){
          const r=p.novo ? .036:.046;
          const zz=zi+(zo-zi)*t,yy=y-.012+inclinacao*t;
          metal.push(cilindro(r+.008,r+.008,.019,x+.061,yy,zz,PI/2,0,14));
          lentes.push(cilindro(r,r,.022,x+.065,yy,zz,PI/2,0,14));
        }
        if(p.cacamba)lentes.push(caixaGeo(.03,.15,.032,x+.058,y-.03,zo));
      }
      if(!classico&&!p.cacamba){
        const h=p.mala-.15;
        preto.push(caixaGeo(.055,.14,W*.256,-x+.005,h,l*W*.324));
        cor.push(barra3([x-.38,nariz+.197,l*W*.272],[xPB,capo+.026,l*W*.348],.021));
      }
      if(jetta){
        // Encadre hexagonal e entradas dos cantos, com lâmina no GLI.
        const t=x+.056;
        metal.push(barra3([t,y+.07,l*.437],[t,y-.078,l*.33],.025),
          barra3([t,y-.078,l*.33],[t,y-.078,0],.022));
        preto.push(barra3([t-.012,p.B+.047,l*.83],[t-.012,p.B+.182,l*.73],.052));
        metal.push(barra3([t,p.B+.075,l*.79],[t,p.B+.075,l*.56],.017));
        if(gli)preto.push(caixaGeo(.1,.046,W*.42,-x+.09,p.mala+.037,l*W*.205));
      }
    }
    if(jetta){
      preto.push(caixaGeo(.055,.148,.676,x+.021,y,0));
      for(const dy of (gli?[.04]:[-.035,.014,.055]))metal.push(caixaGeo(.022,.012,.72,x+.051,y+dy,0));
      metal.push(cilindro(.083,.083,.023,x+.072,y,0,PI/2,0,24));
      preto.push(cilindro(.069,.069,.025,x+.076,y,0,PI/2,0,24));
      for(const l of [-1,1])metal.push(barra3([x+.093,y+.043,l*.032],[x+.093,y,0],.012),
        barra3([x+.093,y+.014,l*.058],[x+.093,y-.041,l*.029],.011),
        barra3([x+.093,y-.041,l*.029],[x+.093,y-.012,0],.011));
    }else if(p.cacamba&&p.novo){
      const n=id==="ram3500"?6:id==="raptor"?3:4;
      for(let j=1;j<n;j++)preto.push(caixaGeo(.025,(nariz-p.B)*.42,.026,x+.047,y-(nariz-p.B)*.15,W*.44*(j/n-.5)));
    }    // Assinaturas frontais especificas dos modelos modernos.
    if(["m2","m3","m4","m5"].includes(id)){
      const abertura=id==="m2"?.205:id==="m3"?.19:id==="m4"?.17:.145;
      for(const lado of [-1,1]){
        const z=lado*(id==="m2"?.19:.17);
        preto.push(caixaGeo(.065,abertura,.135,x+.075,y-.035,z));
        metal.push(caixaGeo(.018,abertura+.025,.018,x+.112,y-.035,z-lado*.073),caixaGeo(.018,abertura+.025,.018,x+.112,y-.035,z+lado*.073));
        const n=id==="m2"?5:id==="m3"?6:id==="m4"?5:4;
        for(let j=0;j<n;j++)preto.push(caixaGeo(.012,abertura*.82,.009,x+.119,y-.035,z+(j-(n-1)/2)*.021));
      }
      preto.push(caixaGeo(.045,.075,.54,x+.065,p.B+.075,0));
      for(const lado of [-1,1])cor.push(barra3([x-.35,capo+.035,lado*.12],[x-.04,nariz+.02,lado*.27],.018));
    }else if(id==="civic_g10"){
      preto.push(caixaGeo(.055,.105,.72,x+.065,y+.015,0),caixaGeo(.05,.075,.48,x+.065,p.B+.07,0));
      metal.push(barra3([x+.105,y+.075,-.36],[x+.105,y+.075,.36],.018));
      for(const lado of [-1,1])preto.push(caixaGeo(.045,.12,.075,x+.07,p.B+.13,lado*.39));
    }else if(id==="corolla_cross"){
      preto.push(caixaGeo(.06,.20,.70,x+.065,y-.015,0),caixaGeo(.05,.07,.73,x+.06,p.B+.06,0));
      for(let j=0;j<7;j++)preto.push(caixaGeo(.014,.17,.012,x+.105,y-.015,(j-3)*.095));
      metal.push(caixaGeo(.025,.035,.75,x+.09,p.B+.025,0));
    }else if(id==="golf_gti"||id==="polo_gts"){
      preto.push(caixaGeo(.055,.17,.68,x+.065,y-.005,0));
      for(let j=0;j<3;j++)metal.push(caixaGeo(.014,.018,.64,x+.105,y-.06+j*.06,0));
      cor.push(caixaGeo(.018,.018,.65,x+.115,y+.035,0));
      preto.push(caixaGeo(.04,.055,.54,x+.06,p.B+.055,0));
    }else if(id==="ram3500"){
      // RAM 3500 Heavy Duty: grade alta e larga, moldura cromada, farois duplos e para-choque robusto.
      preto.push(caixaGeo(.075,.355,.91,x+.075,y-.015,0));
      metal.push(caixaGeo(.025,.385,.955,x+.105,y-.015,0));
      preto.push(caixaGeo(.03,.335,.875,x+.122,y-.015,0));
      for(let j=0;j<5;j++)metal.push(caixaGeo(.018,.026,.86,x+.145,y-.145+j*.065,0));
      // Emblema central e assinatura frontal Heavy Duty.
      metal.push(caixaGeo(.028,.075,.30,x+.164,y-.015,0));
      for(let j=0;j<4;j++)preto.push(caixaGeo(.012,.045,.038,x+.181,y-.037,(j-1.5)*.067));
      for(const lado of [-1,1]){
        const z=lado*.565;
        preto.push(caixaGeo(.075,.205,.245,x+.07,y+.015,z));
        metal.push(caixaGeo(.025,.17,.205,x+.112,y+.025,z));
        lentes.push(caixaGeo(.022,.115,.175,x+.13,y+.035,z));
        lentes.push(caixaGeo(.024,.045,.19,x+.135,y-.095,z));
        // Alargadores de para-lama e espelhos de reboque grandes.
        metal.push(barra3([-1.82,.70,lado*1.145],[-1.35,.78,lado*1.145],.055),barra3([-1.35,.78,lado*1.145],[-.88,.70,lado*1.145],.055),barra3([1.05,.70,lado*1.145],[1.48,.78,lado*1.145],.055),barra3([1.48,.78,lado*1.145],[1.88,.70,lado*1.145],.055));
        preto.push(caixaGeo(.16,.27,.12,.78,1.48,lado*1.19));
        metal.push(caixaGeo(.07,.19,.025,.87,1.48,lado*1.255));
        // Estribo lateral comprido.
        metal.push(caixaGeo(2.35,.075,.10,-.05,.34,lado*1.30));
        preto.push(caixaGeo(2.32,.035,.14,-.05,.295,lado*1.30));
      }
      metal.push(caixaGeo(.19,.17,2.18,x+.06,p.B+.07,0));
      preto.push(caixaGeo(.10,.09,1.42,x+.165,p.B+.065,0));
      for(const lado of [-1,1]){preto.push(caixaGeo(.08,.085,.16,x+.17,p.B+.09,lado*.83));lentes.push(caixaGeo(.035,.045,.095,x+.22,p.B+.10,lado*.83));}
      // Marcadores âmbar no teto e ressalto do capô.
      for(let j=-2;j<=2;j++)lentes.push(caixaGeo(.035,.035,.065,.68,1.99,j*.34));
      cor.push(caixaGeo(.58,.035,.78,1.72,1.365,0));
    }else if(id==="raptor"){
      preto.push(caixaGeo(.07,.23,.68,x+.08,y-.015,0));
      for(let j=0;j<3;j++)metal.push(caixaGeo(.025,.035,.62,x+.12,y-.075+j*.075,0));
      for(let j=0;j<5;j++)metal.push(caixaGeo(.026,.12,.025,x+.13,y+.01,(j-2)*.13));
    }else if(id==="amarokv6"){
      preto.push(caixaGeo(.055,.19,.62,x+.07,y-.01,0));
      for(let j=0;j<3;j++)metal.push(caixaGeo(.018,.025,.58,x+.105,y-.065+j*.065,0));
    }
    // Grades com identidade visual para a frota cl?ssica nacional.
    const familiasGrade={
      vw:["gol_gti_1993","parati_gls_1994","santana_gls_1991","passat_gts_1988","del_rey_1989"],
      gm:["opala_diplomata_1992","caravan_comodoro_1988","chevette_sl_1988","monza_classic_1990","kadett_gsi_1993"],
      fiat:["uno_turbo_1994","fiat_147_1980","tempra_turbo_1995","marea_turbo_1999"],
      ford:["escort_xr3_1993","maverick_gt_1974"],
    };
    const familia=Object.keys(familiasGrade).find(k=>familiasGrade[k].includes(id));
    if(familia){
      const gz=W*.36,gh=id==="maverick_gt_1974"?.19:.125,gy=y-.015;
      preto.push(caixaGeo(.052,gh,gz*2,x+.052,gy,0));
      metal.push(caixaGeo(.018,gh+.026,gz*2+.035,x+.086,gy,0),
        caixaGeo(.018,.014,gz*2+.045,x+.087,gy+gh/2+.008,0),
        caixaGeo(.018,.014,gz*2+.045,x+.087,gy-gh/2-.008,0));
      const barras=familia==="vw"?3:familia==="gm"?2:familia==="fiat"?4:2;
      for(let j=0;j<barras;j++){
        const yy=gy-gh*.34+j*(gh*.68/Math.max(1,barras-1));
        metal.push(caixaGeo(.014,.012,gz*1.82,x+.091,yy,0));
      }
      if(familia==="vw"){
        metal.push(cilindro(.046,.046,.022,x+.105,gy,0,PI/2,0,20));
        preto.push(caixaGeo(.012,.052,.018,x+.119,gy,0));
      }else if(familia==="gm"){
        metal.push(caixaGeo(.018,.055,.075,x+.105,gy,0));
      }else if(familia==="fiat"){
        metal.push(caixaGeo(.018,.045,.06,x+.105,gy,0,0,Math.PI/4));
      }else{
        metal.push(caixaGeo(.018,.035,.09,x+.105,gy,0));
      }
    }
  }
  const AROS_20 = [["Five spoke fino",5,2.8,"#dce2e9",false],["Five spoke grosso",5,7.2,"#e5e8ed",false],["Multi-raios 10",10,2.2,"#d9dfe7",false],["Multi-raios 20",20,1.45,"#cbd2dc",false],["Y spoke",5,5,"#e2e5e9",true],["Duplo Y",10,3.4,"#d8dce2",true],["Mesh fino",24,1.25,"#c4cbd4",false],["Mesh grosso",12,3.5,"#e5e8ed",false],["Concave esportiva",6,5.8,"#dce2e9",true],["Turbina",9,4.2,"#cbd1d9",true],["Preta fosca",6,5,"#30343b",false],["Preta diamantada",10,3.2,"#555c66",true],["Grafite",7,4.5,"#666e79",false],["Bronze",6,5.2,"#9a7048",false],["Dourada",8,3.8,"#c49a45",false],["Cromada",5,5.6,"#f0f2f5",false],["Rally",6,5.8,"#bfc6cf",false],["Off-road",8,5.2,"#aeb5bd",false],["Disco fechado",8,7,"#c6ccd4",false],["Split spoke fino",12,2,"#e4e7eb",true]];
  const arosPorTipo=new Map();
  function aroModelo(id,p,modeloAro=0){
    const estilo=AROS_20[Math.max(0,Math.min(19,Number(modeloAro)||0))],n=estilo[1],duplo=p.novo&&!p.cacamba,retro=p.cromadoParachoque||p.fuscaParalama;
    const raio=p.carga||p.cacamba?36:duplo?49:retro?35:41;
    // Cada modelo recebe desenho de roda próprio, sem compartilhar uma roda genérica.
    const chave=id+"/"+n+"/"+raio+"/"+modeloAro;
    if(arosPorTipo.has(chave))return arosPorTipo.get(chave);
    const map=texturaCanvas(256,256,g=>{
      g.scale(2,2);g.translate(64,64);
      const circulo=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*PI);g.fill()};
      circulo(94,"#111319");circulo(61,"#202228");circulo(58,"#15171b");
      const brilho=g.createLinearGradient(-26,-48,27,48);
      ["#555d68",estilo[3],"#848b96","#f1f3f6"].forEach((c,i)=>brilho.addColorStop(i/3,c));
      // Disco de freio ventilado, furações e aro usinado.
      circulo(raio+5,"#080a0d");circulo(raio,brilho);circulo(raio-2,"#151922");
      circulo(raio*.78,"#777f89");circulo(raio*.73,"#252a31");
      circulo(raio*.65,"#343a43");
      g.strokeStyle="rgba(225,232,240,.72)";g.lineWidth=1.4;
      g.beginPath();g.arc(0,0,raio*.76,0,2*PI);g.stroke();
      for(let j=0;j<16;j++){const a=j*2*PI/16;g.fillStyle="#171b21";g.beginPath();g.arc(Math.cos(a)*raio*.70,Math.sin(a)*raio*.70,1.35,0,2*PI);g.fill();}
      if(duplo){g.fillStyle="#b5282c";g.fillRect(-raio*.73,-11,10,22)}
      for(let i=0;i<n;i++){
        g.save();g.rotate(2*PI*i/n);
        const largura=duplo?estilo[2]*.76:estilo[2];
        const grad=g.createLinearGradient(-largura,10,largura,raio-2);
        grad.addColorStop(0,"#555d68");grad.addColorStop(.42,estilo[3]);grad.addColorStop(1,"#777f89");
        g.fillStyle=grad;g.beginPath();g.moveTo(-largura,8);g.lineTo(-2,raio-2);
        g.lineTo(4,raio-2);g.lineTo(largura+2,8);g.closePath();g.fill();
        g.strokeStyle="rgba(20,24,30,.8)";g.lineWidth=1;g.stroke();
        if(duplo){g.fillStyle=grad;g.beginPath();g.moveTo(1,12);g.lineTo(10,raio-3);g.lineTo(14,raio-4);g.lineTo(5,11);g.fill();}
        g.restore();
      }
      circulo(retro?18:12,brilho);circulo(7,"#242a32");
      for(let i=0;i<5;i++){const a=i*2*PI/5;g.fillStyle="#d7dce2";g.beginPath();g.arc(Math.cos(a)*9,Math.sin(a)*9,1.65,0,2*PI);g.fill();}
    });
    const m=new T.MeshStandardMaterial({map,metalness:.26,roughness:.38});
    reflexoEm(m,.75);arosPorTipo.set(chave,m);return m;
  }
  // Geometrias de freio e aro compartilhadas entre carros iguais para poupar CPU e memória.
  const GEO_DETALHE_RODA = new Map();
  function detalheRoda3D(raio, largura, raios, face) {
    const chave=[raio.toFixed(3),largura.toFixed(3),raios,face].join("/");
    if(GEO_DETALHE_RODA.has(chave))return GEO_DETALHE_RODA.get(chave);
    const zFace=face*(largura/2+.012),partes=[];
    for(let j=0;j<raios;j++){
      const a=j*2*PI/raios;
      partes.push(caixaGeo(raio*.47,raio*.075,.025,Math.cos(a)*raio*.39,Math.sin(a)*raio*.39,zFace,a,0));
    }
    partes.push(new T.TorusGeometry(raio*.68,.012,6,32).translate(0,0,zFace));
    partes.push(new T.CylinderGeometry(raio*.16,raio*.16,.045,20).rotateX(PI/2).translate(0,0,face*(largura/2+.025)));
    const disco=new T.CylinderGeometry(raio*.69,raio*.69,.014,32).rotateX(PI/2).translate(0,0,face*(largura/2+.004));
    const pinca=new T.BoxGeometry(raio*.20,raio*.42,.055).translate(-raio*.53,raio*.10,face*(largura/2+.018));
    const dados={aro:fundir(partes),freio:fundir([disco,pinca])};
    GEO_DETALHE_RODA.set(chave,dados);
    return dados;
  }
  function geometriasCarro(modelo) {
    if (GEO_CARRO[modelo]) return GEO_CARRO[modelo];
    const p = PERFIS[modelo];
    const { L, W } = p, B = p.B || 0.3, ra = p.r + 0.07, xr = -p.eixo / 2, xf = p.eixo / 2, rc = p.r;

    // lataria inferior (perfil com caixas de roda)
    const s = new T.Shape();
    s.moveTo(-L / 2 + 0.15, B);
    s.lineTo(xr - ra, B); s.lineTo(xr - ra, rc); s.absarc(xr, rc, ra, PI, 0, true); s.lineTo(xr + ra, B);
    s.lineTo(xf - ra, B); s.lineTo(xf - ra, rc); s.absarc(xf, rc, ra, PI, 0, true); s.lineTo(xf + ra, B);
    s.lineTo(L / 2 - 0.15, B);
    s.quadraticCurveTo(L / 2, B, L / 2, B + 0.15);
    s.lineTo(L / 2, p.fuscaParalama ? .52:p.nariz);
    if(p.fuscaParalama){
      s.bezierCurveTo(L/2-.19,.74,1.1,p.capo,.55,p.capo);
    }else{
    s.quadraticCurveTo(L / 2 - 0.04, p.nariz + 0.14, L / 2 - 0.4, p.nariz + 0.17);
    s.quadraticCurveTo((L/2-.4+p.xPB)/2,(p.capo+p.nariz+.17)/2+(p.novo ? .045:.019),p.xPB,p.capo);
    }
    s.lineTo(p.xVT, p.yVT);
    s.quadraticCurveTo((p.xVT-L/2+.2)/2,(p.yVT+p.mala)/2+.022,-L/2+.2,p.mala);
    s.quadraticCurveTo(-L / 2, p.mala, -L / 2, p.mala - 0.18);
    s.lineTo(-L / 2, B + 0.15);
    s.quadraticCurveTo(-L / 2, B, -L / 2 + 0.15, B);
    const prof = W - (p.fuscaParalama ? .22:.06);
    const corpo = new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 });
    corpo.translate(0, 0, -prof / 2);

    // Arredonda os ombros da carroceria junto ao capô e à tampa.
    {
      const pos=corpo.attributes.position;
      for(let i=0;i<pos.count;i++){
        const ponta=Math.max(0,Math.abs(pos.getX(i))-L/2+.36)/.39;
        pos.setZ(i,pos.getZ(i)*(1-(p.novo ? .084:.05)*ponta*ponta));
      }
      corpo.computeVertexNormals();
    }
    // cabine de vidro
    const c = new T.Shape();
    c.moveTo(p.xPB, p.capo); c.lineTo(p.xTF, p.teto); c.lineTo(p.xTT, p.teto); c.lineTo(p.xVT, p.yVT); c.lineTo(p.xPB, p.capo);
    const larguraCab = W - 0.2;
    const vidro = new T.ExtrudeGeometry(c, { depth: larguraCab, bevelEnabled: false });
    vidro.translate(0, 0, -larguraCab / 2);

    const zc = larguraCab / 2;
    let teto;
    {
      const forma=new T.Shape(),a=p.xTT-.04,b=p.xTF+.04,h=p.teto;
      forma.moveTo(a,h-.031);forma.lineTo(b,h-.031);
      forma.quadraticCurveTo(b+.018,h+.018,b-.19,h+.036);
      forma.quadraticCurveTo((a+b)/2,h+.084,a+.17,h+.036);
      forma.quadraticCurveTo(a-.012,h+.018,a,h-.031);
      teto=new T.ExtrudeGeometry(forma,{depth:larguraCab+.026,bevelEnabled:false,curveSegments:8});
      teto.translate(0,0,-larguraCab/2-.013);
      // Arco superior do para-brisa, sem quina sobre a coluna dianteira.
      const rampa=new T.Shape();
      rampa.moveTo(b-.14,h-.033);
      rampa.lineTo(b+.103,h-.10);
      rampa.quadraticCurveTo(b+.02,h+.043,b-.18,h+.036);
      rampa.closePath();
      teto=fundir([teto,new T.ExtrudeGeometry(rampa,{depth:larguraCab,bevelEnabled:false,curveSegments:6}).translate(0,0,-larguraCab/2)]);
    }
    // Coluna traseira alarga na base e acompanha o caimento do teto.
    const molduras=[];
    for(const lado of [-1,1]){
      const largura=Math.min(.35,(p.xTF-p.xTT)*.22);
      const faixa=new T.Shape();
      faixa.moveTo(p.xVT-.018,p.yVT);
      faixa.lineTo(p.xVT+largura,p.yVT);
      faixa.quadraticCurveTo(p.xTT+.12,p.teto-.087,p.xTT+.20,p.teto-.018);
      faixa.lineTo(p.xTT-.012,p.teto-.018);faixa.closePath();
      molduras.push(new T.ExtrudeGeometry(faixa,{depth:.024,bevelEnabled:false,curveSegments:5}).translate(0,0,lado*(zc+.008)-.012));
    }
    const pintura = fundir([
      corpo,...molduras,
      teto||caixaGeo(p.xTF - p.xTT + 0.08, 0.06, larguraCab + 0.05, (p.xTF + p.xTT) / 2, p.teto, 0),     // teto
      barraGeo(p.xPB, p.capo, p.xTF, p.teto, zc, 0.05), barraGeo(p.xPB, p.capo, p.xTF, p.teto, -zc, 0.05), // colunas A
      barraGeo(p.xVT, p.yVT, p.xTT, p.teto, zc, 0.09), barraGeo(p.xVT, p.yVT, p.xTT, p.teto, -zc, 0.09), // colunas C
      caixaGeo(0.1, p.teto - p.capo, 0.04, (p.xTF + p.xTT) / 2 + 0.1, (p.teto + p.capo) / 2, zc),        // colunas B
      caixaGeo(0.1, p.teto - p.capo, 0.04, (p.xTF + p.xTT) / 2 + 0.1, (p.teto + p.capo) / 2, -zc),
      caixaGeo(modelo==="ram3500"?.20:.12, modelo==="ram3500"?.19:.1, modelo==="ram3500"?.22:.16, p.xPB - 0.05, p.capo + (modelo==="ram3500"?.13:.08), W / 2 + (modelo==="ram3500"?.10:.08)),                            // retrovisores
      caixaGeo(modelo==="ram3500"?.20:.12, modelo==="ram3500"?.19:.1, modelo==="ram3500"?.22:.16, p.xPB - 0.05, p.capo + (modelo==="ram3500"?.13:.08), -W / 2 - (modelo==="ram3500"?.10:.08)),
    ]);
    const listaEscuro = [
      caixaGeo(0.06, 0.14, W * 0.45, L / 2 - 0.01, p.nariz - 0.2, 0),
      caixaGeo(p.eixo-2*ra, 0.08, W + 0.005, 0, B + 0.06, 0),                                         // saia lateral
    ];
    const listaPintura = [], listaCromo = [];
    // Palhetas duplas apoiadas na base do para-brisa, em escala com a largura do carro.
    if(p.novo){
      for(const lado of [-1,1]){
        listaEscuro.push(caixaGeo(.025,.018,W*.34,p.xPB-.19,p.capo+.075,lado*W*.17));
        listaEscuro.push(caixaGeo(.12,.014,.018,p.xPB-.25,p.capo+.078,lado*W*.17,.10));
      }
    }
    // Thin door seams, aligned to the side surface of each vehicle.
    // Keep seams inside the usable body panel and clear of wheel arches.
    {
      const xMin=p.xVT+.10,xMax=p.xPB-.10;
      const limitar=(x)=>Math.max(xMin,Math.min(xMax,x));
      const candidatos=modelo==="ram3500" ? [limitar(.58),limitar(-.38),limitar(1.08)] : p.cacamba ? [limitar(xf-ra*.72),limitar(p.xVT+.055)]
        : p.novo
          ? (p.doisLugares || modelo==="saveiro_extreme"
            ? [limitar(xr+ra*.72),limitar(xf-ra*.72)]
            : [limitar(xr+ra*.72),limitar(-.21),limitar(xf-ra*.72)])
          : [limitar(xr+ra*.72),limitar(xf-ra*.72)];
      const juntas=[...new Set(candidatos.map(x=>Math.round(x*1000)/1000))]
        .filter((x,i,a)=>a.every((v,j)=>i===j||Math.abs(v-x)>.18));
      for(const lado of [-1,1]){
        for(const x of juntas){
          const t=(p.xPB-x)/(p.xPB-p.xVT);
          const topo=p.capo+(p.yVT-p.capo)*t;
          let base=B+.105;
          for(const centro of [xr,xf]){
            const dx=x-centro;
            if(Math.abs(dx)<ra+.035){
              const topoArco=rc+Math.sqrt(Math.max(0,ra*ra-dx*dx));
              base=Math.max(base,topoArco+.035);
            }
          }
          const altura=Math.max(.12,topo-base);
          listaEscuro.push(caixaGeo(.006,altura,.006,x,base+altura/2,lado*(W/2+.004)));
        }
      }
    }
    if(p.novo){
      const f=Fisica.CARROS[modelo],bm=f.marca==="BMW",grande=p.cacamba||f.forma==="suv";
      const x=L/2,y=p.nariz-.105,altura=p.nariz-B-.18;
      // Para-choques integrados à pele da carroceria, com cantos chanfrados.
      if (modelo !== "ram3500") for (const lado of [-1,1]) {
        const lateral=lado*W/2;
        // Door seams are created once by the shared, profile-aware routine.
        // N?o desenhar uma faixa elevada atravessando as portas: os v?os ficam apenas nas juntas.
        const ponta=new T.Shape();
        ponta.moveTo(-.15,-W*.49);ponta.lineTo(-.055,-W*.49);
        ponta.quadraticCurveTo(.05,-W*.45,.05,-W*.33);
        ponta.lineTo(.05,W*.33);ponta.quadraticCurveTo(.05,W*.45,-.055,W*.49);
        ponta.lineTo(-.15,W*.49);ponta.closePath();
        const alturaPara=grande? .235:.175;
        const faixa=new T.ExtrudeGeometry(ponta,{depth:alturaPara,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:5});
        listaPintura.push(faixa.rotateX(-PI/2).rotateY(lado<0?PI:0).translate(lado*x,B+.022,0));
        listaEscuro.push(caixaGeo(.13,.045,W*.83,lado*(x-.01),B+.023,0));
      }
            if (modelo !== "ram3500") {
        listaEscuro.push(caixaGeo(.055,.122,W*.55,x+.042,B+.113,0));
      } else {
        // Para-choques HD retos, largos e alinhados à carroceria.
        listaEscuro.push(
          caixaGeo(.19,.20,W+.12,L/2+.035,B+.13,0),
          caixaGeo(.16,.09,W+.14,L/2+.045,B+.055,0),
          caixaGeo(.16,.18,W+.10,-L/2-.025,B+.13,0)
        );
        listaCromo.push(
          caixaGeo(.035,.075,W+.10,L/2+.14,B+.19,0),
          caixaGeo(.035,.055,W+.08,-L/2-.11,B+.18,0)
        );
      }
      for(const l of [-1,1]){
        listaEscuro.push(caixaGeo(.05,.117,W*.133,x+.024,B+.123,l*W*.36));
        listaEscuro.push(caixaGeo(.058,.127,W*.235,x-.004,y,l*W*.34));
        for(const a of [xf,xr]){
          const arco=new T.TorusGeometry(ra+.017,grande? .033:.015,6,22,PI);
          listaEscuro.push(arco.translate(a,rc,l*W*.5));
        }
        for(const a of f.forma==="cupe"||modelo==="saveiro_extreme"?[-.52]:[-.37,Math.max(p.xVT+.27,-1.19)])
          listaCromo.push(caixaGeo(.152,.032,.026,a,p.capo-.083,l*W*.503));
        if(f.forma==="hatch"||f.forma==="suv")listaPintura.push(caixaGeo(.29,.044,W*.4,p.xTT-.053,p.teto,l*W*.2,.06));
      }
      if(bm){
        const largo=modelo==="m3"||modelo==="m4",h=largo?altura:.195;
        for(const l of [-1,1]){
          const z=l*(largo? .175:.2),yc=y-h/2+.073;
          listaCromo.push(caixaGeo(.036,h+.023,.337,x+.026,yc,z));
          listaEscuro.push(caixaGeo(.033,h,.313,x+.042,yc,z));
          for(let k=-2;k<=2;k++)listaCromo.push(caixaGeo(.014,h-.02,.011,x+.06,yc,z+k*.053));
        }
      }else{
        const h=grande?altura*.82:.137;
        listaEscuro.push(caixaGeo(.044,h,W*.47,x+.013,y-h/2+.061,0));
        const n=grande?4:2;
        for(let i=0;i<n;i++)listaCromo.push(caixaGeo(.014,.015,W*.456,x+.037,y+.046-i*(h-.03)/(n-1),0));
        if(f.tipo==="esportivo")listaPintura.push(caixaGeo(.016,.026,W*.79,x+.04,y+.078,0));
      }
      if(grande)for(const l of [-1,1])listaCromo.push(caixaGeo(.068,.066,.19,x+.047,B+.15,l*W*.362));
    }else
    if (p.cromadoParachoque) {
      // para-choques cromados e frisos laterais clássicos
      listaCromo.push(
        caixaGeo(0.14, 0.14, W + 0.02, L / 2 + 0.01, B + 0.12, 0),
        caixaGeo(0.14, 0.14, W + 0.02, -L / 2 - 0.01, B + 0.14, 0),
        ...[-1,1].map(l=>caixaGeo(L * 0.72, 0.025, .016, 0, p.capo - 0.12, l*(W/2-.003)))
      );
      listaEscuro.push(caixaGeo(0.1, 0.04, W + 0.03, L / 2 + 0.02, B + 0.12, 0), caixaGeo(0.1, 0.04, W + 0.03, -L / 2 - 0.02, B + 0.14, 0));
    } else {
      listaEscuro.push(caixaGeo(0.12, 0.2, W - 0.04, L / 2 - 0.03, B + 0.1, 0), caixaGeo(0.12, 0.22, W - 0.04, -L / 2 + 0.03, B + 0.12, 0));
    }
    if (p.saiaPreta) {
      // borrachões laterais, molduras e saia inferior esportiva
      listaEscuro.push(caixaGeo(p.eixo-2*ra, 0.12, W + 0.025, 0, B + 0.09, 0));
      for (const xR of [xr, xf]) for (const z of [-1, 1]) listaEscuro.push(new T.TorusGeometry(ra+.015,.024,5,18,PI).translate(xR,rc,z*W/2));
    }
    if(modelo==="kombi"||modelo==="kombi_1975"||modelo==="van"){
      for(const l of [-1,1]){
        for(const t of [.21,.42,.76]){
          const x=p.xTT+(p.xTF-p.xTT)*t;
          listaPintura.push(caixaGeo(.069,p.teto-p.capo,.065,x,(p.teto+p.capo)/2,l*zc));
        }
        listaCromo.push(caixaGeo(L-.24,.03,.025,0,p.capo-.08,l*W*.5));
      }
    }
    if (p.fuscaParalama) {
      const domo=new T.SphereGeometry(1,24,12,0,2*PI,0,PI/2).scale(.905,.248,.646).translate(-.43,p.teto-.152,0);
      listaPintura.push(domo);
      for (const a of [xf,xr])for(const l of [-1,1]){
        const arco=new T.TorusGeometry(ra+.08,.094,8,24,PI);
        arco.scale(1.31,1,1.28).translate(a,rc,l*(W/2-.062));
        listaPintura.push(arco);
      }
      // para-lamas salientes e estribo lateral do Fusca
      for (const xR of [xr, xf]) for (const z of [-1, 1]) listaPintura.push(new T.TorusGeometry(ra+.042,.068,7,20,PI).translate(xR,rc,z*(W/2-.014)));
      listaEscuro.push(caixaGeo(p.eixo-2*ra, 0.06, W + 0.12, 0, B + 0.03, 0));
    }
    if (p.cacamba) {
      // Caçamba escura e laterais de proteção da picape.
      const xCac = (p.xVT + (-L / 2 + 0.14)) / 2, lenCac = Math.max(0.9, p.xVT - (-L / 2 + 0.14));
      listaEscuro.push(caixaGeo(lenCac, 0.04, W - 0.26, xCac, p.mala + 0.02, 0));
      listaEscuro.push(caixaGeo(0.06, 0.36, W - 0.26, p.xVT - 0.08, p.mala + 0.16, 0));
      const alturaLateral=(modelo==="ram3500"?.20:.14), centroLateral=p.mala+alturaLateral/2;
      listaPintura.push(
        caixaGeo(lenCac, alturaLateral, 0.10, xCac, centroLateral, W / 2 - 0.08),
        caixaGeo(lenCac, alturaLateral, 0.10, xCac, centroLateral, -W / 2 + 0.08),
        caixaGeo(0.10, alturaLateral, W - 0.08, -L / 2 + 0.1, centroLateral, 0)
      );
      if(modelo==="ram3500"){
        // Caçamba longa e alta, com bordas superiores reforçadas.
        for(const lado of [-1,1]){
          const z=lado*(W/2-.08),topo=p.mala+alturaLateral;
          listaCromo.push(caixaGeo(lenCac,.035,.115,xCac,topo,z));
        }
        listaCromo.push(caixaGeo(.035,.035,W-.12,-L/2+.10,p.mala+alturaLateral,0));
        listaEscuro.push(caixaGeo(lenCac-.18,.025,W-.30,xCac,p.mala+.035,0));
      }
    }    if (p.gradeMotor) {
      for (let i = 0; i < 4; i++) listaEscuro.push(caixaGeo(0.03, 0.025, W * 0.44, -L / 2 + 0.02, p.mala - 0.12 - i * 0.055, 0));
    }
    if (p.tetoSolar) {
      listaEscuro.push(caixaGeo(0.45, 0.02, 0.68, (p.xTF + p.xTT) / 2 + 0.12, p.teto + 0.025, 0));
    }
    if (p.capoEntradas) {
      const xC = (p.xPB + L / 2 - 0.4) / 2 + 0.08, yC = (p.capo + p.nariz + 0.17) / 2 + 0.035;
      for (const z of [-0.36, 0.36]) listaEscuro.push(caixaGeo(0.38, 0.04, 0.22, xC, yC, z, -0.05));
    }
    if (p.splitter) listaEscuro.push(caixaGeo(0.35, 0.03, W - 0.1, L / 2 - 0.1, B - 0.02, 0), caixaGeo(0.4, 0.06, W - 0.3, -L / 2 + 0.15, B + 0.0, 0));   // lâmina e difusor
    if (p.entradas) for (const z of [1, -1]) listaEscuro.push(caixaGeo(0.7, 0.22, 0.04, xr + ra + 0.45, B + 0.32, z * (W / 2 + 0.005)));                // tomadas de ar laterais (motor central)
    if (p.aero) {
      const [ax, ay, cor, alt] = p.aero, esp = alt || 0.03, perna = ay - p.mala + 0.06;
      const asa = [caixaGeo(0.32, esp, W - 0.12, ax, ay, 0, -0.08)];
      for (const z of [0.55, -0.55]) asa.push(caixaGeo(0.08, perna, 0.05, ax + 0.04, ay - perna / 2, z * (W / 2)));
      (cor === "escuro" ? listaEscuro : listaPintura).push(...asa);
    }
    if (p.tomada) listaPintura.push(caixaGeo(0.7, 0.09, 0.5, (p.xPB + L / 2 - 0.4) / 2 + 0.1, (p.capo + p.nariz + 0.17) / 2 + 0.06, 0, -0.04)); // tomada de ar no capô
    if (p.escap) {
      const n = p.escap, cano = new T.CylinderGeometry(0.04, 0.04, 0.14, 12); cano.rotateZ(PI / 2);
      const zs = n === 1 ? [-0.42] : n === 4 ? [-0.62, -0.5, 0.5, 0.62] : [-0.45, 0.45];
      for (const z of zs) listaCromo.push(cano.clone().translate(-L / 2 - 0.02, B + 0.08, z));
    }
    const [formato, frisos, estilo] = ACABAMENTOS[modelo] || ["barra",2,"preto"];
    if (frisos) {
      listaEscuro.push(caixaGeo(0.05,0.19,W*0.43,L/2,p.nariz-0.064,0));
      for (let i=0;i<frisos;i++) listaCromo.push(caixaGeo(0.02,0.012,W*0.41,L/2+0.03,p.nariz-0.15+(i+1)*0.17/(frisos+1),0));
    }
    for (const lado of [-1,1]) {
      const z = lado*(W/2+0.006);
      if (estilo==="rack") {
        listaCromo.push(caixaGeo(p.xTF-p.xTT,0.065,0.05,(p.xTF+p.xTT)/2,p.teto+0.06,lado*W*0.32));
        listaEscuro.push(caixaGeo(0.065,0.04,W*0.73,(p.xTF+p.xTT)/2+lado*(p.xTF-p.xTT)*0.32,p.teto+0.11,0));
      } else if (estilo==="saia" || estilo==="estribo") {
        listaEscuro.push(caixaGeo(p.eixo-2*ra,0.12,estilo==="saia"?0.1:0.26,0,B+0.02,z));
        listaPintura.push(caixaGeo(p.eixo-2*ra,0.035,0.12,0,B+0.075,z));
      } else {
        const cromado = estilo==="cromo";
        // Friso lateral baixo, fino e interrompido nas juntas das portas.
        const yFriso=B+Math.max(.13,(p.capo-B)*.43),hFriso=cromado?.018:.014;
        const xFrente=xf-ra-.12,xTras=xr+ra+.12;
        const segmentos=p.doisLugares?[[xTras,xFrente]]:[[xTras,-.25],[ -.17,xFrente ]];
        for(const [a,b] of segmentos){
          if(b-a>.12)(cromado?listaCromo:listaEscuro).push(caixaGeo(b-a,hFriso,.012,(a+b)/2,yFriso,z));
        }
      }
    }
    // Acabamento externo comum, dimensionado pelo perfil de cada veículo.
    // Retrovisores com base, capa pintada e espelho; maçanetas e repetidores laterais.
    for(const lado of [-1,1]){
      const z=lado*(W/2+.018);
      const xEsp=Math.max(p.xVT+.24,Math.min(p.xPB-.22,(p.xPB+p.xVT)*.5+.08));
      const yEsp=p.capo+(p.yVT-p.capo)*(p.xPB-xEsp)/(p.xPB-p.xVT);
      listaEscuro.push(caixaGeo(.13,.045,.055,p.xPB-.07,p.capo+.075,lado*(W/2+.055)));
      listaPintura.push(caixaGeo(.19,.105,.16,p.xPB-.075,p.capo+.115,lado*(W/2+.105),-.12));
      listaCromo.push(caixaGeo(.105,.052,.018,p.xPB-.075,p.capo+.118,lado*(W/2+.19)));
      // Ma?aneta compacta, rente ? chapa; base escura e pequeno puxador met?lico.
      listaEscuro.push(caixaGeo(.078,.018,.012,xEsp,yEsp+.027,z));
      listaCromo.push(caixaGeo(.058,.012,.009,xEsp-.006,yEsp+.031,z+lado*.006));
      const xPisca=xf-ra-.12;
      const yPisca=p.capo+(p.yVT-p.capo)*(p.xPB-xPisca)/(p.xPB-p.xVT);
      listaEscuro.push(caixaGeo(.095,.035,.022,xPisca,yPisca+.018,z));
      listaPintura.push(caixaGeo(.061,.019,.012,xPisca,yPisca+.021,z+lado*.014));
      if(!p.doisLugares&&!p.cacamba){
        const xTraseiro=Math.max(p.xVT+.16,xEsp-.68);
        const yTraseiro=p.capo+(p.yVT-p.capo)*(p.xPB-xTraseiro)/(p.xPB-p.xVT);
        listaEscuro.push(caixaGeo(.078,.018,.012,xTraseiro,yTraseiro+.027,z));
        listaCromo.push(caixaGeo(.058,.012,.009,xTraseiro-.006,yTraseiro+.031,z+lado*.006));
      }
    }
    const faroisLista = [];
    acabamento3D(modelo,p,listaPintura,listaEscuro,listaCromo,faroisLista);
    const escuro = fundir(listaEscuro);
    if (p.farolRedondo) {
      const cyl=cilindro(.091,.091,.035,0,0,0,PI/2,0,22);
      const zs = p.farolRedondo === 4 ? [W / 2 - 0.24, W / 2 - 0.46, -W / 2 + 0.46, -W / 2 + 0.24] : [W / 2 - 0.30, -W / 2 + 0.30];
      for(const z of zs){
        const x=L/2+.055,y=p.fuscaParalama ? .605:p.nariz-.08;
        if(p.fuscaParalama)listaPintura.push(elipse(.265,.167,.188,x-.208,y-.018,z));
        listaCromo.push(cilindro(.112,.112,.095,x-.038,y,z,PI/2,0,24));
        faroisLista.push(cyl.clone().translate(x,y,z));
      }
    }
    if (p.farolAux) {
      faroisLista.push(
        caixaGeo(0.06, 0.08, 0.18, L / 2 + 0.01, B + 0.13, W / 2 - 0.34),
        caixaGeo(0.06, 0.08, 0.18, L / 2 + 0.01, B + 0.13, -W / 2 + 0.34)
      );
    }
    const farol = fundir(faroisLista);
    const luzes = [];
    for (const lado of [-1,1]) {
      const x=-L/2, y=p.mala-0.15, z=lado*(W/2-0.22);
      if(modelo==="clio_2004"){
        luzes.push(elipse(.055,.156,.094,x-.008,y+.015,lado*W*.394));
      }else if(p.novo&&!p.cacamba){
        const h=y+.015;
        luzes.push(barra3([x-.04,h,lado*W*.21],[x-.04,h+.026,lado*W*.445],.038),
          barra3([x-.041,h+.026,lado*W*.445],[x-.041,h-.05,lado*W*.41],.041),
          barra3([x-.04,h-.05,lado*W*.41],[x-.04,h-.05,lado*W*.32],.026));
      }else if (formato==="dupla" || formato==="gota") {
        for (let i=0;i<(formato==="dupla"?2:1);i++)
          luzes.push(new T.CylinderGeometry(0.083,0.083,0.065,16).rotateZ(PI/2)
            .scale(1,formato==="gota"?1.5:1,1).translate(x,y,z-lado*i*0.19));
      } else if (formato==="tripla") {
        for (let i=0;i<3;i++) luzes.push(caixaGeo(0.065,0.17,0.067,x,y,z-lado*0.1*i));
      } else if (formato==="vertical") luzes.push(caixaGeo(0.065,0.31,0.12,x,y,z));
      else luzes.push(caixaGeo(0.065,0.08,0.46,x,y,z-lado*0.09));
    }
    if (formato==="barra") luzes.push(caixaGeo(0.055,0.032,W-0.6,-L/2-.026,p.mala-0.14,0));
    const lanterna = fundir(luzes);
    const re = fundir([
      caixaGeo(0.06, 0.08, 0.12, -L / 2 + 0.01, p.mala - 0.15, W / 2 - 0.5),
      caixaGeo(0.06, 0.08, 0.12, -L / 2 + 0.01, p.mala - 0.15, -W / 2 + 0.5),
    ]);
    const placa = fundir([
      caixaGeo(0.02, 0.12, 0.4, L / 2 + 0.01, B + 0.26, 0),
      caixaGeo(0.02, 0.12, 0.4, -L / 2 - 0.01, p.mala - 0.36, 0),
    ]);
    // interior escuro no formato da cabine (um pouco menor que os vidros, para não furar o para-brisa)
    const cxC = (p.xPB + p.xTF + p.xTT + p.xVT) / 4, cyC = (p.capo + p.teto) / 2;
    const ci = new T.Shape(), enc = (x, y) => [cxC + (x - cxC) * 0.94, cyC + (y - cyC) * 0.9];
    ci.moveTo(...enc(p.xPB, p.capo)); ci.lineTo(...enc(p.xTF, p.teto)); ci.lineTo(...enc(p.xTT, p.teto)); ci.lineTo(...enc(p.xVT, p.yVT)); ci.lineTo(...enc(p.xPB, p.capo));
    const interior = new T.ExtrudeGeometry(ci, { depth: larguraCab - 0.14, bevelEnabled: false });
    interior.translate(0, -0.04, -(larguraCab - 0.14) / 2);

    const extraPintura = listaPintura.length ? fundir(listaPintura) : null, cromo = listaCromo.length ? fundir(listaCromo) : null;
    // faixas no capô e no teto (muscle): duas listras brancas
    let faixas = null;
    if (p.faixas) {
      const lista = [], seg = (x1, y1, x2, y2, z) => caixaGeo(Math.hypot(x2 - x1, y2 - y1), 0.006, 0.17, (x1 + x2) / 2, (y1 + y2) / 2 + 0.035, z, Math.atan2(y2 - y1, x2 - x1));
      for (const z of [-0.15, 0.15]) {
        lista.push(seg(L / 2 - 0.42, p.nariz + 0.17, p.xPB, p.capo, z));                       // capô
        lista.push(seg(p.xTF, p.teto - 0.005, p.xTT, p.teto - 0.005, z));                       // teto
        lista.push(seg(p.xVT, p.yVT, -L / 2 + 0.2, p.mala, z));                                  // tampa traseira
      }
      faixas = fundir(lista);
    }
    const lr = p.lr || 0.22;
    const roda = new T.CylinderGeometry(p.r, p.r, lr, 22);
    roda.rotateX(PI / 2);

    const [recuo,queda]=estiloVisual(modelo);
    p.recuo=recuo;
    for(const g of [pintura,extraPintura,vidro,interior,escuro,cromo,faixas,lanterna,re,placa,farol])
      if(g)esculpir(g,p,recuo,queda);
    GEO_CARRO[modelo] = { p, pintura, vidro, escuro, farol, lanterna, re, placa, interior, roda, extraPintura, cromo, faixas };
    return GEO_CARRO[modelo];
  }


  // -----------------------------------------------------------------
  //  Veículos grandes (caminhão, ônibus) e moto: caixas juntas
  // -----------------------------------------------------------------
  const PERFIS_EXTRA = {
    caminhao: { L: 9.5, W: 2.45, eixo: 5.6, r: 0.5, capo: 1.4, teto: 3.4, mala: 1.2, nariz: 1.2, xPB: 3.6 },
    onibus:   { L: 12,  W: 2.5,  eixo: 6.2, r: 0.5, capo: 1.2, teto: 3.2, mala: 1.2, nariz: 1.2, xPB: 5.8 },
  };
  // Cabine avançada com espaço livre atrás do para-brisa.
  for(const [id,S] of Object.entries(Fisica.CARROS)){
    if(!S.capacidade)continue;
    const x=S.comp/2;
    PERFIS_EXTRA[id]={L:S.comp,W:S.larg,eixo:S.entreEixos,r:S.raioRoda,capo:1.86,teto:2.96,
      mala:1.12,nariz:1.35,xPB:x-.13,xTF:x-.29,xTT:x-2.23,xVT:x-2.23,yVT:1.86,doisLugares:true,carga:true};
  }
  function carroceriaCarga(id,p){
    const {L,W}=p,fr=L/2,tr=-fr,centro=fr-1.12,len=L-2.55;
    const cabine=[caixaGeo(2.25,.45,W,centro,.975,0),caixaGeo(.25,.65,W,fr-.12,1.51,0),caixaGeo(.1,.65,W,fr-2.18,1.51,0),caixaGeo(2.26,.17,W+.035,centro,2.98,0),
      caixaGeo(.1,1.2,W,fr-2.18,2.36,0),caixaGeo(.24,.11,W,fr-.07,2.89,0)];
    const chassi=[caixaGeo(L-.18,.34,W-.55,0,.73,0),caixaGeo(.14,.32,W,fr,.66,0),
      caixaGeo(.06,.59,W*.56,fr+.015,1.31,0),caixaGeo(len,.16,W,-1.19,1.08,0)];
    const vidro=[caixaGeo(.035,1.05,W-.15,fr-.16,2.35,0,.13)], metal=[],luzes=[],tras=[],re=[],cana=[],caixas=[];
    const bau=id==="gigante", estrutura=[],frisos=[],paredes=[];
    if(bau){
      // Chassi do cavalo termina atrás do tandem. O assoalho gira com o baú.
      chassi[0]=caixaGeo(6.1,.34,W-.55,fr-3.1,.73,0);
      chassi.pop();
      chassi.push(caixaGeo(.95,.14,.9,Fisica.CARROS[id].articulacao.pino,.94,0));
      estrutura.push(caixaGeo(L-3.38,.16,W,tr+(L-3.38)/2,1.08,0),
        caixaGeo(10.45,.34,W-.6,tr+5.25,.73,0));
      // Faixas da grade, defletor e para-choque.
      cabine.push(caixaGeo(.18,.27,W+.02,fr+.045,.58,0));
      chassi.push(caixaGeo(.06,.27,1.65,fr+.04,1.59,0),caixaGeo(.05,.13,1.42,fr+.15,.57,0));
      metal.push(caixaGeo(.07,.115,1.55,fr+.09,1.58,0),caixaGeo(.04,.20,.17,fr+.15,1.58,0));
      const comprimento=L-3.38, centroBau=tr+comprimento/2;
      paredes.push(caixaGeo(comprimento,2.94,W-.06,centroBau,2.64,0));
      cabine.push(
        caixaGeo(2.27,.59,W,centro-.08,3.33,0),caixaGeo(2.04,.32,W-.16,centro-.2,3.75,0),
        caixaGeo(1.7,.14,W-.25,centro-.35,3.96,0),caixaGeo(.55,2.79,W-.04,fr-2.49,2.18,0),
        caixaGeo(.29,.22,W,fr-.08,.49,0));
      chassi.push(caixaGeo(.42,.1,W+.06,fr-.09,2.92,0));
      estrutura.push(caixaGeo(.065,2.83,.035,tr,2.64,0));
      for(const lado of [-1,1]){
        const z=lado*W/2;
        chassi.push(caixaGeo(.29,.08,.05,fr-1.67,1.6,z),
          caixaGeo(.04,1.5,.03,fr-1.94,1.72,z),caixaGeo(.08,.32,.6,fr+.03,1,lado*.96));
        metal.push(caixaGeo(.1,.043,.46,fr+.065,1.13,lado*.96),
          caixaGeo(.78,.43,.34,fr-3.06,.64,z-lado*.24));
        luzes.push(caixaGeo(.08,.112,.41,fr+.085,.98,lado*.96));
        for(let i=0;i<9;i++){
          const a=i*Math.PI/8;
          chassi.push(caixaGeo(.243,.115,.115,fr-1.3+.59*Math.cos(a),.46+.59*Math.sin(a),z,a-Math.PI/2));
        }
        for(const y of [1.21,4.07])frisos.push(caixaGeo(comprimento,.078,.055,centroBau,y,z));
        for(const x of [tr+.04,fr-3.42])frisos.push(caixaGeo(.085,2.94,.052,x,2.64,z));
        for(let i=0;i<24;i++)frisos.push(caixaGeo(.026,2.8,.019,tr+.35+i*.55,2.64,z-lado*.025));
        for(const y of [.47,.83])frisos.push(caixaGeo(4.2,.095,.11,-1.1,y,z-lado*.12));
        for(const h of [1.35,3.9])frisos.push(caixaGeo(.08,.06,W/2-.12,tr-.04,h,z*.5));
        for(const k of [.25,.78])frisos.push(caixaGeo(.08,2.76,.068,tr-.055,2.64,z*k));
        estrutura.push(caixaGeo(7.9,.53,.046,centroBau-.2,2.72,z),
          caixaGeo(2.43,.14,.055,centroBau+4.82,2.22,z,-.44),
          caixaGeo(2.43,.14,.055,centroBau-4.82,3.22,z,-.44));
        metal.push(caixaGeo(.17,.065,.49,fr+.021,.82,lado*.96));
        luzes.push(caixaGeo(.07,.1,.34,fr+.035,3.3,lado*.92));
      }
    }
    for(let i=0;i<5;i++)metal.push(caixaGeo(.04,.024,W*.54,fr+.052,1.08+i*.11,0));
    for(const l of [-1,1]){
      const z=l*(W/2-.04);
      cabine.push(caixaGeo(2.25,.65,.085,centro,1.51,z),caixaGeo(.13,1.18,.085,fr-.16,2.34,z,.13),caixaGeo(.48,1.17,.085,fr-2,2.36,z));
      vidro.push(caixaGeo(1.61,1.12,.025,fr-.98,2.36,z));
      chassi.push(caixaGeo(.14,.38,.19,fr+.12,2.17,l*(W/2+.15)),caixaGeo(.36,.05,.38,fr-.035,2.34,l*W/2));
      (bau?estrutura:chassi).push(
        caixaGeo(.08,.3,.72,tr+.07,.88,l*.67));
      (bau?frisos:metal).push(caixaGeo(1.2,.38,.32,.15,.67,z-l*.19));
      metal.push(caixaGeo(.68,.09,.27,fr-.39,.51,z));
      luzes.push(caixaGeo(.08,.21,.38,fr+.03,.97,z-l*.25));
      tras.push(caixaGeo(.085,.17,.36,tr+.015,.9,z-l*.28));
      re.push(caixaGeo(.09,.17,.12,tr+.015,.9,z-l*.53));
      if(bau)continue;
      for(let i=0;i<5;i++)cabine.push(caixaGeo(.065,1.4,.07,tr+.17+i*(len-.05)/4,1.8,z));
      for(let i=0;i<3;i++)metal.push(caixaGeo(len,.1,.045,-1.19,1.28+i*.36,z));
      for(let i=0;i<8;i++)tras.push(caixaGeo(.19,.045,.04,tr+.32+i*(len-.4)/7,1.07,l*(W/2+.01)));
    }
    for(let i=0;i<12;i++)for(let k=0;k<7;k++)
      cana.push(caixaGeo(len-.2-(i%3)*.08,.16,.145,-1.19,1.25+k*.166+.04*(i%3),(i-5.5)*(W-.3)/12,.018*Math.sin(i+k)));
    const n=Math.floor(len/.87);
    for(let i=0;i<n;i++)for(let k=0;k<2;k++)caixas.push(caixaGeo((len-.22)/n,.63,W-.22,tr+.15+(i+.5)*len/n,1.49+k*.67,0));
    return {pintura:fundir(cabine),vidro:fundir(vidro),escuro:fundir(chassi),cromo:fundir(metal),
      farol:fundir(luzes),lanterna:fundir(tras),re:fundir(re),cana:fundir(cana),caixas:fundir(caixas),
      semirreboque:bau?{paredes:fundir(paredes),metal:fundir(frisos),estrutura:fundir(estrutura)}:null,
      rodas:bau?[[fr-1.3],[fr-4.15],[fr-5.36],[tr+3.82],[tr+2.6],[tr+1.38]]:id==="truck"?[[fr-1.2],[-1.62],[-2.84]]:[[fr-1.15],[fr-1.15-p.eixo]]};
  }
  const GEO_EXTRA = {};
  function geometriasExtra(modelo) {
    if (GEO_EXTRA[modelo]) return GEO_EXTRA[modelo];
    const p = PERFIS_EXTRA[modelo], L = p.L, W = p.W;
    let G;
    if (p.carga) G=carroceriaCarga(modelo,p);
    else if (modelo === "caminhao") {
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
    }
    // Frente de carga e divisões dos vidros do ônibus urbano.
    const detalhes=[G.escuro], inox=G.cromo?[G.cromo]:[];
    if(p.carga)for(const l of [-1,1]){
      const z=l*(W/2+.008);
      detalhes.push(caixaGeo(1.54,.05,.025,L/2-1,1.84,z),
        caixaGeo(.18,.055,.028,L/2-1.62,1.59,z),
        caixaGeo(.016,1.84,.022,L/2-1.84,1.89,z));
      for(let i=0;i<2;i++)inox.push(caixaGeo(.45,.046,.17,L/2-.34,.55+i*.23,z));
    }
    if(modelo==="onibus"){
      for(const l of [-1,1]){
        for(let i=0;i<10;i++)detalhes.push(caixaGeo(.063,.98,.04,-5.45+i*1.12,2.35,l*W*.504));
        inox.push(caixaGeo(L-.08,.043,.028,0,1.76,l*W*.501));
      }
      detalhes.push(caixaGeo(.065,.28,W-.24,L/2,2.89,0));
    }else{
      const x=L/2+(p.carga ? .136:.042),y=p.carga?1.32:1.49;
      detalhes.push(caixaGeo(.05,.52,W*.58,x,y,0));
      const n=modelo==="gigante"?5:modelo==="carga34"?2:3;
      for(let i=0;i<n;i++)inox.push(caixaGeo(.027,.031,W*.54,x+.032,y-.19+i*.38/(n-1),0));
      for(const l of [-1,1])inox.push(caixaGeo(.036,.064,W*.136,x+.02,y+.12,l*W*.383));
    }
    G.cromo=fundir(inox);G.escuro=fundir(detalhes);
    G.p = p;
    G.roda = new T.CylinderGeometry(p.r, p.r, 0.35, 20);
    G.roda.rotateX(PI / 2);
    GEO_EXTRA[modelo] = G;
    return G;
  }

  // Porta do motorista: painel na cor do carro, vidro seguindo a coluna A, forro por dentro
  // e o "vão" escuro que aparece na lateral enquanto ela está aberta
  const GEO_PORTA = {};
  function geometriaPorta(modelo, p) {
    if (GEO_PORTA[modelo]) return GEO_PORTA[modelo];
    const B = p.B || 0.3, xh = p.xPB - 0.04;
    const d = Math.max(0.85, Math.min(p.doisLugares ? 1.3 : 1.12, xh - (p.xTT + 0.35)));
    const yb = B + 0.08, yc = p.capo - 0.02, yt = p.teto - 0.06;
    const painel = caixaGeo(d, yc - yb, 0.035, -d / 2, (yb + yc) / 2, -0.012);
    const forro = caixaGeo(d - 0.06, yc - yb - 0.06, 0.02, -d / 2, (yb + yc) / 2, 0.02);
    const xA = Math.max(-d + 0.25, p.xTF - xh);                                   // onde a coluna A encontra o teto
    const s = new T.Shape();
    s.moveTo(-0.05, yc); s.lineTo(xA, yt); s.lineTo(-d + 0.05, yt); s.lineTo(-d + 0.05, yc); s.closePath();
    const vidro = new T.ShapeGeometry(s); vidro.translate(0, 0, 0.09);
    const borda=vidro.attributes.position;
    for(let i=0;i<borda.count;i++)if(borda.getY(i)>yc+.01)borda.setZ(i,.09+(p.recuo||0)*(p.W/2-.1));
    vidro.computeVertexNormals();
    const vao = caixaGeo(d - 0.04, yc - yb - 0.02, 0.01, xh - d / 2, (yb + yc) / 2, -p.W / 2 - 0.006);
    return (GEO_PORTA[modelo] = { xh, d, painel, vidro, forro, vao });
  }

  // -----------------------------------------------------------------
  //  Criar um veículo pronto para a cena
  //  op.jogador: sem caixa de interior (o cockpit entra no lugar)
  //  op.proprios: materiais de luz só deste veículo (freio/seta piscam)
  //  op.giroflex: "policia" | "ambulancia"
  // -----------------------------------------------------------------
  function criarVeiculo(modelo, cor, op) {
    op = op || {};
    if (PERFIS_MOTO[modelo]) return criarMoto(modelo, cor, op);
    if (!PERFIS[modelo] && !PERFIS_EXTRA[modelo]) modelo = "hatch";
    const extra = !!PERFIS_EXTRA[modelo];
    const G = extra ? geometriasExtra(modelo) : geometriasCarro(modelo), p = G.p;
    const grupo = new T.Group();
    const add = (geo, m, sombra) => { const me = new T.Mesh(geo, m); me.castShadow = sombra !== false; grupo.add(me); return me; };
    const proprio = (nome) => (op.proprios ? mat(nome).clone() : mat(nome));
    const pinturaMat = op.pinturaPropria ? matPintura(cor).clone() : matPintura(cor);
    const mats = { lanterna: proprio("lanterna"), re: proprio("re"), farol: proprio("farol"), setaE: proprio("seta"), setaD: proprio("seta") };
    // O sólido do trânsito fecha a cabine na altura do capô. Remova só
    // essa face na versão com bancos, preservando teto, capô e laterais.
    if(op.jogador && !extra && !G.aberta){
      const {position:pos,normal}=G.pintura.attributes,indices=[];
      for(let i=0;i<pos.count;i+=3){
        const x=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3;
        const y=(pos.getY(i)+pos.getY(i+1)+pos.getY(i+2))/3;
        const linha=p.capo+(p.yVT-p.capo)*(x-p.xPB)/(p.xVT-p.xPB);
        if(normal.getY(i)>.91 && x<p.xPB && x>p.xVT && Math.abs(y-linha)<.08)continue;
        indices.push(i,i+1,i+2);
      }
      G.aberta=G.pintura.clone(); G.aberta.setIndex(indices);
    }
    add(op.jogador && G.aberta || G.pintura, pinturaMat);
    let cargaVisual=null;
    if(p.carga && modelo!=="gigante"){
      const cana=add(G.cana,matPintura("#97863a")),caixas=add(G.caixas,matPintura("#bc7139"));
      cana.visible=caixas.visible=false;
      cargaVisual=(tipo)=>{cana.visible=tipo==="cana";caixas.visible=tipo==="caixas";};
    }
    if (G.carga) add(G.carga, mat("bau"));
    let engate=null, carreta=grupo;
    if(G.semirreboque){
      engate=new T.Group();
      engate.position.x=Fisica.CARROS[modelo].articulacao.pino;
      grupo.add(engate);
      carreta=new T.Group();
      carreta.position.x=-engate.position.x;
      engate.add(carreta);
      const b=G.semirreboque;
      carreta.add(add(b.paredes,pinturaMat),add(b.estrutura,mat("escuro")),add(b.metal,mat("cromado")));

      if(!G.logotipo){
        const cv=document.createElement("canvas");cv.width=1024;cv.height=96;
        const ctx=cv.getContext("2d");
        ctx.fillStyle="#111c2c";ctx.fillRect(0,0,1024,96);
        ctx.font="italic bold 66px sans-serif";ctx.textAlign="center";
        ctx.fillStyle="#fff";ctx.fillText("RODOBRAS   /   EXPRESS",512,72);
        const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
        G.logotipo=new T.MeshStandardMaterial({map});
        G.faixa=new T.PlaneGeometry(7.6,.70);
      }
      for(const l of [-1,1]){
        const faixa=add(G.faixa,G.logotipo,false);
        carreta.add(faixa);
        faixa.rotation.y=l<0?PI:0;
        faixa.position.set(-1.89,2.72,l*(p.W/2+.026));
      }
    }
    add(G.vidro, mat("vidro"), false);
    add(G.escuro, mat("escuro"));
    add(G.farol, mats.farol, false);
    const traseira=add(G.lanterna, mats.lanterna, false);
    if(engate)carreta.add(traseira);
    if (G.re) {
      const luz=add(G.re,mats.re,false);
      if(engate)carreta.add(luz);
    }
    if (G.extraPintura) add(G.extraPintura, pinturaMat);
    if (G.cromo) add(G.cromo, mat("cromado"), false);
    if(modelo==="jetta_gli"||modelo==="golf_gti"||modelo==="polo_gts"){
      if(!G.frisoGT)G.frisoGT=caixaGeo(.018,.018,p.W*.458,p.L/2+.074,p.nariz-.066,0);
      add(G.frisoGT,matPintura("#e81826"),false);
    }
    if (G.faixas) add(G.faixas, mat("branco"), false);
    if (G.placa) add(G.placa, mat("placa"), false);
    // porta do motorista (lado esquerdo = -z): só aparece aberta; fechada, a lataria já desenha a porta
    let porta = null;
    if (!extra) {
      const P = geometriaPorta(modelo, p);
      const pivo = new T.Group(); pivo.position.set(P.xh, 0, -p.W / 2); pivo.visible = false; grupo.add(pivo);
      const painel = new T.Mesh(P.painel, pinturaMat); painel.castShadow = true; pivo.add(painel);
      pivo.add(new T.Mesh(P.vidro, mat("vidroPorta")));
      pivo.add(new T.Mesh(P.forro, mat("interior")));
      const vao = new T.Mesh(P.vao, mat("escuro")); vao.visible = false; grupo.add(vao);
      porta = { pivo, vao, aberta: 0 };
    }
    // interior escuro: atrás dos vidros (no carro do jogador some na câmera interna, onde aparece o painel)
    const interior = !extra ? add(G.interior, mat("interior"), false) : null;
    // setas: cantos da frente e de trás (esquerda = -z)
    const hl = p.L / 2, hw = p.W / 2, ys = (p.nariz || 0.7) - 0.02, yt = (p.mala || 1) - 0.12;
    for (const [lado, m] of [[-1, mats.setaE], [1, mats.setaD]]) {
      add(fundir([
        caixaGeo(0.05, 0.07, 0.12, hl + (p.fuscaParalama?-.205:.005), ys, lado * (hw - (p.fuscaParalama ? .202:.1))),

        caixaGeo(0.12, 0.05, 0.03, (p.xPB || 0) - 0.05, (p.capo || 1) + 0.03, lado * (hw + 0.13)),
      ]), m, false);
      const seta=add(caixaGeo(.05,.07,.12,-hl-.005,yt,lado*(hw-.1)),m,false);
      if(engate)carreta.add(seta);
    }
    // giroflex
    let giro = null;
    if (op.giroflex) {
      const a = 0xff2020, b = op.giroflex === "policia" ? 0x2050ff : 0xffffff;
      const mA = new T.MeshStandardMaterial({ color: 0x330000, emissive: a, emissiveIntensity: 0 });
      const mB = new T.MeshStandardMaterial({ color: 0x000022, emissive: b, emissiveIntensity: 0 });
      const yTeto = p.teto + (extra ? 0.05 : 0.07), xT = extra ? p.L / 2 - 0.8 : ((p.xTF || 0) + (p.xTT || 0)) / 2;
      const ba = new T.Mesh(new T.BoxGeometry(0.25, 0.12, p.W * 0.35), mA); ba.position.set(xT, yTeto, -p.W * 0.2); grupo.add(ba);
      const bb = new T.Mesh(new T.BoxGeometry(0.25, 0.12, p.W * 0.35), mB); bb.position.set(xT, yTeto, p.W * 0.2); grupo.add(bb);
      const policial=op.giroflex==="policia";
      const tinta=matPintura(policial?"#18263e":"#ea422d");
      for(const lado of [-1,1]){
        const z=lado*(hw+.014);
        add(caixaGeo(p.L-.65,.095,.018,0,p.capo-.20,z),tinta,false);
        if(!policial)add(caixaGeo(.11,.4,.019,-p.L*.28,p.capo-.20,z),tinta,false);
        else add(caixaGeo(.19,.38,.019,-.34,p.capo-.20,z,-.38),tinta,false);
      }
      giro = { mA, mB };
    }
    const rodas = [], pivos = [];
    const aro=aroModelo(modelo,p,op.aro),matsRoda=[mat("pneu"),aro,aro];
    const estiloAro=AROS_20[Math.max(0,Math.min(19,Number(op.aro)||0))];
    const raios=Math.max(5,Math.min(12,estiloAro[1]));
    const materialRaios=mat("cromado"), materialDisco=mat("metalEscuro");
    const eixos = G.rodas ? G.rodas.map((r) => r[0]) : [p.eixo / 2, -p.eixo / 2];
    eixos.forEach((x, i) => {
      for (const lado of G.moto ? [0] : [1, -1]) {
        const pivo = new T.Group();
        const larguraRoda=extra ? .35 : (p.lr || .22);
        pivo.position.set(x, p.r, lado * (p.W / 2 - (extra ? 0.25 : larguraRoda / 2 + 0.02)));
        const r = new T.Mesh(G.roda, matsRoda);
        r.castShadow = true;
        pivo.add(r);
        // Disco, pinça e raios tridimensionais: o aro deixa de parecer apenas uma textura plana.
        if(!G.moto){
          const detalhe=detalheRoda3D(p.r,larguraRoda,raios,lado);
          const freio=new T.Mesh(detalhe.freio,materialDisco);
          const aro3D=new T.Mesh(detalhe.aro,materialRaios);
          aro3D.castShadow=true;
          pivo.add(freio,aro3D);
        }
        (i>=3?carreta:grupo).add(pivo); rodas.push(r);
        if (i === 0) pivos.push(pivo);
      }
    });
    return { grupo, engate, carreta, rodas, pivos, mats, pinturaMat, giro, cargaVisual, perfil: p, modelo, interior, porta };
  }

  // -----------------------------------------------------------------
  //  Motos: peças juntas por material, guidão/garfo/roda da frente num
  //  pivô que esterça, e o piloto montado (pose muda com o tipo de moto).
  //  xh/yh = caixa de direção, gb = guidão [x, y, meia largura],
  //  xs/ys = banco, peg = pedaleira [x, y], lrF/lrT = largura dos pneus
  // -----------------------------------------------------------------
  const PERFIS_MOTO = {
    moto:      { L: 2.0,  W: 0.8,  eixo: 1.33, r: 0.3,  lrF: 0.1,  lrT: 0.13, xh: 0.5,  yh: 0.97, gb: [0.36, 1.1, 0.36],  xs: -0.22, ys: 0.82, peg: [-0.04, 0.34],
                 capo: 0.98, teto: 1.66, nariz: 0.96, mala: 0.84, xPB: 0.2, xFarol: 0.68, yFarol: 0.96, xLant: -0.86, yLant: 0.84, estilo: "street" },
    trail:     { L: 2.15, W: 0.85, eixo: 1.45, r: 0.34, lrF: 0.09, lrT: 0.12, xh: 0.55, yh: 1.08, gb: [0.4, 1.24, 0.41],  xs: -0.25, ys: 0.93, peg: [-0.05, 0.42],
                 capo: 1.06, teto: 1.78, nariz: 1.02, mala: 0.96, xPB: 0.22, xFarol: 0.74, yFarol: 1.03, xLant: -0.98, yLant: 0.96, estilo: "trail" },
    esportiva: { L: 2.05, W: 0.75, eixo: 1.42, r: 0.31, lrF: 0.12, lrT: 0.19, xh: 0.55, yh: 0.92, gb: [0.47, 0.93, 0.3],  xs: -0.2,  ys: 0.85, peg: [-0.27, 0.46],
                 capo: 1.0,  teto: 1.48, nariz: 0.84, mala: 0.98, xPB: 0.3, xFarol: 0.96, yFarol: 0.85, xLant: -0.97, yLant: 0.98, estilo: "esportiva" },
  };

  for(const id of ["sahara300","mt07","r1300gs"]){
    const f=Fisica.CARROS[id],base=PERFIS_MOTO[f.forma==="street"?"moto":"trail"];
    PERFIS_MOTO[id]={...base,L:f.comp,W:f.larg,eixo:f.entreEixos,r:f.raioRoda,teto:f.altura,
      lrF:id==="sahara300"? .093:.121,lrT:id==="sahara300"? .126:.18};
  }
  // Geometria-base refinada por modelo: cada moto tem ergonomia e silhueta próprias.
  Object.assign(PERFIS_MOTO.sahara300,{xh:.57,yh:1.12,gb:[.42,1.27,.39],xs:-.27,ys:.96,peg:[-.08,.43],xFarol:.78,yFarol:1.08,xLant:-1.01,yLant:1.0});
  Object.assign(PERFIS_MOTO.mt07,{xh:.52,yh:.94,gb:[.48,.99,.34],xs:-.18,ys:.84,peg:[-.25,.45],xFarol:.82,yFarol:.94,xLant:-.94,yLant:.92});
  Object.assign(PERFIS_MOTO.r1300gs,{xh:.59,yh:1.17,gb:[.43,1.32,.42],xs:-.29,ys:1.0,peg:[-.1,.46],xFarol:.79,yFarol:1.13,xLant:-1.02,yLant:1.0});  // barra 3D entre dois pontos [x,y,z] (larg = espessura "de frente", alt = largura lateral)
  function barra3(a, b, larg, alt) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz) || 0.001;
    const g = new T.BoxGeometry(larg, alt === undefined ? larg : alt, len);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(dx / len, dy / len, dz / len)));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return g;
  }
  function cilindro(rt, rb, h, x, y, z, rotZ, rotX, seg) {
    const g = new T.CylinderGeometry(rt, rb, h, seg || 12);
    if (rotX) g.rotateX(rotX);
    if (rotZ) g.rotateZ(rotZ);
    return g.translate(x, y, z);
  }
  function elipse(rx, ry, rz, x, y, z) { return new T.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z); }
  // perfil lateral extrudado no eixo z (carenagens)
  function perfilExtrudado(pontos, largura, z) {
    const s = new T.Shape();
    pontos.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const g = new T.ExtrudeGeometry(s, { depth: largura, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    return g.translate(0, 0, (z || 0) - largura / 2);
  }

  const GEO_RODA_MOTO = {};
  function rodaMoto(r, w) {
    const k = r + "|" + w;
    if (!GEO_RODA_MOTO[k]) {
      const raio=r-w*.81, pecas=[new T.TorusGeometry(raio,.014,5,28),cilindro(.044,.044,w,0,0,0,0,PI/2)];
      for(let j=0;j<10;j++){
        const a=j*PI/5;
        pecas.push(barra3([0,0,0],[raio*Math.cos(a),raio*Math.sin(a),0],.013));
      }
      const aro=fundir(pecas);
      GEO_RODA_MOTO[k] = {
        pneu: new T.TorusGeometry(r - w / 2, w / 2, 10, 30),
        aro,
        disco: new T.RingGeometry(r*.29,r*.45,22).translate(0,0,w*.38),
      };
    }
    const G = GEO_RODA_MOTO[k], g = new T.Group();
    const pn = new T.Mesh(G.pneu, mat("pneu")); pn.castShadow = true; g.add(pn);
    g.add(new T.Mesh(G.aro, mat("metal")));
    g.add(new T.Mesh(G.disco, mat("cromado")));
    return g;
  }

  const MAT_PILOTO = {};
  function matPiloto(nome, cor) {
    if (!MAT_PILOTO[nome]) MAT_PILOTO[nome] = new T.MeshStandardMaterial({ color: cor, roughness: 0.85 });
    return MAT_PILOTO[nome];
  }

  function criarMoto(modelo, cor, op) {
    op = op || {};
    const p = PERFIS_MOTO[modelo], e = p.estilo;
    const xf = p.eixo / 2, xr = -p.eixo / 2, [xb, yb, zb] = p.gb;
    const grupo = new T.Group(); grupo.rotation.order = "YXZ";
    const proprio = (nome) => (op.proprios ? mat(nome).clone() : mat(nome));
    const mats = { lanterna: proprio("lanterna"), re: proprio("re"), farol: proprio("farol"), setaE: proprio("seta"), setaD: proprio("seta") };
    const pintura = op.pinturaPropria ? matPintura(cor).clone() : matPintura(cor);
    // listas de peças por material: corpo (fixo) e frente (esterça)
    const C = { pintura: [], escuro: [], metal: [], cromado: [], couro: [], farol: [], lanterna: [], vidro: [], azulGS: [], brancoGS: [], vermelhoGS: [] };
    const F = { pintura: [], escuro: [], metal: [], cromado: [], farol: [], vidro: [], azulGS: [], brancoGS: [], vermelhoGS: [] };
    const fx = (g) => g.translate(-p.xh, 0, 0);   // peças da frente: coordenadas a partir da caixa de direção

    for(const l of [-1,1]){
      if(modelo==="r1300gs"){
        C.metal.push(caixaGeo(.27,.17,.25,.08,.59,l*.255));
        C.escuro.push(caixaGeo(.21,.14,.04,.08,.59,l*.39));
        C.cromado.push(barra3([.33,.63,l*.32],[-.12,.43,l*.35],.034));
        F.farol.push(fx(caixaGeo(.064,.041,.22,.735,1.08,l*.071,l*.33)));
      }else if(modelo==="sahara300"){
        F.pintura.push(fx(caixaGeo(.38,.046,.095,.68,1.025,l*.065,-.12)));
        C.pintura.push(caixaGeo(.35,.23,.071,.24,.93,l*.148,.52));
      }else if(modelo==="mt07"){
        C.pintura.push(caixaGeo(.33,.11,.1,.18,.87,l*.161,.61));
        F.farol.push(fx(caixaGeo(.064,.027,.113,.69,1.03,l*.078)));
        C.escuro.push(caixaGeo(.32,.12,.07,.06,.41,l*.113,.04));
      }
    }
    if(Fisica.CARROS[modelo]?.forma){
      C.pintura.push(barra3([p.xs-.17,p.ys+.012,0],[p.xLant,p.yLant-.025,0],.072,.208));
      C.escuro.push(barra3([p.xLant+.1,p.yLant-.02,0],[p.xLant-.06,p.yLant-.19,0],.042,.095));
      C.escuro.push(caixaGeo(.052,.042,.31,p.xLant+.04,p.yLant-.08,0));
      C.metal.push(barra3([-.19,.55,0],[xr-.04,p.r+.36,0],.035));
    }
    // Detalhes exclusivos das motos atuais, evitando a mesma silhueta genérica.
    if(modelo==="r1300gs"){
      // BMW GS: boxer exposto, tanque largo, bolha alta e proteção de viagem.
      for(const lado of [-1,1]){
        C.metal.push(cilindro(.115,.115,.19,.08,.59,lado*.34,0,PI/2,16));
        C.escuro.push(caixaGeo(.16,.12,.12,.08,.59,lado*.43));
        C.metal.push(barra3([.35,.62,lado*.28],[-.2,.42,lado*.38],.035));
        C.escuro.push(barra3([.45,.78,lado*.18],[.18,.48,lado*.31],.035));
        C.pintura.push(perfilExtrudado([[.48,.91],[.24,1.03],[-.02,.96],[-.16,.77],[.12,.72]],.11,lado*.22));
      }
      F.pintura.push(fx(perfilExtrudado([[.62,1.02],[.58,1.43],[.43,1.49],[.31,1.06]],.36)));
      // Acabamento inspirado na R 1300 GS Trophy azul/branca da referência.
      for(const lado of [-1,1]){
        C.azulGS.push(perfilExtrudado([[.48,.99],[.29,1.075],[.02,1.015],[-.12,.91],[.08,.86],[.38,.89]],.012,lado*.286));
        C.brancoGS.push(perfilExtrudado([[.34,.985],[.22,1.025],[.02,.985],[-.055,.93],[.13,.915]],.014,lado*.296));
        C.vermelhoGS.push(perfilExtrudado([[.39,1.012],[.24,1.052],[.09,1.02],[.02,.986],[.2,.998]],.016,lado*.305));
        C.metal.push(cilindro(.145,.145,.19,.075,.59,lado*.405,0,PI/2,20));
        C.cromado.push(cilindro(.105,.105,.018,.075,.59,lado*.508,0,PI/2,24));
        for(let a=0;a<5;a++) C.metal.push(barra3([.015,.51+a*.035,lado*.43],[.14,.51+a*.035,lado*.43],.012,.018));
        C.azulGS.push(barra3([.37,.72,lado*.19],[-.22,.39,lado*.22],.035,.045));
        C.azulGS.push(barra3([.18,.48,lado*.22],[-.42,.43,lado*.22],.03,.04));
        C.cromado.push(barra3([.38,.61,lado*.31],[-.34,.38,lado*.34],.025,.035));
      }
      F.azulGS.push(fx(perfilExtrudado([[.68,1.18],[.66,1.34],[.48,1.42],[.32,1.18],[.43,1.12]],.25)));
      F.brancoGS.push(fx(perfilExtrudado([[.66,1.2],[.61,1.31],[.48,1.35],[.39,1.2],[.51,1.17]],.27)));
      F.vermelhoGS.push(fx(perfilExtrudado([[.65,1.31],[.59,1.37],[.48,1.39],[.43,1.33]],.275)));
      F.vidro.push(fx(perfilExtrudado([[.56,1.34],[.51,1.62],[.43,1.67],[.34,1.37]],.012)));
      F.escuro.push(fx(caixaGeo(.055,.11,.24,.72,1.13,0)));
      F.farol.push(fx(elipse(.045,.075,.105,.755,1.115,0)));
      for(const lado of [-1,1]){
        F.escuro.push(fx(barra3([.43,1.31,lado*.31],[.56,1.29,lado*.43],.028)));
        F.azulGS.push(fx(caixaGeo(.16,.055,.15,.42,1.25,lado*.39)));
      }
      C.metal.push(cilindro(.095,.115,.52,-.48,.61,.31,PI/2,0,18));
      C.cromado.push(cilindro(.105,.105,.025,-.48,.61,.575,PI/2,0,20));
      C.metal.push(barra3([-.78,1.02,-.25],[-1.12,1.04,-.25],.035));
      C.metal.push(barra3([-.78,1.02,.25],[-1.12,1.04,.25],.035));
      C.escuro.push(caixaGeo(.38,.035,.46,-.91,1.0,0));
      F.escuro.push(fx(caixaGeo(.035,.12,.24,.56,1.16,0)));
      C.escuro.push(caixaGeo(.42,.27,.18,-.78,.83,.29),caixaGeo(.42,.27,.18,-.78,.83,-.29));
      C.metal.push(barra3([.32,.56,.28],[-.48,.42,.3],.035),barra3([.32,.56,-.28],[-.48,.42,-.3],.035));
    }else if(modelo==="sahara300"){
      // Sahara: bico de rally, bolha estreita, tanque alto e protetor de cárter.
      C.pintura.push(perfilExtrudado([[.42,1.02],[.17,1.13],[-.12,1.04],[-.26,.83],[.12,.78]],.27));
      F.pintura.push(fx(perfilExtrudado([[.72,1.02],[.78,1.39],[.59,1.49],[.43,1.12]],.25)));
      F.escuro.push(fx(caixaGeo(.025,.13,.2,.68,1.19,0)));
      C.metal.push(caixaGeo(.32,.035,.34,-.02,.29,0));
      for(const lado of [-1,1]){
        C.escuro.push(barra3([.25,.47,lado*.17],[-.36,.34,lado*.2],.04));
        F.escuro.push(fx(barra3([.35,1.21,lado*.31],[.53,1.16,lado*.39],.025)));
      }
    }else if(modelo==="mt07"){
      // MT-07: naked bike, tanque musculoso, radiador e farol duplo agressivo.
      C.pintura.push(perfilExtrudado([[.42,.99],[.22,1.08],[-.12,.98],[-.29,.78],[.05,.73],[.34,.82]],.32));
      C.escuro.push(caixaGeo(.24,.27,.34,.28,.65,0));
      C.metal.push(caixaGeo(.035,.23,.32,.36,.66,0));
      for(const lado of [-1,1]){
        C.escuro.push(barra3([.28,.7,lado*.18],[.08,.44,lado*.19],.03));
        F.farol.push(fx(elipse(.045,.07,.075,.78,.97,lado*.095)));
        F.escuro.push(fx(caixaGeo(.025,.16,.025,.79,.97,lado*.19)));
      }
      C.metal.push(cilindro(.075,.055,.48,-.35,.42,.17,PI/2-.18));
      C.escuro.push(caixaGeo(.22,.035,.22,-.92,.98,0));
    }    // ---- quadro, motor, balança, escapamento ----
    const piv = [-0.18, 0.5];                                    // eixo da balança
    for (const z of [0.1, -0.1]) {
      C.metal.push(barra3([p.xh - 0.04, p.yh - 0.02, z * 0.6], [piv[0] + 0.05, p.ys - 0.05, z], 0.05));
      C.metal.push(barra3([piv[0], piv[1], z], [xr, p.r, z * 1.2], 0.06, 0.04));                 // balança
    }
    C.escuro.push(caixaGeo(0.42, 0.34, 0.3, 0.08, 0.5, 0));                                     // bloco do motor
    C.metal.push(caixaGeo(0.3, 0.12, 0.36, 0.1, 0.74, 0));                                      // cabeçote
    C.escuro.push(barra3([piv[0] + 0.05, p.ys - 0.05, 0], [xr + 0.15, p.ys + 0.05, 0], 0.05));   // subquadro
    C.escuro.push(barra3([xr * 0.25, 0.5, 0], [xr + 0.2, p.ys - 0.05, 0.08], 0.05));             // amortecedor
    // pedaleiras
    for (const z of [0.17, -0.17]) C.cromado.push(caixaGeo(0.06, 0.025, 0.09, p.peg[0], p.peg[1], z));

    if (e === "esportiva") {
      // carenagem completa + rabeta alta + bolha
      C.pintura.push(perfilExtrudado([[0.98, 0.78], [0.84, 0.5], [0.3, 0.3], [-0.2, 0.34], [-0.16, 0.62], [0.24, 0.84], [0.6, 1.0], [0.9, 0.97]], 0.4));
      C.pintura.push(perfilExtrudado([[-0.12, 0.78], [-0.98, 0.95], [-1.0, 1.02], [-0.6, 1.0], [-0.12, 0.92]], 0.2));
      C.pintura.push(elipse(0.26, 0.11, 0.17, 0.2, p.ys + 0.12, 0));                            // tanque
      C.couro.push(caixaGeo(0.4, 0.07, 0.24, p.xs, p.ys, 0, -0.08));
      C.vidro.push(caixaGeo(0.3, 0.012, 0.28, 0.7, 1.08, 0, 0.42));                              // bolha
      C.farol.push(caixaGeo(0.04, 0.05, 0.1, 0.985, 0.84, 0.08), caixaGeo(0.04, 0.05, 0.1, 0.985, 0.84, -0.08));
      C.escuro.push(caixaGeo(0.06, 0.08, 0.2, 0.985, 0.66, 0));                                  // entrada de ar
      C.cromado.push(cilindro(0.06, 0.05, 0.42, -0.55, 0.52, 0.16, PI / 2 - 0.25));             // ponteira curta
      C.escuro.push(caixaGeo(0.2, 0.02, 0.16, xr + 0.04, p.r + 0.32, 0));                        // para-lama traseiro
      // garfo invertido e para-lama curto
      for (const z of [0.085, -0.085]) F.cromado.push(fx(barra3([p.xh + 0.02, p.yh, z], [xf, p.r, z], 0.055)));
      F.pintura.push(fx(caixaGeo(0.4, 0.03, 0.14, xf - 0.02, p.r + p.r * 0.95 + 0.03, 0, -0.15)));
      for (const z of [zb, -zb]) F.escuro.push(fx(barra3([xb + 0.04, yb + 0.02, z * 0.35], [xb, yb, z], 0.03)));   // semiguidões
    } else {
      const trail = e === "trail";
      // tanque, tampas laterais, banco, rabeta
      C.pintura.push(elipse(trail ? 0.26 : 0.28, trail ? 0.12 : 0.13, trail ? 0.16 : 0.17, 0.16, p.ys + 0.14, 0));
      C.pintura.push(perfilExtrudado([[-0.1, p.ys - 0.02], [-0.4, p.ys - 0.18], [xr + 0.05, p.ys - 0.05], [xr - 0.08, p.ys + 0.02], [-0.1, p.ys + 0.02]], 0.24));
      C.couro.push(caixaGeo(trail ? 0.8 : 0.62, 0.08, 0.26, p.xs - (trail ? 0.08 : 0.02), p.ys + 0.04, 0));
      if (trail) {
        C.pintura.push(caixaGeo(0.25, 0.22, 0.34, 0.0, p.ys - 0.12, 0));                         // tomadas laterais
        C.cromado.push(barra3([0.25, 0.55, 0.1], [-0.25, 0.62, 0.17], 0.06), barra3([-0.25, 0.62, 0.17], [-0.7, 0.82, 0.16], 0.07));   // escape alto
        C.escuro.push(caixaGeo(0.16, 0.12, 0.3, 0.12, 0.27, 0));                                 // protetor de cárter
      } else {
        C.cromado.push(barra3([0.25, 0.45, 0.1], [-0.1, 0.35, 0.16], 0.06), cilindro(0.065, 0.065, 0.45, -0.38, 0.42, 0.16, PI / 2 - 0.12));
      }
      C.escuro.push(caixaGeo(0.18, 0.02, 0.15, xr - 0.04, p.r + 0.36, 0, 0.3));                    // para-lama traseiro
      C.escuro.push(caixaGeo(0.02, 0.12, 0.18, p.xLant - 0.06, p.yLant - 0.2, 0));               // suporte da placa
      // garfo, para-lama da frente, guidão, farol
      for (const z of [0.09, -0.09]) {
        F.cromado.push(fx(barra3([p.xh - 0.02, p.yh + 0.05, z], [xf - 0.03, p.r + 0.15, z], 0.045)));
        F.metal.push(fx(barra3([xf - 0.03, p.r + 0.17, z], [xf, p.r, z], 0.055)));
      }
      if (trail) F.pintura.push(fx(caixaGeo(0.55, 0.025, 0.13, p.xh + 0.16, p.yh - 0.05, 0, -0.1)));   // para-lama alto (bico)
      else F.pintura.push(fx(caixaGeo(0.42, 0.025, 0.12, xf, p.r * 2 + 0.04, 0, 0)));
      F.escuro.push(fx(barra3([xb, yb, zb], [xb, yb, -zb], 0.03)));                                // guidão
      F.metal.push(fx(barra3([p.xh, p.yh + 0.06, 0], [xb, yb - 0.02, 0], 0.05, 0.12)));            // mesa
      if (trail) {
        F.pintura.push(fx(perfilExtrudado([[p.xFarol + 0.05, p.yFarol - 0.12], [p.xFarol + 0.03, p.yFarol + 0.14], [p.xFarol - 0.08, p.yFarol + 0.16], [p.xFarol - 0.08, p.yFarol - 0.12]], 0.22)));
        F.farol.push(fx(caixaGeo(0.03, 0.08, 0.1, p.xFarol + 0.07, p.yFarol, 0)));
        F.escuro.push(fx(caixaGeo(0.02, 0.14, 0.2, p.xFarol, p.yFarol + 0.25, 0, -0.3)));        // viseira
      } else {
        F.metal.push(fx(cilindro(0.1, 0.1, 0.12, p.xFarol - 0.04, p.yFarol, 0, -PI / 2)));
        F.farol.push(fx(cilindro(0.085, 0.085, 0.02, p.xFarol + 0.03, p.yFarol, 0, -PI / 2)));
      }
    }
    // retrovisores (hastes) no guidão
    for (const z of [zb - 0.06, -zb + 0.06]) F.escuro.push(fx(barra3([xb, yb, z], [xb - 0.06, yb + 0.22, z * 1.15], 0.015)), fx(caixaGeo(0.02, 0.07, 0.11, xb - 0.06, yb + 0.25, z * 1.18)));
    C.lanterna.push(caixaGeo(0.04, 0.05, 0.13, p.xLant, p.yLant, 0));

    for (const lado of [-1,1]) {
      if (e==="trail" && modelo!=="sahara300") {
        // Alforjes rígidos, refletores e protetores de mão.
        C.escuro.push(caixaGeo(0.38,0.32,0.18,-0.76,0.79,lado*0.285));
        C.metal.push(caixaGeo(0.39,0.045,0.19,-0.76,0.95,lado*0.285));
        C.lanterna.push(caixaGeo(0.02,0.05,0.13,-0.96,0.86,lado*0.285));
        F.pintura.push(fx(caixaGeo(0.09,0.095,0.2,xb+0.12,yb,lado*0.35)));
      } else if (e==="esportiva") {
        C.escuro.push(caixaGeo(0.26,0.035,0.16,0.61,0.72,lado*0.26,0.12));
        C.lanterna.push(barra3([-0.99,0.98,0],[-0.96,1.03,lado*0.115],0.028));
        for (let i=0;i<3;i++) C.metal.push(caixaGeo(0.14,0.025,0.018,0.36-i*0.045,0.73-i*0.07,lado*0.205,0.25));
      } else {
        C.cromado.push(barra3([-0.46,0.84,lado*0.15],[-0.78,0.91,lado*0.15],0.028));
        C.pintura.push(barra3([0.28,0.72,lado*0.13],[-0.15,0.44,lado*0.16],0.046));
        C.pintura.push(barra3([-0.15,0.44,lado*0.16],[-0.26,0.73,lado*0.135],0.046));
      }
    }
    if(e==="trail"){
      // O bico da Sahara não pode encobrir a lente.
      F.farol.push(fx(caixaGeo(.026,.065,.154,p.xFarol+.093,p.yFarol+.072,0)));
      for(const l of [-1,1])
        F.farol.push(fx(barra3([p.xFarol+.109,p.yFarol+.046,l*.054],[p.xFarol+.093,p.yFarol+.131,l*.102],.021)));
    }
    // Tampa, aletas de refrigeração e proteções que acompanham a direção.
    const alto=e==="trail",carena=e==="esportiva";
    C.metal.push(cilindro(.057,.057,.016,.16,p.ys+(carena?.23:alto?.257:.269),0));
    for(const l of [-1,1]){
      if(!carena){
        for(let i=0;i<4;i++)C.metal.push(caixaGeo(.169,.012,.04,.062,.52+.028*i,l*.144,-.2));
        C.escuro.push(barra3([.36,.65,l*.127],[.19,.32,l*.119],.032));
      }
      if(alto)F.escuro.push(fx(barra3([xb+.058,yb-.024,l*zb],[xb+.079,yb+.024,l*(zb-.15)],.056)));
      if(carena)C.escuro.push(barra3([.21,.57,l*.202],[.45,.713,l*.202],.045));
      C.cromado.push(cilindro(.042,.042,.018,-.18,.47,l*.16,0,PI/2));
    }
    const juntar = (lista, m, pai, sombra) => {
      if (!lista.length) return null;
      const me = new T.Mesh(fundir(lista), m); me.castShadow = sombra !== false; pai.add(me); return me;
    };
    const M_ = { pintura, escuro: mat("escuro"), metal: mat("metal"), cromado: mat("cromado"), couro: mat("couro"), vidro: mat("vidro"), farol: mats.farol, lanterna: mats.lanterna, azulGS: new T.MeshStandardMaterial({color:0x0754c9,metalness:.48,roughness:.26}), brancoGS: new T.MeshStandardMaterial({color:0xe7edf4,metalness:.24,roughness:.32}), vermelhoGS: new T.MeshStandardMaterial({color:0xd71932,metalness:.25,roughness:.34}) };
    for (const k in C) juntar(C[k], M_[k], grupo, !["farol", "lanterna", "vidro"].includes(k));
    // frente que esterça
    const frente = new T.Group(); frente.position.set(p.xh, 0, 0); grupo.add(frente);
    for (const k in F) juntar(F[k], M_[k], frente, k !== "farol");
    const rodaF = rodaMoto(p.r, p.lrF); rodaF.position.set(xf - p.xh, p.r, 0); frente.add(rodaF);
    const rodaT = rodaMoto(p.r, p.lrT); rodaT.position.set(xr, p.r, 0); grupo.add(rodaT);
    // setas: frente (na carenagem/garfo) e atrás
    for (const [lado, m] of [[-1, mats.setaE], [1, mats.setaD]]) {
      const tras = caixaGeo(0.06, 0.04, 0.05, p.xLant + 0.04, p.yLant - 0.08, lado * 0.13);
      if (e === "esportiva") juntar([tras, caixaGeo(0.05, 0.035, 0.05, 0.82, 0.93, lado * 0.2)], m, grupo, false);
      else { juntar([tras], m, grupo, false); juntar([fx(caixaGeo(0.06, 0.04, 0.05, p.xFarol - 0.04, p.yFarol - 0.02, lado * 0.15))], m, frente, false); }
    }

    // ---- piloto ----
    const piloto = new T.Group(); grupo.add(piloto);
    const esp = e === "esportiva";
    const quadril = [p.xs - 0.04, p.ys + 0.14, 0];
    const ombro = esp ? [p.xs + 0.3, p.ys + 0.52, 0] : [p.xs + 0.12, p.ys + 0.66, 0];
    const cab = esp ? [ombro[0] + 0.13, ombro[1] + 0.2, 0] : [ombro[0] + 0.06, ombro[1] + 0.26, 0];
    const jaqueta = [barra3(quadril, ombro, 0.24, 0.38),barra3(ombro,cab,.13,.14)], calca = [], luvas = [];
    for (const l of [1, -1]) {
      const om = [ombro[0], ombro[1], l * 0.19], mao = [xb - 0.02, yb + 0.01, l * (zb - 0.07)];
      const cot = [(om[0] + mao[0]) / 2 - 0.02, (om[1] + mao[1]) / 2 - (esp ? 0.02 : 0.07), l * (Math.abs(mao[2]) + 0.06)];
      jaqueta.push(barra3(om, cot, 0.09), barra3(cot, mao, 0.08));
      luvas.push(caixaGeo(0.09, 0.06, 0.09, mao[0], mao[1], mao[2]));
      const qd = [quadril[0], quadril[1], l * 0.13];
      const joelho = esp ? [p.xs + 0.34, p.ys + 0.1, l * 0.24] : [p.xs + 0.36, p.ys + 0.12, l * 0.21];
      const pe = [p.peg[0] + 0.02, p.peg[1] + 0.04, l * 0.19];
      calca.push(barra3(qd, joelho, 0.14), barra3(joelho, pe, 0.12));
      luvas.push(caixaGeo(0.24, 0.1, 0.1, pe[0] + 0.06, pe[1] - 0.01, pe[2]));                      // bota
    }
    juntar(jaqueta, matPiloto("jaqueta", 0x1f252e), piloto);
    juntar(calca, matPiloto("calca", 0x2b3445), piloto);
    juntar(luvas, matPiloto("luva", 0x101010), piloto);
    const cabeca = new T.Group(); cabeca.position.set(cab[0], cab[1], cab[2]); piloto.add(cabeca);
    const capacete = new T.Mesh(new T.SphereGeometry(0.155, 16, 12), op.corCapacete ? matPintura(op.corCapacete) : pintura); capacete.castShadow = true; cabeca.add(capacete);
    const viseira = new T.Mesh(new T.SphereGeometry(0.158, 14, 8, PI - 0.75, 1.5, 1.05, 0.75), mat("escuro")); cabeca.add(viseira);

    const perfil = Object.assign({ moto: true }, p);
    return { grupo, rodas: [rodaF, rodaT], pivos: [frente], frente, mats, pinturaMat: pintura, giro: null, perfil, modelo, moto: true, piloto, cabeca, olhoPiloto: new T.Vector3(cab[0] + 0.07, cab[1] + 0.01, 0) };
  }

  // Pedestre simples (usado ao sair do carro)
  // op.detalhe: o personagem do jogador — joelhos, cotovelos, mãos, pés, pescoço,
  // cabeça que vira, cabelo e olhos (os pedestres usam a versão simples, mais leve)
  function criarPessoa(cor, op) {
    if (op && op.detalhe) return criarPersonagem(cor,op.aparencia||{});
    const a=op?.aparencia||{},g = new T.Group();
    const mPele = new T.MeshStandardMaterial({ color: new T.Color(a.pele||"#c68642"), roughness: 0.8 });
    const mRoupa = new T.MeshStandardMaterial({ color: new T.Color(a.camisa||cor), roughness: 0.8 });
    const mCalca = new T.MeshStandardMaterial({ color: new T.Color(a.calca||"#2b3a55"), roughness: 0.9 });
    const mTenis = new T.MeshStandardMaterial({color:new T.Color(a.tenis||"#eeeeee"),roughness:.65});
    const mCabelo = new T.MeshStandardMaterial({color:new T.Color(a.cabelo||"#2a1a10"),roughness:.9});
    const membro = (w, h, d, material, px, py, pz) => {
      const piv = new T.Group(); piv.position.set(px, py, pz);
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), material); m.position.y = -h / 2; m.castShadow = true;
      piv.add(m); g.add(piv); return piv;
    };
    const pernas = [membro(0.15, 0.86, 0.16, mCalca, 0, 0.88, 0.1), membro(0.15, 0.86, 0.16, mCalca, 0, 0.88, -0.1)];
    for(const z of [.1,-.1]){const tenis=new T.Mesh(new T.SphereGeometry(.12,9,7),mTenis);tenis.scale.set(1,.42,1.45);tenis.position.set(.045,.07,z);g.add(tenis);}
    const tronco = new T.Mesh(new T.SphereGeometry(1,12,10), mRoupa); tronco.scale.set(.17,.32,.235);tronco.position.y = 1.2; tronco.castShadow = true; g.add(tronco);
    const cabeca = new T.Mesh(new T.SphereGeometry(0.12, 14, 12), mPele); cabeca.position.y = 1.66;g.add(cabeca);
    const cabelo=new T.Mesh(new T.SphereGeometry(.124,12,8,0,Math.PI*2,0,Math.PI*.56),mCabelo);cabelo.position.set(0,1.69,0);if(a.corte==="raspado")cabelo.scale.set(.98,.78,.98);g.add(cabelo);
    const olhoMat=new T.MeshBasicMaterial({color:0x171411});for(const z of [-.043,.043]){const olho=new T.Mesh(new T.SphereGeometry(.012,6,6),olhoMat);olho.position.set(.112,1.68,z);g.add(olho);}
    if(a.corte==="comprido"){const cabeloAtras=new T.Mesh(new T.BoxGeometry(.12,.22,.19),mCabelo);cabeloAtras.position.set(-.035,1.57,0);g.add(cabeloAtras);}
    if(a.corte==="cacheado"){for(let i=0;i<5;i++){const c=new T.Mesh(new T.SphereGeometry(.047,7,6),mCabelo);c.position.set(-.07+i*.035,1.76,Math.sin(i*1.2)*.06);g.add(c);}}
    const bracos = [membro(0.1, 0.6, 0.1, mRoupa, 0, 1.48, 0.28), membro(0.1, 0.6, 0.1, mRoupa, 0, 1.48, -0.28)];
    return { grupo: g, pernas, bracos };
  }

  function criarPersonagem(cor,aparencia={}) {
    const g = new T.Group();
    const mPele = new T.MeshStandardMaterial({ color: new T.Color(aparencia.pele||"#c68642"), roughness: 0.75 });
    const mRoupa = new T.MeshStandardMaterial({ color: new T.Color(aparencia.camisa||cor), roughness: 0.85 });
    const mCalca = new T.MeshStandardMaterial({ color: new T.Color(aparencia.calca||"#2b3a55"), roughness: 0.9 });
    const mTenis = new T.MeshStandardMaterial({ color: new T.Color(aparencia.tenis||"#eeeeee"), roughness: 0.6 });
    const mCabelo = new T.MeshStandardMaterial({ color: new T.Color(aparencia.cabelo||"#2a1a10"), roughness: 0.9 });
    const mOlho = new T.MeshBasicMaterial({ color: 0x111111 });
    const caixa = (w, h, d, m, x, y, z, pai) => { const me = new T.Mesh(new T.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = true; pai.add(me); return me; };
    const piv = (x, y, z, pai) => { const p = new T.Group(); p.position.set(x, y, z); pai.add(p); return p; };
    const corpo = piv(0, 0, 0, g);                      // tudo acima do chão (inclina ao correr)
    const quadril = piv(0, 0.92, 0, corpo);
    caixa(0.24, 0.16, 0.38, mCalca, 0, 0.02, 0, quadril);
    const pernas = [], canelas = [];
    for (const lado of [1, -1]) {
      const coxa = piv(0, 0, lado * 0.1, quadril);
      caixa(0.16, 0.46, 0.16, mCalca, 0, -0.23, 0, coxa);
      const joelho = piv(0, -0.46, 0, coxa);
      caixa(0.14, 0.42, 0.14, mCalca, 0, -0.21, 0, joelho);
      caixa(0.27, 0.08, 0.13, mTenis, 0.05, -0.43, 0, joelho);          // pé
      pernas.push(coxa); canelas.push(joelho);
    }
    const tronco = piv(0, 0.98, 0, corpo);
    caixa(0.26, 0.56, 0.44, mRoupa, 0, 0.28, 0, tronco);
    caixa(0.1, 0.08, 0.1, mPele, 0, 0.6, 0, tronco);                    // pescoço
    const cabeca = piv(0, 0.66, 0, tronco);
    const cranio = new T.Mesh(new T.SphereGeometry(0.12, 18, 14), mPele); cranio.position.y = 0.1; cranio.scale.set(aparencia.rosto==="redondo"?1.12:aparencia.rosto==="quadrado"?1.08:1, aparencia.rosto==="alongado"?1.28:1.12, .95); cranio.castShadow = true; cabeca.add(cranio);
    const cabelo = new T.Mesh(new T.SphereGeometry(0.126, 16, 10, 0, PI * 2, 0, PI * (aparencia.corte==="raspado"?.35:.55)), mCabelo); cabelo.position.set(-0.01, 0.12, 0); cabelo.scale.set(1, aparencia.corte==="raspado"?.8:1.1, 0.97); cabeca.add(cabelo);
    if(aparencia.corte==="comprido"){const nuca=new T.Mesh(new T.SphereGeometry(.105,10,8),mCabelo);nuca.position.set(-.015,-.035,-.015);nuca.scale.set(1,1.35,1.05);cabeca.add(nuca);}
    if(aparencia.corte==="cacheado"){for(let i=0;i<7;i++){const c=new T.Mesh(new T.SphereGeometry(.043,8,7),mCabelo);const a=i/7*Math.PI*2;c.position.set(-.01+Math.cos(a)*.095,.17+Math.sin(a)*.035,Math.sin(a)*.07);cabeca.add(c);}}
    caixa(0.02, 0.025, 0.025, mOlho, 0.112, 0.12, 0.042, cabeca); caixa(0.02, 0.025, 0.025, mOlho, 0.112, 0.12, -0.042, cabeca);
    caixa(0.05, 0.05, 0.035, mPele, 0.125, 0.085, 0, cabeca);          // nariz
    const bracos = [], antebracos = [], maos = [];
    for (const lado of [1, -1]) {
      const ombro = piv(0, 0.5, lado * 0.28, tronco);
      caixa(0.11, 0.3, 0.11, mRoupa, 0, -0.14, 0, ombro);
      const cotovelo = piv(0, -0.29, 0, ombro);
      caixa(0.09, 0.27, 0.09, mPele, 0, -0.13, 0, cotovelo);
      const mao = caixa(0.1, 0.1, 0.06, mPele, 0, -0.3, 0, cotovelo);
      bracos.push(ombro); antebracos.push(cotovelo); maos.push(mao);
    }
    return { grupo: g, corpo, tronco, cabeca, pernas, canelas, bracos, antebracos, maos, detalhe: true };
  }

  // Bicicleta com ciclista. A pessoa é a mesma de criarPessoa, sentada e
  // inclinada para a frente; as pernas pedalam (a cena gira os pivôs).
  const MAT_BIKE = {};
  function criarBicicleta(cor, corRoupa) {
    const g = new T.Group();
    const mQuadro = MAT_BIKE[cor] || (MAT_BIKE[cor] = new T.MeshStandardMaterial({ color: new T.Color(cor), roughness: 0.4, metalness: 0.4 }));
    const mPneu = mat("pneu"), mMetal = mat("cromado");
    const R = 0.34, xT = -0.52, xF = 0.52, yE = R;
    for (const x of [xT, xF]) {
      const roda = new T.Mesh(new T.TorusGeometry(R, 0.035, 6, 20), mPneu); roda.position.set(x, yE, 0); g.add(roda);
      const cubo = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.1, 6).rotateX(PI / 2), mMetal); cubo.position.set(x, yE, 0); g.add(cubo);
    }
    const quadro = fundir([
      barra3([xT, yE, 0], [-0.05, yE + 0.05, 0], 0.04, 0.04),        // corrente
      barra3([-0.05, yE + 0.05, 0], [-0.15, 0.92, 0], 0.045, 0.045),  // tubo do selim
      barra3([-0.15, 0.86, 0], [0.42, 0.86, 0], 0.045, 0.045),       // tubo de cima
      barra3([-0.05, yE + 0.05, 0], [0.42, 0.84, 0], 0.05, 0.05),     // tubo de baixo
      barra3([xT, yE, 0], [-0.15, 0.86, 0], 0.035, 0.035),            // escora
      barra3([xF, yE, 0], [0.44, 0.98, 0], 0.04, 0.04),               // garfo
    ]);
    g.add(new T.Mesh(quadro, mQuadro));
    const guidao = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.5, 6).rotateX(PI / 2), mMetal); guidao.position.set(0.44, 1.0, 0); g.add(guidao);
    const selim = new T.Mesh(new T.BoxGeometry(0.24, 0.05, 0.12), mat("escuro")); selim.position.set(-0.17, 0.95, 0); g.add(selim);
    // ciclista: quadril no selim, tronco para a frente, braços no guidão
    const p = criarPessoa(corRoupa || "#2980b9");
    p.grupo.position.set(-0.17, 0.95 - 0.88, 0);
    p.grupo.children.forEach((o) => { if (o.isMesh && o.position.y > 1.1) { o.position.x += (o.position.y - 0.88) * 0.45; o.rotation.z = -0.45; } });
    p.bracos.forEach((b) => { b.position.x += 0.28; b.rotation.z = 1.05; });
    g.add(p.grupo);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return { grupo: g, pernas: p.pernas, pessoa: p };
  }

  global.Modelos = {
    T, AROS_20, texturaCanvas, ruido, fundir, colorir, uvMundo, caixaGeo, barraGeo, tex, texFachada, texTexto, mat, matPintura, definirReflexo, luzReflexo,
    PERFIS, PERFIS_EXTRA, PERFIS_MOTO, geometriasCarro, criarVeiculo, criarMoto, criarPessoa, criarBicicleta, barra3,
  };
})(window);
