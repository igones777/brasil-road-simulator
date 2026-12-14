// =====================================================================
//  REDE — modo online: cada jogador manda a posição do seu carro até 20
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
    let compartilhado=false,quadro=null;
    function receberMundo(m){
      if(m.t==="bemvindo" && m.mundo){
        compartilhado=true;
        for(const alvo of m.retirados)evento({t:"evento",acao:"roubo",alvo});
      }
      if(m.t==="evento"){
        if(m.acao==="disparo" && remotos.has(m.id))remotos.get(m.id).efeitoAte=performance.now()+850;
        evento(m);return true;
      }
      if(m.t!=="mundo")return false;
      for(const tipo of ["carros","gente"]){
        const antigos=new Map(quadro?.[tipo].map(p=>[p.id,p]));
        for(const p of m[tipo]){
          const q=antigos.get(p.id);
          if(q && Math.hypot(p.x-q.x,p.z-q.z)<15)p.de={x:q.x,z:q.z,ang:q.ang};
        }
      }
      quadro=m;quadro.inicio=performance.now();return true;
    }
    function aplicarMundo(trafego,gente){
      if(!compartilhado || !quadro)return;
      const k=Math.min(1,(performance.now()-quadro.inicio)/100);
      for(const [tipo,lista] of [["carros",trafego.carros],["gente",gente.lista]]){
        lista.length=0;
        for(const p of quadro[tipo]){
          const q=p.de;
          if(!q){lista.push({...p});continue;}
          const da=p.ang-q.ang;
          lista.push({...p,x:q.x+(p.x-q.x)*k,z:q.z+(p.z-q.z)*k,ang:q.ang+Math.atan2(Math.sin(da),Math.cos(da))*k});
        }
      }
    }
    function mundo(acao,alvo,dados={}){
      return compartilhado && mandar({t:"evento",acao,alvo,...dados});
    }
    let legado=false;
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
      if(msg && receberMundo(msg))return;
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
      if(msg?.t==="bemvindo" && !msg.mundo){
        legado=!Number.isFinite(msg.agora);
        erro="Servidor antigo · mundo local";avisar();
      }
      if (!msg || msg.id === meuId) return;
      if (msg.t === "estado") {
        // O servidor antigo só repassa o modelo. O sufixo distingue a moto
        // estacionada da conduzida, inclusive quando o dono pega carona.
        if(legado){
          const dados=/^pe_([a-z0-9]{1,12})_(.+)$/.exec(msg.modelo);
          if(dados){
            msg.modelo=dados[2];msg.aPe=true;msg.carona=dados[1]==="0"?"":dados[1];
          }
        }
        let r = remotos.get(msg.id);
        if (!r) { r = { id: msg.id, amostras: [] }; remotos.set(msg.id, r); }
        r.nome = String(msg.nome || "Motorista").slice(0, 16);
        r.cor = /^#[0-9a-f]{6}$/i.test(msg.cor) ? msg.cor : "#888888";
        if(r.modelo!==msg.modelo||r.carona!==(msg.carona||"")||r.aPe!==!!msg.aPe){r.amostras.length=0;r.visual=null;}
        r.modelo = typeof Fisica !== "undefined" && Object.hasOwn(Fisica.CARROS,msg.modelo) ? msg.modelo : "hatch";
        r.fm=!!msg.fm;r.cortando=!!msg.cortando;
        r.px=msg.px;r.pz=msg.pz;r.custom=msg.custom;r.altura=Number(msg.altura)||0;r.baixo=!!msg.baixo;r.aPe=!!msg.aPe; r.carona=msg.carona || "";
        const instante=performance.now(),ultima=r.amostras.at(-1);
        if(ultima){
          const intervalo=instante-ultima.t;
          if(intervalo<160)r.jitter=(r.jitter||0)*.87+.13*Math.abs(intervalo-50);
        }
        if(ultima && (instante-ultima.t>600 || Math.hypot(ultima.x-msg.x,ultima.z-msg.z)>35)){
          r.amostras.length=0;r.visual=null;
        }
        if(ultima && Number.isFinite(msg.px) && Number.isFinite(ultima.px)){
          const dx=msg.px-ultima.px,dz=msg.pz-ultima.pz,d=Math.hypot(dx,dz);
          if(d>.015 && d<6){r.angPe=Math.atan2(dz,dx);r.passo=(r.passo||0)+d;r.andando=instante;}
        }
        r.visto=instante;
        r.amostras.push({ t: instante, px:msg.px,pz:msg.pz, x: +msg.x, z: +msg.z, ang: +msg.ang, dobra:Math.max(-1.31,Math.min(1.31,+msg.dobra||0)), v: +msg.v, direcao: +msg.direcao || 0, freando: !!msg.freando, seta: msg.seta | 0, alerta: !!msg.alerta, farol: !!msg.farol });
        if (r.amostras.length > 12) r.amostras.shift();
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
        ws.onopen = () => { status = "online"; ws.send(JSON.stringify({ t: "oi", mundo:1, id: meuId, nome: perfil.nome, cor: perfil.cor })); avisar(); };
        ws.onmessage = (e) => { try { receber(JSON.parse(e.data)); } catch (x) { /* mensagem inválida */ } };
        ws.onclose = () => { pronto=false; remotos.clear(); status = "desconectado"; avisar(); };
        ws.onerror = () => { status = "erro"; erro = "Não foi possível conectar em " + endereco; avisar(); };
      } catch (e) { status = "erro"; erro = "Endereço inválido: " + endereco; setTimeout(avisar, 0); }
    }

    let anterior="",ultimoParado=0,estadoParado="";
    function enviar(c, perfil2) {
      const agora = performance.now();
      const chave=[c.modeloId,perfil2.aPe,perfil2.carona,c.cortando,perfil2.fm].join("/");
      if(chave===anterior && agora-ultimoEnvio<48)return;
      if(ws && ws.bufferedAmount>8192)return;
      anterior=chave;
      ultimoEnvio = agora;
      const msg = { t: "estado", fm:perfil2.fm,cortando:!!c.cortando, custom:perfil2.custom,altura:perfil2.altura,baixo:perfil2.baixo,policia:perfil2.policia, id: meuId, nome: perfil2.nome, cor: perfil2.cor, modelo: c.modeloId, px:perfil2.px,pz:perfil2.pz,aPe:perfil2.aPe, carona:perfil2.carona, x: +c.x.toFixed(2), z: +c.z.toFixed(2), ang: +c.ang.toFixed(3), dobra:c.dobra, v: +c.v.toFixed(2), direcao: +c.direcao.toFixed(3), freando: c.freando, seta: c.luzes.seta, alerta: c.luzes.alerta, farol: c.luzes.farol > 0 };
      if(legado && msg.aPe){
        const prefixo="pe_"+(msg.carona||"0")+"_";
        msg.modelo=prefixo+(prefixo.length+msg.modelo.length<=24?msg.modelo:"hatch");
      }
      const pacote=JSON.stringify(msg);
      if(!msg.aPe&&Math.abs(msg.v)<.01&&!msg.policia?.length){
        if(pacote===estadoParado&&agora-ultimoParado<220)return;
        ultimoParado=agora;estadoParado=pacote;
      }else estadoParado="";
      if (canal) canal.postMessage(msg);
      else if (ws && ws.readyState === 1) ws.send(pacote);
    }

    // lista para desenhar: atraso adaptado à variação entre pacotes
    function lista() {
      const agora = performance.now(), r = [];
      for (const [id, o] of remotos) {
        if (agora - o.visto > 10000) { remotos.delete(id); continue; }
        const alvo=agora-Math.min(112,54+1.6*(o.jitter||0));
        const a = o.amostras;
        let p = alvo<a[0].t?a[0]:a[a.length-1];
        // Compensa uma lacuna curta sem deixar o carro seguir sozinho.
        if(alvo>p.t && Math.abs(p.v)>.1){
          const d=p.v*Math.min(.14,(alvo-p.t)/1000);
          p={...p,x:p.x+d*Math.cos(p.ang),z:p.z+d*Math.sin(p.ang)};
        }
        for (let i = a.length - 1; i > 0; i--) {
          if (a[i - 1].t <= alvo && a[i].t >= alvo) {
            const k = (alvo - a[i - 1].t) / Math.max(1, a[i].t - a[i - 1].t), A = a[i - 1], B = a[i];
            const da = Math.atan2(Math.sin(B.ang - A.ang), Math.cos(B.ang - A.ang));
            p = Object.assign({}, B, { px:A.px+(B.px-A.px)*k,pz:A.pz+(B.pz-A.pz)*k, x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, ang: A.ang + da * k, dobra:A.dobra+(B.dobra-A.dobra)*k });
            break;
          }
        }
        const dt=Math.min(.2,(agora-(o.ultimoQuadro??agora))/1000);
        o.ultimoQuadro=agora;
        const q=o.visual;
        if(q && Math.hypot(q.x-p.x,q.z-p.z)<9){
          const k=1-Math.exp(-dt*42),da=p.ang-q.ang;
          p={...p,x:q.x+(p.x-q.x)*k,z:q.z+(p.z-q.z)*k,ang:q.ang+Math.atan2(Math.sin(da),Math.cos(da))*k};
        }
        o.visual=p;
        o.andou=(o.andou||0)+Math.abs(p.v)*dt;
        const S = Fisica.CARROS[o.modelo] || Fisica.CARROS.hatch;
        r.push({ id,fm:o.fm,cortando:o.cortando, custom:o.custom,altura:o.altura,baixo:o.baixo, efeito:o.efeitoAte>agora, px:Number.isFinite(p.px)?p.px:o.px,pz:Number.isFinite(p.pz)?p.pz:o.pz,angPe:o.angPe||0,passo:o.passo||0,andando:agora-o.andando<200,aPe:o.aPe, carona:o.carona, modeloId:o.modelo, nome: o.nome, cor: o.cor, modelo: o.modelo || "hatch", comp: S.comp, larg: S.larg, x: p.x, z: p.z, ang: p.ang, dobra:p.dobra, v: p.v, direcao: p.direcao, freando: p.freando, seta: p.seta, alerta: p.alerta, farol: p.farol, andou: o.andou });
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

    return { enviar, lista, fechar, aplicarMundo,mundo,get compartilhado(){return compartilhado;}, chat,mensagem,sintonizar,sintonia,agora,get pronto(){return pronto;}, get status() { return status; }, get erro() { return erro; }, meuId };
  }

  // endereço sugerido: se o jogo foi aberto pelo servidor do jogo, usa o mesmo endereço
  function sugestao() {
    if (location.hostname==="igones777.github.io") return "wss://brasil-road-simulator.onrender.com/ws";
    if (location.protocol === "http:" || location.protocol === "https:") return (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws";
    return "ws://localhost:8080/ws";
  }

  global.Rede = { conectar, sugestao };
})(window);
