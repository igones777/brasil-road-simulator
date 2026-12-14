const assert = require("node:assert/strict");
require("../js/fisica.js");
require("../js/mapa-osm.js");
require("../js/mapa.js");

const mapa = Mapa.criar();
assert.ok(mapa.semaforos.some(sm => sm.e?.acessoRodovia));
for (const sm of mapa.semaforos) {
  assert.ok(sm.e, "Semáforo sem via");
  for (const dir of [1, -1]) {
    assert.equal(sm.linhas[dir], sm.s - dir * 7);
    const p = mapa.pontoEm(sm.e, sm.linhas[dir]);
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
  }
}
console.log(mapa.semaforos.length, "semáforos validados");
