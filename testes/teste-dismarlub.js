const assert=require("node:assert/strict");
for(const f of ["fisica","mapa","gps"])require("../js/"+f+".js");
const m=Mapa.criar(), l=m.dismarlub, col=Fisica.criarColisor(m.caixas,m.circulos);
assert.equal(l.cidade.id,"an");
assert.equal(m.ondeEsta(l.box.x,l.box.z).tipo,"dismarlub");
const rota=GPS.calcular(m,GPS.posicaoNaRede(m,m.inicio.x,m.inicio.z,m.inicio.ang),{e:l.rua,s:l.s});
assert.equal(rota.passos.at(-1).e,l.rua);
assert.equal(rota.passos.at(-1).s1,l.s);
for(const modelo of ["santana_gls_1991","moto","truck","gigante"]){
  const ang=l.ang-Math.PI/2;
  for(let d=-13;d<=(modelo==="gigante"?-3:0);d+=.5){
    const x=l.box.x+Math.cos(ang)*d,z=l.box.z+Math.sin(ang)*d;
    const c=Fisica.criarCarro({modelo,x,z,ang});
    Fisica.colisoes(c,col,[],1,{});
    assert(Math.hypot(c.x-x,c.z-z)<.001,modelo+" bloqueado em "+d);
    if(d===-3)assert(Fisica.pontoNaCaixa(x,z,l.box));
  }
}
function consumo(oleo){
  const c=Fisica.criarCarro({modelo:"hatch",x:0,z:0,ang:0,combustivel:15,motorLigado:true});
  for(let i=0;i<600;i++)Fisica.atualizarCarro(c,{},1/60,{oleo});
  return 15-c.combustivel;
}
assert(Math.abs(consumo(true)/consumo(false)-.95)<1e-6);
console.log("OK acesso, GPS e óleo Dismarlub");
