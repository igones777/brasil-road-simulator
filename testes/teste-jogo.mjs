// Teste do jogo no Chrome sem janela (CDP): menu, novo jogo, direção com o
// teclado de verdade (Q/E/W/R, setas), câmeras, luzes, noite, GPS, posto,
// trabalho, radar, salvar/continuar e online (duas abas).
// Uso: node testes/teste-jogo.mjs [pasta-das-fotos]
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { join, extname, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.argv[2] || join(tmpdir(), "brs-fotos");
await mkdir(OUT, { recursive: true });
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const PORTA = 8771, DEPURA = 9341;
const srv = createServer(async (q, r) => {
  try { const u = decodeURIComponent(q.url.split("?")[0]); const p = join(RAIZ, u === "/" ? "index.html" : u); const d = await readFile(p); r.writeHead(200, { "content-type": TIPOS[extname(p)] || "application/octet-stream" }); r.end(d); }
  catch { r.writeHead(404); r.end(); }
}).listen(PORTA);
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--mute-audio", "--remote-debugging-port=" + DEPURA, "--user-data-dir=" + join(tmpdir(), "brs-cdp-" + Date.now()), "--no-first-run",
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--window-size=1280,720", "about:blank"], { stdio: "ignore" });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function abrirAba() {
  let alvo;
  for (let k = 0; k < 40 && !alvo; k++) { await espera(250); try { alvo = await (await fetch(`http://127.0.0.1:${DEPURA}/json/new?about:blank`, { method: "PUT" })).json(); } catch {} }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map(); const erros = [];
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") erros.push("EXCEÇÃO: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") erros.push("console.error: " + m.params.args.map((a) => a.value ?? a.description).join(" "));
  });
  const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error("eval: " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text) + "\n  em: " + expr.slice(0, 160)); return r.result?.result?.value; };
  await cdp("Runtime.enable"); await cdp("Page.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  return { cdp, ev, erros, ws };
}

const A = await abrirAba();
const { cdp, ev } = A;
const VK = { KeyQ: 81, KeyE: 69, KeyW: 87, KeyR: 82, KeyI: 73, Space: 32, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, KeyL: 76, KeyK: 75, KeyZ: 90, KeyX: 88, KeyB: 66, KeyP: 80, KeyC: 67, KeyH: 72, KeyF: 70, Escape: 27, KeyV: 86, KeyT: 84, ShiftLeft: 16 };
const tecla = async (code, tipo) => cdp("Input.dispatchKeyEvent", { type: tipo, code, key: code.replace(/^Key/, "").toLowerCase(), windowsVirtualKeyCode: VK[code] || 0 });
const segurar = (c) => tecla(c, "keyDown"), soltar = (c) => tecla(c, "keyUp");
const apertar = async (c) => { await segurar(c); await espera(40); await soltar(c); await espera(40); };
const foto = async (nome) => {
  // o navegador sem janela não captura o WebGL direto: copia o canvas para uma imagem
  await ev(`(() => { const c = document.querySelector("#palco canvas"); if (!c) return; let i = document.getElementById("__foto"); if (!i) { i = document.createElement("img"); i.id = "__foto"; i.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none"; document.getElementById("palco").appendChild(i); } i.src = c.toDataURL("image/png"); })()`);
  await espera(150);
  const r = await cdp("Page.captureScreenshot", { format: "png" });
  await writeFile(join(OUT, nome + ".png"), Buffer.from(r.result.data, "base64"));
  await ev(`document.getElementById("__foto") && document.getElementById("__foto").remove()`);
};
const carro = () => ev(`(() => { const c = __jogo.carro; return { x: c.x, z: c.z, v: c.v * 3.6, marcha: c.marcha, rpm: c.rpm, motor: c.motorLigado, comb: c.combustivel, freioMao: c.freioMao, emb: c.embreagem, dano: c.dano, luzes: c.luzes }; })()`);
// espera passar N segundos DO JOGO (no Chrome sem placa de vídeo o jogo roda devagar)
const esperarSim = async (seg) => { const r0 = await ev(`__jogo.relogio`); for (let k = 0; k < 1500; k++) { await espera(80); if ((await ev(`__jogo.relogio`)) - r0 >= seg) return; } throw new Error("o jogo não avançou"); };
const aguardar = async (aba, cond, seg = 60) => { for (let k = 0; k < seg * 4; k++) { try { if (await aba.ev(cond)) return true; } catch {} await espera(250); } throw new Error("tempo esgotado esperando: " + cond); };
const passos = [];
const passo = async (nome, fn) => { const t0 = Date.now(); try { await fn(); passos.push("ok   " + nome + " (" + ((Date.now() - t0) / 1000).toFixed(1) + " s)"); } catch (e) { passos.push("ERRO " + nome + ": " + e.message); } };
const checar = (c, msg) => { if (!c) throw new Error(msg); };

