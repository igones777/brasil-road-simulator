const assert = require("node:assert/strict");
require("../js/fisica.js");
require("../js/mapa.js");
const m = Mapa.criar();
for (const e of m.estradas) {
  for (const [c,p] of [[e.A,e.pts[0]],[e.B,e.pts.at(-1)]])
    assert.ok(Math.abs(Math.hypot(c.x-p.x,c.z-p.z)-m.R_ROT)<0.001,e.id);
}
for (const c of m.cidades) {
  const vias = m.ruas.filter(r=>r.cidade===c);
  const rede = new Set(vias.filter(r=>Math.hypot(c.x-r.x0,c.z-r.z0)<=m.R_ROT+0.01));
  for (const r of rede) {
    for (const k of r.cortes) {
      const p = m.pontoEm(r,k.s);
      for (const v of vias) {
        const x=p.x-v.x0, z=p.z-v.z0, s=x*v.tx+z*v.tz;
        if (s>=0 && s<=v.L && Math.abs(x*v.nx+z*v.nz)<0.01) rede.add(v);
      }
    }
  }
  assert.ok(vias.length && rede.size===vias.length,c.nome);
  for (const r of vias) for (const p of r.pts) {
    assert.ok(m.ondeEsta(p.x,p.z).asfalto,r.id);
    const l=m.localizar(p.x,p.z);
    const cruzamentoUrbanoSP = r.cidade.id === "sp" && l?.e.id === "cjsp"; // cruzamento intencional da malha paulistana com a Anhanguera
    assert.ok(!l || l.dist>r.hw+l.e.hw || cruzamentoUrbanoSP || (r.cidade && (r.cidade===l.e.A || r.cidade===l.e.B) && Math.hypot(p.x-r.cidade.x,p.z-r.cidade.z)<r.cidade.urbano),r.id);
  }
  console.log(c.nome, rede.size);
}
for (const o of m.circulos) {
  const l = m.localizarRua(o.x, o.z);
  if (l) assert.ok(l.dist >= l.e.hw + o.r - 0.1, o.tipo + " na via " + l.e.id);
}
for (const empresa of m.empresas) {
  for (const r of m.ruas.filter(v => v.cidade === empresa.cidade)) {
    assert.ok(!r.pts.some(p => Fisica.pontoNaCaixa(p.x,p.z,empresa.predio,r.hw)), empresa.nome + " em " + r.id);
  }
}
assert.ok(m.cidades.every(c=>m.casas.some(b=>b.cidade===c.id)));
for (const b of m.casas) assert.ok(m.folgaEstrada(b.x,b.z)>=7.3);
assert.ok(m.ruas.filter(r=>r.avenida).every(r=>r.faixas===2 && r.hw===2*m.LW));
assert.ok(m.estradas.every(e=>["sp1","vavn","vnlj","lvjd","jdsp","cjsp","cain"].includes(e.id)?e.faixas===3:e.faixas===2));
assert.ok(m.ruas.filter(r=>!r.avenida).every(r=>r.faixas===1 && r.hw===3.1));
const total = id => m.ruas.filter(r=>r.cidade.id===id).length;
assert.ok(total("ca")>total("an")*2);
for(const c of m.cidades) assert.ok(m.pracas.some(p=>p.cidade===c));
for(const p of m.pracas) assert.ok(m.folgaEstrada(p.x,p.z)>20);
for(const p of m.pares) assert.ok(p.rua.paradas[p.sentido].includes(p.s));
for(const cidade of m.cidades){
  assert.ok(m.ruas.some(r=>r.cidade===cidade && r.paradas?.[1].length>1));
  assert.equal(m.empresas.filter(e=>e.cidade===cidade && e.cat==="prefeitura").length,1);
}
console.log(m.pares.length,"placas de PARE");
