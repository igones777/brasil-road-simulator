// =====================================================================
//  ÁUDIO — tudo gerado na hora (Web Audio, sem arquivos): motor que
//  acompanha o giro, motor de arranque, vento, pneu cantando, buzina,
//  seta (tique-taque), limpador, batida, sirene e avisos.
// =====================================================================
(function (global) {
  "use strict";
  let ctx = null, geral = null, mudo = false, volume = 0.7;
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
    const gB = ctx.createGain(); gB.gain.value = 0.35;
    motorA.connect(filtro); motorB.connect(gB); gB.connect(filtro); filtro.connect(gMotor); gMotor.connect(geral);
    motorA.start(); motorB.start();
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
    for (const f of [415, 330]) { const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = f; o.connect(gBuzina); o.start(); }
    const fBz = ctx.createBiquadFilter(); fBz.type = "lowpass"; fBz.frequency.value = 2200;
    gBuzina.connect(fBz); fBz.connect(geral);
    buzinaO = true;
    // sirene (viatura por perto)
    gSirene = ctx.createGain(); gSirene.gain.value = 0;
    sirene = ctx.createOscillator(); sirene.type = "triangle"; sirene.frequency.value = 700;
    sirene.connect(gSirene); gSirene.connect(geral); sirene.start();
  }

  // c = carro do jogador; amb = {interna (câmera dentro), dt}
  function atualizar(c, amb) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const ligado = c.motorLigado && !amb.pausado;
    const giro = Math.max(0.3, c.rpm / 1000);
    const tom = amb.tom || 1;   // muscle: ronco grave · moto: mais agudo
    motorA.frequency.setTargetAtTime(giro * 30 * tom, t, 0.05);
    motorB.frequency.setTargetAtTime(giro * 15 * tom, t, 0.05);
    filtro.frequency.setTargetAtTime(250 + giro * 180 + (c.acelerador || 0) * 600, t, 0.06);
    const abafado = amb.interna ? 0.75 : 1;
    gMotor.gain.setTargetAtTime(ligado ? (0.045 + (c.acelerador || 0) * 0.05 + giro * 0.004) * abafado : 0, t, 0.08);
    const kmh = Math.abs(c.v) * 3.6;
    gVento.gain.setTargetAtTime(amb.pausado ? 0 : Math.min(0.12, (kmh / 160) * 0.12) * (amb.interna ? 0.6 : 1), t, 0.2);
    fVento.frequency.setTargetAtTime(300 + kmh * 6, t, 0.2);
    gPneu.gain.setTargetAtTime(!amb.pausado && c.derrapando && kmh > 10 ? 0.07 : 0, t, 0.05);
    gArranque.gain.setTargetAtTime(c.partida > 0 && !amb.pausado ? 0.12 : 0, t, 0.03);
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
  const caixa = () => [880, 1320].forEach((f, i) => tom(f, 0.15, 0.12, "sine", i * 0.1));
  const radar = () => { estalo(0.6, 4000, 0.08); tom(1200, 0.1, 0.1, "square", 0.05); };
  const limpador = () => estalo(0.08, 700, 0.18);

  function alternarMudo() { mudo = !mudo; if (geral) geral.gain.value = mudo ? 0 : volume; return mudo; }
  function definirVolume(v) { volume = v; if (geral && !mudo) geral.gain.value = v; }

  global.Som = { iniciar, atualizar, batida, seta, clique, cambio, erro, sucesso, caixa, radar, limpador, alternarMudo, definirVolume };
})(window);
