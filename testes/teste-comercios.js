const assert=require("node:assert/strict");
for(const f of ["fisica","mapa","gps"])require("../js/"+f+".js");
const m=Mapa.criar(),col=Fisica.criarColisor(m.caixas,m.circulos);
let anterior=m.dismarlub;
for(const l of [m.comercios.farmalar,m.comercios.bras]){
  assert(l.s-anterior.s>120);
  anterior=l;
  const gps=GPS.calcular(m,GPS.posicaoNaRede(m,m.inicio.x,m.inicio.z,m.inicio.ang),{e:l.rua,s:l.s});
  assert.equal(gps.passos.at(-1).s1,l.s);
  assert.equal(gps.passos.at(-1).dir,1);
  assert.equal(m.ondeEsta(l.box.x,l.box.z).nome,l.nome);
  const a=Fisica.cantos(l.x,l.z,l.ang,l.comp,l.larg);
  for(const o of m.caixas){
    if(o!==l.predio && Math.hypot(o.x-l.x,o.z-l.z)<55)
      assert(!Fisica.sat(a,o.cantos),l.nome+" intercepta "+o.tipo);
  }
  for(const d of [-4,0,4]){
    const x=l.box.x+d*l.rua.tx,z=l.box.z+d*l.rua.tz;
    const c=Fisica.criarCarro({x,z,ang:l.ang-Math.PI/2,modelo:"santana_gls_1991"});
    Fisica.colisoes(c,col,[],1,{});
    assert(Math.hypot(c.x-x,c.z-z)<.001);
  }
  console.log("OK",l.nome,l.s);
}
