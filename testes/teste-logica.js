// Testes da lógica (sem 3D): física, mapa, GPS e trânsito
require("../js/fisica.js"); require("../js/mapa.js"); require("../js/gps.js"); require("../js/trafego.js"); require("../js/economia.js");
let falhas = 0; const ok = (c, m) => { console.log((c ? "OK   " : "FALHA") + " " + m); if (!c) falhas++; };
const M = Mapa.criar();
// ---- física: partida, 1ª, acelerar, trocar marchas ----
const c = Fisica.criarCarro({ x: 0, z: 0, ang: 0 });
const passo = (ent, seg) => { for (let t = 0; t < seg; t += 1 / 60) Fisica.atualizarCarro(c, ent, 1 / 60, {}); };
ok(!c.motorLigado, "começa com o motor desligado");
c.embreagem = true; let r = Fisica.ignicao(c); passo({ embreagem: true }, 1);
ok(c.motorLigado && c.rpm > 700, "partida com embreagem: rpm " + Math.round(c.rpm));
r = Fisica.subirMarcha(c); ok(r.ok && c.marcha === "1", "engatou a 1ª");
c.freioMao = false;
passo({ acelerar: 0.5 }, 3); ok(c.v > 3 && c.motorLigado, "saiu em 1ª: " + (c.v * 3.6).toFixed(1) + " km/h");
const trocar = (fn) => { c.embreagem = true; fn(c); passo({ embreagem: true }, 0.3); };
for (const m of ["2", "3", "4", "5"]) { trocar(Fisica.subirMarcha); passo({ acelerar: 1 }, m === "5" ? 25 : 6); }
ok(c.marcha === "5" && c.v * 3.6 > 120, "5ª marcha: " + (c.v * 3.6).toFixed(0) + " km/h, rpm " + Math.round(c.rpm));
const vMax = c.v * 3.6; passo({ acelerar: 1 }, 40); ok(c.v * 3.6 > 140 && c.v * 3.6 < 175, "velocidade máxima ≈ " + (c.v * 3.6).toFixed(0) + " km/h");
// redução errada: 5ª → 2ª a 140 → sobregiro e dano no motor
c.embreagem = true; Fisica.reduzirMarcha(c); Fisica.reduzirMarcha(c); Fisica.reduzirMarcha(c); passo({ embreagem: true }, 0.1); passo({}, 1.2);
ok(c.danoMotor > 0, "reduzir para 2ª a alta velocidade dá sobregiro (dano no motor " + c.danoMotor.toFixed(0) + "%)");
// frear até parar em 2ª sem embreagem: motor morre
passo({ frear: 1 }, 12); ok(!c.motorLigado && Math.abs(c.v) < 0.1, "parar em 2ª sem embreagem: o motor morre");
// ré (conserta o motor antes)
c.danoMotor = 0;
c.embreagem = true; Fisica.ignicao(c); passo({ embreagem: true }, 1); Fisica.reduzirMarcha(c); r = Fisica.engatarRe(c); passo({ embreagem: true }, 0.2);
passo({ acelerar: 0.4 }, 2); ok(c.marcha === "R" && c.v < -0.5, "ré anda para trás: " + c.v.toFixed(2) + " m/s");
// trocar sem embreagem não deixa
const c2 = Fisica.criarCarro({ x: 0, z: 0, ang: 0 }); ok(!Fisica.subirMarcha(c2).ok, "sem embreagem não engata");
// automático
const a = Fisica.criarCarro({ x: 0, z: 0, ang: 0, automatico: true, freioMao: false });
Fisica.ignicao(a); for (let t = 0; t < 1; t += 1 / 60) Fisica.atualizarCarro(a, {}, 1 / 60, {});
Fisica.subirMarcha(a); for (let t = 0; t < 20; t += 1 / 60) Fisica.atualizarCarro(a, { acelerar: 1 }, 1 / 60, {});
ok(Number(a.marcha) >= 4 && a.v * 3.6 > 100, "automático troca sozinho: marcha " + a.marcha + ", " + (a.v * 3.6).toFixed(0) + " km/h em 20 s");
// assistência de embreagem: o jeito do jogador no teclado (freio de mão puxado, sem segurar embreagem)
{
  const s = Fisica.criarCarro({ x: 0, z: 0, ang: 0, assistencia: true, freioMao: true });
  const p = (ent, seg) => { for (let t = 0; t < seg; t += 1 / 60) Fisica.atualizarCarro(s, ent, 1 / 60, {}); };
  ok(Fisica.ignicao(s).ok, "assistência: dá partida sem segurar a embreagem"); p({}, 1);
  ok(Fisica.subirMarcha(s).ok && s.marcha === "1", "assistência: engata a 1ª sem embreagem"); p({}, 1);
  ok(s.motorLigado, "assistência: em 1ª com freio de mão o motor não morre");
  p({ acelerar: 1 }, 0.5); ok(!s.freioMao, "acelerar engatado solta o freio de mão sozinho");
  p({ acelerar: 1 }, 1.5); ok(s.v * 3.6 > 15, "assistência: sai em 1ª acelerando: " + (s.v * 3.6).toFixed(1) + " km/h em 2 s");
  Fisica.subirMarcha(s); p({ acelerar: 1 }, 4); ok(s.marcha === "2" && s.v * 3.6 > 30, "assistência: troca para 2ª sem embreagem: " + (s.v * 3.6).toFixed(0) + " km/h");
  p({ frear: 1 }, 8); ok(s.motorLigado && Math.abs(s.v) < 0.1, "assistência: parar em 2ª não deixa o motor morrer");
  p({ acelerar: 0.6 }, 3); ok(s.v > 1.5, "assistência: sai de novo direto da 2ª (mais devagar): " + (s.v * 3.6).toFixed(1) + " km/h");
  const s0 = Fisica.criarCarro({ x: 0, z: 0, ang: 0, assistencia: true, freioMao: false, motorLigado: true, marcha: "1" });
  for (let t = 0; t < 3; t += 1 / 60) Fisica.atualizarCarro(s0, {}, 1 / 60, {});
  ok(s0.v > 0.8 && s0.motorLigado, "assistência: em 1ª sem acelerar o carro anda devagarinho: " + (s0.v * 3.6).toFixed(1) + " km/h");
}
// consumo
ok(c.combustivel < 30 && c.combustivel > 20, "consumo de combustível: " + c.combustivel.toFixed(2) + " L");
// ---- GPS ----
const ini = GPS.posicaoNaRede(M, M.inicio.x, M.inicio.z, M.inicio.ang);
ok(ini && ini.e && ini.e.id === "zv1" && ini.dir === 1, "posição inicial na SP-332 sentido Cosmópolis");
const rota = GPS.calcular(M, ini, { cidade: M.porId.ca });
ok(rota && rota.passos.map((p) => p.tipo === "estrada" ? p.e.id : "@" + p.cidade.id).join(">") === "zv1>@co>zv2>@pa>zv3", "rota Artur Nogueira → Campinas: " + rota.passos.map((p) => p.tipo === "estrada" ? p.e.id : "@" + p.cidade.id).join(">"));
const rotaSP = GPS.calcular(M, ini, { cidade: M.porId.sp });
ok(rotaSP && rotaSP.passos.some((p) => p.tipo === "estrada" && p.e.id === "sp1"), "GPS conecta Campinas à capital pela rodovia dos Bandeirantes/Anhanguera");
ok(Math.abs((M.porId.sp.urbano / M.porId.ca.urbano) ** 2 - 5) < 0.2, "São Paulo ocupa aproximadamente cinco vezes a área urbana de Campinas");
ok(M.ruas.filter((r) => r.cidade.id === "sp").length >= 100, "São Paulo tem malha urbana ampla com bairros e ruas conectadas");
for (const nome of ["Estádio do Morumbi · São Paulo FC", "MASP · Museu de Arte de São Paulo", "Edifício Copan", "Ponte Estaiada Octávio Frias", "Parque Ibirapuera", "Mercado Municipal de São Paulo", "Avenida Paulista"])
  ok(M.empresas.some((e) => e.nome === nome), "marco de São Paulo: " + nome);
