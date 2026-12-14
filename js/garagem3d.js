// =====================================================================
//  GARAGEM 3D — oficina/showroom navegável a pé (WASD + mouse), prévia
//  360° por fora e por dentro, cor personalizável, abertura de porta e
//  saída direta para a estrada com o veículo escolhido.
// =====================================================================
(function (global) {
  "use strict";
  const T = THREE, PI = Math.PI;
  const MD = Modelos;

  function criarColisorGaragem(caixas) {
    return {
      vizinhos: () => caixas,
    };
  }

  function criar(renderer, container, qualidade) {
    const scene = new T.Scene();
    scene.background = new T.Color(0x131720);
    scene.fog = new T.Fog(0x131720, 16, 36);

    const { caixaGeo, mat, tex } = MD;
    const matsLocais = [], geosLocais = [];
    const regMat = (m) => { matsLocais.push(m); return m; };
    const regGeo = (g) => { geosLocais.push(g); return g; };
    const box = (w, h, d, m, x, y, z, rx, ry, rz) => {
      const me = new T.Mesh(regGeo(new T.BoxGeometry(w, h, d)), m);
      me.position.set(x, y, z);
      if (rx) me.rotation.x = rx;
      if (ry) me.rotation.y = ry;
      if (rz) me.rotation.z = rz;
      me.receiveShadow = true;
      me.castShadow = true;
      scene.add(me);
      return me;
    };

    // ---------- iluminação de showroom ----------
    scene.add(new T.HemisphereLight(0xdce8ff, 0x2b303a, 1.35));
    const dir = new T.DirectionalLight(0xfff4e2, 1.8);
    dir.position.set(4, 7.5, 5);
    dir.castShadow = qualidade !== "baixo";
    dir.shadow.mapSize.set(1024, 1024);
    scene.add(dir);
    const spot1 = new T.PointLight(0xfff2dc, 28, 18, 1.6);
    spot1.position.set(1.5, 4.1, 2.2);
    scene.add(spot1);
    const spot2 = new T.PointLight(0xd9e8ff, 22, 18, 1.6);
    spot2.position.set(-2.2, 3.8, -2.2);
    scene.add(spot2);

    // ---------- estrutura da garagem (18 m x 14 m, altura 4,8 m) ----------
    const W = 44, D = 44, H = 11;
    const mChao = regMat(new T.MeshStandardMaterial({ color: 0x222730, roughness: 0.35, metalness: 0.15 }));
    const mParede = regMat(new T.MeshStandardMaterial({ color: 0x2c3340, roughness: 0.85 }));
    const mFaixa = regMat(new T.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.5 }));
    const mTeto = regMat(new T.MeshStandardMaterial({ color: 0x181c24, roughness: 0.9 }));
    const mVermelho = regMat(new T.MeshStandardMaterial({ color: 0xb82828, roughness: 0.45, metalness: 0.25 }));
    const mAzul = regMat(new T.MeshStandardMaterial({ color: 0x1e4d8c, roughness: 0.45, metalness: 0.25 }));

    const chao = new T.Mesh(regGeo(new T.PlaneGeometry(W, D)), mChao);
    chao.rotation.x = -PI / 2; chao.receiveShadow = true; scene.add(chao);
    const teto = new T.Mesh(regGeo(new T.PlaneGeometry(W, D)), mTeto);
    teto.rotation.x = PI / 2; teto.position.y = H; scene.add(teto);

    // plataforma giratória / box central iluminado
    const basePad = new T.Mesh(regGeo(new T.CylinderGeometry(3.35, 3.45, 0.04, 48)), regMat(new T.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.28, metalness: 0.25 })));
    basePad.position.set(0, 0.02, 0); basePad.receiveShadow = true; scene.add(basePad);
    const anel = new T.Mesh(regGeo(new T.RingGeometry(3.36, 3.48, 48)), mFaixa);
    anel.rotation.x = -PI / 2; anel.position.y = 0.042; scene.add(anel);

    // paredes (com faixa amarela no rodapé)
    box(W, H, 0.25, mParede, 0, H / 2, -D / 2);
    box(W, H, 0.25, mParede, 0, H / 2, D / 2);
    box(0.25, H, D, mParede, -W / 2, H / 2, 0);
    box(0.25, H, D, mParede, W / 2, H / 2, 0);
    box(W - 0.3, 0.18, 0.04, mFaixa, 0, 0.9, -D / 2 + 0.14);
    box(W - 0.3, 0.18, 0.04, mFaixa, 0, 0.9, D / 2 - 0.14);
    box(0.04, 0.18, D - 0.3, mFaixa, -W / 2 + 0.14, 0.9, 0);

    // luminárias no teto
    for (const lx of [-4.5, 0, 4.5]) {
      for (const lz of [-3.2, 3.2]) {
        box(2.4, 0.08, 0.35, mat("lampada"), lx, H - 0.06, lz);
      }
    }

    // portão de saída (+x) + placa SAÍDA
    box(0.12, 5, 5.4, mat("metalEscuro"), W / 2 - 0.16, 2.5, 0);
    for (let y = 0.4; y < 5; y += 0.45) box(0.15, 0.05, 5.3, mat("metal"), W / 2 - 0.17, y, 0);
    const placaSaida = new T.Mesh(regGeo(new T.PlaneGeometry(1.8, 0.5)), regMat(new T.MeshBasicMaterial({ map: tex("saida") })));
    placaSaida.rotation.y = -PI / 2;
    placaSaida.position.set(W / 2 - 0.16, 5.4, 0);
    scene.add(placaSaida);

    // colunas do elevador hidráulico (laterais do box)
    for (const z of [-2.85, 2.85]) {
      box(0.32, 5.2, 0.32, mAzul, 0.25, 2.6, z);
      box(0.65, 0.08, 0.65, mat("metalEscuro"), 0.25, 0.04, z);
    }
    box(0.24, 0.24, 5.7, mAzul, 0.25, 5.2, 0);

    // bancada, armários e pneus ao longo das paredes
    box(4.8, 0.95, 0.85, mVermelho, -2.5, 0.475, -D / 2 + 0.6);     // armário / bancada traseira
    box(4.9, 0.06, 0.90, mat("madeira"), -2.5, 0.97, -D / 2 + 0.6);
    box(1.5, 1.9, 0.85, mVermelho, 2.2, 0.95, -D / 2 + 0.6);        // armário alto ferramentas
    box(2.8, 0.95, 0.85, mat("metalEscuro"), 5.0, 0.475, -D / 2 + 0.6);
    // pilha de pneus no canto
    const geoPneu = regGeo(new T.TorusGeometry(0.34, 0.13, 10, 20));
    geoPneu.rotateX(PI / 2);
    for (const [px, pz, qtd] of [[-7.4, -5.8, 4], [-7.4, -4.9, 3], [-7.4, 5.6, 3]]) {
      for (let i = 0; i < qtd; i++) {
        const p = new T.Mesh(geoPneu, mat("pneu"));
        p.position.set(px, 0.14 + i * 0.25, pz);
        p.castShadow = true;
        scene.add(p);
      }
    }

    // caixas de colisão para o personagem a pé (paredes + móveis + pilares + carro dinâmico)
    const caixasFixas = [
      { x: 0, z: -D / 2 - 0.5, ang: 0, comp: W + 2, larg: 1.2 },
      { x: 0, z: D / 2 + 0.5, ang: 0, comp: W + 2, larg: 1.2 },
      { x: -W / 2 - 0.5, z: 0, ang: 0, comp: 1.2, larg: D + 2 },
      { x: W / 2 + 0.5, z: 0, ang: 0, comp: 1.2, larg: D + 2 },
      { x: -2.5, z: -D / 2 + 0.6, ang: 0, comp: 4.9, larg: 0.95 },
      { x: 2.2, z: -D / 2 + 0.6, ang: 0, comp: 1.5, larg: 0.95 },
      { x: 5.0, z: -D / 2 + 0.6, ang: 0, comp: 2.8, larg: 0.95 },
      { x: 0.25, z: -2.85, ang: 0, comp: 0.68, larg: 0.68 },
      { x: 0.25, z: 2.85, ang: 0, comp: 0.68, larg: 0.68 },
      { x: -7.4, z: -5.35, ang: 0, comp: 1.0, larg: 1.8 },
      { x: -7.4, z: 5.6, ang: 0, comp: 1.0, larg: 1.0 },
    ];
    const colisor = criarColisorGaragem(caixasFixas);

    // ---------- estado do veículo exibido ----------
    let veiculo = null, cockpit = null, modeloAtual = null, corAtual = "#c0392b", carroBox = null;
    let portaAlvo = 0, portaAng = 0;

    function limparVeiculo() {
      if (!veiculo) return;
      scene.remove(veiculo.grupo);
      if (cockpit) cockpit.descartar();
      Object.values(veiculo.mats).forEach((m) => m.dispose());
      if (veiculo.pinturaMat) veiculo.pinturaMat.dispose();
      veiculo = null; cockpit = null;
    }

    function selecionar(id, cor) {
      const S = Fisica.CARROS[id];
      if (!S) return false;
      limparVeiculo();
      orbita.dist=S.capacidade?Math.max(7,S.comp*1.1):5.2;
      modeloAtual = id;
      corAtual = cor || S.corPadrao || "#c0392b";
      veiculo = MD.criarVeiculo(S.modelo || id, corAtual, { jogador: true, proprios: true, pinturaPropria: true });
      veiculo.grupo.position.set(0, 0.04, 0);
      scene.add(veiculo.grupo);
      cockpit = veiculo.moto ? Cockpit.criarMoto(veiculo, qualidade) : Cockpit.criar(veiculo, qualidade);
      if (veiculo.interior) veiculo.interior.visible = false;
      if (cockpit.definirMotorista) cockpit.definirMotorista(false);
      if (veiculo.piloto) veiculo.piloto.visible = false;
      cockpit.grupo.visible = true;
      // desenha o painel parado e o GPS desligado/standby
      const ficticio = Fisica.criarCarro({ modelo: id, freioMao: true });
      cockpit.atualizar(ficticio, { dt: 0.016, hora: "12:00", pisca: false, freio: 0, limpador: 0 });
      carroBox = { modeloId:id, dobra:0, x: 0, z: 0, ang: 0, comp: S.comp, larg: S.larg, v: 0 };
      portaAlvo = 0; portaAng = 0;
      return true;
    }

    function definirCor(hex) {
      if (!hex || !veiculo) return;
      corAtual = hex;
      if (veiculo.pinturaMat) veiculo.pinturaMat.color.set(hex);
      if (cockpit && cockpit.definirCor) cockpit.definirCor(hex);
    }

    function alternarPorta(abrir) {
      if (!veiculo || !veiculo.porta) return false;
      const prox = abrir !== undefined ? !!abrir : portaAlvo < 0.5;
      portaAlvo = prox ? 1.15 : 0;
      return prox;
    }

    // ---------- personagem a pé + 3 modos de câmera ----------
    let pessoa = null, corPessoa = null;
    const pe = { x: -3.2, z: -2.6, ang: 0.65, camAng: 0.65, v: 0, vx: 0, vz: 0, y: 0, vy: 0, andou: 0, caidoAte: -1, caido: false, cam: 2 };
    let modo = "pe";        // "pe" | "fora" | "dentro"
    const orbita = { yaw: 0.72, pitch: 0.25, dist: 5.2 };
    const dentro = { yaw: 0, pitch: -0.05 };
    const peOlhar = { pitch: -0.06 };
    let tAutoGiro = 0;

    const cam = new T.PerspectiveCamera(68, container.clientWidth / container.clientHeight, 0.05, 80);
    cam.rotation.order = "YXZ";

    function resetarPosicaoPe() {
      Object.assign(pe, { x: -3.2, z: -2.6, ang: 0.65, camAng: 0.65, v: 0, vx: 0, vz: 0, y: 0, vy: 0, caido: false, caidoAte: -1 });
      peOlhar.pitch = -0.06;
    }

    function definirModo(m) {
      if (!["pe", "fora", "dentro"].includes(m)) return;
      modo = m;
      if (m === "dentro") { dentro.yaw = 0; dentro.pitch = cockpit?.inclinacaoOlhar || -0.21; }
      tAutoGiro = 0;
    }

    function girarMouse(dx, dy, sens) {
      const s = 0.0024 * (sens || 1);
      tAutoGiro = 2.5;
      if (modo === "pe") {
        pe.camAng = Fisica.normalizarAng(pe.camAng + dx * s);
        peOlhar.pitch = Math.max(-1.0, Math.min(1.0, peOlhar.pitch - dy * s));
      } else if (modo === "fora") {
        orbita.yaw = Fisica.normalizarAng(orbita.yaw + dx * s);
        orbita.pitch = Math.max(0.04, Math.min(1.15, orbita.pitch + dy * s));
      } else {
        dentro.yaw = Fisica.normalizarAng(dentro.yaw - dx * s);
        dentro.pitch = Math.max(-0.85, Math.min(0.85, dentro.pitch - dy * s));
      }
    }

    function zoom(delta) {
      if (modo === "fora") orbita.dist = Math.max(2.6, Math.min(21, orbita.dist * (delta > 0 ? 1.1 : 0.9)));
    }

    let relogioG = 0;
    function atualizar(dt, entPe, corJogador, onPasso) {
      relogioG += dt;
      // porta do carro animada
      if (veiculo && veiculo.porta) {
        const k = Math.min(1, dt * 8);
        portaAng += (portaAlvo - portaAng) * k;
        const aberta = portaAng > 0.02;
        veiculo.porta.pivo.visible = aberta;
        veiculo.porta.vao.visible = aberta;
        veiculo.porta.pivo.rotation.y = portaAng;
      }

      // garante boneco do jogador
      if (!pessoa || corPessoa !== corJogador) {
        if (pessoa) scene.remove(pessoa.grupo);
        pessoa = MD.criarPessoa(corJogador || "#c0392b", { detalhe: true });
        corPessoa = corJogador;
        scene.add(pessoa.grupo);
      }

      if (modo === "pe") {
        const pisou = pe.y === 0;
        Ape.atualizar(pe, entPe || {}, dt, colisor, carroBox ? [carroBox] : [], relogioG);
        if (pe.cam === 0 && pe.v < 0.1) pe.ang = pe.camAng;
        if (onPasso && pe.y === 0) {
          const passo = Math.floor(pe.andou / (pe.v > 3 ? 1.25 : 0.75));
          if (passo !== pe.ultimoPasso) { if (pe.ultimoPasso !== undefined) onPasso(pe.v > 3); pe.ultimoPasso = passo; }
          if (!pisou) onPasso(true);
        }
        // anima boneco
        const g = pessoa.grupo, P = pessoa;
        g.visible = pe.cam !== 0;
        g.position.set(pe.x, pe.y || 0, pe.z);
        g.rotation.set(0, -pe.ang, 0);
        const v = pe.v || 0, correndo = v > 3, noAr = (pe.y || 0) > 0.02;
        const fase = pe.andou * (correndo ? 2.3 : 3.4), amp = Math.min(correndo ? 0.95 : 0.55, 0.2 + v * 0.16);
        const anda = v > 0.15 ? 1 : 0, sF = Math.sin(fase), cF = Math.cos(fase);
        const k = Math.min(1, dt * 14), suave = (o, alvo) => (o.rotation.z += (alvo - o.rotation.z) * k);
        for (const i of [0, 1]) {
          const sg = i ? -1 : 1, sw = sF * sg;
          suave(P.pernas[i], noAr ? (i ? -0.2 : 0.75) : sw * amp * anda);
          suave(P.canelas[i], noAr ? -1.1 : -Math.max(0, -cF * sg) * amp * 1.3 * anda - 0.04);
          suave(P.bracos[i], noAr ? -0.6 : -sw * amp * 0.85 * anda);
          P.bracos[i].rotation.x = noAr ? sg * 0.5 : sg * 0.06;
          suave(P.antebracos[i], (correndo ? 1.35 : 0.25 + 0.2 * anda) + (noAr ? 0.4 : 0));
        }
        P.corpo.rotation.z += ((correndo ? -0.22 : -0.03 * anda) - P.corpo.rotation.z) * k;
        P.corpo.position.y = anda && !noAr ? Math.abs(cF) * 0.04 * Math.min(1, v / 2) : Math.sin(relogioG * 1.7) * 0.006;
        const rel = Math.max(-1.2, Math.min(1.2, Fisica.normalizarAng(pe.camAng - pe.ang)));
        P.cabeca.rotation.y = pe.cam === 1 ? 0 : -rel;
        P.cabeca.rotation.z = Math.max(-0.5, Math.min(0.5, peOlhar.pitch));

        const fx = Math.cos(pe.camAng), fz = Math.sin(pe.camAng), y0 = pe.y || 0;
        cam.fov = 70; cam.updateProjectionMatrix();
        if (pe.cam === 0) {
          cam.position.set(pe.x + Math.cos(pe.ang) * 0.12, 1.68 + y0 + P.corpo.position.y, pe.z + Math.sin(pe.ang) * 0.12);
          cam.lookAt(cam.position.x + fx * Math.cos(peOlhar.pitch), cam.position.y + Math.sin(peOlhar.pitch), cam.position.z + fz * Math.cos(peOlhar.pitch));
        } else if (pe.cam === 1) {
          cam.position.set(pe.x + fx * 3.0, 1.65 - peOlhar.pitch * 1.8 + y0 * 0.5, pe.z + fz * 3.0);
          cam.lookAt(pe.x, 1.25 + y0, pe.z);
        } else {
          const dist = 3.2, alt = Math.max(0.55, 2.05 - peOlhar.pitch * 2.4);
          cam.position.set(Math.max(-W / 2 + 0.4, Math.min(W / 2 - 0.4, pe.x - fx * dist)), alt + y0 * 0.6, Math.max(-D / 2 + 0.4, Math.min(D / 2 - 0.4, pe.z - fz * dist)));
          cam.lookAt(pe.x + fx * 1.3, 1.3 + y0 * 0.6, pe.z + fz * 1.3);
        }
      } else if (modo === "fora") {
        pessoa.grupo.visible = false;
        tAutoGiro = Math.max(0, tAutoGiro - dt);
        if (tAutoGiro === 0) orbita.yaw = Fisica.normalizarAng(orbita.yaw + dt * 0.25);
        cam.fov = 52; cam.updateProjectionMatrix();
        cam.position.set(
          Math.cos(orbita.yaw) * Math.cos(orbita.pitch) * orbita.dist,
          0.75 + Math.sin(orbita.pitch) * orbita.dist,
          Math.sin(orbita.yaw) * Math.cos(orbita.pitch) * orbita.dist
        );
        cam.lookAt(0, veiculo.perfil.carga?1.85:0.72, 0);
      } else {
        pessoa.grupo.visible = false;
        const o = cockpit ? cockpit.olho : new T.Vector3(-0.24, 1.22, -0.37);
        cam.fov = 76; cam.updateProjectionMatrix();
        cam.position.set(o.x, o.y + 0.04, o.z);
        cam.rotation.set(dentro.pitch, -PI / 2 + dentro.yaw, 0);
      }

      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    }

    function redimensionar(w, h) {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }

    function descartar() {
      limparVeiculo();
      if (pessoa) { scene.remove(pessoa.grupo); pessoa = null; }
      geosLocais.forEach((g) => g.dispose());
      matsLocais.forEach((m) => m.dispose());
    }

    return {
      selecionar, definirCor, alternarPorta, definirModo, girarMouse, zoom, atualizar, redimensionar, descartar, resetarPosicaoPe,
      pertoDoCarro: () => !!(carroBox && Ape.pertoDoVeiculo(pe, carroBox)),
      trocarCamPe: () => (pe.cam = pe.cam === 2 ? 0 : pe.cam === 0 ? 1 : 2),
      get modo() { return modo; },
      get pe() { return pe; },
      get modelo() { return modeloAtual; },
      get cor() { return corAtual; },
      get portaAberta() { return portaAlvo > 0.5; },
      get temPorta() { return !!(veiculo && veiculo.porta); },
    };
  }

  global.Garagem3D = { criar };
})(window);
