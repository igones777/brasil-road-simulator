const assert = require("node:assert/strict");
require("../js/config.js");
require("../js/fisica.js");
for (const perfil of ["wasd", "setas", "personalizado"]) {
  const teclas = Config.teclasDoPerfil(perfil);
  Object.assign(teclas, perfil==="setas" ? {subir:"KeyE",reduzir:"KeyW",sair:"KeyT"} : {subir:"KeyR",reduzir:"KeyF",re:"KeyX"});
  if (perfil==="personalizado") teclas.buzina="Digit5";
  global.localStorage={getItem:()=>JSON.stringify({perfil,versao:2,teclas,op:{volume:0.3}})};
  const cfg=Config.carregar();
  assert.equal(cfg.op.volume,0.3);
  if (perfil==="personalizado") assert.equal(cfg.teclas.buzina,"Digit5");
  for (const [key,id] of Object.entries({Q:"embreagem",R:"re",T:"reduzir",Y:"subir",E:"sair"}))
    assert.equal(Config.acaoDaTecla(cfg,"Key"+key,"carro"),id);
}
for (const modo of [{automatico:true},{assistencia:true},{embreagem:true}]) {
  const c=Object.assign(Fisica.criarCarro({}),modo);
  c.v=5;
  assert(!Fisica.engatarRe(c).ok);
  c.v=0;
  assert(Fisica.engatarRe(c).ok);
  assert.equal(c.marcha,"R");
  assert(Fisica.subirMarcha(c).ok);
  assert.equal(c.marcha,"1");
}
console.log("OK perfis e câmbio");