await cdp("Page.navigate", { url: `http://127.0.0.1:${PORTA}/?teste&pular=2` });
await espera(2500);

await passo("menu principal aparece", async () => {
  checar(await ev(`!document.getElementById("telaMenu").classList.contains("escondida")`), "menu escondido");
  const botoes = await ev(`[...document.querySelectorAll("#telaMenu button")].map(b => b.textContent)`);
  checar(botoes.length === 7, "botões: " + botoes);
  await foto("01-menu");
});

await passo("novo jogo: criação do motorista e entrada no mapa", async () => {
  await ev(`document.getElementById("mNovo").click()`);
  await ev(`document.getElementById("nNome").value = "Igones"; document.getElementById("nCor").value = "#1f6fb2"; document.getElementById("nCambio").value = "manual"; document.getElementById("nComecar").click()`);
  for (let k = 0; k < 60; k++) { await espera(250); if (await ev(`!!(window.__jogo && __jogo.cena && !document.getElementById("hud").classList.contains("escondida"))`)) break; }
  checar(await ev(`!document.getElementById("hud").classList.contains("escondida")`), "HUD não apareceu");
  await espera(1500);
  const info = await ev(`__jogo.cena.info()`);
  console.log("   render:", JSON.stringify(info));
  const c = await carro();
  checar(!c.motor && c.marcha === "N" && c.freioMao, "estado inicial errado " + JSON.stringify(c));
  checar((await ev(`__jogo.J.dinheiro`)) === 5000, "dinheiro inicial");
  await foto("02-cockpit-inicio");
});

await passo("partida com embreagem (Q + I) e 1ª marcha (Q + E)", async () => {
  await segurar("KeyQ"); await espera(100);
  await apertar("KeyI"); await esperarSim(1.2);
  let c = await carro();
  checar(c.motor && c.rpm > 600, "motor não ligou: " + JSON.stringify(c));
  await apertar("KeyE"); await espera(150);
  c = await carro();
  checar(c.marcha === "1", "não engatou a 1ª: " + c.marcha);
  await apertar("Space");   // solta o freio de mão
  await soltar("KeyQ");
  await segurar("ArrowUp"); await esperarSim(3.5);
  c = await carro();
  checar(c.v > 15 && c.motor, "não andou em 1ª: " + c.v.toFixed(1) + " km/h motor " + c.motor);
  console.log("   1ª: " + c.v.toFixed(1) + " km/h, " + Math.round(c.rpm) + " rpm");
});

await passo("troca para 2ª e 3ª (Q + E) acelerando", async () => {
  for (const m of ["2", "3"]) {
    await soltar("ArrowUp"); await segurar("KeyQ"); await espera(80); await apertar("KeyE"); await soltar("KeyQ"); await segurar("ArrowUp"); await esperarSim(4);
    const c = await carro();
    checar(c.marcha === m && c.motor, "marcha " + c.marcha + " motor " + c.motor);
    console.log("   " + m + "ª: " + c.v.toFixed(1) + " km/h, " + Math.round(c.rpm) + " rpm");
  }
  await foto("03-dirigindo-3a");
});

await passo("volante gira e o carro vira (←)", async () => {
  const a0 = await ev(`__jogo.carro.ang`);
  await segurar("ArrowLeft"); await esperarSim(0.9);
  const vol = await ev(`__jogo.cena.cockpit && __jogo.carro.direcao`);
  await soltar("ArrowLeft"); await esperarSim(0.3);
  const a1 = await ev(`__jogo.carro.ang`);
  checar(vol < -0.02 && Math.abs(a1 - a0) > 0.02, "direção " + vol + " ângulo " + (a1 - a0));
});

