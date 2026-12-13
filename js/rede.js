// =====================================================================
//  REDE — modo online: cada jogador manda a posição do seu carro ~10
//  vezes por segundo e vê os carros dos amigos (com interpolação para
//  andar liso). Dois jeitos de conectar:
//    • servidor WebSocket (servidor/servidor.js):  ws://IP:8080/ws
//    • "local": outra aba do mesmo navegador (para testar sem servidor)
// =====================================================================
(function (global) {
  "use strict";

  function conectar(endereco, perfil, aoMudar) {
    const remotos = new Map();     // id -> {nome, cor, amostras: [{t, x, z, ang, ...}]}
    const meuId = Math.random().toString(36).slice(2, 10);
    let ws = null, canal = null, status = "conectando", ultimoEnvio = 0, erro = "";
    const avisar = () => aoMudar && aoMudar(status, erro);

    function receber(msg) {
      if (!msg || msg.id === meuId) return;
      if (msg.t === "estado") {
        let r = remotos.get(msg.id);
        if (!r) { r = { id: msg.id, amostras: [] }; remotos.set(msg.id, r); }
        r.nome = String(msg.nome || "Motorista").slice(0, 16);
        r.cor = /^#[0-9a-f]{6}$/i.test(msg.cor) ? msg.cor : "#888888";
        r.modelo = typeof Fisica !== "undefined" && Object.hasOwn(Fisica.CARROS,msg.modelo) ? msg.modelo : "hatch";
        r.aPe=!!msg.aPe; r.carona=msg.carona || "";
        r.visto = performance.now();
        r.amostras.push({ t: performance.now(), x: +msg.x, z: +msg.z, ang: +msg.ang, dobra:Math.max(-1.31,Math.min(1.31,+msg.dobra||0)), v: +msg.v, direcao: +msg.direcao || 0, freando: !!msg.freando, seta: msg.seta | 0, alerta: !!msg.alerta, farol: !!msg.farol });
        if (r.amostras.length > 6) r.amostras.shift();
      } else if (msg.t === "saiu") remotos.delete(msg.id);
      else if (msg.t === "bemvindo") { status = "online"; avisar(); }
    }

    if (endereco === "local") {
      try {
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
        ws.onclose = () => { remotos.clear(); status = "desconectado"; avisar(); };
        ws.onerror = () => { status = "erro"; erro = "Não foi possível conectar em " + endereco; avisar(); };
      } catch (e) { status = "erro"; erro = "Endereço inválido: " + endereco; setTimeout(avisar, 0); }
    }

    function enviar(c, perfil2) {
      const agora = performance.now();
      if (agora - ultimoEnvio < 100) return;
      ultimoEnvio = agora;
      const msg = { t: "estado", id: meuId, nome: perfil2.nome, cor: perfil2.cor, modelo: c.modeloId, aPe:perfil2.aPe, carona:perfil2.carona, x: +c.x.toFixed(2), z: +c.z.toFixed(2), ang: +c.ang.toFixed(3), dobra:c.dobra, v: +c.v.toFixed(2), direcao: +c.direcao.toFixed(3), freando: c.freando, seta: c.luzes.seta, alerta: c.luzes.alerta, farol: c.luzes.farol > 0 };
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
        r.push({ id, aPe:o.aPe, carona:o.carona, modeloId:o.modelo, nome: o.nome, cor: o.cor, modelo: o.modelo || "hatch", comp: S.comp, larg: S.larg, x: p.x, z: p.z, ang: p.ang, dobra:p.dobra, v: p.v, direcao: p.direcao, freando: p.freando, seta: p.seta, alerta: p.alerta, farol: p.farol, andou: o.andou });
      }
      return r;
    }

    function fechar() {
      if (canal) { canal.postMessage({ t: "saiu", id: meuId }); canal.close(); }
      if (ws) ws.close();
    }

    return { enviar, lista, fechar, get status() { return status; }, get erro() { return erro; }, meuId };
  }

  // endereço sugerido: se o jogo foi aberto pelo servidor do jogo, usa o mesmo endereço
  function sugestao() {
    if (location.hostname==="igones777.github.io") return "wss://brasil-road-simulator.onrender.com/ws";
    if (location.protocol === "http:" || location.protocol === "https:") return (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws";
    return "ws://localhost:8080/ws";
  }

  global.Rede = { conectar, sugestao };
})(window);
