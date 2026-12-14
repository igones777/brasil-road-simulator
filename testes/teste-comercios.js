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
for(const c of m.cidades){
  for(const marca of ["itau","nubank"]){
    const e=m.comercios[marca+"_"+c.id];
    assert(e.cidade===c && e.cat==="banco");
  }
}
for(const e of m.empresas.filter(e=>e.marca)){
  const gps=GPS.calcular(m,GPS.posicaoNaRede(m,m.inicio.x,m.inicio.z,m.inicio.ang),{e:e.rua,s:e.s});
  assert.equal(gps.passos.at(-1).s1,e.s);
  for(const p of e.baias||[e.box]){
    const c=Fisica.criarCarro({...p,ang:e.ang-Math.PI/2,modelo:"hatch"});
    Fisica.colisoes(c,col,[],1,{});
    assert(Math.hypot(c.x-p.x,c.z-p.z)<.01,e.id);
  }
}
for(const [a,b] of [["dismarlub","ws"],["montreal","magalu"],...m.cidades.map(c=>["itau_"+c.id,"nubank_"+c.id])]){
  assert(Math.abs(m.comercios[a].s-m.comercios[b].s)>150);
}
for(const c of m.cidades)for(const marca of ["construtor","paguemenos"])assert.equal(m.comercios[marca+"_"+c.id].cidade,c);
assert.equal(m.empresas.filter(e=>e.marca==="buena").length,1);
assert.equal(m.comercios.buena.cidade.id,"an");
assert(m.comercios.paguemenos_an.s-m.comercios.buena.s>350);
for(const cidade of m.cidades){
  assert(m.postos.some(p=>p.cidade===cidade && p.nome.startsWith("Ipiranga")));
  for(const marca of ["variedade","crocase"])assert.equal(m.comercios[marca+"_"+cidade.id].cidade,cidade);
}
assert(m.postos.every(p=>p.nome.startsWith("Ipiranga")));
for(const [id,cidade] of Object.entries({marson_co:"co",marson_an:"an",cinemania:"co",veiling:"ho"})){
  assert.equal(m.comercios[id].cidade.id,cidade);
  assert.equal(m.empresas.filter(e=>e.marca===id).length,1);
}
