const assert = require('node:assert/strict');
require('../js/fisica.js');
for (const modelo of ['moto','trail','esportiva','hatch']) {
  const c = Fisica.criarCarro({modelo,x:0,z:0,ang:0,freioMao:false});
  c.motorLigado = true;
  function simular(v, controle) {
    for (let i=0;i<120;i++) {
      c.v = v;
      Fisica.atualizarCarro(c,controle,1/120);
    }
  }
  simular(0,{grau:true});
  assert.equal(c.grau,0);
  simular(6,{grau:true});
  if (Fisica.ehMoto(modelo)) assert.ok(c.grau>0.7);
  else assert.equal(c.grau,0);
  simular(6,{grau:true});
  if (Fisica.ehMoto(modelo)) assert.ok(c.perdeuGrau && c.bloqueioGrau);
  simular(6,{});
  simular(6,{grau:true});
  simular(6,{grau:true,frear:1});
  assert.ok(c.grau<0.01);
  simular(6,{grau:true});
  simular(6,{});
  assert.ok(c.grau<0.01);
  assert.ok(Number.isFinite(c.x));
}
