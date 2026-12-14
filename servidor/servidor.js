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
  // Permite entrar no meio da música sem baixar o início inteiro.
  if(/^\/radio\/\d{2}\.mp3$/.test(caminho)){
    fs.stat(arquivo,(erro,stat)=>{
      if(erro){res.writeHead(404);res.end();return;}
      const intervalo=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||"");
      const start=intervalo?Number(intervalo[1]):0;
      const end=intervalo?.[2]?Math.min(stat.size-1,Number(intervalo[2])):stat.size-1;
      if(start>end){res.writeHead(416,{"Content-Range":"bytes */"+stat.size});res.end();return;}
      const headers={"Content-Type":"audio/mpeg","Accept-Ranges":"bytes","Content-Length":end-start+1};
      if(intervalo)headers["Content-Range"]="bytes "+start+"-"+end+"/"+stat.size;
      res.writeHead(intervalo?206:200,headers);
      if(req.method==="HEAD"){res.end();return;}
      const stream=fs.createReadStream(arquivo,{start,end});
      stream.on("error",()=>res.destroy());res.on("close",()=>stream.destroy());stream.pipe(res);
    });
    return;
  }
  fs.readFile(arquivo, (err, dados) => {
    if (err) { res.writeHead(404); res.end("Não encontrado"); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(arquivo)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(dados);
  });
});

const wss = new WebSocketServer({ server: servidor, path: "/ws", maxPayload: 4096, perMessageDeflate:{threshold:1500,serverNoContextTakeover:true,clientNoContextTakeover:true,zlibDeflateOptions:{level:2}} });
const faixas=require("./radio.json").slice(0,10);
const duracao=i=>faixas[i]?.segundos||64;
let faixa=0,inicio=Date.now(),troca=0;
function radio(){
  const agora=Date.now();
  while(agora-inicio>=duracao(faixa)*1000){
    inicio+=duracao(faixa)*1000;
    faixa=(faixa+1)%(faixas.length||10);
  }
  return {faixa,inicio,agora};
}
const jogadores = new Map();   // ws -> {id, nome}

let mundo,quadro=0,ultimo=Date.now();
setInterval(()=>{
  const agora=Date.now(),dt=Math.min(.15,(agora-ultimo)/1000);ultimo=agora;
  if(!mundo || !jogadores.size)return;
  const todos=[...jogadores.values()].filter(j=>j.mundo);
  mundo.passo(todos,dt);
  if(++quadro%2)return;
  for(const [s,j] of jogadores)if(j.pos && s.readyState===1 && s.bufferedAmount<65536)
    s.send(JSON.stringify(mundo.quadro(j,todos)));
},50).unref();

wss.on("connection", (ws) => {
  ws.on("message", (bruto) => {
    let msg;
    try { msg = JSON.parse(bruto); } catch (e) { return; }
    if (!msg || typeof msg !== "object") return;
    if (msg.t === "oi") {
      const id = String(msg.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 12) || Math.random().toString(36).slice(2, 10);
      if(jogadores.has(ws)||[...jogadores.values()].some(p=>p.id===id))return ws.close();
      jogadores.set(ws, { id, nome: String(msg.nome || "Motorista").slice(0, 16) });
      if(msg.mundo===1){
        mundo??=require("./mundo").criar();
        jogadores.get(ws).mundo=true;
      }
      ws.send(JSON.stringify({ t: "bemvindo", mundo:msg.mundo===1,retirados:[...(mundo?.retirados||[])], id, online: jogadores.size, faixas, ...radio() }));
      console.log("+ entrou:", jogadores.get(ws).nome, "(" + jogadores.size + " online)");
      return;
    }
    const j = jogadores.get(ws);
    if(!j)return;
    const agora=Date.now();
    if(msg.t==="hora"){
      ws.send(JSON.stringify({t:"hora",eco:Number(msg.eco),...radio()}));return;
    }
    if(msg.t==="radio" && Number.isInteger(msg.faixa) && msg.faixa>=0 && msg.faixa<(faixas.length||10)){
      if(agora-troca<3000)return;
      troca=agora;faixa=msg.faixa;inicio=agora+600;
      const dados=JSON.stringify({t:"radio",...radio()});
      for(const [s] of jogadores)if(s.readyState===1)s.send(dados);
      return;
    }
    if(msg.t==="chat"){
      const texto=String(msg.texto||"").trim().slice(0,240);
      if(!texto || agora-(j.ultima||0)<450)return;
      j.ultima=agora;
      const para=String(msg.para||"").slice(0,12);
      const dados=JSON.stringify({t:"chat",id:j.id,nome:j.nome,para,texto});
      for(const [s,p] of jogadores)if(s.readyState===1 && (!para || para===p.id || p===j))s.send(dados);
      return;
    }
    if(msg.t==="evento" && j.mundo){
      const e=mundo.evento(j,msg);
      if(e){
        const json=JSON.stringify(e);
        for(const [s,p] of jogadores)if(p.mundo&&s.readyState===1)s.send(json);
      }else if(msg.acao==="roubo")ws.send(JSON.stringify({t:"evento",acao:"negado"}));
      return;
    }
    if(msg.t!=="estado")return;
    if(j.mundo)mundo.posicionar(j,msg);
    const grupo=[...jogadores.values()];
    const motorista=grupo.find(p=>p!==j && p.id===msg.carona && !p.aPe);
    j.aPe=!!msg.aPe;
    j.carona="";
    if(motorista && j.aPe){
      const usados=grupo.filter(p=>p.carona===motorista.id);
      if(usados.length<3)j.carona=motorista.id;
    }
    if(msg.carona && !j.carona && j.aPe)ws.send('{"t":"lotado"}');
    const op=msg.custom||{};
    const cor=s=>typeof s==="string" && /^#[0-9a-f]{6}$/i.test(s)?s:undefined;
    const custom={escape:Number.isInteger(op.escape)&&op.escape>=0&&op.escape<=4?op.escape:0,neon:!!op.neon,som:!!op.som,rodas:!!op.rodas,led:cor(op.led),farol:cor(op.farol)};
    // repassa só os campos esperados
    const saida = JSON.stringify({
      t: "estado", id: j.id, nome: String(msg.nome || j.nome).slice(0, 16), cor: String(msg.cor || "#888888").slice(0, 7),
      x: +msg.x || 0, z: +msg.z || 0, ang: +msg.ang || 0, dobra: Math.max(-1.31, Math.min(1.31, +msg.dobra || 0)), v: +msg.v || 0, direcao: +msg.direcao || 0,
      freando: !!msg.freando, seta: msg.seta | 0, alerta: !!msg.alerta, farol: !!msg.farol,
      fm:!!msg.fm,cortando:!!msg.cortando,custom,altura:Number(msg.altura)||0,baixo:!!msg.baixo, aPe:j.aPe, carona:j.carona, px:Number(msg.px)||0,pz:Number(msg.pz)||0,
      modelo: /^[a-zA-Z0-9_]{2,24}$/.test(msg.modelo) ? msg.modelo : "hatch",
    });
    for (const outro of wss.clients) if (outro !== ws && outro.readyState === 1 && outro.bufferedAmount<16384) outro.send(saida);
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
