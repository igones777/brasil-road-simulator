// =====================================================================
//  COCKPIT — interior do carro do jogador: painel com velocímetro,
//  conta-giros, combustível, temperatura, hodômetro, luzes-espia;
//  volante que gira de verdade, alavanca de câmbio no "H", freio de mão,
//  três pedais, alavanca de seta, limpadores, retrovisores (câmeras de
//  verdade) e a tela central (GPS ou câmera de ré).
// =====================================================================
(function (global) {
  "use strict";
  const M = Modelos, T = M.T, PI = Math.PI;
  const { caixaGeo, fundir, mat } = M;

  // posição da manopla do câmbio (frente/trás, esquerda/direita) para cada marcha — padrão "H" de 5 marchas
  const H = { N: [0, 0], 1: [0.06, -0.055], 2: [-0.06, -0.055], 3: [0.06, 0], 4: [-0.06, 0], 5: [0.06, 0.055], R: [-0.06, 0.055] };
  // 6 marchas: a ré vai para a esquerda, lá na frente
  const H6 = Object.assign({}, H, { 6: [-0.06, 0.055], R: [0.06, -0.11] });

  // escala dos relógios conforme o veículo: rpm (x1000) e km/h
  function escalas(S) {
    const rpmMax = Math.ceil(S.corte / 1000) + 1;
    const vTopo = S.relacoes[S.marchas].vmax * 3.6;
    const kmhMax = vTopo > 260 ? 360 : vTopo > 200 ? 300 : vTopo > 140 ? 220 : 160;
    return { rpmMax, rpmPasso: rpmMax > 10 ? 2 : 1, kmhMax, kmhPasso: kmhMax > 300 ? 40 : 20 };
  }

  function criar(veiculo, qualidade) {
    const p = veiculo.perfil, g = new T.Group();
    veiculo.grupo.add(g);
    const olho = new T.Vector3(-0.24, p.olhoY || p.teto - 0.235, -0.37);
    const resEsp = qualidade === "alto" ? 1 : qualidade === "baixo" ? 0.5 : 0.75;

    // ---------- painel, console, forros, bancos ----------
    g.add(new T.Mesh(fundir([
      caixaGeo(0.5, 0.26, p.W - 0.16, p.xPB - 0.2, p.capo - 0.06, 0),
      caixaGeo(0.24, 0.09, 0.48, p.xPB - 0.3, p.capo + 0.11, -0.37),              // capa do quadro
      caixaGeo(0.4, 0.34, 0.26, p.xPB - 0.5, p.capo - 0.32, 0),                   // console central
      caixaGeo(0.9, 0.18, 0.22, -0.2, p.capo - 0.35, 0),                         // túnel entre os bancos
      caixaGeo(0.06, 0.05, 0.2, p.xPB - 0.33, p.capo + 0.05, 0.42),               // saídas de ar
      caixaGeo(0.06, 0.05, 0.2, p.xPB - 0.33, p.capo + 0.05, -0.75),
    ]), mat("painel")));
    g.add(new T.Mesh(fundir([
      caixaGeo(p.xPB - p.xVT, p.capo - 0.35, 0.05, (p.xPB + p.xVT) / 2, (p.capo + 0.35) / 2 + 0.03, p.W / 2 - 0.13),
      caixaGeo(p.xPB - p.xVT, p.capo - 0.35, 0.05, (p.xPB + p.xVT) / 2, (p.capo + 0.35) / 2 + 0.03, -p.W / 2 + 0.13),
      caixaGeo(p.xTF - p.xTT, 0.02, p.W - 0.3, (p.xTF + p.xTT) / 2, p.teto - 0.04, 0),
      caixaGeo(0.5, 0.04, 0.12, p.xPB - 0.35, p.capo - 0.1, p.W / 2 - 0.2),        // apoio de braço da porta
      caixaGeo(0.5, 0.04, 0.12, p.xPB - 0.35, p.capo - 0.1, -p.W / 2 + 0.2),
    ]), mat("tecido")));
    const x1 = p.xPB - 0.1, y1 = p.capo + 0.05, x2 = p.xVT, y2 = p.yVT + 0.05;
    const acab = [caixaGeo(Math.hypot(x2 - x1, y2 - y1), 0.03, p.W - 0.2, (x1 + x2) / 2, (y1 + y2) / 2, 0, Math.atan2(y2 - y1, x2 - x1))];
    const bancos = [-0.37, 0.37].map((z) => caixaGeo(0.55, 0.12, 0.5, -0.45, p.capo - 0.05, z));
    const encostos = [-0.37, 0.37].map((z) => caixaGeo(0.12, 0.62, 0.5, -0.78, p.capo + 0.22, z, -0.2));
    const cabecas = [-0.37, 0.37].map((z) => caixaGeo(0.1, 0.16, 0.26, -0.86, p.capo + 0.4, z, -0.2));
    const traseiro = p.doisLugares ? [caixaGeo(0.1, p.teto - p.capo - 0.1, p.W - 0.3, p.xTT + 0.05, (p.teto + p.capo) / 2 - 0.05, 0)]   // parede do motor
      : [caixaGeo(0.5, 0.12, p.W - 0.35, -1.25, p.capo - 0.08, 0), caixaGeo(0.12, 0.55, p.W - 0.35, -1.52, p.capo + 0.18, 0, -0.15)];
    g.add(new T.Mesh(fundir(acab.concat(bancos, encostos, cabecas, traseiro)), mat("couro")));
    g.add(new T.Mesh(caixaGeo(1.6, 0.02, p.W - 0.3, -0.3, 0.33, 0), mat("borracha")));   // carpete
    // colunas do para-brisa por dentro (plástico), mais finas que a lataria vista de fora
    const zc = (p.W - 0.2) / 2 - 0.04;
    g.add(new T.Mesh(fundir([M.barraGeo(p.xPB - 0.03, p.capo + 0.02, p.xTF - 0.02, p.teto - 0.03, zc, 0.06), M.barraGeo(p.xPB - 0.03, p.capo + 0.02, p.xTF - 0.02, p.teto - 0.03, -zc, 0.06)]), mat("painelInterno")));

    // ---------- quadro de instrumentos ----------
    const cvQuadro = document.createElement("canvas");
    cvQuadro.width = 640; cvQuadro.height = 240;
    const texQuadro = new T.CanvasTexture(cvQuadro);
    texQuadro.colorSpace = T.SRGBColorSpace;
    const quadro = new T.Mesh(new T.PlaneGeometry(0.44, 0.165), new T.MeshBasicMaterial({ map: texQuadro, toneMapped: false }));
    quadro.position.set(p.xPB - 0.46, p.capo + 0.075, -0.37);
    quadro.lookAt(olho);
    g.add(quadro);

    // ---------- volante ----------
    const montagem = new T.Group();
    montagem.position.set(p.xPB - 0.64, p.capo - 0.05, -0.37);
    montagem.rotation.z = -0.42;
    const eixo = new T.Group(); eixo.rotation.y = PI / 2; montagem.add(eixo);
    const giro = new T.Group(); eixo.add(giro);
    giro.add(new T.Mesh(new T.TorusGeometry(0.185, 0.024, 10, 40), mat("volante")));
    giro.add(new T.Mesh(fundir([caixaGeo(0.17, 0.04, 0.02, 0.09, -0.01, 0), caixaGeo(0.17, 0.04, 0.02, -0.09, -0.01, 0), caixaGeo(0.04, 0.17, 0.02, 0, -0.09, 0)]), mat("volante")));
    const cubo = new T.Mesh(new T.CylinderGeometry(0.06, 0.065, 0.05, 20), mat("metalEscuro"));
    cubo.rotation.x = PI / 2; giro.add(cubo);
    const marca = new T.Mesh(new T.BoxGeometry(0.03, 0.025, 0.03), new T.MeshBasicMaterial({ color: 0xffc400 }));
    marca.position.set(0, 0.185, 0.015); giro.add(marca);
    const coluna = new T.Mesh(new T.CylinderGeometry(0.035, 0.05, 0.32, 10), mat("volante"));
    coluna.rotation.z = PI / 2; coluna.position.set(0.16, 0, 0); montagem.add(coluna);
    // alavanca da seta (à esquerda da coluna): sobe = direita, desce = esquerda
    const alavancaSeta = new T.Group(); alavancaSeta.position.set(0.1, 0, -0.05); montagem.add(alavancaSeta);
    const haste = new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.16), mat("volante")); haste.position.z = -0.08; alavancaSeta.add(haste);
    // alavanca do limpador (à direita)
    const alavancaLimp = new T.Group(); alavancaLimp.position.set(0.1, 0, 0.05); montagem.add(alavancaLimp);
    const haste2 = new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.16), mat("volante")); haste2.position.z = 0.08; alavancaLimp.add(haste2);
    g.add(montagem);

    // ---------- câmbio e freio de mão ----------
    const base = new T.Group(); base.position.set(p.xPB - 0.78, p.capo - 0.22, 0); g.add(base);
    const coifa = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 0.08, 12), mat("borracha")); base.add(coifa);
    const alavanca = new T.Group(); base.add(alavanca);
    const vara = new T.Mesh(new T.CylinderGeometry(0.012, 0.015, 0.22, 8), mat("cromado")); vara.position.y = 0.11; alavanca.add(vara);
    const bola = new T.Mesh(new T.SphereGeometry(0.035, 14, 10), mat("couro")); bola.position.y = 0.23; alavanca.add(bola);
    const freioMao = new T.Group(); freioMao.position.set(-0.25, p.capo - 0.24, 0); g.add(freioMao);
    const fm = new T.Mesh(new T.BoxGeometry(0.28, 0.035, 0.05), mat("couro")); fm.position.x = 0.14; freioMao.add(fm);
    const botao = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.03, 8), mat("cromado")); botao.rotation.z = PI / 2; botao.position.x = 0.29; freioMao.add(botao);

    // ---------- pedais (embreagem, freio, acelerador) ----------
    const pedais = [-0.55, -0.4, -0.25].map((z, i) => {
      const piv = new T.Group(); piv.position.set(p.xPB - 0.55, p.capo - 0.12, z);
      const braco = new T.Mesh(new T.BoxGeometry(0.03, 0.3, 0.03), mat("metalEscuro")); braco.position.y = -0.15; piv.add(braco);
      const sapata = new T.Mesh(new T.BoxGeometry(0.03, i === 2 ? 0.16 : 0.08, i === 2 ? 0.06 : 0.09), mat("borracha"));
      sapata.position.set(-0.02, -0.32, 0); piv.add(sapata);
      g.add(piv);
      return piv;
    });

    // ---------- limpadores (por fora do para-brisa) ----------
    const nrm = new T.Vector2(p.capo - p.teto, p.xTF - p.xPB).normalize();   // normal do vidro (x, y)
    const limpadores = [-0.62, 0.02].map((z) => {
      const piv = new T.Group();
      piv.position.set(p.xPB - 0.06, p.capo + 0.06, z);
      piv.rotation.z = -Math.atan2(-nrm.x, -nrm.y);
      const braco = new T.Group(); piv.add(braco);
      const lamina = new T.Mesh(new T.BoxGeometry(0.02, 0.025, 0.52), mat("borracha")); lamina.position.set(0, 0.015, 0.27); braco.add(lamina);
      veiculo.grupo.add(piv);
      return braco;
    });

    // ---------- retrovisores: cada um tem uma câmera ----------
    const espelhos = [];
    function espelho(largura, altura, pos, camPos, camYaw, fov, resX, resY) {
      const rt = new T.WebGLRenderTarget(Math.round(resX * resEsp), Math.round(resY * resEsp));
      rt.texture.repeat.set(-1, 1); rt.texture.offset.set(1, 0);
      const malha = new T.Mesh(new T.PlaneGeometry(largura, altura), new T.MeshBasicMaterial({ map: rt.texture }));
      malha.position.copy(pos); malha.lookAt(olho); g.add(malha);
      const moldura = new T.Mesh(new T.PlaneGeometry(largura + 0.03, altura + 0.03), mat("escuro"));
      moldura.position.copy(pos); moldura.lookAt(olho); moldura.translateZ(-0.005); g.add(moldura);
      const cam = new T.PerspectiveCamera(fov, resX / resY, 0.1, 400);
      cam.rotation.order = "YXZ"; cam.position.copy(camPos); cam.rotation.y = camYaw;
      veiculo.grupo.add(cam);
      espelhos.push({ rt, malha, cam });
    }
    espelho(0.28, 0.08, new T.Vector3(p.xTF - 0.08, p.teto - 0.1, 0), new T.Vector3(-0.8, p.teto - 0.18, 0), PI / 2, 28, 512, 146);
    espelho(0.2, 0.13, new T.Vector3(p.xPB - 0.12, p.capo + 0.09, -p.W / 2 - 0.08), new T.Vector3(p.xPB - 0.2, p.capo + 0.09, -p.W / 2 - 0.12), PI / 2 - 0.16, 36, 256, 166);
    espelho(0.2, 0.13, new T.Vector3(p.xPB - 0.12, p.capo + 0.09, p.W / 2 + 0.08), new T.Vector3(p.xPB - 0.2, p.capo + 0.09, p.W / 2 + 0.12), PI / 2 + 0.16, 36, 256, 166);

    // ---------- tela central: GPS (ou câmera de ré quando engata R) ----------
    const cvGps = document.createElement("canvas");
    cvGps.width = 400; cvGps.height = 250;
    const texGps = new T.CanvasTexture(cvGps);
    texGps.colorSpace = T.SRGBColorSpace;
    const rtRe = new T.WebGLRenderTarget(320, 200);
    const camRe = new T.PerspectiveCamera(75, 320 / 200, 0.1, 80);
    camRe.rotation.order = "YXZ"; camRe.position.set(-p.L / 2 - 0.05, p.mala - 0.1, 0); camRe.rotation.y = PI / 2; camRe.rotation.x = -0.45;
    veiculo.grupo.add(camRe);
    const matTela = new T.MeshBasicMaterial({ map: texGps, toneMapped: false });
    const tela = new T.Mesh(new T.PlaneGeometry(0.2, 0.125), matTela);
    tela.position.set(p.xPB - 0.36, p.capo - 0.04, 0.0);
    tela.lookAt(olho);
    g.add(tela);

    let tLimp = 0, chave = "";

    // Desenha o quadro de instrumentos
    function desenharQuadro(c, est) {
      const S = Fisica.ficha(c);
      const kmh = Math.abs(c.v) * 3.6, pisca = est.pisca;
      const k = [Math.round(kmh), c.marcha, c.automatico, Math.round(c.rpm / 50), Math.round(c.combustivel), Math.round(c.temperatura), Math.floor(c.odometro / 100),
        c.freioMao, c.motorLigado, c.luzes.farol, c.luzes.alto, pisca, c.luzes.seta, c.luzes.alerta, Math.round(c.danoMotor / 10), est.hora, c.embreagem, est.limite].join("|");
      if (k === chave) return;
      chave = k;
      const gx = cvQuadro.getContext("2d"), W = 640, Hh = 240;
      gx.fillStyle = "#05070b"; gx.fillRect(0, 0, W, Hh);
      gx.textAlign = "center"; gx.textBaseline = "middle";
      function relogio(cx, cy, r, max, passo, valor, rotulo, vermelho, fmt) {
        const ini = PI * 0.75, fim = PI * 2.25;
        gx.lineWidth = 3; gx.strokeStyle = "#2a3340"; gx.beginPath(); gx.arc(cx, cy, r, ini, fim); gx.stroke();
        if (vermelho) { gx.lineWidth = 6; gx.strokeStyle = "#c01818"; gx.beginPath(); gx.arc(cx, cy, r - 3, ini + (fim - ini) * (vermelho / max), fim); gx.stroke(); }
        gx.font = "bold 15px Arial";
        for (let v = 0; v <= max; v += passo) {
          const a = ini + (fim - ini) * (v / max);
          gx.strokeStyle = "#e9eef5"; gx.lineWidth = 2;
          gx.beginPath(); gx.moveTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); gx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13)); gx.stroke();
          gx.fillStyle = vermelho && v >= vermelho ? "#ff5050" : "#cfd8e3";
          gx.fillText(fmt ? fmt(v) : v, cx + Math.cos(a) * (r - 27), cy + Math.sin(a) * (r - 27));
        }
        const av = ini + (fim - ini) * Math.min(1.04, valor / max);
        gx.strokeStyle = "#ff5a1f"; gx.lineWidth = 4;
        gx.beginPath(); gx.moveTo(cx - Math.cos(av) * 10, cy - Math.sin(av) * 10); gx.lineTo(cx + Math.cos(av) * (r - 8), cy + Math.sin(av) * (r - 8)); gx.stroke();
        gx.fillStyle = "#222"; gx.beginPath(); gx.arc(cx, cy, 8, 0, 7); gx.fill();
        gx.fillStyle = "#8fa0b5"; gx.font = "12px Arial"; gx.fillText(rotulo, cx, cy + r * 0.45);
      }
      const E = escalas(S);
      relogio(120, 120, 100, E.rpmMax, E.rpmPasso, c.rpm / 1000, "RPM x1000", S.rpmMax / 1000);
      relogio(520, 120, 100, E.kmhMax, E.kmhPasso, kmh, "km/h", 0);
      // centro: marcha, hodômetro, relógio, limite
      gx.fillStyle = c.marcha === "R" ? "#ff5a5a" : c.marcha === "N" ? "#29d3ff" : "#7dff9a";
      gx.font = "bold 58px Arial";
      gx.fillText(c.automatico && c.marcha !== "N" && c.marcha !== "R" ? "D" + c.marcha : c.marcha, 320, 92);
      gx.fillStyle = "#cfd8e3"; gx.font = "bold 22px Arial"; gx.fillText(Math.round(kmh) + " km/h", 320, 140);
      gx.font = "15px monospace"; gx.fillStyle = "#9fb0c4";
      gx.fillText(String(Math.floor(c.odometro / 100) / 10).padStart(7, " ") + " km", 320, 168);
      gx.fillText("parcial " + (Math.floor(c.parcial / 100) / 10).toFixed(1), 320, 186);
      gx.fillText(est.hora || "", 320, 26);
      if (est.limite) { gx.strokeStyle = "#d01818"; gx.lineWidth = 4; gx.fillStyle = "#fff"; gx.beginPath(); gx.arc(320, 213, 17, 0, 7); gx.fill(); gx.stroke(); gx.fillStyle = "#111"; gx.font = "bold 15px Arial"; gx.fillText(est.limite, 320, 214); }
      // combustível e temperatura (barras pequenas)
      const barra = (x, nivel, cor, rot) => {
        gx.fillStyle = "#141b26"; gx.fillRect(x - 6, 150, 12, 70);
        gx.fillStyle = cor; gx.fillRect(x - 6, 150 + 70 * (1 - nivel), 12, 70 * nivel);
        gx.fillStyle = "#8fa0b5"; gx.font = "bold 12px Arial"; gx.fillText(rot, x, 230);
      };
      const comb = c.combustivel / S.tanque, temp = Math.max(0, Math.min(1, (c.temperatura - 40) / 90));
      barra(230, comb, comb < 0.12 ? "#ff2b2b" : "#3fd36b", "⛽");
      barra(410, temp, c.temperatura > 110 ? "#ff2b2b" : "#29a9ff", "°C");
      // luzes-espia
      const luz = (x, y, txt, cor, acesa) => { if (!acesa) return; gx.fillStyle = cor; gx.font = "bold 16px Arial"; gx.fillText(txt, x, y); };
      const esq = (c.luzes.seta < 0 || c.luzes.alerta) && pisca, dir = (c.luzes.seta > 0 || c.luzes.alerta) && pisca;
      luz(250, 30, "◀", "#2ee66b", esq);
      luz(390, 30, "▶", "#2ee66b", dir);
      luz(250, 58, "≡D", "#2ee66b", c.luzes.farol > 0 && !c.luzes.alto);
      luz(250, 58, "≡D", "#3a7bff", c.luzes.alto);
      luz(390, 58, "(P)", "#ff2b2b", c.freioMao);
      luz(232, 118, "🔋", "#ff2b2b", !c.motorLigado);
      luz(408, 118, "⚠", "#ffb02b", c.danoMotor > 30);
      luz(232, 92, "EMB", "#29d3ff", c.embreagem);
      luz(408, 92, "TEMP", "#ff2b2b", c.temperatura > 110);
      texQuadro.needsUpdate = true;
    }

    // Atualiza peças móveis. est = {pisca, hora, limite, dt}
    function atualizar(c, est) {
      const S = Fisica.ficha(c);
      giro.rotation.z = (c.direcao / S.direcaoMax) * Fisica.MOTOR.giroVolanteMax;
      const Hm = S.marchas > 5 ? H6 : H;
      const alvo = Hm[c.automatico && c.marcha !== "N" && c.marcha !== "R" ? "3" : c.marcha] || Hm.N;
      alavanca.rotation.z += (-alvo[0] * 4 - alavanca.rotation.z) * Math.min(1, est.dt * 18);
      alavanca.rotation.x += (alvo[1] * 4 - alavanca.rotation.x) * Math.min(1, est.dt * 18);
      freioMao.rotation.z += ((c.freioMao ? 0.45 : 0.05) - freioMao.rotation.z) * Math.min(1, est.dt * 14);
      const pedal = [c.pedalEmbreagem || 0, c.pedalFreio || 0, c.acelerador || 0];
      pedais.forEach((pv, i) => (pv.rotation.z = pedal[i] * 0.35));
      alavancaSeta.rotation.x = c.luzes.seta * 0.25;
      alavancaLimp.rotation.x = -c.luzes.limpador * 0.15;
      // limpadores: 0 parado, 1 lento, 2 rápido
      const freq = [0, 0.55, 1.1][c.luzes.limpador];
      if (freq || Math.abs(limpadores[0].rotation.y) > 0.01) tLimp += est.dt * (freq || 1.1);
      const ang = -1.55 * (0.5 - 0.5 * Math.cos(tLimp * 2 * PI));
      if (!freq && Math.abs(ang) < 0.03) tLimp = 0;
      limpadores.forEach((b) => (b.rotation.y = !freq && Math.abs(ang) < 0.03 ? 0 : ang));
      desenharQuadro(c, est);
    }

    function mostrarTela(re) {
      const mapa = re ? rtRe.texture : texGps;
      if (matTela.map !== mapa) { matTela.map = mapa; matTela.needsUpdate = true; }
    }

    function descartar() { espelhos.forEach((e) => e.rt.dispose()); rtRe.dispose(); texQuadro.dispose(); texGps.dispose(); }

    return { grupo: g, olho, espelhos, rtRe, camRe, tela, cvGps, texGps, atualizar, mostrarTela, limpadores, descartar };
  }

  // =====================================================================
  //  MOTO — visão de dentro do capacete: painel digital, tela do GPS ao
  //  lado, dois retrovisores (câmeras de verdade) e as manetes de
  //  embreagem (esquerda) e freio (direita) que se mexem.
  // =====================================================================
  function criarMoto(veiculo, qualidade) {
    const p = veiculo.perfil, g = new T.Group();
    veiculo.grupo.add(g);
    // olho um pouco à frente do centro do capacete (a cabeça some na câmera interna)
    const olho = veiculo.olhoPiloto.clone().add(new T.Vector3(0.07, -0.05, 0));
    const resEsp = qualidade === "alto" ? 1 : qualidade === "baixo" ? 0.5 : 0.75;
    const [xb, yb, zb] = p.gb, esportiva = p.estilo === "esportiva";

    // ---------- painel digital (preso na frente que esterça, como numa moto de verdade) ----------
    const cvQuadro = document.createElement("canvas");
    cvQuadro.width = 512; cvQuadro.height = 256;
    const texQuadro = new T.CanvasTexture(cvQuadro);
    texQuadro.colorSpace = T.SRGBColorSpace;
    const xPainel = esportiva ? xb + 0.2 : p.xh + 0.06, yPainel = esportiva ? yb + 0.19 : p.yh + 0.27;
    const quadro = new T.Mesh(new T.PlaneGeometry(0.2, 0.1), new T.MeshBasicMaterial({ map: texQuadro, toneMapped: false }));
    quadro.position.set(xPainel - p.xh, yPainel, -0.06);
    const moldura = new T.Mesh(new T.BoxGeometry(0.04, 0.12, 0.36), mat("escuro"));
    moldura.position.set(xPainel - p.xh + 0.03, yPainel, 0);
    veiculo.frente.add(quadro, moldura);
    // tela do GPS ao lado do painel
    const cvGps = document.createElement("canvas");
    cvGps.width = 400; cvGps.height = 250;
    const texGps = new T.CanvasTexture(cvGps);
    texGps.colorSpace = T.SRGBColorSpace;
    const matTela = new T.MeshBasicMaterial({ map: texGps, toneMapped: false });
    const tela = new T.Mesh(new T.PlaneGeometry(0.14, 0.0875), matTela);
    tela.position.set(xPainel - p.xh, yPainel, 0.11);
    veiculo.frente.add(tela);
    const vira = (m) => { m.updateMatrixWorld(true); const o = olho.clone(); veiculo.grupo.localToWorld(o); m.lookAt(o); };
    veiculo.grupo.updateMatrixWorld(true);
    vira(quadro); vira(tela);

    // ---------- manetes ----------
    const manete = (lado) => {
      const piv = new T.Group(); piv.position.set(xb - p.xh + 0.03, yb, lado * (zb - 0.14));
      const m = new T.Mesh(new T.BoxGeometry(0.02, 0.015, 0.17), mat("metal")); m.position.set(0.04, 0, lado * 0.08); piv.add(m);
      veiculo.frente.add(piv); return piv;
    };
    const maneteEmb = manete(-1), maneteFreio = manete(1);

    // ---------- retrovisores ----------
    const espelhos = [];
    for (const lado of [-1, 1]) {
      const rt = new T.WebGLRenderTarget(Math.round(200 * resEsp), Math.round(130 * resEsp));
      rt.texture.repeat.set(-1, 1); rt.texture.offset.set(1, 0);
      const malha = new T.Mesh(new T.PlaneGeometry(0.1, 0.065), new T.MeshBasicMaterial({ map: rt.texture }));
      const z = lado * (zb - 0.06) * 1.18;
      malha.position.set(xb - 0.075 - p.xh, yb + 0.25, z);
      veiculo.frente.add(malha); vira(malha);
      const cam = new T.PerspectiveCamera(34, 200 / 130, 0.1, 400);
      cam.rotation.order = "YXZ"; cam.position.set(xb - 0.1, yb + 0.25, z); cam.rotation.y = PI / 2 + lado * 0.12;
      veiculo.grupo.add(cam);
      espelhos.push({ rt, malha, cam });
    }

    // câmera de ré não existe na moto, mas o jogo pede uma (fica parada)
    const rtRe = new T.WebGLRenderTarget(8, 8), camRe = new T.PerspectiveCamera(60, 1, 0.1, 10);

    let chave = "";
    function desenharQuadro(c, est) {
      const S = Fisica.ficha(c), kmh = Math.abs(c.v) * 3.6, pisca = est.pisca;
      const k = [Math.round(kmh), c.marcha, c.automatico, Math.round(c.rpm / 100), Math.round(c.combustivel * 2), Math.round(c.temperatura), Math.floor(c.odometro / 100),
        c.freioMao, c.motorLigado, c.luzes.farol, c.luzes.alto, pisca, c.luzes.seta, c.luzes.alerta, est.hora, est.limite].join("|");
      if (k === chave) return;
      chave = k;
      const gx = cvQuadro.getContext("2d"), W = 512, H2 = 256;
      gx.fillStyle = "#04060a"; gx.fillRect(0, 0, W, H2);
      // barra de giro (em arco achatado), vermelha no fim
      const n = 40, rel = Math.min(1, c.rpm / (S.corte * 1.05));
      for (let i = 0; i < n; i++) {
        const f = i / n, aceso = f < rel, vermelho = f * S.corte * 1.05 > S.rpmMax;
        gx.fillStyle = aceso ? (vermelho ? "#ff3030" : f > 0.7 ? "#ffd02b" : "#36e0ff") : "#17202c";
        const x = 20 + f * 472, h = 18 + f * 34;
        gx.fillRect(x, 70 - h, 9, h);
      }
      gx.textBaseline = "middle"; gx.textAlign = "left";
      gx.fillStyle = "#8fa0b5"; gx.font = "bold 16px Arial"; gx.fillText("x1000 rpm  " + (c.rpm / 1000).toFixed(1), 20, 90);
      gx.textAlign = "right"; gx.fillText(est.hora || "", 492, 90);
      // velocidade grande e marcha
      gx.textAlign = "center"; gx.fillStyle = "#ffffff"; gx.font = "bold 92px Arial"; gx.fillText(Math.round(kmh), 220, 160);
      gx.fillStyle = "#8fa0b5"; gx.font = "bold 18px Arial"; gx.fillText("km/h", 220, 212);
      gx.strokeStyle = "#2a3340"; gx.lineWidth = 3; gx.strokeRect(380, 110, 92, 92);
      gx.fillStyle = c.marcha === "R" ? "#ff5a5a" : c.marcha === "N" ? "#2ee66b" : "#ffffff"; gx.font = "bold 76px Arial";
      gx.fillText(c.automatico && c.marcha !== "N" && c.marcha !== "R" ? "D" : c.marcha, 426, 160);
      // combustível em blocos e temperatura
      const comb = c.combustivel / S.tanque;
      for (let i = 0; i < 6; i++) { gx.fillStyle = comb > i / 6 + 0.01 ? (comb < 0.17 ? "#ff3030" : "#cfd8e3") : "#17202c"; gx.fillRect(20 + i * 16, 212, 12, 22); }
      gx.fillStyle = "#8fa0b5"; gx.font = "bold 15px Arial"; gx.textAlign = "left"; gx.fillText("⛽", 120, 224);
      gx.fillText(Math.round(c.temperatura) + "°C", 20, 196);
      gx.font = "14px monospace"; gx.fillText(String(Math.floor(c.odometro / 100) / 10) + " km", 20, 120);
      // luzes-espia
      const luz = (x, y, txt, cor, acesa) => { if (!acesa) return; gx.fillStyle = cor; gx.font = "bold 22px Arial"; gx.textAlign = "center"; gx.fillText(txt, x, y); };
      luz(300, 110, "◀", "#2ee66b", (c.luzes.seta < 0 || c.luzes.alerta) && pisca);
      luz(345, 110, "▶", "#2ee66b", (c.luzes.seta > 0 || c.luzes.alerta) && pisca);
      luz(300, 205, "≡D", c.luzes.alto ? "#3a7bff" : "#2ee66b", c.luzes.farol > 0);
      luz(345, 205, "(P)", "#ff2b2b", c.freioMao);
      luz(140, 120, "🔋", "#ff2b2b", !c.motorLigado);
      if (est.limite) { gx.strokeStyle = "#d01818"; gx.lineWidth = 4; gx.fillStyle = "#fff"; gx.beginPath(); gx.arc(472, 236, 16, 0, 7); gx.fill(); gx.stroke(); gx.fillStyle = "#111"; gx.font = "bold 14px Arial"; gx.textAlign = "center"; gx.fillText(est.limite, 472, 237); }
      texQuadro.needsUpdate = true;
    }

    function atualizar(c, est) {
      const k = Math.min(1, est.dt * 18);
      maneteEmb.rotation.y += ((c.pedalEmbreagem || 0) * 0.35 - maneteEmb.rotation.y) * k;
      maneteFreio.rotation.y += (-(c.pedalFreio || 0) * 0.35 - maneteFreio.rotation.y) * k;
      desenharQuadro(c, est);
    }
    function mostrarTela() { if (matTela.map !== texGps) { matTela.map = texGps; matTela.needsUpdate = true; } }
    function descartar() { espelhos.forEach((e) => e.rt.dispose()); rtRe.dispose(); texQuadro.dispose(); texGps.dispose(); }

    return { grupo: g, olho, espelhos, rtRe, camRe, tela, cvGps, texGps, atualizar, mostrarTela, limpadores: [], descartar, moto: true, inclinacaoOlhar: esportiva ? -0.47 : -0.34 };
  }

  global.Cockpit = { criar, criarMoto, escalas };
})(window);