await passo("setas (Z/X), farol (L), alto (K), alerta (B), limpador (P)", async () => {
  await apertar("KeyZ"); let c = await carro(); checar(c.luzes.seta === -1, "seta esq");
  await apertar("KeyX"); c = await carro(); checar(c.luzes.seta === 1, "seta dir");
  await apertar("KeyX"); c = await carro(); checar(c.luzes.seta === 0, "seta desliga");
  await apertar("KeyL"); await apertar("KeyK"); c = await carro(); checar(c.luzes.farol === 1 && c.luzes.alto, "faróis");
  await apertar("KeyB"); c = await carro(); checar(c.luzes.alerta, "alerta");
  await apertar("KeyB"); await apertar("KeyP"); c = await carro(); checar(c.luzes.limpador === 1, "limpador");
  await apertar("KeyP"); await apertar("KeyP");
  await apertar("KeyK");
});

await passo("frear até parar sem embreagem em 3ª: o motor morre", async () => {
  await soltar("ArrowUp"); await segurar("ArrowDown"); await esperarSim(6); await soltar("ArrowDown"); await esperarSim(0.5);
  const c = await carro();
  checar(Math.abs(c.v) < 1 && !c.motor, "v " + c.v + " motor " + c.motor);
  const ev2 = await ev(`__jogo.diag.eventos.slice(-6).join(" | ")`);
  checar(/morreu/i.test(ev2), "sem aviso de motor morto: " + ev2);
});

await passo("ré (Q + R) anda para trás", async () => {
  await segurar("KeyQ"); await apertar("KeyI"); await esperarSim(1.2);
  await apertar("KeyW"); await apertar("KeyW"); await apertar("KeyW"); // reduz até N
  await apertar("KeyR"); await soltar("KeyQ"); await espera(200);
  await segurar("ArrowUp"); await esperarSim(2); await soltar("ArrowUp");
  const c = await carro();
  checar(c.marcha === "R" && c.v < -2, "ré: " + c.marcha + " " + c.v.toFixed(1));
  await segurar("ArrowDown"); await esperarSim(1.5); await soltar("ArrowDown");
  await segurar("KeyQ"); await apertar("KeyE"); await soltar("KeyQ");   // R → 1ª? (sobe sai da ré)
});

await passo("7 câmeras (C) com fotos", async () => {
  for (let i = 0; i < 7; i++) {
    const id = await ev(`__jogo.modoCam`);
    await espera(400);
    await foto("04-camera-" + (i + 1) + "-" + id);
    await apertar("KeyC");
  }
  checar((await ev(`__jogo.modoCam`)) === "interna", "não voltou para a interna");
});

await passo("GPS: rota até Campinas com instrução e ETA", async () => {
  await ev(`__jogo.definirDestino({ cidade: __jogo.M.porId.ca })`);
  await espera(600);
  const g = await ev(`({ ins: document.getElementById("hInstrucao").textContent, info: document.getElementById("hRotaInfo").textContent, passos: __jogo.rota.passos.length })`);
  console.log("   GPS:", g.ins, "|", g.info);
  checar(/rotatória/.test(g.ins) && /min/.test(g.info), "instrução " + JSON.stringify(g));
  await foto("05-gps-painel");
});

await passo("dirigir na rodovia em 4ª/5ª por 12 s (trânsito em volta)", async () => {
  await ev(`(() => { const c = __jogo.carro, M = __jogo.M, e = M.porId.zv2, p = M.pontoFaixa(e, 400, 1, 0); Object.assign(c, { x: p.x, z: p.z, ang: p.ang, v: 80 / 3.6, marcha: "4", motorLigado: true, freioMao: false, direcao: 0 }); })()`);
  await segurar("ArrowUp"); await esperarSim(3);
  await soltar("ArrowUp"); await segurar("KeyQ"); await apertar("KeyE"); await soltar("KeyQ"); await segurar("ArrowUp");
  await esperarSim(9); await soltar("ArrowUp");
  const c = await carro();
  const d = JSON.parse((await ev(`document.getElementById("diagnostico").textContent`)).replace(/^DIAG|FIMDIAG$/g, ""));
  console.log("   " + c.marcha + "ª " + c.v.toFixed(0) + " km/h · trânsito " + d.trafego + " · fps de teste, quadros " + d.quadros);
  checar(c.marcha === "5" && c.v > 55 && c.motor, "5ª: " + JSON.stringify(c));   // sem ninguém no volante o carro pode sair da pista numa curva
  checar(d.trafego > 10, "pouco trânsito: " + d.trafego);
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC");
  await foto("06-rodovia-externa");
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC");
});

