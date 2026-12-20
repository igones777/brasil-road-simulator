const assert = require("node:assert/strict");
require("../js/fisica.js");
const F = global.Fisica;

function acelerarAte100(modelo, trocas) {
  const c = F.criarCarro({ modelo, motorLigado: true });
  c.freioMao = false; c.acoplamento = 1; c.marcha = "1";
  let t = 0;
  for (let i = 0; i < 3600; i++) {
    const v = c.v * 3.6;
    for (let g = 1; g < trocas.length + 1; g++) {
      if (c.marcha === String(g) && v >= trocas[g - 1]) { c.marcha = String(g + 1); break; }
    }
    F.atualizarCarro(c, { acelerar: 1 }, 1 / 120, { aderencia: 8.5, consumo: false });
    t += 1 / 120;
    if (c.v * 3.6 >= 100) return { tempo: t, carro: c };
  }
  return { tempo: Infinity, carro: c };
}

// Clio 1.6 16V: ficha e desempenho coerentes com o compacto de 100 cv.
const clioFicha = F.CARROS.clio_2004;
assert.equal(clioFicha.potencia, "100 cv");
assert.equal(clioFicha.peso, 930);
assert.equal(clioFicha.marchas, 5);
assert.equal(clioFicha.tracao, "dianteira");
assert(clioFicha.relacoes[4].vmax * 3.6 > 60, "4ª marcha precisa passar de 60 km/h");
assert(clioFicha.relacoes[5].vmax * 3.6 >= 185, "5ª deve permitir a máxima anunciada");
const clioAcel = acelerarAte100("clio_2004", [40, 75, 115, 155]);
assert(clioAcel.tempo >= 7.5 && clioAcel.tempo <= 11.5, "0–100 do Clio fora da faixa esperada");
console.log("OK Clio 1.6 16V: 0–100 em", clioAcel.tempo.toFixed(2), "s");

// Frenagem em piso seco: distância integrada de 100 a 0 km/h.
const freio = F.criarCarro({ modelo: "clio_2004" });
freio.v = 100 / 3.6; freio.marcha = "N"; freio.freioMao = false;
let tempoFreio = 0, distanciaFreio = 0;
while (freio.v > 0 && tempoFreio < 10) {
  const antes = Math.abs(freio.v);
  F.atualizarCarro(freio, { frear: 1 }, 1 / 120, { aderencia: 8.5, consumo: false });
  distanciaFreio += (antes + Math.abs(freio.v)) * 0.5 / 120;
  tempoFreio += 1 / 120;
}
assert.equal(freio.v, 0);
assert(distanciaFreio > 35 && distanciaFreio < 60, "distância de frenagem 100–0 fora da faixa");
console.log("OK frenagem 100–0:", distanciaFreio.toFixed(1), "m");

// Direção: volante usa o mesmo ângulo normalizado que a direção das rodas dianteiras.
const direcao = F.criarCarro({ modelo: "clio_2004" });
direcao.motorLigado = true; direcao.freioMao = false; direcao.v = 12;
for (let i = 0; i < 90; i++) F.atualizarCarro(direcao, { direita: true }, 1 / 60, { aderencia: 8.5, consumo: false });
assert(direcao.direcao > 0 && direcao.direcao <= direcao.limiteDirecao);
const proporcaoVolante = direcao.direcao / direcao.limiteDirecao;
assert(proporcaoVolante > 0 && proporcaoVolante <= 1);
console.log("OK direção com ângulo limitado e proporcional");

// Suspensão: desnível em uma roda não deve mover as outras de forma idêntica.
const susp = F.criarCarro({ modelo: "clio_2004" });
susp.freioMao = false;
for (let i = 0; i < 90; i++) F.atualizarCarro(susp, {}, 1 / 60, { aderencia: 8.5, alturaRodas: [0, .12, 0, 0], consumo: false });
assert(susp.suspensaoRodas.every(Number.isFinite));
assert(susp.suspensaoRodas[1] > susp.suspensaoRodas[0] + .005);
assert(susp.suspensaoRodas.every(v => Math.abs(v) <= .19));
console.log("OK suspensão independente por roda, com curso limitado");

// RAM: massa, dimensões, tração, CG e direção de picape pesada.
const ram = F.CARROS.ram3500;
assert.equal(ram.peso, 3900);
assert.equal(ram.tracao, "integral");
assert(ram.comp > 6 && ram.larg > 2 && ram.altura > 2);
assert(ram.alturaCG > .9 && ram.direcaoMax < .5);
assert(ram.freio < 1 && ram.suspensao > 1);
console.log("OK RAM 3500: porte, massa, centro de gravidade e calibração");

// Tração traseira: deriva exige esterço e torque; tração dianteira não recebe drift de potência artificial.
const rwd = F.criarCarro({ modelo: "m3", motorLigado: true });
rwd.marcha = "1"; rwd.acoplamento = 1; rwd.freioMao = false; rwd.v = 14;
for (let i = 0; i < 120; i++) F.atualizarCarro(rwd, { direita: true, acelerar: 1 }, 1 / 60, { aderencia: 8.5, consumo: false });
assert(rwd.deriva > .08 && rwd.derrapando && rwd.velLateral < 0);
const fwd = F.criarCarro({ modelo: "clio_2004", motorLigado: true });
fwd.marcha = "2"; fwd.acoplamento = 1; fwd.freioMao = false; fwd.v = 14;
for (let i = 0; i < 120; i++) F.atualizarCarro(fwd, { direita: true, acelerar: 1 }, 1 / 60, { aderencia: 8.5, consumo: false });
assert(fwd.deriva < .01, "tração dianteira não deve ganhar drift de potência artificial");
console.log("OK derrapagem progressiva: traseira controlável e dianteira estável");
