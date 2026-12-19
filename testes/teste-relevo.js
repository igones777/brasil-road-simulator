const assert=require("node:assert/strict");
require("../js/fisica");
require("../js/mapa");
const m=Mapa.criar();
for(const c of m.cidades){
  const ruas=m.ruas.filter(r=>r.cidade===c);
  let elevadas=0;
  const avenidas=ruas.filter(r=>r.avenida);
  for(const r of ruas){
    const h=r.pts.map(p=>m.altura(p.x,p.z));
    if(r.avenida&&Math.max(...h)-Math.min(...h)>1)elevadas++;
    for(let i=1;i<h.length;i++)assert(Math.abs(h[i]-h[i-1])<.18*(r.pts[i].s-r.pts[i-1].s));
  }
  if(c.id!=="sp"&&!["va","vn","lv","jd","cj","ht","sm","ac","li","ar","rc","sc","pi","mi","am","sn","br","in","it","at","mg","ip","mm"].includes(c.id)){
    assert(avenidas.length>0,c.nome+" sem avenida com relevo");
    assert(elevadas>avenidas.length*.8,c.nome+" sem relevo nas avenidas principais");
  }
  console.log(c.nome,elevadas);
}
for(const {r,pico} of m.colinas){
  for(const [s,esperado] of [[0,0],[r.L/2,pico],[r.L,0]]){
    const p=m.pontoEm(r,s);assert(Math.abs(m.altura(p.x,p.z)-esperado)<.01);
  }
}
for(const h of m.morros)assert(h.nivel(170)>18);