await passo("noite: faróis e cidade acesa", async () => {
  await ev(`(() => { __jogo.J.minutos = 21 * 60; const c = __jogo.carro, M = __jogo.M, e = M.porId.zv3, p = M.pontoFaixa(e, e.L - 260, 1, 0); Object.assign(c, { x: p.x, z: p.z, ang: p.ang, v: 0 }); })()`);
  await espera(800);
  checar((await ev(`__jogo.cena.noite()`)) > 0.8, "não ficou de noite");
  await foto("07-noite-interna");
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC"); await espera(500);
  await foto("08-noite-externa");
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC");
  await ev(`__jogo.J.minutos = 10 * 60`);
});

await passo("radar multa excesso de velocidade", async () => {
  const antes = await ev(`__jogo.J.dinheiro`);
  await ev(`(() => { const c = __jogo.carro, M = __jogo.M, r = M.radares.find(r => r.dir === 1), p = M.pontoFaixa(r.e, r.s - 60, 1, 0); Object.assign(c, { x: p.x, z: p.z, ang: p.ang, v: r.e.vel / 3.6 + 12, marcha: "5", motorLigado: true }); })()`);
  await segurar("ArrowUp"); await esperarSim(3); await soltar("ArrowUp");
  const depois = await ev(`__jogo.J.dinheiro`);
  const multas = await ev(`__jogo.diag.multas`);
  checar(depois < antes && multas.length, "sem multa: " + antes + " → " + depois);
  console.log("   multa:", multas.join("; "), "→ R$", (antes - depois).toFixed(2));
});

await passo("posto: parar, desligar, abastecer etanol (F)", async () => {
  await ev(`(() => { const c = __jogo.carro, p = __jogo.M.postos[0].paradas[0]; Object.assign(c, { x: p.x, z: p.z, ang: p.ang, v: 0, marcha: "N" }); })()`);
  await espera(300);
  await apertar("KeyI"); await espera(200);
  checar(!(await carro()).motor, "motor não desligou");
  const antes = await ev(`({ d: __jogo.J.dinheiro, l: __jogo.carro.combustivel })`);
  await apertar("KeyF"); await espera(200);
  checar(await ev(`!document.getElementById("telaPainel").classList.contains("escondida")`), "painel do posto não abriu");
  await foto("09-posto-painel");
  await ev(`document.querySelector('[data-acao="abastecer"][data-x="etanol|10"]').click()`);
  await esperarSim(5.5);
  const depois = await ev(`({ d: __jogo.J.dinheiro, l: __jogo.carro.combustivel })`);
  console.log("   " + antes.l.toFixed(1) + " L → " + depois.l.toFixed(1) + " L · R$ " + antes.d.toFixed(2) + " → R$ " + depois.d.toFixed(2));
  checar(depois.l > antes.l + 9.5 && depois.d < antes.d - 40, "abastecimento");
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC"); await espera(300);
  await foto("10-posto-externa");
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC");
});

await passo("trabalho: aceitar, coletar e entregar (vaga + freio de mão)", async () => {
  await apertar("KeyJ"); await espera(200);
  checar(await ev(`document.querySelectorAll('[data-acao="aceitarTrab"]').length >= 3`), "sem ofertas");
  await foto("11-trabalhos");
  await ev(`document.querySelector('[data-acao="aceitarTrab"]').click()`);
  const t = await ev(`({ etapa: __jogo.J.trabalho.etapa, o: __jogo.J.trabalho.origem, d: __jogo.J.trabalho.destino, pag: __jogo.J.trabalho.pagamento })`);
  checar(t.etapa === "coletar", "etapa");
  const ir = (i) => ev(`(() => { const v = __jogo.M.vagas[${i}], c = __jogo.carro; Object.assign(c, { x: v.x, z: v.z, ang: v.ang, v: 0, freioMao: false }); })()`);
  await ir(t.o); await espera(300);
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC"); await espera(300);
  await foto("12-vaga-coleta");
  await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC"); await apertar("KeyC");
  await apertar("Space"); await esperarSim(3.2);
  checar((await ev(`__jogo.J.trabalho && __jogo.J.trabalho.etapa`)) === "entregar", "não coletou");
  const antes = await ev(`__jogo.J.dinheiro`);
  await ir(t.d); await apertar("Space"); await esperarSim(3.2);
  const depois = await ev(`__jogo.J.dinheiro`);
  checar(!(await ev(`__jogo.J.trabalho`)) && depois > antes, "não pagou: " + antes + " → " + depois);
  console.log("   pagamento R$ " + (depois - antes).toFixed(2) + " (oferta R$ " + t.pag + ")");
});

