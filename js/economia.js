// =====================================================================
//  ECONOMIA — preços dos combustíveis, multas (valores do CTB), serviços
//  (guincho, oficina) e os trabalhos: entregas, corridas, documentos e
//  autopeças entre as cidades.
// =====================================================================
(function (global) {
  "use strict";

  const COMBUSTIVEIS = [
    { id: "gasolina", nome: "Gasolina", preco: 6.29 },
    { id: "etanol", nome: "Etanol", preco: 4.39 },
    { id: "diesel", nome: "Diesel S10", preco: 6.09 },
  ];
  const Precos = { lista: () => COMBUSTIVEIS, de: (id) => COMBUSTIVEIS.find((c) => c.id === id) };

  // Multas do Código de Trânsito (valores em R$)
  const MULTA = { leve: 88.38, media: 130.16, grave: 195.23, gravissima: 293.47 };
  function multaVelocidade(kmh, limite) {
    const medida = limite <= 100 ? kmh - 7 : kmh * 0.93;        // tolerância do radar
    if (medida <= limite) return null;
    const exc = (medida - limite) / limite;
    if (exc <= 0.2) return { valor: MULTA.media, texto: "Excesso de velocidade até 20%", pontos: 4 };
    if (exc <= 0.5) return { valor: MULTA.grave, texto: "Excesso de velocidade de 20% a 50%", pontos: 5 };
    return { valor: MULTA.gravissima * 3, texto: "Excesso de velocidade acima de 50%", pontos: 7 };
  }
  const multaSinal = () => ({ valor: MULTA.gravissima, texto: "Avançar o sinal vermelho", pontos: 7 });

  const SERVICOS = {
    guinchoBase: 180, guinchoPorKm: 6,           // chamada + km rodado pelo guincho
    limpezaTanque: 650,                          // diesel no carro flex
    lataria: 14,                                 // por % de dano
    motor: 22,                                   // por % de dano no motor
  };

  // ---------- trabalhos ----------
  const TIPOS = [
    { id: "entrega", nome: "Entrega de encomenda", icone: "📦", base: 60, porKm: 38, prazo: 1.7, fragil: 1 },
    { id: "corrida", nome: "Corrida de aplicativo", icone: "🧍", base: 25, porKm: 30, prazo: 1.5, fragil: 0.5 },
    { id: "documentos", nome: "Documentos urgentes", icone: "📄", base: 90, porKm: 34, prazo: 1.25, fragil: 0 },
    { id: "autopecas", nome: "Autopeças", icone: "⚙️", base: 70, porKm: 42, prazo: 1.8, fragil: 1.4 },
  ];
  const ITENS = {
    entrega: ["caixas de uma loja", "eletrodomésticos", "um pacote do correio", "flores de Holambra"],
    corrida: ["um passageiro", "uma estudante", "um casal", "um senhor com malas"],
    documentos: ["contratos de um cartório", "exames de um laboratório", "papéis de um escritório"],
    autopecas: ["pastilhas de freio", "um alternador", "pneus usados", "peças de motor"],
  };

  // ofertas: origem e destino são vagas de centros de entrega em cidades diferentes
  function gerarOfertas(M, quantas, rand) {
    rand = rand || Math.random;
    const ofertas = [];
    for (let i = 0; i < quantas * 4 && ofertas.length < quantas; i++) {
      const t = TIPOS[Math.floor(rand() * TIPOS.length)];
      const o = M.vagas[Math.floor(rand() * M.vagas.length)];
      const d = M.vagas[Math.floor(rand() * M.vagas.length)];
      if (o.cidade === d.cidade || ofertas.some((x) => x.origem === o && x.destino === d)) continue;
      const dist = M.distCid[o.cidade.id][d.cidade.id];
      const lista = ITENS[t.id];
      ofertas.push({
        id: Date.now().toString(36) + i, tipo: t.id, nome: t.nome, icone: t.icone,
        item: lista[Math.floor(rand() * lista.length)],
        origem: o, destino: d, dist,
        pagamento: Math.round(t.base + (dist / 1000) * t.porKm + rand() * 20),
        prazo: Math.round((dist / (70 / 3.6)) * t.prazo + 90),    // segundos (tempo real de jogo)
        fragil: t.fragil,
      });
    }
    return ofertas;
  }

  // valor final: desconta dano à carga e atraso
  function calcularPagamento(trab, danoNoTrabalho, atraso) {
    let v = trab.pagamento;
    const descDano = Math.min(0.8, (danoNoTrabalho * 2 * trab.fragil) / 100);
    const descAtraso = atraso > 0 ? Math.min(0.6, atraso / trab.prazo) : 0;
    const bonus = atraso < -trab.prazo * 0.3 ? 0.1 : 0;
    v = Math.round(v * (1 - descDano - descAtraso + bonus));
    return { valor: Math.max(5, v), descDano: Math.round(descDano * 100), descAtraso: Math.round(descAtraso * 100), bonus: Math.round(bonus * 100) };
  }

  const reais = (v) => "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  global.Precos = Precos;
  global.Economia = { COMBUSTIVEIS, MULTA, SERVICOS, multaVelocidade, multaSinal, gerarOfertas, calcularPagamento, reais, TIPOS };
})(typeof window !== "undefined" ? window : globalThis);
