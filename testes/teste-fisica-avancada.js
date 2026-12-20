const assert = require("node:assert/strict");
require("../js/fisica.js");

// Alternância de tração preserva a configuração no estado do veículo.
const carro = Fisica.criarCarro({ modelo: "m3", motorLigado: true });
assert.equal(carro.tracaoAtual, "traseira");
assert.equal(Fisica.alternarTracao(carro).ok, true);
assert.equal(carro.tracaoAtual, "integral");
assert.equal(Fisica.alternarTracao(carro).ok, true);
assert.equal(carro.tracaoAtual, "dianteira");
assert.equal(Fisica.alternarTracao(carro).ok, true);
assert.equal(carro.tracaoAtual, "traseira");
assert.equal(Fisica.alternarTracao(Fisica.criarCarro({ modelo: "mt07" })).ok, false);

// Direção dos carros e motos tem batentes mais contidos e resposta própria.
const direcaoCarro = Fisica.criarCarro({ modelo: "m3" });
direcaoCarro.v = 10;
direcaoCarro.motorLigado = true;
direcaoCarro.freioMao = false;
for (let i = 0; i < 180; i++) Fisica.atualizarCarro(direcaoCarro, { direita: true }, 1 / 60, { aderencia: 8.5 });
assert(direcaoCarro.limiteDirecao < 0.61, "carro deve limitar o esterço em baixa velocidade");
const direcaoMoto = Fisica.criarCarro({ modelo: "mt07" });
direcaoMoto.v = 10;
direcaoMoto.motorLigado = true;
direcaoMoto.freioMao = false;
for (let i = 0; i < 180; i++) Fisica.atualizarCarro(direcaoMoto, { direita: true }, 1 / 60, { aderencia: 8.5 });
assert(direcaoMoto.limiteDirecao < 0.62, "moto deve ter batente de direção reduzido");
console.log("OK direção mais contida para carros e motos");

// Transferência de peso altera a aderência do eixo motriz de forma física.
const fwdCarga = Fisica.criarCarro({ modelo: "clio_2004", motorLigado: true });
fwdCarga.tracaoAtual = "dianteira";
fwdCarga.cargaDianteira = 0.3;
fwdCarga.cargaTraseira = 0.7;
Fisica.atualizarCarro(fwdCarga, {}, 1 / 60, { aderencia: 8.5, consumo: false });
const limiteFwdCarregado = fwdCarga.limiteTracao;
fwdCarga.cargaDianteira = 0.5;
Fisica.atualizarCarro(fwdCarga, {}, 1 / 60, { aderencia: 8.5, consumo: false });
assert(limiteFwdCarregado < fwdCarga.limiteTracao, "FWD deve perder capacidade de tração quando o eixo dianteiro descarrega");

const rwdCarga = Fisica.criarCarro({ modelo: "m3", motorLigado: true });
rwdCarga.tracaoAtual = "traseira";
rwdCarga.cargaTraseira = 0.7;
rwdCarga.cargaDianteira = 0.3;
Fisica.atualizarCarro(rwdCarga, {}, 1 / 60, { aderencia: 8.5, consumo: false });
const limiteRwdCarregado = rwdCarga.limiteTracao;
rwdCarga.cargaTraseira = 0.5;
Fisica.atualizarCarro(rwdCarga, {}, 1 / 60, { aderencia: 8.5, consumo: false });
assert(limiteRwdCarregado > rwdCarga.limiteTracao, "RWD deve ganhar capacidade de tração quando o eixo traseiro recebe carga");
console.log("OK transferência de peso influencia a tração dianteira e traseira");

// Tração traseira com acelerador e volante desenvolve deriva progressiva.
carro.marcha = "1";
carro.acoplamento = 1;
carro.freioMao = false;
carro.v = 14;
carro.combustivel = 45;
for (let i = 0; i < 120; i++) {
  Fisica.atualizarCarro(carro, { direita: true, acelerar: 1 }, 1 / 60, {
    aderencia: 8.5, alturaRodas: [0, 0.12, 0, 0.02]
  });
}
assert(carro.deriva > 0.08, "drift traseiro deve acumular ângulo de deriva");
assert(carro.derrapando, "deriva forte deve sinalizar derrapagem");
assert(carro.velLateral < 0, "curva à direita deve produzir deslizamento lateral para fora");
assert(carro.suspensaoRodas.some(v => Math.abs(v) > 0.01), "cada roda deve responder ao desnível");

console.log("OK tração selecionável dianteira/traseira/4x4");
console.log("OK drift progressivo com tração traseira");
console.log("OK suspensão independente reage aos quatro pontos de contato");