await passo("corrida de app: passageiro reclama da freada e dá nota", async () => {
  const notas0 = await ev(`__jogo.J.app.notas.length`);
  // corrida Pop entre dois centros de entrega
  await ev(`(() => { const j = __jogo, M = j.M, o = M.vagas[0], d = M.vagas.find((v) => v.cidade !== o.cidade);
    j.J.trabalho = { tipo: "corrida", nome: "Corrida de app · Pop", icone: "📱", item: "um passageiro", pagamento: 120, prazo: 400, fragil: 0.5, app: true, exigencia: 1, veiculos: ["carro"],
      origem: M.vagas.indexOf(o), destino: M.vagas.indexOf(d), origemNome: o.lote.nome, destinoNome: d.lote.nome, etapa: "coletar", tempo: 0, danoInicio: 0, parado: 0 }; })()`);
  const ir = (i) => ev(`(() => { const v = __jogo.M.vagas[${i}], c = __jogo.carro; Object.assign(c, { x: v.x, z: v.z, ang: v.ang, v: 0, freioMao: true }); })()`);
  const t = await ev(`({ o: __jogo.J.trabalho.origem, d: __jogo.J.trabalho.destino })`);
  await ir(t.o); await esperarSim(3.2);
  checar(await ev(`__jogo.J.trabalho.etapa === "entregar" && !!__jogo.J.trabalho.av`), "passageiro não embarcou");
  // freada brusca no meio da estrada
  await ev(`(() => { const c = __jogo.carro, p = __jogo.M.pontoFaixa(__jogo.M.porId.zv1, 900, 1, 0); Object.assign(c, { x: p.x, z: p.z, ang: p.ang, v: 22, freioMao: false, marcha: "3", embreagem: false, motorLigado: true }); })()`);
  await segurar("ArrowDown"); await esperarSim(1.5); await soltar("ArrowDown");
  const nota = await ev(`__jogo.J.trabalho.av.nota`);
  const falou = await ev(`__jogo.diag.eventos.some((e) => /^passageiro:/.test(e))`);
  checar(nota < 5 && falou, "passageiro não reclamou da freada (nota " + nota + ")");
  await foto("12b-corrida-app");
  const antes = await ev(`__jogo.J.dinheiro`);
  await ir(t.d); await esperarSim(3.2);
  checar(!(await ev(`__jogo.J.trabalho`)) && (await ev(`__jogo.J.app.notas.length`)) === notas0 + 1, "corrida não terminou com nota");
  console.log("   nota do passageiro: " + (await ev(`__jogo.J.app.notas.slice(-1)[0]`)) + "★ · pago R$ " + ((await ev(`__jogo.J.dinheiro`)) - antes).toFixed(2));
});

