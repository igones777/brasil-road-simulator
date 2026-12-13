// =====================================================================
//  SERVIDOR DO MODO ONLINE — serve o jogo (os arquivos da pasta acima)
//  e repassa a posição de cada jogador para os outros (WebSocket /ws).
//
//  Uso:   cd servidor
//         npm install
//         npm start            (porta 8080; outra: PORT=9000 npm start)
//  Os amigos abrem  http://SEU-IP:8080  e clicam em "Jogar online".
// =====================================================================
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORTA = Number(process.env.PORT) || 8080;
const RAIZ = path.resolve(__dirname, "..");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".md": "text/plain; charset=utf-8" };

const servidor = http.createServer((req, res) => {
  let caminho = decodeURIComponent((req.url || "/").split("?")[0]);
  if (caminho === "/") caminho = "/index.html";
  const arquivo = path.resolve(RAIZ, "." + caminho);
  // não deixa sair da pasta do jogo nem servir a pasta do servidor
  if (!arquivo.startsWith(RAIZ + path.sep) || arquivo.startsWith(path.join(RAIZ, "servidor"))) { res.writeHead(403); res.end("Proibido"); return; }
  fs.readFile(arquivo, (err, dados) => {
    if (err) { res.writeHead(404); res.end("Não encontrado"); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(arquivo)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(dados);
  });
});

const wss = new WebSocketServer({ server: servidor, path: "/ws", maxPayload: 4096 });
const jogadores = new Map();   // ws -> {id, nome}

wss.on("connection", (ws) => {
  ws.on("message", (bruto) => {
    let msg;
    try { msg = JSON.parse(bruto); } catch (e) { return; }
    if (!msg || typeof msg !== "object") return;
    if (msg.t === "oi") {
      const id = String(msg.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 12) || Math.random().toString(36).slice(2, 10);
      jogadores.set(ws, { id, nome: String(msg.nome || "Motorista").slice(0, 16) });
      ws.send(JSON.stringify({ t: "bemvindo", id, online: jogadores.size }));
      console.log("+ entrou:", jogadores.get(ws).nome, "(" + jogadores.size + " online)");
      return;
    }
    const j = jogadores.get(ws);
    if (!j || msg.t !== "estado") return;
    // repassa só os campos esperados
    const saida = JSON.stringify({
      t: "estado", id: j.id, nome: String(msg.nome || j.nome).slice(0, 16), cor: String(msg.cor || "#888888").slice(0, 7),
      x: +msg.x || 0, z: +msg.z || 0, ang: +msg.ang || 0, dobra: Math.max(-1.31, Math.min(1.31, +msg.dobra || 0)), v: +msg.v || 0, direcao: +msg.direcao || 0,
      freando: !!msg.freando, seta: msg.seta | 0, alerta: !!msg.alerta, farol: !!msg.farol,
      aPe: !!msg.aPe, carona: typeof msg.carona==="string" ? msg.carona.slice(0,24) : "",
      modelo: /^[a-zA-Z0-9_]{2,24}$/.test(msg.modelo) ? msg.modelo : "hatch",
    });
    for (const outro of wss.clients) if (outro !== ws && outro.readyState === 1) outro.send(saida);
  });
  ws.on("close", () => {
    const j = jogadores.get(ws);
    jogadores.delete(ws);
    if (!j) return;
    console.log("- saiu:", j.nome, "(" + jogadores.size + " online)");
    const saida = JSON.stringify({ t: "saiu", id: j.id });
    for (const outro of wss.clients) if (outro.readyState === 1) outro.send(saida);
  });
});

servidor.listen(PORTA, () => {
  const ips = Object.values(require("os").networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address);
  console.log("Brazil Road Simulator — servidor online na porta " + PORTA);
  console.log("  Neste PC:        http://localhost:" + PORTA);
  ips.forEach((ip) => console.log("  Na rede de casa: http://" + ip + ":" + PORTA));
});
