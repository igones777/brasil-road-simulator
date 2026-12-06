// =====================================================================
//  SALVAR — guarda o progresso no IndexedDB do navegador (com o
//  localStorage como reserva). Um "save" é um objeto simples (JSON).
// =====================================================================
(function (global) {
  "use strict";
  const BANCO = "brazil-road-simulator", LOJA = "saves", CHAVE = "principal", RESERVA = "brs.save.reserva";
  let db = null;

  function abrir() {
    if (db) return Promise.resolve(db);
    return new Promise((ok) => {
      try {
        const req = indexedDB.open(BANCO, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(LOJA);
        req.onsuccess = () => { db = req.result; ok(db); };
        req.onerror = () => ok(null);
        req.onblocked = () => ok(null);
      } catch (e) { ok(null); }
    });
  }

  async function gravar(dados) {
    dados = Object.assign({}, dados, { salvoEm: new Date().toISOString(), versao: 1 });
    let ok = false;
    const d = await abrir();
    if (d) {
      ok = await new Promise((r) => {
        try {
          const tx = d.transaction(LOJA, "readwrite");
          tx.objectStore(LOJA).put(dados, CHAVE);
          tx.oncomplete = () => r(true); tx.onerror = () => r(false);
        } catch (e) { r(false); }
      });
    }
    try { localStorage.setItem(RESERVA, JSON.stringify(dados)); ok = true; } catch (e) { /* sem espaço */ }
    return ok;
  }

  async function ler() {
    const d = await abrir();
    let dados = null;
    if (d) {
      dados = await new Promise((r) => {
        try {
          const req = d.transaction(LOJA, "readonly").objectStore(LOJA).get(CHAVE);
          req.onsuccess = () => r(req.result || null); req.onerror = () => r(null);
        } catch (e) { r(null); }
      });
    }
    if (!dados) { try { dados = JSON.parse(localStorage.getItem(RESERVA)); } catch (e) { dados = null; } }
    return dados;
  }

  async function apagar() {
    const d = await abrir();
    if (d) await new Promise((r) => { try { const tx = d.transaction(LOJA, "readwrite"); tx.objectStore(LOJA).delete(CHAVE); tx.oncomplete = () => r(); tx.onerror = () => r(); } catch (e) { r(); } });
    try { localStorage.removeItem(RESERVA); } catch (e) { /* ignora */ }
  }

  global.Salvar = { gravar, ler, apagar };
})(window);
