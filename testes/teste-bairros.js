const assert=require("node:assert/strict");
require("../js/fisica");require("../js/mapa");
const m=Mapa.criar(),col=Fisica.criarColisor(m.caixas,m.circulos);
assert(m.muros.length<=m.casas.length-m.cidades.length);
const falhas={};
function livre(x,z,a,w,d,origem){
  const c=Fisica.cantos(x,z,a,w,d);
  for(const o of col.vizinhos(x,z))if(!o.circulo&&Fisica.sat(c,o.cantos)){
    const k=origem+" "+o.tipo;falhas[k]=(falhas[k]||0)+1;
  }
}
for(const {b,lado,partes} of m.muros){
  for(const p of partes)assert(col.vizinhos(p.x,p.z).includes(p));
  for(const u of [0,lado*2.98]){
    const x=b.x+u*Math.cos(b.ang),z=b.z+u*Math.sin(b.ang);
    livre(x-8.1*Math.sin(b.ang),z+8.1*Math.cos(b.ang),b.ang,u?2.4:.85,6.6,u?"garagem":"porta");
  }
}
for(const h of m.morros){
  assert.equal(h.casas.length,72);
  assert.equal(h.rua.balao.x,h.ponto(0,0).x);
  assert(h.nivel(166)>14);
  for(const r of h.vias)for(let s=0;s<=r.L;s++){
    const x=r.x0+s*r.tx,z=r.z0+s*r.tz;
    livre(x,z,Math.atan2(r.tz,r.tx),4.5,2.4,h.nome);
    if(s>12)assert.equal(m.ondeEsta(x,z).tipo,"rua");
    assert(Math.abs(m.altura(x,z)-m.altura(x+r.tx,z+r.tz))<.22);
  }
}
console.log(m.muros.length,"lotes",m.viasMorro.length,"vias",falhas);
assert.deepEqual(falhas,{});
const {b,partes}=m.muros[0],p=partes[0],ang=b.ang-Math.PI/2;
const carro=Fisica.criarCarro({modelo:"hatch",ang,x:p.x-1.6*Math.cos(ang),z:p.z-1.6*Math.sin(ang)});
carro.v=3;
assert(Fisica.colisoes(carro,col,[],1,{}).some(e=>e.em==="muro"));
for(const l of m.muros)for(const parede of l.partes){
  for(const v of parede.cantos)assert(m.folgaEstrada(v.x,v.z)>=0);
  for(const viz of col.vizinhos(parede.x,parede.z)){
    if(!viz.circulo&&viz!==l.b&&!l.partes.includes(viz))assert(!Fisica.sat(parede.cantos,viz.cantos));
  }
}
require("../js/gps");
for(const h of m.morros){
  const p=h.ponto(105,0),origem=GPS.posicaoNaRede(m,p.x,p.z,h.ang);
  for(const outro of m.morros){
    if(h===outro)continue;
    const rota=GPS.calcular(m,origem,{e:outro.rua,s:outro.s});
    assert(rota?.pontos.length);
    assert(rota.pontos.every(v=>Number.isFinite(v.x+v.z)));
  }
}
