require("../js/fisica.js"); require("../js/mapa.js");
const t0=Date.now(); const M = Mapa.criar(); console.log("ms", Date.now()-t0);
for (const e of M.estradas) console.log(e.id, e.nome, Math.round(e.L)+"m", "pts", e.pts.length, "hw", e.hw);
for (const c of M.cidades) console.log(c.nome, Math.round(c.x), Math.round(c.z), "estradas", c.estradas.map(r=>r.e.id+":"+(r.ang*180/Math.PI).toFixed(0)).join(" "));
console.log({predios:M.predios.length, campos:M.campos.length, arvores:M.arvores.length, placas:M.placas.length, radares:M.radares.length, postos:M.postos.length, vagas:M.vagas.length, semaforos:M.semaforos.length, postes:M.postes.length, caixas:M.caixas.length, circulos:M.circulos.length});
console.log("inicio", M.inicio, M.ondeEsta(M.inicio.x, M.inicio.z).tipo);
console.log(M.placas.filter(p=>p.tipo==="direcao").map(p=>p.e.id+p.dir+": "+p.linhas.map(l=>l.nome+" "+l.km+"km").join(", ")).join("\n"));
// estradas se cruzam?
function seg(a,b,c,d){const o=(p,q,r)=>(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;}
let cruz=0; for(let i=0;i<M.estradas.length;i++)for(let j=i+1;j<M.estradas.length;j++){const A=M.estradas[i].pts,B=M.estradas[j].pts;for(let a=1;a<A.length;a+=1)for(let b=1;b<B.length;b+=1)if(seg(A[a-1],A[a],B[b-1],B[b]))cruz++;}
console.log("cruzamentos entre estradas", cruz);
// prédios sobre estrada?
let ruins=0; for(const p of M.predios){ if(M.folgaEstrada(p.x,p.z)<3) ruins++; } console.log("predios sobre estrada", ruins);
