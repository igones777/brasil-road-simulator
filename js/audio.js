// =====================================================================
//  ÁUDIO — tudo gerado na hora (Web Audio, sem arquivos): motor que
//  acompanha o giro, motor de arranque, vento, pneu cantando, buzina,
//  seta (tique-taque), limpador, batida, sirene e avisos.
// =====================================================================
(function (global) {
  "use strict";
  let ctx = null, geral = null, mudo = false, volume = 0.7;
  let ronco, gRonco, turbo, gTurbo, gFreio, gAmb, proxAmb = 0;
  let proximoCorte=0,proximoPulsoDiesel=0,chuvisco,gMultidao=null,proximoGrito=0;
  const audiosManifestacao={pt:null,pl:null};
  let motorA, motorB, filtro, gMotor, gVento, fVento, gPneu, buzinaO, gBuzina, gSirene, sirene, gArranque;

  function ruidoBuffer(seg) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function loopRuido() { const s = ctx.createBufferSource(); s.buffer = ruidoBuffer(2); s.loop = true; s.start(); return s; }

  function iniciar() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    geral = ctx.createGain(); geral.gain.value = mudo ? 0 : volume; geral.connect(ctx.destination);
    // motor: dente de serra + quadrada meia frequência, filtradas
    filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = 400; filtro.Q.value = 2;
    gMotor = ctx.createGain(); gMotor.gain.value = 0;
    motorA = ctx.createOscillator(); motorA.type = "sawtooth";
    motorB = ctx.createOscillator(); motorB.type = "square";
    gB = ctx.createGain(); gB.gain.value = 0.35;
    motorA.connect(filtro); motorB.connect(gB); gB.connect(filtro); filtro.connect(gMotor); gMotor.connect(geral);
    motorA.start(); motorB.start();
    // ronco: um oscilador lento modula o volume do motor (V8 "borbulha", 4 cilindros quase não)
    ronco = ctx.createOscillator(); ronco.type = "sine"; ronco.frequency.value = 8;
    gRonco = ctx.createGain(); gRonco.gain.value = 0;
    ronco.connect(gRonco); gRonco.connect(gMotor.gain); ronco.start();
    // turbo: assobio que sobe com o giro e some quando solta o acelerador
    turbo = ctx.createOscillator(); turbo.type = "sine"; turbo.frequency.value = 2000;
    gTurbo = ctx.createGain(); gTurbo.gain.value = 0;
    turbo.connect(gTurbo); gTurbo.connect(geral); turbo.start();
    // chiado de freio (pastilha) e ambiente (passarinhos de dia, grilos à noite)
    const fFreio = ctx.createBiquadFilter(); fFreio.type = "bandpass"; fFreio.frequency.value = 3800; fFreio.Q.value = 18;
    gFreio = ctx.createGain(); gFreio.gain.value = 0;
    loopRuido().connect(fFreio); fFreio.connect(gFreio); gFreio.connect(geral);
    const fAmb = ctx.createBiquadFilter(); fAmb.type = "lowpass"; fAmb.frequency.value = 600;
    gAmb = ctx.createGain(); gAmb.gain.value = 0;
    loopRuido().connect(fAmb); fAmb.connect(gAmb); gAmb.connect(geral);
    // Ambiente de multidão sintetizado e filtrado.
    const fMultidao=ctx.createBiquadFilter();fMultidao.type="bandpass";fMultidao.frequency.value=1050;fMultidao.Q.value=.38;
    gMultidao=ctx.createGain();gMultidao.gain.value=0;loopRuido().connect(fMultidao);fMultidao.connect(gMultidao);gMultidao.connect(geral);
    chuvisco=ctx.createGain();chuvisco.gain.value=0;
    const agua=ctx.createBiquadFilter();agua.type="bandpass";agua.frequency.value=1650;agua.Q.value=.45;
    loopRuido().connect(agua);agua.connect(chuvisco);chuvisco.connect(geral);
    // vento (aumenta com a velocidade)
    fVento = ctx.createBiquadFilter(); fVento.type = "bandpass"; fVento.frequency.value = 500; fVento.Q.value = 0.6;
    gVento = ctx.createGain(); gVento.gain.value = 0;
    loopRuido().connect(fVento); fVento.connect(gVento); gVento.connect(geral);
    // pneu cantando
    const fPneu = ctx.createBiquadFilter(); fPneu.type = "bandpass"; fPneu.frequency.value = 1400; fPneu.Q.value = 6;
    gPneu = ctx.createGain(); gPneu.gain.value = 0;
    loopRuido().connect(fPneu); fPneu.connect(gPneu); gPneu.connect(geral);
    // motor de arranque
    gArranque = ctx.createGain(); gArranque.gain.value = 0;
    const arr = ctx.createOscillator(); arr.type = "square"; arr.frequency.value = 18;
    const fArr = ctx.createBiquadFilter(); fArr.type = "lowpass"; fArr.frequency.value = 300;
    arr.connect(fArr); fArr.connect(gArranque); gArranque.connect(geral); arr.start();
    // buzina: duas notas
    gBuzina = ctx.createGain(); gBuzina.gain.value = 0;
    buzinaO=[];
    for (const f of [415, 330]) { const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = f; o.connect(gBuzina); o.start(); buzinaO.push(o); }
    const fBz = ctx.createBiquadFilter(); fBz.type = "lowpass"; fBz.frequency.value = 2200;
    gBuzina.connect(fBz); fBz.connect(geral);

    // sirene (viatura por perto)
    gSirene = ctx.createGain(); gSirene.gain.value = 0;
    sirene = ctx.createOscillator(); sirene.type = "triangle"; sirene.frequency.value = 700;
    sirene.connect(gSirene); gSirene.connect(geral); sirene.start();
  }

  // Voz de cada motor: tom (grave/agudo), aspereza (mais "quadrada"), ronco (V8/6 cil. borbulhando),
  // brilho (filtro mais aberto = mais agudo/esportivo), turbo (assobio)
  const VOZES = {
    carga34:{tom:.84,aspereza:.77,ronco:.45,brilho:.72},
    toco:{tom:.78,aspereza:.82,ronco:.52,brilho:.68},
    truck:{tom:.7,aspereza:.88,ronco:.58,brilho:.65},
    gigante:{tom:.64,aspereza:.86,ronco:.65,brilho:.6},
    hatch:     { tom: 1.0,  aspereza: 0.35, ronco: 0.1,  brilho: 1.0 },
    quadrado:  { tom: 1.08, aspereza: 0.45, ronco: 0.08, brilho: 0.9 },
    besouro:   { tom: 0.82, aspereza: 0.9,  ronco: 0.35, brilho: 0.75, cil: 0.5 },    // boxer a ar: batido e rouco
    perua:     { tom: 0.78, aspereza: 0.85, ronco: 0.3,  brilho: 0.7,  cil: 0.5 },
    classico:  { tom: 0.7,  aspereza: 0.5,  ronco: 0.55, brilho: 0.8 },                // 6 em linha
    sedajp:    { tom: 1.05, aspereza: 0.2,  ronco: 0.05, brilho: 0.9 },                // macio e silencioso
    mini:      { tom: 1.15, aspereza: 0.4,  ronco: 0.08, brilho: 1.05 },
    hothatch:  { tom: 1.0,  aspereza: 0.45, ronco: 0.15, brilho: 1.3, turbo: 0.6 },
    turbojp:   { tom: 0.92, aspereza: 0.4,  ronco: 0.25, brilho: 1.35, turbo: 1 },
    cupe:      { tom: 0.98, aspereza: 0.4,  ronco: 0.2,  brilho: 1.3,  turbo: 0.8 },
    muscle:    { tom: 0.6,  aspereza: 0.7,  ronco: 1,    brilho: 0.95 },               // V8 borbulhando
    picapeus:  { tom: 0.6,  aspereza: 0.6,  ronco: 0.85, brilho: 0.8 },
    // RAM 3500 Cummins: grave diesel encorpado, batida de seis cilindros e turbo assobiando.
    ram3500:   { tom: 0.72, aspereza: 0.78, ronco: 1.0, brilho: 0.72, turbo: 0.12, cil: 0.48 },
    super:     { tom: 1.15, aspereza: 0.55, ronco: 0.3,  brilho: 1.6 },                // V10 gritando
    moto:      { tom: 1.25, aspereza: 0.6,  ronco: 0.4,  brilho: 1.1, cil: 0.5 },
    trail:     { tom: 1.1,  aspereza: 0.75, ronco: 0.6,  brilho: 1.0, cil: 0.5 },
    esportiva: { tom: 1.5,  aspereza: 0.5,  ronco: 0.2,  brilho: 1.7 },
    // ---- 20 Clássicos Brasileiros ----
    fusca_1975:            { tom: 0.82, aspereza: 0.92, ronco: 0.35, brilho: 0.75, cil: 0.5 },  // boxer 1300 a ar
    gol_gti_1993:          { tom: 1.02, aspereza: 0.48, ronco: 0.18, brilho: 1.25 },            // AP 2.0 esportivo
    parati_gls_1994:       { tom: 0.96, aspereza: 0.42, ronco: 0.14, brilho: 1.02 },            // AP 1.8
    saveiro_summer_1997:   { tom: 0.98, aspereza: 0.44, ronco: 0.15, brilho: 1.05 },            // AP 1.8
    santana_gls_1991:      { tom: 0.92, aspereza: 0.36, ronco: 0.16, brilho: 0.95 },            // AP 2.0 sedã
    brasilia_1978:         { tom: 0.85, aspereza: 0.88, ronco: 0.32, brilho: 0.78, cil: 0.5 },  // boxer 1600 a ar
    kombi_1975:            { tom: 0.78, aspereza: 0.85, ronco: 0.30, brilho: 0.70, cil: 0.5 },  // boxer Kombi
    passat_gts_1988:       { tom: 1.00, aspereza: 0.46, ronco: 0.18, brilho: 1.18 },            // 1.8S curto
    opala_diplomata_1992:  { tom: 0.68, aspereza: 0.50, ronco: 0.58, brilho: 0.82 },            // 6 cil. em linha 4.1
    chevette_sl_1988:      { tom: 1.06, aspereza: 0.46, ronco: 0.12, brilho: 0.96 },            // 1.6 OHC
    monza_classic_1990:    { tom: 0.90, aspereza: 0.34, ronco: 0.15, brilho: 0.94 },            // 2.0
    kadett_gsi_1993:       { tom: 1.04, aspereza: 0.45, ronco: 0.18, brilho: 1.28 },            // 2.0 MPFI
    caravan_comodoro_1988: { tom: 0.66, aspereza: 0.52, ronco: 0.60, brilho: 0.80 },            // 6 cil. em linha 4.1
    uno_turbo_1994:        { tom: 1.12, aspereza: 0.46, ronco: 0.16, brilho: 1.32, turbo: 0.9 }, // 1.4 turbo
    tempra_turbo_1995:     { tom: 0.96, aspereza: 0.42, ronco: 0.22, brilho: 1.30, turbo: 0.85 },// 2.0 16V turbo
    fiat_147_1980:         { tom: 1.12, aspereza: 0.52, ronco: 0.10, brilho: 0.88 },            // 1050/1300
    marea_turbo_1999:      { tom: 0.88, aspereza: 0.38, ronco: 0.42, brilho: 1.42, turbo: 1.0 },// 5 cilindros 20V turbo
    escort_xr3_1993:       { tom: 1.00, aspereza: 0.45, ronco: 0.18, brilho: 1.22 },            // 2.0
    maverick_gt_1974:      { tom: 0.58, aspereza: 0.72, ronco: 1.00, brilho: 0.95 },            // V8 302 borbulhando
    del_rey_1989:          { tom: 0.94, aspereza: 0.38, ronco: 0.14, brilho: 0.88 },            // 1.8 CHT/AP
  };
  const VOZ_PADRAO = { tom: 1, aspereza: 0.35, ronco: 0.1, brilho: 1 };
  let gB = null;

  // c = carro do jogador; amb = {interna (câmera dentro), modelo, hora, ape}
  function atualizar(c, amb) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const ligado = c.motorLigado && !amb.pausado;
    const giro = Math.max(0.3, c.rpm / 1000);
    const voz = VOZES[amb.modelo] || VOZ_PADRAO, tomM = (amb.tom || 1) * voz.tom;
    const escape=amb.escape||0,forca=[1,1.14,1.27,1.32,1.42][escape]||1;
    const acel = c.cortando?1:c.acelerador || 0;
    const corte=ligado&&c.cortando&&c.rpm>Fisica.ficha(c).corte*.87;
    const motorVizinho=amb.ronco||0;
    // Assinatura exclusiva da RAM: pulsos graves de diesel e batida mecânica sob carga.
    if(ligado && amb.modelo==="ram3500" && t>proximoPulsoDiesel){
      proximoPulsoDiesel=t+Math.max(.145,.235-giro*.014);
      const cargaDiesel=.12+(acel*.12);
      tom(43+giro*9,.17,cargaDiesel,"triangle",0);
      tom(91+giro*16,.105,cargaDiesel*.58,"sawtooth",.022);
      if(acel>.18)estalo(.035+acel*.025,620+giro*42,.075);
    }
    if(!amb.pausado&&(corte||motorVizinho)&&t>proximoCorte){
      const nivel=corte?1.8:motorVizinho*.93;
      proximoCorte=t+(Fisica.ehMoto(c.modeloId) ? .084:.112);
      tom(escape===2?72:94,.09,.105*nivel,"triangle",0);
      estalo(.1*nivel,480+escape*130,.045);
      if(motorVizinho)tom(186,.12,.045*motorVizinho,"sawtooth",0);
    }
    chuvisco.gain.setTargetAtTime(amb.pausado?0:(amb.chuva||0)*(amb.interna ? .026:.055),t,.12);
    motorA.frequency.setTargetAtTime(giro * 30 * tomM, t, 0.05);
    motorB.frequency.setTargetAtTime(giro * 15 * tomM * ([1,1,.984,1.02,.993][escape]||1), t, 0.05);
    if (gB) gB.gain.setTargetAtTime(0.15 + voz.aspereza * 0.6, t, 0.2);
    filtro.frequency.setTargetAtTime(amb.modelo==="ram3500" ? 230+giro*115+acel*230 : (250 + giro * 180 + acel * 600) * voz.brilho * forca, t, 0.06);
    const abafado = amb.interna ? 0.75 : 1, longe = amb.ape ? Math.max(0,1-(amb.distancia||0)/28)*.8 : 1;
    const vol = ligado ? (0.045 + acel * 0.05 + giro * 0.004) * abafado * longe * forca * (corte ? (proximoCorte-t>.064 ? .32:1.65):1) : 0;
    gMotor.gain.setTargetAtTime(vol * (amb.modelo==="ram3500" ? 1.38 : 1), t, corte ? .009:.08);
    ronco.frequency.setTargetAtTime(giro * 4 * (voz.cil || 1), t, 0.05);
    gRonco.gain.setTargetAtTime(vol * voz.ronco * 0.6, t, 0.1);
    turbo.frequency.setTargetAtTime(amb.modelo==="ram3500" ? 520+giro*150 : 1800+giro*450, t, 0.1);
    gTurbo.gain.setTargetAtTime(ligado && voz.turbo ? voz.turbo * acel * Math.min(1, giro / 5) * (amb.modelo==="ram3500"?.002:.012) * abafado * longe : 0, t, acel > 0.1 ? 0.25 : 0.06);
    const kmhF = Math.abs(c.v) * 3.6;
    gFreio.gain.setTargetAtTime(!amb.pausado && c.freando && kmhF > 3 && kmhF < 25 ? 0.006 : 0, t, 0.08);
    // ambiente: de dia um "farfalhar" leve com passarinhos; à noite, grilos
    const h = amb.hora === undefined ? 12 : amb.hora, noite = h < 5.5 || h > 19;
    gAmb.gain.setTargetAtTime(amb.pausado ? 0 : (amb.ape ? 0.02 : 0.006), t, 0.5);
    if (!amb.pausado && t > proxAmb) {
      proxAmb = t + (noite ? 0.25 + Math.random() * 0.5 : 1.2 + Math.random() * 3) / (amb.ape ? 1 : 0.5);
      const k = amb.ape ? 1 : amb.interna ? 0.25 : 0.5;
      if (noite) { for (let i = 0; i < 3; i++) tom(4300 + Math.random() * 300, 0.03, 0.012 * k, "sine", i * 0.06); }
      else { const f = 2400 + Math.random() * 1800; tom(f, 0.08, 0.02 * k, "sine"); tom(f * 1.18, 0.07, 0.016 * k, "sine", 0.1); }
    }
    const kmh = Math.abs(c.v) * 3.6;
    gVento.gain.setTargetAtTime(amb.pausado ? 0 : Math.min(.17, (kmh / 160) * (.12+.1*(amb.chuva||0))) * (amb.interna ? 0.6 : 1), t, 0.2);
    fVento.frequency.setTargetAtTime(300 + kmh * 6, t, 0.2);
    gPneu.gain.setTargetAtTime(!amb.pausado && ((c.derrapando && kmh > 10) || (c.patinando && kmh > 2)) ? (c.patinando ? 0.05 : 0.07) : 0, t, 0.05);
    gArranque.gain.setTargetAtTime(c.partida > 0 && !amb.pausado ? 0.12 : 0, t, 0.03);
    if(amb.buzina)buzinaO.forEach(o=>o.detune.value=Fisica.CARROS[c.modeloId]?.diesel?-1200:0);
    gBuzina.gain.setTargetAtTime(amb.buzina && !amb.pausado ? 0.09 : 0, t, 0.015);
    const ds = amb.sirene;   // distância da viatura mais próxima com sirene
    if (ds !== undefined && ds < 250 && !amb.pausado) {
      sirene.frequency.setTargetAtTime(650 + 350 * (0.5 + 0.5 * Math.sin(t * 4)), t, 0.05);
      gSirene.gain.setTargetAtTime(0.05 * (1 - ds / 250), t, 0.1);
    } else gSirene.gain.setTargetAtTime(0, t, 0.2);
  }

  function tom(freq, dur, vol, tipo, atraso) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (atraso || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(geral); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function estalo(vol, filtroHz, dur) {
    if (!ctx) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = ruidoBuffer(dur || 0.05); f.type = "bandpass"; f.frequency.value = filtroHz || 2500; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(geral); src.start();
  }

  function batida(forca) {
    if (!ctx) return;
    const dur = 0.4, buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = "lowpass"; f.frequency.value = 900; g.gain.value = Math.min(1, 0.3 + forca * 0.1);
    src.connect(f); f.connect(g); g.connect(geral); src.start();
    tom(60, 0.3, Math.min(0.8, 0.3 + forca * 0.08), "sine");
  }

  const seta = (liga) => estalo(0.25, liga ? 3200 : 2600, 0.02);
  const clique = () => tom(1800, 0.04, 0.06, "square");
  const cambio = () => { estalo(0.3, 900, 0.06); tom(140, 0.06, 0.1, "square"); };
  const erro = () => { tom(220, 0.12, 0.1, "square"); tom(180, 0.15, 0.1, "square", 0.12); };
  const sucesso = () => [523, 659, 784, 1046].forEach((f, i) => tom(f, 0.3, 0.15, "triangle", i * 0.12));
  // Bip curto e eletrônico de confirmação, sintetizado com Web Audio.
  const urna = () => { tom(1180, 0.085, 0.18, "square"); tom(1480, 0.055, 0.075, "sine", 0.018); };
  const caixa = () => [880, 1320].forEach((f, i) => tom(f, 0.15, 0.12, "sine", i * 0.1));
  const radar = () => { estalo(0.6, 4000, 0.08); tom(1200, 0.1, 0.1, "square", 0.05); };
  const limpador = () => estalo(0.08, 700, 0.18);
  // porta: trinco abrindo (clique metálico) ou batida surda fechando
  const porta = (abrindo) => { if (abrindo) { estalo(0.25, 2200, 0.03); tom(320, 0.05, 0.04, "square", 0.02); } else { estalo(0.7, 300, 0.12); tom(70, 0.18, 0.25, "sine"); estalo(0.2, 2400, 0.02); } };
  // passo: um "toc" curto e abafado; correndo, mais forte
  const passo = (forte) => estalo(forte ? 0.32 : 0.18, 380 + Math.random() * 160, 0.035);

  // Multidão: murmúrio contínuo, palmas e gritos curtos, sem fala política gravada.
  function prepararAudiosManifestacao(){
    if(audiosManifestacao.pt)return;
    audiosManifestacao.pt=new Audio("assets/audio/carreata do lula.mpeg");
    audiosManifestacao.pl=new Audio("assets/audio/carreata do bolsonaro.mpeg");
    for(const a of Object.values(audiosManifestacao)){a.loop=true;a.preload="auto";a.volume=0;}
  }
  function somManifestacao(intensidade,passo,tipo){
    if(!ctx)return;
    const v=Math.max(0,Math.min(1,intensidade));
    if(gMultidao)gMultidao.gain.setTargetAtTime(v*.02,ctx.currentTime,.3);
    prepararAudiosManifestacao();
    const chave=tipo==="pl"?"pl":tipo==="pt"?"pt":null;
    for(const [nome,a] of Object.entries(audiosManifestacao)){
      if(nome===chave && v>.025 && !mudo){
        if(a.paused)a.play().catch(()=>{});
        a.volume=Math.min(1,volume*v*.9);
      }else{
        a.volume=0;
        if(!a.paused){a.pause();a.currentTime=0;}
      }
    }
  }
  function alternarMudo() { mudo = !mudo; if (geral) geral.gain.value = mudo ? 0 : volume; return mudo; }
  function definirVolume(v) { volume = v; if (geral && !mudo) geral.gain.value = v; }

  // Baixo caminhante, acordes sincopados e melodia em quatro compassos.
  function jazz(i){
    const acorde=Math.floor(i/8), tempo=i%8;
    const nota=(n,d,v,t="sine",atraso=0)=>tom(440*2**((n-69)/12),d,v,t,atraso);
    if(i%2===0)nota([38,41,45,44,43,47,50,49,48,43,40,39,33,37,40,37][i/2],.34,.095,"triangle");
    if([1,4,7].includes(tempo))for(const n of [[53,60,64],[53,59,64],[52,59,62],[49,55,60]][acorde])
      nota(n,.25,.029,"triangle",tempo%2?.045:0);
    const mel=[69,72,76,0,74,72,69,0,71,0,74,76,77,0,74,71,67,71,72,0,76,79,76,0,73,0,76,72,69,0,67,64][i];
    if(mel)nota(mel,.3,.052,"sine",i%2?.045:0);
    if(i%2)estalo(.016,6500,.045);
  }
  function radio(i,p){
    const raiz=[38,43,40,36,45,41,37,42,39,44][i]+[0,8,3,10,0,5,8,7][(p>>4)%8];
    const n=(semi,t,v,w)=>tom(440*2**((raiz+semi-69)/12),t,v,w);
    if(p%4===0)n(0,.28,.09,"triangle");
    if(p%8===4)estalo(.028,1800,.1);
    if(p%4===2)estalo(.013,7200,.04);
    if(p%8===2)for(const a of [12,15,19])n(a,.36,.018,"sine");
    if(p%2===0 && p%32<28){
      const a=[12,15,19,22,24,27,24,19][(p/2*(1+i%3)+i+(p>>5))%8];
      n(a,.23,.03,i%2?"triangle":"sine");
    }
  }
  let canais,analisador,filtroGrave,espectro;
  function conectarSom(audios){
    iniciar();
    if(!ctx || analisador)return;
    filtroGrave=ctx.createBiquadFilter();filtroGrave.type="lowshelf";filtroGrave.frequency.value=140;
    analisador=ctx.createAnalyser();analisador.fftSize=512;analisador.smoothingTimeConstant=.5;
    espectro=new Uint8Array(analisador.frequencyBinCount);
    const compressor=ctx.createDynamicsCompressor();
    compressor.threshold.value=-9;
    filtroGrave.connect(analisador);analisador.connect(compressor);compressor.connect(geral);
    canais=audios.map(audio=>{
      const g=ctx.createGain();ctx.createMediaElementSource(audio).connect(g);g.connect(filtroGrave);return g;
    });
  }
  function pulso(grave,local=1,fm=1){
    if(!analisador)return 0;
    canais[0].gain.setTargetAtTime(local,ctx.currentTime,.055);
    canais[1].gain.setTargetAtTime(fm,ctx.currentTime,.055);
    filtroGrave.gain.setTargetAtTime(11*grave,ctx.currentTime,.08);
    analisador.getByteFrequencyData(espectro);
    return Math.max(0,(espectro[1]+espectro[2]-170)/340);
  }
  global.Som = { manifestacao:somManifestacao, raspar(f){estalo(.22*f,1450,.34);estalo(.16*f,4100,.19);tom(185,.21,.032*f,"sawtooth",0);}, buraco(f){tom(66,.15,.16*f,"sine",0);estalo(.13*f,250,.08);}, conectarSom,pulso,radio,jazz, disparo(){estalo(.46,3600,.08);estalo(.34,500,.27);tom(88,.16,.22,"triangle",0);}, iniciar, atualizar, batida, seta, clique, cambio, erro, sucesso, caixa, radar, limpador, porta, passo, urna, alternarMudo, definirVolume, VOZES };
})(window);