await passo("manobrista: turno no hotel, estacionar o carro do hóspede e voltar pro seu", async () => {
  const meu = await ev(`__jogo.carro.modeloId`);
  await ev(`(() => { const h = __jogo.M.hoteis[0], c = __jogo.carro; Object.assign(c, { x: h.entrada.x, z: h.entrada.z, ang: h.ang, v: 0, freioMao: true }); })()`);
  await esperarSim(0.5);
  checar((await ev(`__jogo.M.ondeEsta(__jogo.carro.x, __jogo.carro.z).tipo`)) === "hotel", "não está no hotel");
  await apertar("KeyF"); await espera(200);
  checar(await ev(`!!document.querySelector('[data-acao="comecarTurno"]')`), "painel do hotel sem botão de turno");
  await foto("12c-hotel-painel");
  await ev(`document.querySelector('[data-acao="comecarTurno"]').click()`);
  checar(await ev(`!!(__jogo.manobra && __jogo.manobra.atual)`), "turno não começou");
  await ev(`__jogo.trocarCamera(3)`);
  await esperarSim(0.5);
  await foto("12d-hotel-manobrista");
  const din0 = await ev(`__jogo.J.dinheiro`);
  // faz 2 serviços: põe o carro no alvo, freio de mão, motor desligado
  for (let k = 0; k < 2; k++) {
    const tipo = await ev(`__jogo.manobra.atual.tipo`);
    await ev(`(() => { const a = __jogo.manobra.atual.alvo, c = __jogo.carro; Object.assign(c, { x: a.x, z: a.z, ang: a.ang, v: 0, freioMao: true, motorLigado: false }); })()`);
    await esperarSim(2);
    checar((await ev(`__jogo.manobra.feitos`)) === k + 1, "serviço " + (k + 1) + " (" + tipo + ") não concluiu");
    console.log("   serviço " + (k + 1) + ": " + tipo);
  }
  checar((await ev(`__jogo.J.dinheiro`)) > din0, "não pagou o manobrista");
  // salvar no meio do turno guarda o SEU carro
  checar((await ev(`__jogo.fotografar().carro.modelo`)) === meu, "salvou o carro do hóspede");
  await ev(`__jogo.encerrarTurno("largou")`);
  const vf = await ev(`(() => { const v = __jogo.M.hoteis[0].vagaFunc, c = __jogo.carro; return { modelo: c.modeloId, d: Math.hypot(c.x - v.x, c.z - v.z) }; })()`);
  checar(!(await ev(`__jogo.manobra`)) && vf.modelo === meu && vf.d < 0.5, "não voltou pro próprio carro: " + JSON.stringify(vf));
  await ev(`__jogo.trocarCamera(0)`);
  console.log("   ganho no turno: R$ " + ((await ev(`__jogo.J.dinheiro`)) - din0).toFixed(2));
});

await passo("garagem 3D: catálogo dos 20 brasileiros, busca, cor, 360°, andar a pé e sair dirigindo", async () => {
  await ev(`(() => { __jogo.carro.v = 0; __jogo.abrirGaragem(null); })()`);
  await aguardar(A, `__jogo.emGaragem && !!__jogo.garagem3d`, 5);
  const totalCards = await ev(`document.querySelectorAll("#gLista .gCard").length`);
  checar(totalCards === 23, "esperava 23 veículos na garagem, veio " + totalCards);
  await ev(`(() => { const inp = document.getElementById("gBusca"); inp.value = "Maverick"; inp.dispatchEvent(new Event("input")); })()`);
  const filtrados = await ev(`document.querySelectorAll("#gLista .gCard").length`);
  checar(filtrados === 1, "busca por Maverick deveria retornar 1, veio " + filtrados);
  await ev(`document.querySelector("#gLista .gCard").click()`);
  checar((await ev(`__jogo.garagem3d.modelo`)) === "maverick_gt_1974", "não selecionou Maverick GT V8");
  await ev(`__jogo.aplicarCorGaragem("#00aa55")`);
  checar((await ev(`__jogo.garagem3d.cor`)) === "#00aa55", "cor não aplicada");
  await ev(`document.getElementById("gCamFora").click()`);
  await espera(400);
  await foto("12e-garagem-360-fora");
  await ev(`document.getElementById("gCamDentro").click()`);
  await espera(400);
  await foto("12f-garagem-360-dentro");
  await ev(`document.getElementById("gCamPe").click()`);
  const p0 = await ev(`({ x: __jogo.garagem3d.pe.x, z: __jogo.garagem3d.pe.z })`);
  await segurar("KeyW"); await espera(700); await soltar("KeyW");
  const p1 = await ev(`({ x: __jogo.garagem3d.pe.x, z: __jogo.garagem3d.pe.z })`);
  checar(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.4, "personagem não andou na garagem");
  await ev(`document.getElementById("gPorta").click()`);
  await espera(500);
  checar(await ev(`__jogo.garagem3d.portaAberta`), "porta não abriu na garagem");
  await foto("12g-garagem-ape-porta");
  await ev(`__jogo.entrarESairGaragem()`);
  await aguardar(A, `!__jogo.emGaragem`, 5);
  checar((await ev(`__jogo.carro.modeloId`)) === "maverick_gt_1974", "não saiu dirigindo o Maverick GT V8");
  checar((await ev(`__jogo.J.garagem.maverick_gt_1974.cor`)) === "#00aa55", "cor personalizada não ficou salva");
});

