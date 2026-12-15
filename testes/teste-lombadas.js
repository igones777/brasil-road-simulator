const assert=require("node:assert/strict");
require("../js/fisica");require("../js/mapa");
const m=Mapa.criar(),vias=m.ruas.concat(m.viasMorro);
for(const r of vias)if(r.cidade?.id!=="sp"&&r.L>160)assert(m.lombadas.some(l=>l.via===r),r.nome);
for(const l of m.lombadas){
  assert(Math.abs(m.relevoLombada(l.x,l.z)-(l===m.lombadaAlta ? .21:.115))<1e-8);
  for(const k of [-1,1]){
    assert.equal(m.relevoLombada(l.x+k*2*l.tx,l.z+k*2*l.tz),0);
    assert.equal(m.relevoLombada(l.x-k*l.tz*l.via.hw,l.z+k*l.tx*l.via.hw),0);
  }
  for(const r of vias)if(r!==l.via){
    const a=l.x-r.x0,b=l.z-r.z0;
    assert(Math.abs(a*r.tz-b*r.tx)>=r.hw+4 || Math.abs(a*r.tx+b*r.tz-r.L/2)>=r.L/2+3);
  }
  const prox=m.localizar(l.x,l.z,1);
  assert(!prox||prox.dist>prox.e.hw+2);
}
console.log(vias.length,m.lombadas.length);
const l=m.lombadaAlta;
assert.equal(l.via,m.dismarlub.rua);
for(const lado of [-1,1]){
  const c={x:l.x-l.tz*lado*1.6,z:l.z+l.tx*lado*1.6,ang:Math.atan2(l.tz,l.tx)+(lado<0?Math.PI:0),modeloId:Object.keys(Fisica.CARROS)[0]};
  assert(!m.raspaLombada(c,false));
  assert(m.raspaLombada(c,true));
  c.ang+=Math.PI/2;
  assert(!m.raspaLombada(c,true));
}
