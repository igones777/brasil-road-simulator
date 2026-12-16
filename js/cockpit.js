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

  // ---------- interior de cada carro ----------
  // painel/forro: cor; banco: [cor1, cor2, padrão]; volante: normal | fino | esportivo | onibus;
  // bancos: normal | concha | inteirico; quadro: normal | classico | esportivo | digital;
  // friso: cor da faixa no painel ("pintura" = cor do carro); antigo: acabamentos de época
  const ESTILOS = {
    hatch:    { painel: 0x202a35, forro: 0x303943, banco: ["#303943", "#202832", "liso"], volante: "normal", bancos: "normal", quadro: "digital", friso: 0x42a5d8 },
    quadrado: { painel: 0x2d2f33, forro: 0x50545c, banco: ["#4b5a73", "#36415a", "listras"], volante: "normal", bancos: "normal", quadro: "classico", friso: 0x6c7077, antigo: true },
    besouro:  { painel: "pintura", forro: 0xd9d2c0, banco: ["#8a4b2a", "#6e3b20", "gomos"], volante: "fino", corVolante: 0xe8e0c8, bancos: "normal", quadro: "classico", antigo: true, umRelogio: true },
    classico: { painel: 0x2a1a14, forro: 0x5a1e22, banco: ["#7a1f2a", "#5c1520", "gomos"], volante: "fino", corVolante: 0x1c1410, bancos: "inteirico", quadro: "classico", friso: 0x7a4a24, antigo: true },
    kombi:    { painel: "pintura", forro: 0xcfcab9, banco: ["#585a5e", "#46484c", "gomos"], volante: "onibus", corVolante: 0x202020, bancos: "inteirico", quadro: "classico", antigo: true, umRelogio: true },
    sedan:    { painel: 0x2b2a28, forro: 0xbdb3a0, banco: ["#c9b99a", "#b3a385", "liso"], volante: "normal", bancos: "normal", quadro: "normal", friso: 0x5b3a22 },
    mini:     { painel: "pintura", forro: 0xe4dccb, banco: ["#efe6d2", "#b8322c", "listras"], volante: "normal", corVolante: 0xe8e0c8, bancos: "normal", quadro: "classico", umRelogio: true },
    picape:   { painel: 0x2c2620, forro: 0x6b5a46, banco: ["#7a5230", "#5e3e24", "gomos"], volante: "normal", bancos: "normal", quadro: "normal", friso: 0x8c8f94 },
    hothatch: { painel: 0x232427, forro: 0x2c2d31, banco: ["#c0262c", "#2a2b30", "xadrez"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0xc0262c },
    turbojp:  { painel: 0x1b1c1f, forro: 0x222327, banco: ["#1c1d21", "#2d5bd6", "listras"], volante: "esportivo", bancos: "concha", quadro: "digital", friso: 0x2a2b2f },
    cupe:     { painel: 0x1d1e21, forro: 0x26272b, banco: ["#1f2024", "#b52025", "liso"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0xa9adb3 },
    muscle:   { painel: 0x1a1a1c, forro: 0x232325, banco: ["#151517", "#e8e8e8", "listras"], volante: "fino", corVolante: 0x111111, bancos: "normal", quadro: "esportivo", friso: 0xb8bcc2 },
    super:    { painel: 0x151517, forro: 0x1c1c1f, banco: ["#b0151b", "#111113", "gomos"], volante: "esportivo", corVolante: 0x2a2a2d, bancos: "concha", quadro: "digital", friso: 0x2b2b2e, carbono: true },
    // ---- 20 Clássicos Brasileiros ----
    fusca_1975:            { painel: "pintura", forro: 0xd9d2c0, banco: ["#8a4b2a", "#6e3b20", "gomos"], volante: "fino", corVolante: 0xe8e0c8, bancos: "normal", quadro: "classico", antigo: true, umRelogio: true },
    gol_gti_1993:          { painel: 0x222428, forro: 0x2b2d32, banco: ["#2c3038", "#1d4b8f", "xadrez"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0x2a5ea8, antigo: true },
    parati_gls_1994:       { painel: 0x282a2e, forro: 0x454850, banco: ["#4b4e57", "#353840", "listras"], volante: "normal", bancos: "normal", quadro: "normal", friso: 0x555860, antigo: true },
    saveiro_summer_1997:   { painel: 0x26282c, forro: 0x3b3e44, banco: ["#4a4d54", "#d9a726", "listras"], volante: "esportivo", bancos: "normal", quadro: "normal", friso: 0xd9a726, antigo: true },
    santana_gls_1991:      { painel: 0x2a2926, forro: 0x7a7468, banco: ["#59544c", "#454039", "liso"], volante: "normal", bancos: "normal", quadro: "normal", friso: 0x6b4423, antigo: true },
    brasilia_1978:         { painel: 0x252422, forro: 0xcdc4b0, banco: ["#78543a", "#5c3f2b", "gomos"], volante: "fino", corVolante: 0x1c1c1c, bancos: "normal", quadro: "classico", antigo: true },
    kombi_1975:            { painel: "pintura", forro: 0xcfcab9, banco: ["#585a5e", "#46484c", "gomos"], volante: "onibus", corVolante: 0x202020, bancos: "inteirico", quadro: "classico", antigo: true, umRelogio: true },
    passat_gts_1988:       { painel: 0x222326, forro: 0x303238, banco: ["#2b2d33", "#b52828", "xadrez"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0xb52828, antigo: true },
    opala_diplomata_1992:  { painel: 0x241d19, forro: 0x5a2328, banco: ["#6e212a", "#4e151d", "gomos"], volante: "fino", corVolante: 0x1c1512, bancos: "inteirico", quadro: "classico", friso: 0x7a4a24, antigo: true },
    chevette_sl_1988:      { painel: 0x2b2d30, forro: 0x5c574d, banco: ["#6a6357", "#504a40", "listras"], volante: "fino", corVolante: 0x1c1d20, bancos: "normal", quadro: "classico", friso: 0x70747a, antigo: true },
    monza_classic_1990:    { painel: 0x292b2f, forro: 0x4f5560, banco: ["#3c4a5e", "#2b3646", "liso"], volante: "normal", bancos: "normal", quadro: "normal", friso: 0x78502c, antigo: true },
    kadett_gsi_1993:       { painel: 0x1f2126, forro: 0x2a2c32, banco: ["#2b2d33", "#c82829", "xadrez"], volante: "esportivo", bancos: "concha", quadro: "digital", friso: 0xc82829, antigo: true },
    caravan_comodoro_1988: { painel: 0x251e1a, forro: 0x5d4b3c, banco: ["#6e5744", "#544132", "gomos"], volante: "fino", corVolante: 0x1e1814, bancos: "inteirico", quadro: "classico", friso: 0x7a4a24, antigo: true },
    uno_turbo_1994:        { painel: 0x212328, forro: 0x303238, banco: ["#222429", "#d62828", "listras"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0xd62828, antigo: true },
    tempra_turbo_1995:     { painel: 0x25272c, forro: 0x3b3e45, banco: ["#32363d", "#24272d", "liso"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0x8a8f98, antigo: true },
    fiat_147_1980:         { painel: 0x2c2b29, forro: 0xbcb39f, banco: ["#8f7a56", "#705f42", "listras"], volante: "fino", corVolante: 0x201f1d, bancos: "normal", quadro: "classico", antigo: true, umRelogio: true },
    marea_turbo_1999:      { painel: 0x1d1f24, forro: 0x2a2d34, banco: ["#242934", "#181c24", "liso"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0x9aa0a8 },
    escort_xr3_1993:       { painel: 0x24262b, forro: 0x33363e, banco: ["#353a44", "#c4242b", "xadrez"], volante: "esportivo", bancos: "concha", quadro: "esportivo", friso: 0xc4242b, antigo: true },
    maverick_gt_1974:      { painel: 0x1b1a1c, forro: 0x262528, banco: ["#1b1b1e", "#e5e5e5", "listras"], volante: "fino", corVolante: 0x141414, bancos: "normal", quadro: "esportivo", friso: 0xb8bcc2, antigo: true },
    del_rey_1989:          { painel: 0x2d2119, forro: 0x735b49, banco: ["#785c47", "#5c4534", "gomos"], volante: "normal", corVolante: 0x2b1e16, bancos: "normal", quadro: "classico", friso: 0x8a5228, antigo: true },
  };
  function texBanco(c1, c2, padrao) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const g = cv.getContext("2d");
    g.fillStyle = c1; g.fillRect(0, 0, 64, 64);
    g.fillStyle = c2;
    if (padrao === "listras") for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 6, 64);
    else if (padrao === "xadrez") { g.globalAlpha = 0.55; for (let k = 0; k < 64; k += 16) { g.fillRect(k, 0, 5, 64); g.fillRect(0, k, 64, 5); } g.globalAlpha = 1; g.fillStyle = "#ececec"; for (let k = 8; k < 64; k += 16) { g.fillRect(k, 0, 1, 64); g.fillRect(0, k, 64, 1); } }
    else if (padrao === "gomos") for (let y = 0; y < 64; y += 13) g.fillRect(0, y, 64, 2);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  for(const [id,f] of Object.entries(Fisica.CARROS)){
    if(!f.forma||f.tipo==="moto")continue;
    const estilo=f.forma==="picape"?"picape":f.forma==="cupe"?"cupe":f.tipo==="esportivo"?"hothatch":"sedan";
    ESTILOS[id]={...ESTILOS[estilo],quadro:"digital",friso:f.tipo==="esportivo"?0xb72629:0x84919c};
  }
  // Acabamentos da segunda coleta de referências.
  Object.assign(ESTILOS.jetta,{banco:["#343940","#20232a","liso"],friso:0x999eaa});
  Object.assign(ESTILOS.jetta_gli,{banco:["#22252b","#a11c27","listras"],friso:0xc7222e});
  Object.assign(ESTILOS.ram3500,{banco:["#965935","#613821","gomos"],friso:0x916448});
  Object.assign(ESTILOS.raptor,{banco:["#292d33","#ef501e","listras"],friso:0xdf4319});
  Object.assign(ESTILOS.strada,{banco:["#29282a","#484951","liso"],friso:0xbb2730});
  Object.assign(ESTILOS.civic_g10,{banco:["#25272b","#43464d","liso"],friso:0x8e9196});
  // Identidade própria dos interiores modernos: painel, bancos, volante e acabamento.
  // Evita que os modelos recentes herdem apenas o cockpit genérico da categoria.
  Object.assign(ESTILOS, {
    m2: { painel:0x171a20, forro:0x242832, banco:["#242a33","#b51f2b","liso"], volante:"esportivo", bancos:"concha", quadro:"digital", friso:0xb51f2b, carbono:true },
    m3: { painel:0x171a20, forro:0x242832, banco:["#20252d","#c32631","listras"], volante:"esportivo", bancos:"concha", quadro:"digital", friso:0x9da5af, carbono:true },
    m4: { painel:0x15171c, forro:0x20242b, banco:["#171a20","#c32631","gomos"], volante:"esportivo", bancos:"concha", quadro:"digital", friso:0xc32631, carbono:true },
    m5: { painel:0x20242b, forro:0x30343b, banco:["#292d34","#8d929a","liso"], volante:"esportivo", bancos:"normal", quadro:"digital", friso:0x9da5af },
    corolla_cross: { painel:0x252a2e, forro:0x41464b, banco:["#292d30","#555b60","liso"], volante:"normal", bancos:"normal", quadro:"digital", friso:0x858c91 },
    clio_2004: { painel:0x292b2d, forro:0x77736a, banco:["#55534d","#77736a","gomos"], volante:"normal", bancos:"normal", quadro:"normal", friso:0x77736a, antigo:true },
    golf_gti: { painel:0x1c2025, forro:0x292e35, banco:["#20252b","#b51f2b","xadrez"], volante:"esportivo", bancos:"concha", quadro:"digital", friso:0xb51f2b },
    polo_gts: { painel:0x22262b, forro:0x30343a, banco:["#252a30","#b51f2b","listras"], volante:"esportivo", bancos:"normal", quadro:"digital", friso:0xb51f2b },
    amarokv6: { painel:0x292b2d, forro:0x414449, banco:["#343638","#77736b","liso"], volante:"normal", bancos:"normal", quadro:"digital", friso:0x9b9fa3 },
    saveiro_extreme: { painel:0x202328, forro:0x30343a, banco:["#292d33","#a9adb2","listras"], volante:"esportivo", bancos:"normal", quadro:"digital", friso:0x8d949c }
  });
  const temMultimidia = modelo => !!Fisica.CARROS[modelo]?.forma || ["gigante","carga34","toco","truck","hatch","sedan","cupe","super","turbojp","hothatch","picape",
      "marea_turbo_1999","tempra_turbo_1995","kadett_gsi_1993","gol_gti_1993"].includes(modelo);
  function criar(veiculo, qualidade) {
    const p = veiculo.perfil, g = new T.Group();
    veiculo.grupo.add(g);
    // cabine avançada (perua): motorista sentado lá na frente, em cima da roda
    const dx = p.xPB - 0.86;
    // O banco e a posição dos olhos usam o mesmo deslocamento em todos os veículos.
    // Evita motorista fora do assento quando a cabine é curta ou a distância entre eixos é grande.
    const bancoX=(p.carga||veiculo.modelo==="ram3500")?dx:Math.max(dx,p.xTT+1.05);
    const olho = new T.Vector3(bancoX - 0.40, Math.min(p.teto - 0.155, p.capo + (p.carga ? .42 : .335)), -0.37);
    const EST = p.carga ? {...ESTILOS.sedan,volante:"onibus",painel:0x27333c,friso:0xb8bcc2} : ESTILOS[veiculo.modelo] || ESTILOS.hatch;
    const pintura = veiculo.grupo.children[0].material;
    const corDe = (c) => (c === "pintura" ? pintura.color.getHex() : c);
    const matPainel = new T.MeshStandardMaterial({ color: corDe(EST.painel), roughness: EST.painel === "pintura" ? 0.35 : 0.75, metalness: EST.painel === "pintura" ? 0.3 : 0 });
    const matForro = new T.MeshStandardMaterial({ color: EST.forro, roughness: 1 });
    const texB = texBanco(EST.banco[0], EST.banco[1], EST.banco[2]);
    const matBanco = new T.MeshStandardMaterial({ map: texB, roughness: EST.banco[2] === "liso" || EST.banco[2] === "gomos" ? 0.6 : 0.95 });
    const matVolante = new T.MeshStandardMaterial({ color: EST.corVolante || 0x18191c, roughness: 0.5 });
    const materiais = [matPainel, matForro, matBanco, matVolante, texB];
    for(const material of [matVolante,matPainel,matForro,matBanco]){
      material.emissive.copy(material.color);material.emissiveIntensity=.13;
    }
    const resEsp = qualidade === "alto" ? 1 : qualidade === "baixo" ? 0.5 : 0.75;

    // ---------- painel, console, forros, bancos ----------
    g.add(new T.Mesh(fundir([
      caixaGeo(0.34, 0.24, p.W - 0.29, p.xPB - 0.28, p.capo - 0.084, 0),
      caixaGeo(0.4, 0.34, 0.26, p.xPB - 0.5, p.capo - 0.32, 0),                   // console central
      caixaGeo(0.9, 0.18, 0.22, (p.carga?dx:0)-0.2, p.capo - 0.35, 0),                         // túnel entre os bancos
      caixaGeo(0.06, 0.05, 0.2, p.xPB - 0.33, p.capo + 0.05, 0.42),               // saídas de ar
      caixaGeo(0.06, 0.05, 0.2, p.xPB - 0.33, p.capo + 0.025, -Math.min(.65,p.W/2-.18)),
    ]), matPainel));
    // friso no painel (madeira, alumínio, carbono ou a cor do carro)
    if (EST.friso) {
      const mf = new T.MeshStandardMaterial({ color: EST.friso, roughness: EST.carbono ? 0.3 : 0.45, metalness: EST.friso === 0x8c8f94 || EST.friso === 0xa9adb3 || EST.friso === 0xb8bcc2 || EST.friso === 0x6c7077 ? 0.8 : 0.1 });
      materiais.push(mf);
      g.add(new T.Mesh(caixaGeo(0.02, 0.05, p.W - 0.5, p.xPB - 0.44, p.capo - 0.02, 0.12), mf));
    }
    g.add(new T.Mesh(fundir([
      caixaGeo(p.xPB - p.xVT, p.capo - 0.35, 0.05, (p.xPB + p.xVT) / 2, (p.capo + 0.35) / 2 + 0.03, p.W / 2 - 0.13),
      caixaGeo(p.xPB - p.xVT, p.capo - 0.35, 0.05, (p.xPB + p.xVT) / 2, (p.capo + 0.35) / 2 + 0.03, -p.W / 2 + 0.13),
      caixaGeo(p.xTF - p.xTT, 0.02, p.W - 0.3, (p.xTF + p.xTT) / 2, p.teto - 0.04, 0),
      caixaGeo(0.5, 0.04, 0.12, p.xPB - 0.35, p.capo - 0.1, p.W / 2 - 0.2),        // apoio de braço da porta
      caixaGeo(0.5, 0.04, 0.12, p.xPB - 0.35, p.capo - 0.1, -p.W / 2 + 0.2),
    ]), matForro));
    const acab = [caixaGeo(.04,p.capo-.35,p.W-.25,p.xPB-.07,(p.capo+.35)/2,0)];
    let bancos, encostos, cabecas;
    if (EST.bancos === "inteirico") {
      // banco inteiriço na frente (de lado a lado), sem apoio de cabeça
      bancos = [caixaGeo(0.58, 0.14, p.W - 0.32, -0.45, p.capo - 0.05, 0)];
      encostos = [caixaGeo(0.13, 0.55, p.W - 0.32, -0.78, p.capo + 0.18, 0, -0.18)];
      cabecas = [];
    } else if (EST.bancos === "concha") {
      // bancos concha: abas laterais altas e encosto de cabeça junto
      bancos = [-0.37, 0.37].flatMap((z) => [caixaGeo(0.55, 0.1, 0.46, -0.45, p.capo - 0.09, z), caixaGeo(0.5, 0.12, 0.07, -0.45, p.capo - 0.0, z - 0.23), caixaGeo(0.5, 0.12, 0.07, -0.45, p.capo - 0.0, z + 0.23)]);
      encostos = [-0.37, 0.37].flatMap((z) => [caixaGeo(0.12, 0.82, 0.46, -0.8, p.capo + 0.3, z, -0.16), caixaGeo(0.2, 0.55, 0.07, -0.74, p.capo + 0.2, z - 0.24, -0.16), caixaGeo(0.2, 0.55, 0.07, -0.74, p.capo + 0.2, z + 0.24, -0.16)]);
      cabecas = [];
    } else {
      const frenteBancoX=-.45, frenteBancoZ=veiculo.modelo==="ram3500"?.48:.37; bancos = [-frenteBancoZ, frenteBancoZ].map((z) => caixaGeo(0.58, 0.15, 0.56, frenteBancoX, p.capo - 0.05, z)); encostos = [-frenteBancoZ, frenteBancoZ].map((z) => caixaGeo(0.14, 0.68, 0.56, frenteBancoX - 0.31, p.capo + 0.22, z, -0.2)); cabecas = EST.antigo ? [] : [-frenteBancoZ, frenteBancoZ].map((z) => caixaGeo(0.12, 0.18, 0.28, frenteBancoX - 0.39, p.capo + 0.48, z, -0.2));
    }
    // Limita os assentos ao espaço útil sob o teto, inclusive nas cabines curtas.
    const ajustarBanco=(geo,x)=>{
      const sy=p.carga?1:Math.min(1,(p.teto-p.capo-.095)/.73);
      geo.translate(0,-p.capo,0).scale(1,sy,1).translate(x,p.capo-(p.carga ? .28:0),0);
    };
    const doisLugares = !!(p.doisLugares || (p.cacamba&&!p.dupla));
    const traseiro = doisLugares ? [caixaGeo(0.1, p.teto - p.capo - 0.1, p.W - 0.3 - (p.recuo||0)*1.45, p.xTT + 0.05, (p.teto + p.capo) / 2 - 0.05, 0)] : [];   // parede do motor/cabine
    g.add(new T.Mesh(fundir(acab.concat(traseiro)), mat("couro")));
    // banco de trás: mesmo tecido da frente, encosto bipartido; apoios de cabeça nos carros novos
    if (!doisLugares) {
      const xr = p.novo?Math.max(p.xVT+.40,p.xTT+.06):Math.max(p.xTT + 0.15, -1.3), lr = p.W - 0.36 - (p.recuo||0)*.9;
      const tras = [caixaGeo(0.5, 0.13, lr, xr, p.capo - 0.08, 0),
        caixaGeo(0.12, 0.56, lr / 2 - 0.01, xr - 0.27, p.capo + 0.18, -lr / 4, -0.15), caixaGeo(0.12, 0.56, lr / 2 - 0.01, xr - 0.27, p.capo + 0.18, lr / 4, -0.15)];
      if (!EST.antigo) for (const z of [-0.42, 0, 0.42]) tras.push(caixaGeo(0.09, 0.13, 0.22, xr - 0.33, p.capo + 0.52, z, -0.15));
      tras.forEach(q=>ajustarBanco(q,p.novo?0:Math.max(0,p.xTT+.44-xr)));
      const bancoTras=fundir(tras);
      if(p.novo){
        // Reserva espaço para o vidro inclinado atrás do apoio de cabeça.
        const v=bancoTras.attributes.position;
        let ajuste=0;
        for(let i=0;i<v.count;i++){
          const t=Math.max(0,(v.getY(i)-p.yVT)/(p.teto-p.yVT));
          ajuste=Math.max(ajuste,p.xVT+(p.xTT-p.xVT)*t+.035-v.getX(i));
        }
        bancoTras.translate(ajuste,0,0);
        // Encurta apenas a almofada quando a cabine dupla é curta.
        const limite=bancoX-.94;
        for(let i=0;i<v.count;i++)if(v.getX(i)>limite)v.setX(i,limite);
        bancoTras.computeVertexNormals();
      }
      const fileira=new T.Mesh(bancoTras, matBanco);fileira.name="bancosTraseiros";g.add(fileira);
      // tampão do porta-malas atrás do banco
      if (p.xVT < xr - 0.45) g.add(new T.Mesh(caixaGeo(Math.min(0.7, xr - 0.4 - p.xVT), 0.02, p.W - 0.3, xr - 0.4 - Math.min(0.7, xr - 0.4 - p.xVT) / 2, p.capo + 0.12, 0), matForro));
    }
    // tapetes: um por lugar, de borracha com borda (os antigos, de carpete na cor do forro)
    const mTapete = new T.MeshStandardMaterial({ color: EST.antigo ? new T.Color(EST.forro).multiplyScalar(0.45) : 0x1c1d20, roughness: 1 });
    materiais.push(mTapete);
    const tapetes = [];
    for (const z of [-0.37, 0.37]) tapetes.push(caixaGeo(0.55, 0.012, 0.42, p.xPB - 0.98, p.carga?1.225:0.345, z));
    if (!doisLugares) for (const z of [-0.37, 0.37]) tapetes.push(caixaGeo(0.4, 0.012, 0.4, Math.max(p.xTT + 0.15, -1.3) + 0.42, 0.345, z));
    g.add(new T.Mesh(fundir(tapetes), mTapete));
    // portas por dentro: maçaneta cromada, alto-falante e manivela (antigos) ou botões do vidro elétrico
    const zp = p.W / 2 - 0.16, xm = p.xPB - 0.62;
    const portaInt = [], cromoInt = [];
    for (const l of [-1, 1]) {
      cromoInt.push(caixaGeo(0.1, 0.025, 0.02, xm - 0.05, p.capo - 0.02, l * zp));                       // maçaneta
      portaInt.push(caixaGeo(0.18, 0.12, 0.015, xm + 0.12, 0.55, l * (zp + 0.01)));                     // grade do alto-falante
      portaInt.push(caixaGeo(0.4, 0.1, 0.05, xm + 0.05, 0.62, l * (zp - 0.02)));                        // bolsa da porta
      if (EST.antigo) cromoInt.push(caixaGeo(0.025, 0.12, 0.02, xm - 0.25, p.capo - 0.17, l * zp), caixaGeo(0.06, 0.02, 0.04, xm - 0.25, p.capo - 0.23, l * (zp - 0.02)));  // manivela
      else portaInt.push(caixaGeo(0.08, 0.012, 0.04, xm + 0.08, p.capo - 0.075, l * (zp - 0.04)), caixaGeo(0.08, 0.012, 0.04, xm - 0.02, p.capo - 0.075, l * (zp - 0.04))); // botões
    }
    g.add(new T.Mesh(fundir(portaInt), mat("metalEscuro")));
    g.add(new T.Mesh(fundir(cromoInt), mat("cromado")));
    // porta-luvas (lado do passageiro), com o trinco
    g.add(new T.Mesh(caixaGeo(0.02, 0.14, 0.36, p.xPB - 0.455, p.capo - 0.13, 0.4), matPainel));
    g.add(new T.Mesh(caixaGeo(0.02, 0.02, 0.08, p.xPB - 0.468, p.capo - 0.08, 0.4), mat(EST.antigo ? "cromado" : "metalEscuro")));
    // quebra-sóis e luz de teto
    const xq = p.xTF - 0.12;
    g.add(new T.Mesh(fundir([caixaGeo(0.2, 0.02, 0.36, xq, p.teto - 0.075, -0.37, 0.12), caixaGeo(0.2, 0.02, 0.36, xq, p.teto - 0.075, 0.37, 0.12)]), matForro));
    const luzTeto = new T.Mesh(caixaGeo(0.1, 0.02, 0.16, (p.xTF + p.xTT) / 2, p.teto - 0.055, 0), new T.MeshStandardMaterial({ color: 0xf2efe6, emissive: 0xfff3d0, emissiveIntensity: 0 }));
    materiais.push(luzTeto.material); g.add(luzTeto);
    // cintos de segurança (diagonal do ombro até a fivela)
    const cintos = [-0.37, 0.37].map((z) => M.barraGeo(-0.72 + dx, p.capo + 0.6, -0.42 + dx, p.capo + 0.02, z + (z < 0 ? -0.17 : 0.17) * 0.4, 0.05));
    cintos.forEach(q=>ajustarBanco(q,bancoX-dx));
    g.add(new T.Mesh(fundir(cintos), mat("borracha")));
    const assentos = bancos.concat(encostos, cabecas); assentos.forEach(q=>ajustarBanco(q,bancoX));
    const poltronas=new T.Mesh(fundir(assentos), matBanco);poltronas.name="bancosDianteiros";g.add(poltronas);
    g.add(new T.Mesh(caixaGeo(1.6, 0.02, p.W - 0.3, (p.carga?dx:0)-0.3, p.carga?1.21:0.33, 0), mat("borracha")));   // carpete
    // colunas do para-brisa por dentro (plástico), mais finas que a lataria vista de fora
    const zc = (p.W - 0.2) / 2 - 0.04;
    const topoZ=zc-(p.recuo||0)*zc;
    g.add(new T.Mesh(fundir([-1,1].map(l=>M.barra3([p.xPB-.03,p.capo+.02,l*zc],[p.xTF-.02,p.teto-.045,l*topoZ],.049))),mat("painelInterno")));

    // ---------- quadro de instrumentos ----------
    const cvQuadro = document.createElement("canvas");
    cvQuadro.width = 640; cvQuadro.height = 240;
    const texQuadro = new T.CanvasTexture(cvQuadro);
    texQuadro.colorSpace = T.SRGBColorSpace;
    const quadro = new T.Mesh(new T.PlaneGeometry(0.44, 0.165), new T.MeshBasicMaterial({ map: texQuadro, toneMapped: false }));
    quadro.position.set(p.xPB - 0.495, p.capo + (EST.quadro === "digital" ? 0.115 : 0.105), -0.37);
    quadro.lookAt(olho);
    // A moldura acompanha a inclinação da tela e fica inteiramente atrás dela.
    quadro.add(new T.Mesh(caixaGeo(.456,.181,.065,0,0,-.034),matPainel));
    g.add(quadro);

    // ---------- volante ----------
    const montagem = new T.Group();
    montagem.position.set(p.xPB - 0.64, p.capo - 0.145, -0.37);
    montagem.rotation.z = EST.volante === "onibus" ? -0.95 : EST.volante === "fino" ? -0.3 : -0.42;   // na perua o volante é quase deitado
    const eixo = new T.Group(); eixo.rotation.y = PI / 2; montagem.add(eixo);
    const giro = new T.Group(); eixo.add(giro);
    const V = EST.volante;
    const raioV = V === "onibus" ? 0.215 : V === "fino" ? 0.2 : V === "esportivo" ? 0.168 : 0.185;
    const grossura = V === "fino" || V === "onibus" ? 0.012 : V === "esportivo" ? 0.03 : 0.024;
    giro.add(new T.Mesh(new T.TorusGeometry(raioV, grossura, 10, 40), matVolante));
    const raios = V === "fino" || V === "onibus"
      ? [caixaGeo(raioV * 2 - 0.02, 0.012, 0.01, 0, 0, 0)]                                                         // dois raios finos, retos
      : [caixaGeo(raioV - 0.02, 0.04, 0.02, raioV / 2, -0.01, 0), caixaGeo(raioV - 0.02, 0.04, 0.02, -raioV / 2, -0.01, 0), caixaGeo(0.04, raioV - 0.02, 0.02, 0, -raioV / 2, 0)];
    giro.add(new T.Mesh(fundir(raios), V === "esportivo" ? mat("metal") : V === "fino" || V === "onibus" ? mat("cromado") : matVolante));
    const cubo = new T.Mesh(new T.CylinderGeometry(V === "fino" ? 0.045 : 0.06, V === "fino" ? 0.05 : 0.065, 0.05, 20), V === "fino" ? matVolante : mat("metalEscuro"));
    cubo.rotation.x = PI / 2; giro.add(cubo);
    const emblema=new T.Mesh(new T.CylinderGeometry(.025,.025,.005,24),mat("cromado"));
    emblema.rotation.x=PI/2;emblema.position.z=-.027;giro.add(emblema);
    const detalhe=new T.Mesh(new T.CylinderGeometry(.020,.020,.005,24),matVolante);
    detalhe.rotation.x=PI/2;detalhe.position.z=-.03;giro.add(detalhe);
    const marca = new T.Mesh(new T.BoxGeometry(0.03, 0.025, 0.03), new T.MeshBasicMaterial({ color: V === "esportivo" ? 0xe01818 : 0xffc400 }));
    marca.position.set(0, raioV, 0.015); giro.add(marca);
    if (V === "fino" || V === "onibus") marca.visible = false;
    const coluna = new T.Mesh(new T.CylinderGeometry(0.035, 0.05, 0.32, 10), mat("volante"));
    coluna.rotation.z = PI / 2; coluna.position.set(0.16, 0, 0); montagem.add(coluna);
    // alavanca da seta (à esquerda da coluna): sobe = direita, desce = esquerda
    const alavancaSeta = new T.Group(); alavancaSeta.position.set(0.1, 0, -0.05); montagem.add(alavancaSeta);
    const haste = new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.16), mat("volante")); haste.position.z = -0.08; alavancaSeta.add(haste);
    // alavanca do limpador (à direita)
    const alavancaLimp = new T.Group(); alavancaLimp.position.set(0.1, 0, 0.05); montagem.add(alavancaLimp);
    const haste2 = new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.16), mat("volante")); haste2.position.z = 0.08; alavancaLimp.add(haste2);
    g.add(montagem);

    // ---------- mãos no volante e braços do motorista ----------
    // As mãos seguram em "10 e 2" e acompanham o volante; passando de ~60° elas trocam de
    // pegada (como quem vira o volante de mão em mão). Os braços ligam o ombro à mão.
    const mPele = new T.MeshStandardMaterial({ color: 0xc68642, roughness: 0.75 });
    const mManga = new T.MeshStandardMaterial({ color: 0x2b3a55, roughness: 0.85 });
    materiais.push(mPele, mManga);
    const pegas = new T.Group(); eixo.add(pegas);
    const pontosMao = [1, -1].map((l) => { const o = new T.Object3D(); o.position.set(l * raioV * 0.68, raioV * 0.72, -0.025); pegas.add(o); return o; });
    const segmento = (r, mt) => { const m = new T.Mesh(new T.CylinderGeometry(r, r * 0.9, 1, 10), mt); g.add(m); return m; };
    const criarMao = () => {
      const mao = new T.Group();
      const palma = new T.Mesh(new T.SphereGeometry(1, 16, 12), mPele);
      palma.scale.set(0.041, 0.052, 0.024); mao.add(palma);
      for (let d = 0; d < 4; d++) {
        const dedo = new T.Mesh(new T.SphereGeometry(1, 10, 8), mPele);
        dedo.scale.set(0.012, 0.029 - d * 0.002, 0.014);
        dedo.position.set(-0.027 + d * 0.018, 0.047 - Math.abs(1.5 - d) * 0.004, 0.006);
        dedo.rotation.z = (1.5 - d) * 0.08; mao.add(dedo);
      }
      const polegar = new T.Mesh(new T.SphereGeometry(1, 12, 10), mPele);
      polegar.scale.set(0.016, 0.029, 0.016); polegar.position.set(0.043, -0.008, 0.012); polegar.rotation.z = -0.65; mao.add(polegar);
      g.add(mao); return mao;
    };
    const bracos = [0, 1].map((i) => ({
      mao: criarMao(),
      ante: segmento(0.034, mPele), braco: segmento(0.048, mManga),
      ombro: new T.Vector3(olho.x - 0.12, olho.y - 0.32, -0.37 + (i ? 0.2 : -0.2)), lado: i ? 1 : -1,
    }));
    const vA = new T.Vector3(), vE = new T.Vector3(), vD = new T.Vector3(), EIXO_Y = new T.Vector3(0, 1, 0);
    function poseSegmento(m, a, b) {
      vD.subVectors(b, a); const L = vD.length() || 1e-3;
      m.position.copy(a).addScaledVector(vD, 0.5); m.scale.set(1, L, 1);
      m.quaternion.setFromUnitVectors(EIXO_Y, vD.divideScalar(L));
    }
    function atualizarMaos() {
      const a = giro.rotation.z;
      // As mãos acompanham o aro continuamente, sem saltos artificiais de pegada.
      pegas.rotation.z = a * 0.94;
      g.updateMatrixWorld(true);
      // as duas pegadas, cada uma com o ombro do seu lado (z menor = esquerda)
      const pos = pontosMao.map((o) => g.worldToLocal(o.getWorldPosition(new T.Vector3())));
      pos.sort((p1, p2) => p1.z - p2.z);
      bracos.forEach((b, i) => {
        const m = pos[i];
        vE.addVectors(b.ombro, m).multiplyScalar(0.5); vE.y -= 0.13; vE.z += b.lado * 0.07;   // cotovelo para baixo e para fora
        poseSegmento(b.braco, b.ombro, vE);
        poseSegmento(b.ante, vE, m);
        b.mao.position.copy(m); b.mao.quaternion.copy(b.ante.quaternion);
      });
    }

    // Braço direito alcança a manopla e retorna ao volante quando a marcha muda.
    let marchaAnterior = null, tempoTroca = 10;
    const maoNoVolante = new T.Vector3();
    function animarTrocaMarcha(c, dt) {
      if (marchaAnterior === null) marchaAnterior = c.marcha;
      if (c.marcha !== marchaAnterior) { marchaAnterior = c.marcha; tempoTroca = 0; }
      tempoTroca = Math.min(0.9, tempoTroca + Math.max(0, dt));
      if (tempoTroca >= 0.9 || c.automatico) return;
      const t = tempoTroca / 0.9;
      const peso = Math.max(0, Math.min(1, t < 0.42 ? t / 0.42 : 1 - (t - 0.42) / 0.58));
      if (peso <= 0) return;
      const b = bracos[1];
      const alvo = new T.Vector3(base.position.x - 0.015, base.position.y + 0.235, 0.17);
      const mao = maoNoVolante.copy(pontosMao[1].getWorldPosition(new T.Vector3()));
      g.worldToLocal(mao); mao.lerp(alvo, peso);
      vE.addVectors(b.ombro, mao).multiplyScalar(0.5); vE.y -= 0.10; vE.z += 0.035;
      poseSegmento(b.braco, b.ombro, vE); poseSegmento(b.ante, vE, mao);
      b.mao.position.copy(mao); b.mao.quaternion.copy(b.ante.quaternion);
    }
    // ---------- câmbio e freio de mão ----------
    const base = new T.Group(); base.position.set(p.xPB - 0.802, p.capo - 0.292, 0); g.add(base);
    const coifa = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 0.08, 12), mat("borracha")); base.add(coifa);
    const alavanca = new T.Group(); base.add(alavanca);
    const vara = new T.Mesh(new T.CylinderGeometry(0.012, 0.015, 0.22, 8), mat("cromado")); vara.position.y = 0.11; alavanca.add(vara);
    const bola = new T.Mesh(new T.SphereGeometry(0.035, 14, 10), mat("couro")); bola.position.y = 0.23; alavanca.add(bola);
    const freioMao = new T.Group(); freioMao.position.set(-0.25 + dx, p.capo - 0.24, 0); g.add(freioMao);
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
    if(!p.carga) espelho(0.28, 0.08, new T.Vector3(Math.max(olho.x+.52,p.xTF - 0.08), Math.min(p.teto - 0.085,olho.y+.15), 0), new T.Vector3(-0.8, p.teto - 0.18, 0), PI / 2, 28, 512, 146);
    espelho(0.2, p.carga ? .33:.13, new T.Vector3(p.xPB - 0.12, p.capo + 0.09, -p.W / 2 - 0.08), new T.Vector3(p.xPB - 0.2, p.capo + 0.09, -p.W / 2 - 0.12), PI / 2 - 0.16, 36, 256, 166);
    espelho(0.2, p.carga ? .33:.13, new T.Vector3(p.xPB - 0.12, p.capo + 0.09, p.W / 2 + 0.08), new T.Vector3(p.xPB - 0.2, p.capo + 0.09, p.W / 2 + 0.12), PI / 2 + 0.16, 36, 256, 166);

    // Console DIN ou central de navegação, voltados para o motorista.
    const multimidia = temMultimidia(veiculo.modelo);
    const analogico = !multimidia && V==="fino";
    const corLuz = analogico ? "#ffcb71" : V==="esportivo" ? "#ff684b" : "#72ebd4";
    const cvGps=document.createElement("canvas");
    cvGps.width=400; cvGps.height=multimidia?250:128;
    const texGps=new T.CanvasTexture(cvGps);
    texGps.colorSpace=T.SRGBColorSpace;
    const rtRe=multimidia ? new T.WebGLRenderTarget(400,250) : null;
    const camRe=multimidia ? new T.PerspectiveCamera(75,1.6,.1,80) : null;
    if(camRe){
      camRe.rotation.order="YXZ";camRe.position.set(-p.L/2-.05,p.mala-.1,0);
      camRe.rotation.y=PI/2;camRe.rotation.x=-.45;(veiculo.carreta || veiculo.grupo).add(camRe);
    }
    const consoleCentral=new T.Group();
    consoleCentral.position.set(p.xPB-.55,p.capo-.018,.047);
    consoleCentral.rotation.order="YXZ";
    consoleCentral.rotation.set(-.20,-PI/2-.23,0);
    g.add(consoleCentral);
    const preto=mat("metalEscuro"), prata=mat("cromado");
    const led=new T.MeshBasicMaterial({color:corLuz,toneMapped:false});
    materiais.push(led);
    const caixa=(w,h,d,x,y,z,m)=>{
      const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);
      obj.position.set(x,y,z);consoleCentral.add(obj);return obj;
    };
    caixa(.303,.31,.108,0,-.052,-.053,preto);
    caixa(.288,.003,.003,0,.098,.003,prata);
    const matTela=new T.MeshBasicMaterial({map:texGps,toneMapped:false});
    const tela=new T.Mesh(new T.PlaneGeometry(multimidia ? .263:.194,multimidia ? .164:.062),matTela);
    tela.position.set(0,multimidia ? .002:-.002,.004);
    consoleCentral.add(tela);
    const seletorConsole=(x,y,r)=>{
      const aro=new T.Mesh(new T.CylinderGeometry(r,r,.021,24),prata);
      aro.rotation.x=PI/2;aro.position.set(x,y,.012);consoleCentral.add(aro);
      const miolo=new T.Mesh(new T.CylinderGeometry(r*.87,r*.87,.022,24),matVolante);
      miolo.rotation.x=PI/2;miolo.position.set(x,y,.015);consoleCentral.add(miolo);
      caixa(.0025,r*.45,.002,x,y+r*.5,.027,led);
    };
    if(!multimidia){
      for(const sinal of [-1,1])seletorConsole(.122*sinal,0,.019);
      caixa(.15,.012,.005,0,-.051,.004,mat("borracha"));
      for(let k=-2;k<=2;k++)caixa(.022,.01,.006,k*.028,-.071,.005,prata);
    }
    for(const x of [-.088,0,.088])seletorConsole(x,-.133,.027);
    // Defletores horizontais e acabamento do porta-luvas.
    const aletas=[];
    for(const z of [.39,-.635]){
      const w=z>0?.26:.086;
      for(let i=0;i<5;i++)aletas.push(caixaGeo(.014,.007,w,p.xPB-.473,p.capo+.035+i*.011,z));
    }
    if(!multimidia)for(let i=0;i<5;i++)caixa(.248,.006,.009,0,.044+i*.01,.007,mat("volante"));
    g.add(new T.Mesh(fundir(aletas),mat("borracha")));
    const desenho=cvGps.getContext("2d");
    desenho.fillStyle="#091820";desenho.fillRect(0,0,400,250);
    desenho.textAlign="center";desenho.fillStyle=corLuz;desenho.font="bold 34px sans-serif";
    desenho.fillText("BRASIL ROAD",200,126);
    let horaRadio="";
    function radio(hora){
      if(multimidia || horaRadio===hora)return;
      horaRadio=hora;
      desenho.fillStyle="#0c1214";desenho.fillRect(0,0,400,128);
      desenho.fillStyle=corLuz;
      desenho.font="bold 38px monospace";
      desenho.fillText(analogico?"FM  98.5":"STEREO FM",118,49);
      desenho.fillText(hora,320,49);
      for(let i=0;i<=40;i++)desenho.fillRect(20+i*9,72,3,i%5?10:23);
      desenho.fillStyle="#ff6746";desenho.fillRect(203,62,5,48);
      texGps.needsUpdate=true;
    }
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
      const Q = EST.quadro;
      const PAL = Q === "classico" ? { fundo: "#0b0b0a", aro: "#c8c8c8", num: "#efe6cc", agulha: "#f4f4f4", risco: "#efe6cc" }
        : Q === "esportivo" ? { fundo: "#060606", aro: "#3a1010", num: "#ffffff", agulha: "#ff2020", risco: "#ffffff" }
        : { fundo: "#05070b", aro: "#2a3340", num: "#cfd8e3", agulha: "#ff5a1f", risco: "#e9eef5" };
      gx.fillStyle = PAL.fundo; gx.fillRect(0, 0, W, Hh);
      gx.textAlign = "center"; gx.textBaseline = "middle";
      if (Q === "digital") { desenharDigital(gx, c, S, kmh, est, pisca); texQuadro.needsUpdate = true; return; }
      function relogio(cx, cy, r, max, passo, valor, rotulo, vermelho, fmt) {
        const ini = PI * 0.75, fim = PI * 2.25;
        if (Q === "classico") { gx.lineWidth = 7; gx.strokeStyle = PAL.aro; gx.beginPath(); gx.arc(cx, cy, r + 5, 0, 7); gx.stroke(); }
        gx.lineWidth = 3; gx.strokeStyle = PAL.aro; gx.beginPath(); gx.arc(cx, cy, r, ini, fim); gx.stroke();
        if (vermelho) { gx.lineWidth = 6; gx.strokeStyle = "#c01818"; gx.beginPath(); gx.arc(cx, cy, r - 3, ini + (fim - ini) * (vermelho / max), fim); gx.stroke(); }
        gx.font = "bold 15px Arial";
        for (let v = 0; v <= max; v += passo) {
          const a = ini + (fim - ini) * (v / max);
          gx.strokeStyle = PAL.risco; gx.lineWidth = 2;
          gx.beginPath(); gx.moveTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); gx.lineTo(cx + Math.cos(a) * (r - 13), cy + Math.sin(a) * (r - 13)); gx.stroke();
          gx.fillStyle = vermelho && v >= vermelho ? "#ff5050" : PAL.num;
          gx.fillText(fmt ? fmt(v) : v, cx + Math.cos(a) * (r - 27), cy + Math.sin(a) * (r - 27));
        }
        const av = ini + (fim - ini) * Math.min(1.04, valor / max);
        gx.strokeStyle = PAL.agulha; gx.lineWidth = 4;
        gx.beginPath(); gx.moveTo(cx - Math.cos(av) * 10, cy - Math.sin(av) * 10); gx.lineTo(cx + Math.cos(av) * (r - 8), cy + Math.sin(av) * (r - 8)); gx.stroke();
        gx.fillStyle = "#222"; gx.beginPath(); gx.arc(cx, cy, 8, 0, 7); gx.fill();
        gx.fillStyle = "#8fa0b5"; gx.font = "12px Arial"; gx.fillText(rotulo, cx, cy + r * 0.45);
      }
      const E = escalas(S);
      if (EST.umRelogio) relogio(520, 120, 100, E.kmhMax, E.kmhPasso, kmh, "km/h", 0);   // carros simples: só o velocímetro
      else {
        relogio(120, 120, 100, E.rpmMax, E.rpmPasso, c.rpm / 1000, "RPM x1000", S.rpmMax / 1000);
        relogio(520, 120, 100, E.kmhMax, E.kmhPasso, kmh, "km/h", 0);
      }
      // luz de troca de marcha nos esportivos
      if (Q === "esportivo" && c.rpm > S.rpmMax * 0.92) { gx.fillStyle = "#ff2020"; gx.beginPath(); gx.arc(320, 50, 9, 0, 7); gx.fill(); }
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

    // painel digital: barra de giro em arco, velocidade grande e marcha
    // Painel digital moderno inspirado nos BMW: dois mostradores curvos, leitura clara e detalhes azuis.
    function desenharDigital(gx, c, S, kmh, est, pisca) {
      const W = 640, H = 240, rpmMax = Math.max(1, S.corte || S.rpmMax || 7000);
      const rpm = Math.max(0, c.rpm), f = Math.min(1, rpm / rpmMax);
      const marcha = c.automatico && c.marcha !== "N" && c.marcha !== "R" ? "D" + c.marcha : c.marcha;
      const fundo = gx.createLinearGradient(0, 0, 0, H);
      fundo.addColorStop(0, "#101923"); fundo.addColorStop(1, "#05090f");
      gx.clearRect(0, 0, W, H); gx.fillStyle = fundo; gx.fillRect(0, 0, W, H);
      gx.textAlign = "center"; gx.textBaseline = "middle";
      // moldura interna e brilho discreto
      gx.strokeStyle = "#263747"; gx.lineWidth = 2; gx.beginPath(); gx.roundRect(8, 8, 624, 224, 18); gx.stroke();
      const arco = (cx, cy, raio, progresso, cor, maxLabel, passo) => {
        const ini = Math.PI * 0.78, fim = Math.PI * 2.22;
        gx.lineWidth = 13; gx.lineCap = "round"; gx.strokeStyle = "#1c2a37";
        gx.beginPath(); gx.arc(cx, cy, raio, ini, fim); gx.stroke();
        gx.strokeStyle = cor; gx.shadowColor = cor; gx.shadowBlur = 8;
        gx.beginPath(); gx.arc(cx, cy, raio, ini, ini + (fim - ini) * Math.max(0, Math.min(1, progresso))); gx.stroke();
        gx.shadowBlur = 0; gx.lineCap = "butt";
        gx.fillStyle = "#aebdca"; gx.font = "12px Arial";
        for (let n = 0; n <= maxLabel; n += passo) {
          const a = ini + (fim - ini) * (n / maxLabel);
          gx.fillText(n, cx + Math.cos(a) * (raio - 25), cy + Math.sin(a) * (raio - 25));
        }
      };
      // velocímetro à esquerda
      arco(158, 132, 91, Math.min(1, kmh / Math.max(1, escalas(S).kmhMax)), "#28a9ff", Math.round(escalas(S).kmhMax / 20) * 20, 40);
      gx.fillStyle = "#f5f8fc"; gx.font = "bold 66px Arial"; gx.fillText(Math.round(kmh), 158, 119);
      gx.fillStyle = "#8fa8bb"; gx.font = "bold 14px Arial"; gx.fillText("km/h", 158, 157);
      gx.fillStyle = "#5bc2ff"; gx.font = "bold 11px Arial"; gx.fillText("VELOCIDADE", 158, 205);
      // conta-giros à direita
      arco(482, 132, 91, f, f > 0.88 ? "#ff4c4c" : "#39b8ff", 8, 1);
      gx.fillStyle = "#f5f8fc"; gx.font = "bold 43px Arial"; gx.fillText((rpm / 1000).toFixed(1), 482, 120);
      gx.fillStyle = "#8fa8bb"; gx.font = "bold 13px Arial"; gx.fillText("x1000 rpm", 482, 154);
      gx.fillStyle = "#5bc2ff"; gx.font = "bold 11px Arial"; gx.fillText("ROTAÇÃO", 482, 205);
      // marcha em destaque no centro
      gx.fillStyle = "#0b1722"; gx.beginPath(); gx.roundRect(278, 84, 84, 82, 13); gx.fill();
      gx.strokeStyle = "#28617f"; gx.lineWidth = 1.5; gx.stroke();
      gx.fillStyle = marcha === "R" ? "#ff6262" : marcha === "N" ? "#44c7ff" : "#f4f8fc";
      gx.font = "bold 43px Arial"; gx.fillText(marcha, 320, 119);
      gx.fillStyle = "#8299aa"; gx.font = "10px Arial"; gx.fillText(c.automatico ? "CÂMBIO AUTO" : "CÂMBIO MANUAL", 320, 151);
      // faixa superior: hora e avisos ativos
      gx.textAlign = "left"; gx.fillStyle = "#a9bac8"; gx.font = "12px Arial"; gx.fillText(est.hora || "", 26, 27);
      const avisos = [];
      if (c.freioMao) avisos.push(["FREIO", "#ff6262"]);
      if (!c.motorLigado) avisos.push(["MOTOR", "#ff6262"]);
      if (c.danoMotor > 30) avisos.push(["AVARIA", "#ffb347"]);
      if (c.temperatura > 110) avisos.push(["TEMP", "#ff6262"]);
      if (c.luzes.farol > 0) avisos.push([c.luzes.alto ? "FAROL ALTO" : "FAROL", "#6db8ff"]);
      if ((c.luzes.seta || c.luzes.alerta) && pisca) avisos.push(["SETA", "#56e58b"]);
      gx.textAlign = "center"; let ax = 320 - ((avisos.length - 1) * 58);
      avisos.forEach(([txt, cor]) => { gx.fillStyle = cor; gx.font = "bold 10px Arial"; gx.fillText(txt, ax, 27); ax += 116; });
      // faixa inferior: combustível, temperatura e hodômetro
      const comb = Math.max(0, Math.min(1, c.combustivel / S.tanque));
      gx.textAlign = "left"; gx.fillStyle = "#8fa8bb"; gx.font = "10px Arial"; gx.fillText("COMBUSTÍVEL", 28, 222);
      gx.fillStyle = "#1d2b38"; gx.fillRect(112, 216, 90, 8); gx.fillStyle = comb < 0.15 ? "#ff5555" : "#43c4ff"; gx.fillRect(112, 216, 90 * comb, 8);
      gx.textAlign = "right"; gx.fillStyle = "#8fa8bb"; gx.fillText("TEMP. " + Math.round(c.temperatura) + "°C", 612, 222);
      gx.textAlign = "center"; gx.fillStyle = "#9db0bf"; gx.font = "11px monospace";
      gx.fillText((Math.floor(c.odometro / 100) / 10).toFixed(1) + " km", 320, 204);
      if (est.limite) { gx.fillStyle = "#fff"; gx.strokeStyle = "#e84a4a"; gx.lineWidth = 3; gx.beginPath(); gx.arc(320, 54, 17, 0, Math.PI * 2); gx.fill(); gx.stroke(); gx.fillStyle = "#101820"; gx.font = "bold 13px Arial"; gx.fillText(est.limite, 320, 55); }
    }    // Atualiza peças móveis. est = {pisca, hora, limite, dt}
    function atualizar(c, est) {
      const S = Fisica.ficha(c);
      const proporcaoDirecao = Math.max(-1,Math.min(1,(c.direcao || 0) / (c.limiteDirecao || S.direcaoMax)));
      giro.rotation.z = proporcaoDirecao * 1.55; // curso visual limitado: 178 graus de batente a batente
      atualizarMaos();
      animarTrocaMarcha(c, est.dt);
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
      radio(est.hora || "00:00");
      desenharQuadro(c, est);
    }

    function mostrarTela(re) {
      const mapa = re && multimidia ? rtRe.texture : texGps;
      if (matTela.map !== mapa) { matTela.map = mapa; matTela.needsUpdate = true; }
    }

    function descartar() { espelhos.forEach((e) => e.rt.dispose()); rtRe?.dispose(); texQuadro.dispose(); texGps.dispose(); }

    // O rosto e o corpo só aparecem quando a câmera está fora da cabine.
    const corpo = new T.Group();
    atualizarMaos();
    if(p.carga||p.novo){
      corpo.name=p.carga?"motoristaCarga":"motorista";
      g.add(corpo);
      corpo.position.copy(olho);
      if(p.novo)corpo.scale.setScalar(.87);
      function parte(mt,x,y,z,l,h,w,angulo=0){
        corpo.add(new T.Mesh(caixaGeo(l,h,w,x,y,z,angulo),mt));
      }
      parte(mManga,-.115,-.385,0,.26,.47,.425,-.12);
      parte(mPele,-.07,-.16,0,.135,.14,.135);
      parte(mPele,-.045,-.012,0,.207,.245,.186);
      parte(matVolante,-.063,.103,0,.224,.071,.203);
      parte(matVolante,-.136,.04,0,.068,.153,.197);
      parte(mPele,.064,-.025,0,.037,.048,.036);
      for(const lado of [-1,1]){
        parte(matVolante,.061,.007,lado*.045,.009,.017,.022);
        parte(mManga,.105,-.54,lado*.11,.52,.144,.16);
        parte(matVolante,.377,-.735,lado*.11,.136,.38,.14,.25);
      }
    }
    function definirMotorista(vis,interna=false) { corpo.visible=vis && !interna; bracos.forEach((b) => { b.mao.visible = b.ante.visible = b.braco.visible = !!vis; }); }
    function definirCor(hex) { if (EST.painel === "pintura") {matPainel.color.set(hex);matPainel.emissive.copy(matPainel.color);} }

    const descartarTudo = () => {
      descartar(); materiais.forEach(m=>m.dispose());
      // As peças de cabine são locais. Os materiais compartilhados ficam no catálogo.
      g.traverse(o=>{o.geometry?.dispose();});
      matTela.dispose(); quadro.material.dispose();
      espelhos.forEach(e=>e.malha.material.dispose());
    };
    return { multimidia, inclinacaoOlhar:-.205, grupo: g, olho, espelhos, rtRe, camRe, tela, cvGps, texGps, atualizar, mostrarTela, definirMotorista, definirCor, limpadores, descartar: descartarTudo, estilo: EST };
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

  global.Cockpit = { temMultimidia, criar, criarMoto, escalas };
})(window);