await passo("guincho leva ao posto e cobra", async () => {
  const antes = await ev(`__jogo.J.dinheiro`);
  await ev(`__jogo.chamarGuincho()`);
  const onde = await ev(`__jogo.M.ondeEsta(__jogo.carro.x, __jogo.carro.z).tipo`);
  checar(onde === "posto" && (await ev(`__jogo.J.dinheiro`)) < antes, "guincho: " + onde);
});

await passo("a pé: sair do carro (T), andar, correr, pular, trocar a visão e entrar de novo", async () => {
  await ev(`(() => { const c = __jogo.carro, M = __jogo.M, r = M.ruas.find((x) => x.cidade.id === "ca"), p = M.pontoFaixa(r, 30, 1, 0); Object.assign(c, { x: p.x, z: p.z, ang: p.ang, v: 0 }); })()`);
  await espera(400);
  await segurar("KeyT"); await espera(120); await soltar("KeyT");
  await aguardar(A, `!!__jogo.ape`, 5);
  const p0 = await ev(`({ x: __jogo.ape.x, z: __jogo.ape.z })`);
  await segurar("ShiftLeft"); await segurar("ArrowUp"); await esperarSim(2.5); await soltar("ArrowUp"); await soltar("ShiftLeft");
  await segurar("Space"); await esperarSim(0.1); await soltar("Space"); await esperarSim(0.2);
  checar((await ev(`__jogo.ape.pulos || 0`)) >= 1, "não pulou com Espaço");
  const p1 = await ev(`({ x: __jogo.ape.x, z: __jogo.ape.z, onde: __jogo.M.ondeEsta(__jogo.ape.x, __jogo.ape.z).tipo })`);
  const andou = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  checar(andou > 2, "não andou: " + andou.toFixed(1) + " m");
  for (const k of [0, 1, 2]) { await segurar("KeyC"); await espera(80); await soltar("KeyC"); await espera(500); await foto("a-pe-" + k); }
  await ev(`(() => { const c = __jogo.carro, a = __jogo.ape; a.x = c.x + Math.sin(c.ang) * 1.8; a.z = c.z - Math.cos(c.ang) * 1.8; })()`);
  await segurar("KeyT"); await espera(120); await soltar("KeyT");
  await aguardar(A, `!__jogo.ape`, 5);
  console.log("   andou a pé: " + andou.toFixed(1) + " m (" + p1.onde + ")");
});

await passo("salvar, recarregar a página e continuar", async () => {
  await ev(`(() => { const c = __jogo.carro, M = __jogo.M, p = M.pontoFaixa(M.porId.pj, 900, -1, 0); Object.assign(c, { x: p.x, z: p.z, ang: p.ang, v: 0 }); })()`);
  const antes = await ev(`({ x: __jogo.carro.x, d: __jogo.J.dinheiro })`);
  await ev(`(async () => { const J = __jogo.J, c = __jogo.carro; J.carro = { x: c.x, z: c.z, ang: c.ang, marcha: c.marcha, combustivel: c.combustivel, odometro: c.odometro, dano: c.dano, danoMotor: c.danoMotor, freioMao: c.freioMao, motorLigado: false }; return Salvar.gravar(J); })()`);
  await ev(`window.__paginaVelha = true`);
  await cdp("Page.navigate", { url: `http://127.0.0.1:${PORTA}/?teste&pular=2` });
  // espera a página nova de verdade (senão o clique pode cair na página antiga, que ainda está aberta)
  await aguardar(A, `!window.__paginaVelha && !!window.__jogo && !!(document.getElementById("mContinuar") && !document.getElementById("mContinuar").disabled)`, 60).catch(() => {});
  checar(!(await ev(`document.getElementById("mContinuar").disabled`)), "Continuar desabilitado");
  await ev(`document.getElementById("mContinuar").click()`);
  await aguardar(A, `!!(window.__jogo && __jogo.carro && !document.getElementById("hud").classList.contains("escondida"))`);
  await espera(800);
  const depois = await ev(`({ x: __jogo.carro.x, d: __jogo.J.dinheiro })`);
  checar(Math.abs(depois.x - antes.x) < 1 && Math.abs(depois.d - antes.d) < 0.01, "não restaurou: " + JSON.stringify(antes) + " / " + JSON.stringify(depois));
});