console.log("     total", Math.round(rota.total), "m, tempo", Math.round(rota.tempo), "s");
const pr = GPS.progresso(M, rota, ini);
console.log("     instrução:", GPS.instrucao(pr).curta, "| fala:", GPS.instrucao(pr).fala);
ok(/Cosmópolis/.test(GPS.instrucao(pr).curta), "instrução cita a rotatória de Cosmópolis");
const rota2 = GPS.calcular(M, ini, { cidade: M.porId.ho });
ok(rota2.passos[0].retorno, "Holambra fica para trás: GPS manda fazer o retorno (" + rota2.passos.map((p) => p.tipo === "estrada" ? p.e.id : "@" + p.cidade.id).join(">") + ")");
const v = M.vagas[5]; const rota3 = GPS.calcular(M, ini, { e: v.lote.e, s: v.lote.s, nome: "entrega" });
ok(rota3 && rota3.passos.length > 0, "rota até um ponto de entrega em " + v.cidade.nome + ": " + Math.round(rota3.total) + " m");
// ---- trânsito ----
const tr = Trafego.criar(M, { rand: Mapa.criar && (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
const J = { x: M.inicio.x, z: M.inicio.z, ang: M.inicio.ang, v: 0, comp: 4, larg: 1.75 };
for (let t = 0; t < 120; t += 1 / 30) tr.atualizar(1 / 30, J, 30);
const andou = tr.carros.reduce((s, c) => s + c.andou, 0) / tr.carros.length;
ok(tr.carros.length >= 25, "trânsito com " + tr.carros.length + " veículos perto do jogador");
ok(andou > 300, "os veículos andam (média " + Math.round(andou) + " m em 2 min)");
const rot = tr.carros.filter((c) => c.andou > 0).length;
// nenhum carro sobreposto a outro na mesma faixa
let sobre = 0; for (const a1 of tr.carros) for (const b1 of tr.carros) if (a1.id < b1.id && Fisica.sat(Fisica.cantos(a1.x, a1.z, a1.ang, a1.comp, a1.larg), Fisica.cantos(b1.x, b1.z, b1.ang, b1.comp, b1.larg))) sobre++;
ok(sobre <= 1, "carros não se atravessam (" + sobre + " sobreposições)");
// semáforo: algum carro já parou num vermelho?
// ---- trampos: app de corrida (nota do passageiro) e manobrista de hotel ----
{
  const ofMoto = Economia.gerarOfertas(M, 8, null, { veiculo: "moto" });
  ok(ofMoto.length > 0 && ofMoto.every((o) => ["mototaxi", "documentos"].includes(o.tipo)), "de moto só aparecem moto-táxi e documentos: " + [...new Set(ofMoto.map((o) => o.tipo))]);
  const ofEsp = Economia.gerarOfertas(M, 12, null, { veiculo: "esportivo", nota: 4.9 });
  ok(ofEsp.some((o) => o.tipo === "black") && !ofEsp.some((o) => o.tipo === "corrida" || o.tipo === "autopecas"), "de esportivo aparece corrida Black");
  ok(!Economia.gerarOfertas(M, 12, null, { veiculo: "esportivo", nota: 4.2 }).some((o) => o.tipo === "black"), "nota abaixo de 4,5 não libera Black");
  // motorista suave: 5 estrelas e gorjeta de 20%
  const calmo = Economia.criarAvaliacao(1);
  for (let t = 0; t < 60; t += 0.1) Economia.avaliarPasso(calmo, { acelLong: 1.5, acelLat: 2, kmh: 80, limite: 80, t }, 0.1);
  const e5 = Economia.estrelas(calmo, -30, 300);
  ok(e5 === 5 && Economia.gorjeta(100, e5) === 20, "motorista suave: " + e5 + " estrelas e gorjeta de R$ 20 em R$ 100");
  // barbeiro: freadas, curvas, excesso e batida
  const bruto = Economia.criarAvaliacao(1.5); const falas = [];
  for (let t = 0; t < 30; t += 0.1) {
    const f = Economia.avaliarPasso(bruto, { acelLong: t % 6 < 0.5 ? -7 : 0, acelLat: t % 9 < 0.3 ? 6 : 0, kmh: 120, limite: 80, batida: Math.abs(t - 20) < 0.05, t }, 0.1);
    if (f) falas.push(f);
  }
  const e1 = Economia.estrelas(bruto, 0, 300);
  ok(e1 <= 2 && falas.length >= 5 && Economia.gorjeta(100, e1) === 0, "motorista barbeiro: " + e1 + " estrela(s), " + falas.length + " reclamações, sem gorjeta");
  ok(falas.some((f) => /freada|banco/.test(f)) && falas.some((f) => /curva|enjoado/.test(f)) && falas.some((f) => /rápido|velocidade|pressa/.test(f)), "passageiro reclama de freada, curva e velocidade");
  ok(Economia.estrelas(Economia.criarAvaliacao(1), 400, 300) <= 3, "chegar muito atrasado derruba a nota");
  // manobrista
  const rapido = Economia.pagamentoManobra({ classe: "esportivo", tempo: 20, prazo: 75, dano: 0, excesso: 0 });
  const ralou = Economia.pagamentoManobra({ classe: "esportivo", tempo: 20, prazo: 75, dano: 3, excesso: 0 });
  const correu = Economia.pagamentoManobra({ classe: "carro", tempo: 20, prazo: 75, dano: 0, excesso: 4 });
  ok(rapido.total === 65 && rapido.gorjeta === 40, "manobrista rápido num esportivo: R$ " + rapido.total + " (gorjeta R$ " + rapido.gorjeta + ")");
  ok(ralou.total < 0 && ralou.gorjeta === 0, "ralar o superesportivo do hóspede sai caro: R$ " + ralou.total);
  ok(correu.gorjeta === 0, "correr no pátio perde a gorjeta");
  // hotéis no mapa: um por cidade, pátio livre de obstáculos
  ok(M.hoteis.length === M.cidades.length, M.hoteis.length + " hotéis (um por cidade)");
  let livre = true;
  for (const h of M.hoteis) {
    for (const v of h.vagas.concat([h.vagaFunc, h.entrada])) {
      if (M.ondeEsta(v.x, v.z).tipo !== "hotel") livre = false;
      for (const o of M.caixas) if (o !== h.predio && Fisica.pontoNaCaixa(v.x, v.z, o, 3)) livre = false;
      for (const o of M.circulos) if (Math.hypot(o.x - v.x, o.z - v.z) < o.r + 3.5) livre = false;
    }
  }
  ok(livre, "vagas e portaria dos hotéis ficam no pátio, sem obstáculo em cima");
  const rh = GPS.calcular(M, ini, { e: M.hoteis[3].e, s: M.hoteis[3].s });
  ok(rh && rh.passos.length > 0, "GPS acha rota até o " + M.hoteis[3].nome);
}
// ---- carros novos, pedestres e ciclistas ----
{
  for (const id of ["besouro", "classico", "perua"]) {
    const a4 = Fisica.criarCarro({ modelo: id, x: 0, z: 0, ang: 0, automatico: true, freioMao: false });
    Fisica.ignicao(a4); for (let t = 0; t < 1; t += 1 / 60) Fisica.atualizarCarro(a4, {}, 1 / 60, {});
    Fisica.subirMarcha(a4); for (let t = 0; t < 60; t += 1 / 60) Fisica.atualizarCarro(a4, { acelerar: 1 }, 1 / 60, {});
    ok(a4.marcha === "4" && a4.v * 3.6 > 100, id + " (4 marchas) no automático chega na 4ª: " + (a4.v * 3.6).toFixed(0) + " km/h");
  }
  const freia = (id) => { const f = Fisica.criarCarro({ modelo: id, x: 0, z: 0, ang: 0, automatico: true, freioMao: false }); f.motorLigado = true; f.marcha = "3"; f.v = 100 / 3.6; let d = 0; for (let k = 0; k < 1200 && f.v > 0.1; k++) { const x0 = f.x; Fisica.atualizarCarro(f, { frear: 1 }, 1 / 60, {}); d += f.x - x0; } return d; };
  ok(freia("perua") > freia("super") + 10, "a perua freia bem pior que o superesportivo (" + freia("perua").toFixed(0) + " m × " + freia("super").toFixed(0) + " m)");
  require("../js/pedestres.js");
  const cg = M.porId.ca, gente = Pedestres.criar(M, { rand: (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
  const perto = { x: cg.x + 200, z: cg.z };
  let atravessou = 0;
  for (let t = 0; t < 240; t += 0.1) { gente.atualizar(0.1, perto, 12, t); atravessou += gente.lista.filter((p) => p.fase === "atravessando").length; }
  const peds = gente.lista.filter((p) => p.tipo === "pedestre"), bikes = gente.lista.filter((p) => p.tipo === "bike");
  ok(peds.length >= 10 && bikes.length >= 3, peds.length + " pedestres e " + bikes.length + " ciclistas perto de Campinas ao meio-dia");
  const naCalcada = peds.filter((p) => p.fase === "andando").every((p) => { const l = p.e.tipo === "rua" ? M.localizarRua(p.x, p.z) : M.localizar(p.x, p.z, 2); return l && l.dist > l.e.hw + 1.4 && l.dist < l.e.hw + 3.5; });
  ok(naCalcada, "pedestres andam na calçada (fora da pista)");
  const noAcost = bikes.every((p) => { const l = M.localizar(p.x, p.z, 2); return l && l.dist > l.e.hwPista - 0.2 && l.dist <= l.e.hw + 0.2; });
  ok(noAcost, "ciclistas andam no acostamento");
  ok(atravessou > 0, "pedestres atravessam na faixa do semáforo");
}
// ---- ruas das cidades, delegacias e empresas ----
{
  for (const c of M.cidades) {
    const rs = M.ruas.filter((r) => r.cidade === c), emp = M.empresas.filter((e) => e.cidade === c);
    ok(rs.length >= 2 && emp.some((e) => e.cat === "delegacia") && emp.length >= 4, c.nome + ": " + rs.length + " ruas, delegacia e " + (emp.length - 1) + " empresas");
  }
  const r = M.ruas[0], p = M.pontoFaixa(r, r.L / 2, 1, 0);
  ok(M.ondeEsta(p.x, p.z).tipo === "rua" && M.ondeEsta(p.x, p.z).rua === r, "o jogo sabe que você está na " + r.nome);
  const emCima = M.predios.filter((b) => { const q = M.localizarRua(b.x, b.z); return q && q.dist < q.e.hw + 2; }).length;
  ok(emCima === 0, "nenhum prédio em cima das ruas (" + emCima + ")");
  const tr = Trafego.criar(M, { rand: (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
  const q0 = M.pontoEm(r, 10), jog = { x: q0.x + 40, z: q0.z + 40, ang: 0, v: 0, comp: 4, larg: 1.8 };
  let viuBalao = false;
  for (let t = 0; t < 90; t += 0.05) { tr.atualizar(0.05, jog, 28); if (tr.carros.some((c) => c.fase === "balao")) viuBalao = true; }
  ok(tr.carros.some((c) => c.fase === "rua") && viuBalao && !tr.carros.some((c) => isNaN(c.x)), "carros sobem e descem as ruas e fazem a volta no balão");
}
// ---- batidas: giro, empurrão e moto no chão ----
{
  const b = Fisica.criarCarro({ modelo: "hatch", x: 0, z: 0, ang: 0, automatico: true, freioMao: false }); b.motorLigado = true; b.v = 15;
  const outro = { id: 1, x: 2.6, z: 1.2, ang: 1.57, comp: 4.4, larg: 1.8, tipo: "sedan" };
  const ev = Fisica.colisoes(b, { vizinhos: () => [] }, [outro], 1, {});
  const a0 = b.ang; for (let k = 0; k < 60; k++) Fisica.atualizarCarro(b, {}, 1 / 60, { aderencia: 8.5 });
  ok(ev.length === 1 && Math.abs(b.ang - a0) > 0.1, "batida fora do centro faz o carro rodar (" + ((b.ang - a0) * 57.3).toFixed(0) + "°)");
  ok(Math.hypot(outro.vbx, outro.vbz) > 3 && Math.abs(outro.giroBat) > 0.05, "o carro atingido é empurrado e roda");
  const moto = { id: 2, x: 2.3, z: 0.3, ang: 1.57, comp: 2.1, larg: 0.8, tipo: "moto" }; b.v = 10; b.x = b.z = 0; b.ang = 0;
  Fisica.colisoes(b, { vizinhos: () => [] }, [moto], 5, {});
  ok(moto.derrubar === true, "moto atingida cai");
}
// ---- a pé ----
{
  require("../js/ape.js");
  const c = Fisica.criarCarro({ modelo: "hatch", x: 100, z: 100, ang: 0, automatico: true, freioMao: false });
  const pe = Ape.sair(c);
  ok(Math.hypot(pe.x - c.x, pe.z - c.z) > 1 && Ape.pertoDoVeiculo(pe, c), "sai pela porta, do lado do carro");
  const parede = { x: pe.x + 4, z: pe.z, ang: 0, comp: 2, larg: 10 }, col = { vizinhos: () => [parede] };
  pe.ang = 0;
  for (let t = 0; t < 6; t += 1 / 30) Ape.atualizar(pe, { frente: true, correr: true }, 1 / 30, col, [], t);
  ok(pe.x < parede.x - 1 + 0.01 && pe.andou > 3, "anda, corre e não atravessa parede");
  const carroVindo = { x: pe.x - 0.4, z: pe.z, ang: 0, comp: 4, larg: 1.8, v: 10 };
  const r = Ape.atualizar(pe, {}, 1 / 30, { vizinhos: () => [] }, [carroVindo], 10);
  ok(r.atropelado && pe.caido, "um carro rápido derruba quem está a pé");
  const pe2 = Ape.sair(c), vazio = { vizinhos: () => [] }; pe2.camAng = 0; let alto = 0;
  for (let t = 0; t < 1.5; t += 1 / 60) { Ape.atualizar(pe2, { pular: t < 0.05, direita: true }, 1 / 60, vazio, [], 20 + t); alto = Math.max(alto, pe2.y); }
  ok(alto > 0.7 && pe2.y === 0 && pe2.z > Ape.sair(c).z + 1, "pula (" + alto.toFixed(2) + " m), volta ao chão e anda de lado com D");
  const pe3 = Ape.sair(c); pe3.camAng = 1.2; pe3.ang = 0;
  for (let t = 0; t < 2; t += 1 / 60) Ape.atualizar(pe3, { frente: true }, 1 / 60, vazio, [], 30 + t);
  ok(Math.abs(Math.atan2(pe3.z - Ape.sair(c).z, pe3.x - Ape.sair(c).x) - 1.2) < 0.05 && Math.abs(pe3.ang - 1.2) < 0.05, "W anda para onde a câmera olha e o corpo vira junto");
}
// ---- tração e teclas ----
{
  const arranca = (id) => { const k = Fisica.criarCarro({ modelo: id, x: 0, z: 0, ang: 0, automatico: true, freioMao: false }); k.motorLigado = true; Fisica.subirMarcha(k);
    for (let t = 0; t < 2; t += 1 / 60) Fisica.atualizarCarro(k, { acelerar: 1 }, 1 / 60, { aderencia: 8.5 }); return k.v * 3.6; };
  ok(Fisica.CARROS.super.tracao === "integral" && Fisica.CARROS.muscle.tracao === "traseira" && Fisica.CARROS.hatch.tracao === "dianteira", "cada carro tem sua tração");
  ok(arranca("super") > arranca("muscle"), "na arrancada a tração integral sai na frente da traseira (" + arranca("super").toFixed(0) + " × " + arranca("muscle").toFixed(0) + " km/h em 2 s)");
  require("../js/config.js");
  for (const pf of Object.keys(Config.PERFIS)) {
    const t = Config.teclasDoPerfil(pf); let conf = 0;
    for (const a of Config.ACOES) for (const b of Config.ACOES) if (a.id < b.id && t[a.id] === t[b.id] && Config.conflitam(a.ctx, b.ctx)) conf++;
    ok(conf === 0, "perfil de teclas " + pf + " sem conflito");
  }
  const cfg = { teclas: Config.teclasDoPerfil("wasd") };
  ok(Config.acaoDaTecla(cfg, "KeyW", "carro") === "acelerar" && Config.acaoDaTecla(cfg, "KeyW", "pe") === "peFrente" && Config.acaoDaTecla(cfg, "KeyE", "pe") === "sair" && Config.acaoDaTecla(cfg, "ArrowUp", "carro") === "ignicao",
    "WASD: W acelera no carro e anda a pé, E entra/sai, ↑ liga o motor");
}
// ---- catálogo: 20 clássicos brasileiros + 3 motos ----
{
  const brs = Object.values(Fisica.CARROS).filter((c) => !c.forma && c.naGaragem !== false && c.grupo === "brasileiros");
  const motos = Object.values(Fisica.CARROS).filter((c) => c.naGaragem !== false && c.grupo === "motos");
  ok(brs.length === 20, "20 clássicos brasileiros na garagem (" + brs.length + ")");
  ok(motos.length === 6 && motos.filter(m=>!m.forma).length===3, "3 motos originais e 3 novas na garagem (" + motos.length + ")");
  const novos=Object.values(Fisica.CARROS).filter(c=>c.forma);
  ok(novos.length===19 && Fisica.CARROS.clio_2004.marchas===5 && novos.filter(c=>c.forma==="picape").length===5,"19 veículos novos incluindo Clio de 5 marchas e 5 picapes");
  for(const f of novos){
    const k=Fisica.criarCarro({modelo:f.modelo,automatico:true,freioMao:false,motorLigado:true});
    Fisica.subirMarcha(k);
    for(let i=0;i<360;i++)Fisica.atualizarCarro(k,{acelerar:1},1/60,{aderencia:8.5});
    ok(k.v>4 && Number.isFinite(k.rpm) && Object.values(f.relacoes).every(r=>r.vmax>0 && r.forca>0),f.nome+" acelera e tem marchas válidas");
  }
  let invalidos = 0;
  for (const c of brs) {
    if (!c.marca || !c.modeloNome || !c.ano || !c.potencia || !c.peso || !c.corPadrao) invalidos++;
    const k = Fisica.criarCarro({ modelo: c.modelo, automatico: true, freioMao: false });
    k.motorLigado = true; Fisica.subirMarcha(k);
    for (let t = 0; t < 4; t += 1 / 60) Fisica.atualizarCarro(k, { acelerar: 1 }, 1 / 60, { aderencia: 8.5 });
    if (!(k.v * 3.6 > 15)) invalidos++;
  }
  ok(invalidos === 0, "todos os 20 clássicos brasileiros têm ficha completa e aceleram");
  ok(Fisica.CARROS.fusca_1975.tracao === "traseira" && Fisica.CARROS.opala_diplomata_1992.tracao === "traseira" && Fisica.CARROS.maverick_gt_1974.tracao === "traseira", "tração traseira nos clássicos certos");
}
console.log(falhas ? "\n" + falhas + " FALHA(S)" : "\nTUDO OK");
process.exit(falhas ? 1 : 0);
