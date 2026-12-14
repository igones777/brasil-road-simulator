// =====================================================================
//  ECONOMIA — preços dos combustíveis, multas (valores do CTB), serviços
//  (guincho, oficina) e os trabalhos: entregas, corridas de app (com nota
//  do passageiro), documentos, autopeças e o manobrista de hotel.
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
  // veiculos: quem pode pegar (carro, esportivo, moto). app: corrida com nota do passageiro.
  const TIPOS = [
    {id:"frete",nome:"Frete rodoviário",icone:"🚛",veiculos:["carga"]},
    { id: "entrega", nome: "Entrega de encomenda", icone: "📦", base: 60, porKm: 38, prazo: 1.7, fragil: 1, veiculos: ["carro", "esportivo"] },
    { id: "corrida", nome: "Corrida de app · Pop", icone: "📱", base: 25, porKm: 30, prazo: 1.5, fragil: 0.5, app: true, exigencia: 1, veiculos: ["carro"] },
    { id: "black", nome: "Corrida de app · Black", icone: "🖤", base: 70, porKm: 55, prazo: 1.4, fragil: 0.8, app: true, exigencia: 1.5, notaMin: 4.5, veiculos: ["esportivo"] },
    { id: "mototaxi", nome: "Moto-táxi de app", icone: "🏍️", base: 15, porKm: 24, prazo: 1.3, fragil: 0.5, app: true, exigencia: 1.2, veiculos: ["moto"] },
    { id: "documentos", nome: "Documentos urgentes", icone: "📄", base: 90, porKm: 34, prazo: 1.25, fragil: 0, veiculos: ["carro", "esportivo", "moto"] },
    { id: "autopecas", nome: "Autopeças", icone: "⚙️", base: 70, porKm: 42, prazo: 1.8, fragil: 1.4, veiculos: ["carro"] },
  ];
  const ITENS = {
    entrega: ["caixas de uma loja", "eletrodomésticos", "um pacote do correio", "flores de Holambra"],
    corrida: ["um passageiro", "uma estudante", "um casal", "um senhor com malas", "uma enfermeira saindo do plantão"],
    black: ["um empresário atrasado", "uma executiva", "um casal indo jantar", "um jogador de futebol"],
    mototaxi: ["um motoboy de folga", "uma estudante", "um rapaz atrasado pro trampo"],
    documentos: ["contratos de um cartório", "exames de um laboratório", "papéis de um escritório"],
    autopecas: ["pastilhas de freio", "um alternador", "pneus usados", "peças de motor"],
  };
  const tipoDe = (id) => TIPOS.find((t) => t.id === id);

  // ofertas: origem e destino são vagas de centros de entrega em cidades diferentes.
  // op.veiculo filtra pelo tipo do veículo atual; op.nota é a nota do motorista no app.
  // Mantém os índices das vagas dos saves. Cada centro tem uma doca paralela.
  function fretes(M,op){
    const origem=M.vagas.find(v=>v.cidade.id===op.cidade)||M.vagas[0];
    const cargas=[["cana-de-açúcar",1],["hortifruti",.6],["material de construção",1],["bebidas",.8],["sacas de café",.7]];
    const destinos=M.cidades.filter(c=>c!==origem.cidade);
    if(origem.cidade.id==="an") destinos.sort((a,b)=>Number(b.id==="co")-Number(a.id==="co"));
    return destinos.map((c,i)=>{
      const [produto,fator]=cargas[i%cargas.length],destino=M.vagas.find(v=>v.cidade===c);
      const toneladas=Math.max(1,Math.round((op.capacidade||3)*fator));
      const dist=M.distCid[origem.cidade.id][c.id];
      return {tipo:"frete",nome:"Frete · "+(op.proprio?"autônomo":"motorista contratado"),icone:"🚛",origem,destino,
        item:toneladas+" t de "+produto,toneladas,dist,fragil:produto==="bebidas"?1.6:.65,
        prazo:Math.ceil(dist/13+180),pagamento:Math.round((390+dist/1000*(65+toneladas*9))*(op.proprio?1.45:1))};
    });
  }
  function gerarOfertas(M, quantas, rand, op) {
    if(op?.veiculo==="carga")return fretes(M,op).slice(0,quantas);
    rand = rand || Math.random; op = op || {};
    const nota = op.nota === undefined ? 5 : op.nota;
    const tipos = TIPOS.filter((t) => t.id!=="frete" && (!op.veiculo || t.veiculos.includes(op.veiculo)) && (!t.notaMin || nota >= t.notaMin));
    const ofertas = [];
    if (!tipos.length) return ofertas;
    for (let i = 0; i < quantas * 6 && ofertas.length < quantas; i++) {
      const t = tipos[Math.floor(rand() * tipos.length)];
      const o = M.vagas[Math.floor(rand() * M.vagas.length)];
      const d = M.vagas[Math.floor(rand() * M.vagas.length)];
      if (o.cidade === d.cidade || ofertas.some((x) => x.origem === o && x.destino === d)) continue;
      const dist = M.distCid[o.cidade.id][d.cidade.id];
      const lista = ITENS[t.id];
      ofertas.push({
        id: Date.now().toString(36) + i, tipo: t.id, nome: t.nome, icone: t.icone, app: !!t.app,
        item: lista[Math.floor(rand() * lista.length)],
        origem: o, destino: d, dist,
        pagamento: Math.round(t.base + (dist / 1000) * t.porKm + rand() * 20),
        prazo: Math.round((dist / (70 / 3.6)) * t.prazo + 90),    // segundos (tempo real de jogo)
        fragil: t.fragil,
      });
    }
    return ofertas;
  }

  // ---------- corrida de app: o passageiro avalia o jeito de dirigir ----------
  // A nota começa em 5 e cai a cada susto. "exigencia" > 1 = passageiro mais chato (Black).
  const QUEIXAS = {
    freada: { perde: 0.35, espera: 3, falas: ["😬 Eita, calma na freada!", "😬 Quase bati a cara no banco!", "😬 Freia com carinho, motorista!"] },
    arrancada: { perde: 0.25, espera: 3, falas: ["😰 Nossa, que arrancada!", "😰 Não precisa correr assim, não…"] },
    curva: { perde: 0.35, espera: 3, falas: ["🤢 Vai devagar nas curvas…", "🤢 Tô ficando enjoado aqui atrás!", "🤢 Segura essa curva, pelo amor!"] },
    velocidade: { perde: 0.45, espera: 6, falas: ["😠 Tá muito rápido, motorista!", "😠 Olha a velocidade!", "😠 Não tô com tanta pressa assim!"] },
    batida: { perde: 1.2, espera: 1, falas: ["😱 Bateu?! Que isso!", "😱 Meu Deus, cuidado!"] },
    multa: { perde: 0.8, espera: 1, falas: ["🙄 Levou multa comigo dentro do carro…"] },
  };
  function criarAvaliacao(exigencia) { return { nota: 5, exigencia: exigencia || 1, ultima: {}, queixas: {}, excesso: 0 }; }
  // d = { acelLong (m/s²), acelLat (m/s²), kmh, limite, batida, multa, t (relógio em s) }.
  // Devolve a fala do passageiro quando ele reclama (ou null).
  function avaliarPasso(av, d, dt) {
    let q = null;
    if (d.batida) q = "batida";
    else if (d.multa) q = "multa";
    else if (d.acelLong < -5.5) q = "freada";
    else if (Math.abs(d.acelLat) > 4.8) q = "curva";
    else if (d.acelLong > 4.2) q = "arrancada";
    if (d.limite && d.kmh > d.limite + 12) av.excesso += dt; else av.excesso = Math.max(0, av.excesso - dt);
    if (!q && av.excesso > 3) { q = "velocidade"; }
    if (!q) return null;
    const Q = QUEIXAS[q], t = d.t || 0;
    if (av.ultima[q] !== undefined && t - av.ultima[q] < Q.espera) return null;
    av.ultima[q] = t;
    if (q === "velocidade") av.excesso = 0;
    av.queixas[q] = (av.queixas[q] || 0) + 1;
    av.nota = Math.max(1, av.nota - Q.perde * av.exigencia);
    return Q.falas[(av.queixas[q] - 1) % Q.falas.length];
  }
  // estrelas (1 a 5) no fim: atraso também derruba a nota
  function estrelas(av, atraso, prazo) {
    let n = av.nota;
    if (atraso > 0) n -= Math.min(2, 0.5 + (atraso / Math.max(1, prazo)) * 3);
    return Math.max(1, Math.min(5, Math.round(n)));
  }
  // gorjeta pela nota: 5★ +20%, 4★ +8%
  const gorjeta = (pagamento, est) => Math.round(pagamento * (est >= 5 ? 0.2 : est === 4 ? 0.08 : 0));
  // média das últimas corridas (começa em 5,0)
  function mediaApp(notas) { return notas && notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 5; }

  // ---------- manobrista de hotel ----------
  // Paga por carro manobrado: base + gorjeta pela rapidez e pelo cuidado.
  // Dano no carro do cliente é descontado (carro de luxo custa mais caro).
  const MANOBRA = { base: 25, limite: 20, tempo: { chegada: 75, saida: 60 }, custoDano: { carro: 10, esportivo: 40 } };
  function pagamentoManobra(s) {
    // s = { classe: "carro" | "esportivo", tempo, prazo, dano, excesso (s acima de 20 km/h) }
    const luxo = s.classe === "esportivo";
    let gorj = 0;
    if (s.tempo <= s.prazo * 0.5) gorj = luxo ? 40 : 15;
    else if (s.tempo <= s.prazo) gorj = luxo ? 20 : 6;
    if (s.excesso > 1.5 || s.dano > 0.5) gorj = 0;                 // cliente viu o manobrista correndo ou ralando o carro
    const atraso = Math.max(0, s.tempo - s.prazo);
    const base = Math.max(5, Math.round(MANOBRA.base - atraso * 0.4));
    const desconto = Math.round(s.dano * MANOBRA.custoDano[luxo ? "esportivo" : "carro"]);
    return { base, gorjeta: gorj, desconto, total: base + gorj - desconto };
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
  global.Economia = { COMBUSTIVEIS, MULTA, SERVICOS, multaVelocidade, multaSinal, gerarOfertas, calcularPagamento, reais, TIPOS, tipoDe,
    QUEIXAS, criarAvaliacao, avaliarPasso, estrelas, gorjeta, mediaApp, MANOBRA, pagamentoManobra };
})(typeof window !== "undefined" ? window : globalThis);