await passo("online: duas abas se veem (canal local)", async () => {
  const B = await abrirAba();
  await B.cdp("Page.navigate", { url: `http://127.0.0.1:${PORTA}/?teste&pular=3&semTrafego` });
  await espera(2500);
  await ev(`(async () => { __jogo.iniciarJogo(__jogo.novaPartida({ nome: "Jogador A", cor: "#ff0000" }), "local"); })()`);
  await aguardar(B, `!!window.__jogo`);
  await B.ev(`(async () => { __jogo.iniciarJogo(__jogo.novaPartida({ nome: "Jogador B", cor: "#00ff00" }), "local"); })()`);
  await aguardar(A, `!!(__jogo.rede && /abas/.test(__jogo.rede.status))`);
  await aguardar(B, `!!(__jogo.rede && /abas/.test(__jogo.rede.status) && __jogo.carro)`, 90);
  await B.ev(`(() => { const c = __jogo.carro, A = __jogo.M.inicio; Object.assign(c, { x: A.x + Math.cos(A.ang) * 12, z: A.z + Math.sin(A.ang) * 12 }); })()`);
  await aguardar(A, `__jogo.rede.lista().length > 0`, 30); await aguardar(B, `__jogo.rede.lista().length > 0`, 30);
  const viA = await ev(`__jogo.rede.lista().map(r => r.nome)`), viB = await B.ev(`__jogo.rede.lista().map(r => r.nome)`);
  checar(viA.includes("Jogador B") && viB.includes("Jogador A"), "A vê " + viA + " / B vê " + viB);
  await foto("13-online-a-ve-b");
  B.ws.close();
});

await passo("online pelo servidor WebSocket (servidor/servidor.js)", async () => {
  const srv2 = spawn(process.execPath, [join(RAIZ, "servidor", "servidor.js")], { env: { ...process.env, PORT: "8097" }, stdio: "ignore" });
  await espera(900);
  try {
    await ev(`(async () => { __jogo.iniciarJogo(__jogo.novaPartida({ nome: "Jogador A", cor: "#ff0000" }), "ws://127.0.0.1:8097/ws"); })()`);
    await aguardar(A, `!!(__jogo.rede && __jogo.rede.status === "online")`);
    const amigo = new WebSocket("ws://127.0.0.1:8097/ws");
    await new Promise((r) => (amigo.onopen = r));
    amigo.send(JSON.stringify({ t: "oi", id: "amigo", nome: "Amigo", cor: "#00aaff" }));
    const recebeu = [];
    amigo.onmessage = (e) => recebeu.push(JSON.parse(e.data));
    const M0 = await ev(`({ x: __jogo.M.inicio.x, z: __jogo.M.inicio.z, ang: __jogo.M.inicio.ang })`);
    for (let k = 0; k < 15; k++) { amigo.send(JSON.stringify({ t: "estado", nome: "Amigo", cor: "#00aaff", x: M0.x + Math.cos(M0.ang) * 10, z: M0.z + Math.sin(M0.ang) * 10, ang: M0.ang, v: 0 })); await espera(150); }
    const ve = await ev(`__jogo.rede.lista().map(r => r.nome)`);
    checar(ve.includes("Amigo"), "o jogo não vê o amigo: " + ve + " status " + (await ev(`__jogo.rede.status`)));
    checar(recebeu.some((m) => m.t === "estado" && m.nome === "Jogador A"), "o amigo não recebe o jogador");
    await foto("13b-online-servidor");
    amigo.close();
  } finally { srv2.kill(); }
});

await passo("menu no celular (400 px)", async () => {
  await cdp("Emulation.setDeviceMetricsOverride", { width: 400, height: 800, deviceScaleFactor: 1, mobile: true });
  await ev(`__jogo.abrirMenu()`); await espera(500);
  const largura = await ev(`document.documentElement.scrollWidth`);
  checar(largura <= 400, "largura " + largura);
  await foto("14-menu-celular");
});

const erros = A.erros.concat(await ev(`__jogo.diag.erros`));
console.log("\n" + passos.join("\n"));
console.log(erros.length ? "\nERROS NO NAVEGADOR:\n" + [...new Set(erros)].slice(0, 15).join("\n") : "\nSem erros no navegador.");
console.log("Fotos em:", OUT);
chrome.kill(); srv.close();
process.exit(passos.some((p) => p.startsWith("ERRO")) || erros.length ? 1 : 0);
