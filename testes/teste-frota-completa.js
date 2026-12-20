const assert = require("node:assert/strict");
require("../js/fisica.js");
const F = global.Fisica;
const frota = Object.entries(F.CARROS);
assert(frota.length >= 50, "catálogo da frota parece incompleto");

function acelerarAte(modelo, alvoKmh) {
  const ficha = F.CARROS[modelo];
  const c = F.criarCarro({ modelo, motorLigado: true });
  c.marcha = "1"; c.acoplamento = 1; c.freioMao = false;
  let t = 0;
  for (let i = 0; i < 7200 && c.v * 3.6 < alvoKmh; i++) {
    const g = Number(c.marcha), rel = ficha.relacoes[String(g)];
    if (rel && g < ficha.marchas && c.v >= rel.vmax * 0.93) c.marcha = String(g + 1);
    F.atualizarCarro(c, { acelerar: 1 }, 1 / 120, { aderencia: 8.5, consumo: false });
    t += 1 / 120;
  }
  return { tempo: t, velocidade: c.v * 3.6 };
}

let totalMarchas = 0;
for (const [id, s] of frota) {
  assert(Number.isFinite(s.peso) && s.peso > 0, id + ": peso ausente/inválido");
  assert(s.potencia, id + ": potência de referência ausente");
  assert(Number.isFinite(s.comp) && s.comp > 0 && Number.isFinite(s.larg) && s.larg > 0, id + ": dimensões inválidas");
  assert(["dianteira", "traseira", "integral"].includes(s.tracao), id + ": tração inválida");
  assert(Number.isFinite(s.direcaoMax) && s.direcaoMax > 0 && s.direcaoMax <= 1, id + ": direção fora do limite");
  assert(Number.isFinite(s.grip) && s.grip > 0, id + ": aderência inválida");
  assert(Number.isFinite(s.freio) && s.freio > 0, id + ": freio inválido");
  assert(Number.isFinite(s.suspensao) && s.suspensao > 0, id + ": suspensão inválida");
  assert(s.relacoes && s.marchas >= 1, id + ": câmbio ausente");
  let vmaxAnterior = 0;
  for (let g = 1; g <= s.marchas; g++) {
    const rel = s.relacoes[String(g)];
    assert(rel && rel.vmax > vmaxAnterior && rel.forca > 0, id + ": relação " + g + " inválida");
    vmaxAnterior = rel.vmax; totalMarchas++;
  }
  // Todos os veículos precisam responder à direção sem NaN ou ultrapassar o batente.
  const dir = F.criarCarro({ modelo: id, motorLigado: true });
  dir.freioMao = false; dir.v = 12;
  for (let i = 0; i < 30; i++) F.atualizarCarro(dir, { direita: true }, 1 / 60, { aderencia: 8.5, consumo: false });
  assert(Number.isFinite(dir.direcao) && Math.abs(dir.direcao) <= dir.limiteDirecao + 1e-9, id + ": direção instável");

  // Frenagem de emergência em piso seco, partindo de 100 km/h.
  const freio = F.criarCarro({ modelo: id });
  freio.v = 100 / 3.6; freio.marcha = "N"; freio.freioMao = false;
  let distancia = 0, tempo = 0;
  while (freio.v > 0 && tempo < 20) {
    const antes = Math.abs(freio.v);
    F.atualizarCarro(freio, { frear: 1 }, 1 / 120, { aderencia: 8.5, consumo: false });
    distancia += (antes + Math.abs(freio.v)) * 0.5 / 120;
    tempo += 1 / 120;
  }
  assert.equal(freio.v, 0, id + ": não concluiu frenagem");
  assert(distancia > 15 && distancia < 115, id + ": distância de frenagem absurda (" + distancia.toFixed(1) + "m)");

  // Suspensão por roda: cada contato mantém seu próprio curso.
  if (s.tipo !== "moto") {
    const susp = F.criarCarro({ modelo: id });
    for (let i = 0; i < 60; i++) F.atualizarCarro(susp, {}, 1 / 60,
      { aderencia: 8.5, alturaRodas: [0, 0.10, 0, 0], consumo: false });
    assert(susp.suspensaoRodas.every(Number.isFinite), id + ": suspensão gerou valor inválido");
    assert(susp.suspensaoRodas.every(v => Math.abs(v) <= 0.19), id + ": curso da suspensão excedido");
  }
}

// Carros e motos chegam a 100; caminhões são validados até 60 km/h, sem exigir aceleração de automóvel.
let testadosAceleracao = 0;
for (const [id, s] of frota) {
  const alvo = s.tipo === "carga" ? 60 : 100;
  const r = acelerarAte(id, alvo);
  assert(r.velocidade >= alvo - 0.1, id + ": não atingiu " + alvo + " km/h");
  assert(r.tempo > 0 && r.tempo < 60, id + ": aceleração fora do limite de segurança");
  testadosAceleracao++;
}

console.log("OK frota completa:", frota.length, "veículos;", totalMarchas, "relações de marcha;", testadosAceleracao, "testes de aceleração.");
console.log("OK ficha técnica, direção, frenagem, suspensão independente e aceleração de todos os veículos.");
