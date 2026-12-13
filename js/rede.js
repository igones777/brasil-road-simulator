// =====================================================================
//  REDE — modo online: cada jogador manda a posição do seu carro ~10
//  vezes por segundo e vê os carros dos amigos (com interpolação para
//  andar liso). Dois jeitos de conectar:
//    • servidor WebSocket (servidor/servidor.js):  ws://IP:8080/ws
//    • "local": outra aba do mesmo navegador (para testar sem servidor)
// =====================================================================
(function (global) {
  "use strict";

  function conectar(endereco, perfil, aoMudar, evento=()=>{}) {
    const remotos = new Map();     // id -> {nome, cor, amostras: [{t, x, z, ang, ...}]}
    const meuId = Math.random().toString(36).slice(2, 10);
    let ws = null, canal = null, status = "conectando", ultimoEnvio = 0, erro = "";
    const avisar = () => aoMudar && aoMudar(status, erro);

    const chat=[];
    let ajuste=0,faixas=[],faixa=0,inicio=0,pronto=false;
    const agora=()=>Date.now()+ajuste;
    function mandar(m){
      if(canal)canal.postMessage(m);
      else if(ws?.readyState===1)ws.send(JSON.stringify(m));
      else return false;
      return true;
    }
    function mensagem(texto,para=""){
      const m={t:"chat",id:meuId,nome:perfil.nome,texto,para};
      if(!pronto || !mandar(m))return false;
      if(canal)receber(m);
      return true;
    }
    function sintonizar(i){
      const m={t:"radio",faixa:i,inicio:Date.now()+600,agora:Date.now()};
      if(canal)receber(m);
      return pronto && mandar(m);
    }
    function receber(msg) {
      if(msg?.t==="chat"){
        if(msg.para && msg.para!==meuId && msg.id!==meuId)return;
        chat.push(msg);if(chat.length>80)chat.shift();
        evento(msg);return;
      }
      if(msg?.t==="lotado"){evento(msg);return;}
      if(msg && ["hora","bemvindo","radio"].includes(msg.t) && Number.isFinite(msg.agora)){
        pronto=true;
        if(msg.t!=="radio")ajuste=msg.agora-Date.now()+(msg.eco?(Date.now()-msg.eco)/2:0);
        if(msg.faixas)faixas=msg.faixas;
        faixa=msg.faixa;inicio=msg.inicio;
        if(msg.t==="bemvindo")mandar({t:"hora",eco:Date.now()});
        if(msg.t==="radio")evento(msg);
      }
      if (!msg || msg.id === meuId) return;
      if (msg.t === "estado") {
        let r = remotos.get(msg.id);
        if (!r) { r = { id: msg.id, amostras: [] }; remotos.set(msg.id, r); }
        r.nome = String(msg.nome || "Motorista").slice(0, 16);
        r.cor = /^#[0-9a-f]{6}$/i.test(msg.cor) ? msg.cor : "#888888";
        r.modelo = typeof Fisica !== "undefined" && Object.hasOwn(Fisica.CARROS,msg.modelo) ? msg.modelo : "hatch";
        r.px=msg.px;r.pz=msg.pz;r.aPe=!!msg.aPe; r.carona=msg.carona || "";
        r.visto = performance.now();
        r.amostras.push({ t: performance.now(), x: +msg.x, z: +msg.z, ang: +msg.ang, dobra:Math.max(-1.31,Math.min(1.31,+msg.dobra||0)), v: +msg.v, direcao: +msg.direcao || 0, freando: !!msg.freando, seta: msg.seta | 0, alerta: !!msg.alerta, farol: !!msg.farol });
        if (r.amostras.length > 6) r.amostras.shift();
      } else if (msg.t === "saiu") remotos.delete(msg.id);
      else if (msg.t === "bemvindo") { status = "online"; avisar(); }
    }

    if (endereco === "local") {
      try {
        pronto=true;inicio=Math.floor(Date.now()/640000)*640000;
        canal = new BroadcastChannel("brs-online");
        canal.onmessage = (e) => receber(e.data);
        status = "online (abas deste navegador)";
        addEventListener("beforeunload", () => canal && canal.postMessage({ t: "saiu", id: meuId }));
      } catch (e) { status = "erro"; erro = "Este navegador não suporta o modo local."; }
      setTimeout(avisar, 0);
    } else {
      try {
        ws = new WebSocket(endereco);
        ws.onopen = () => { status = "online"; ws.send(JSON.stringify({ t: "oi", id: meuId, nome: perfil.nome, cor: perfil.cor })); avisar(); };
        ws.onmessage = (e) => { try { receber(JSON.parse(e.data)); } catch (x) { /* mensagem inválida */ } };
        ws.onclose = () => { pronto=false; remotos.clear(); status = "desconectado"; avisar(); };
        ws.onerror = () => { status = "erro"; erro = "Não foi possível conectar em " + endereco; avisar(); };
      } catch (e) { status = "erro"; erro = "Endereço inválido: " + endereco; setTimeout(avisar, 0); }
    }

    function enviar(c, perfil2) {
      const agora = performance.now();
      if (agora - ultimoEnvio < 100) return;
      ultimoEnvio = agora;
      const msg = { t: "estado", id: meuId, nome: perfil2.nome, cor: perfil2.cor, modelo: c.modeloId, px:perfil2.px,pz:perfil2.pz,aPe:perfil2.aPe, carona:perfil2.carona, x: +c.x.toFixed(2), z: +c.z.toFixed(2), ang: +c.ang.toFixed(3), dobra:c.dobra, v: +c.v.toFixed(2), direcao: +c.direcao.toFixed(3), freando: c.freando, seta: c.luzes.seta, alerta: c.luzes.alerta, farol: c.luzes.farol > 0 };
      if (canal) canal.postMessage(msg);
      else if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
    }

    // lista para desenhar: posição interpolada ~120 ms atrás
    function lista() {
      const agora = performance.now(), alvo = agora - 120, r = [];
      for (const [id, o] of remotos) {
        if (agora - o.visto > 5000) { remotos.delete(id); continue; }
        const a = o.amostras;
        let p = a[a.length - 1];
        for (let i = a.length - 1; i > 0; i--) {
          if (a[i - 1].t <= alvo && a[i].t >= alvo) {
            const k = (alvo - a[i - 1].t) / Math.max(1, a[i].t - a[i - 1].t), A = a[i - 1], B = a[i];
            const da = Math.atan2(Math.sin(B.ang - A.ang), Math.cos(B.ang - A.ang));
            p = Object.assign({}, B, { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, ang: A.ang + da * k, dobra:A.dobra+(B.dobra-A.dobra)*k });
            break;
          }
        }
        o.andou = (o.andou || 0) + Math.abs(p.v) * 0.016;
        const S = Fisica.CARROS[o.modelo] || Fisica.CARROS.hatch;
        r.push({ id, px:o.px,pz:o.pz,aPe:o.aPe, carona:o.carona, modeloId:o.modelo, nome: o.nome, cor: o.cor, modelo: o.modelo || "hatch", comp: S.comp, larg: S.larg, x: p.x, z: p.z, ang: p.ang, dobra:p.dobra, v: p.v, direcao: p.direcao, freando: p.freando, seta: p.seta, alerta: p.alerta, farol: p.farol, andou: o.andou });
      }
      return r;
    }

    const timer=setInterval(()=>{if(ws?.readyState===1)mandar({t:"hora",eco:Date.now()});},8000);
    function sintonia(){
      if(!pronto)return null;
      let pos=(agora()-inicio)/1000,i=faixa;
      while(pos>=(faixas[i]?.segundos||64)){pos-=faixas[i]?.segundos||64;i=(i+1)%(faixas.length||10);}
      return {i,pos,faixas};
    }
    function fechar() {
      clearInterval(timer);pronto=false;
      if (canal) { canal.postMessage({ t: "saiu", id: meuId }); canal.close(); }
      if (ws) ws.close();
    }

    return { enviar, lista, fechar, chat,mensagem,sintonizar,sintonia,agora,get pronto(){return pronto;}, get status() { return status; }, get erro() { return erro; }, meuId };
  }

  // endereço sugerido: se o jogo foi aberto pelo servidor do jogo, usa o mesmo endereço
  function sugestao() {
    if (location.hostname==="igones777.github.io") return "wss://brasil-road-simulator.onrender.com/ws";
    if (location.protocol === "http:" || location.protocol === "https:") return (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws";
    return "ws://localhost:8080/ws";
  }

  global.Rede = { conectar, sugestao };
})(window);
