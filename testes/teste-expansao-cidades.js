const assert=require("node:assert/strict");
require("../js/fisica");
require("../js/mapa");
const m=Mapa.criar();
const ids=["sb","sg","le","pr","pf","ir","cb","al","spp","aq","ba","ja2","bu","lp","so","mc","sa","gu","bp","sj","cj2","ub","cg","ss","pa2","mo","cr","rp","bt","fr","ol","and","sf","ps","cn"];
assert.equal(m.cidades.length,65,"65 cidades no mapa");
assert.equal(m.porId.an.prefeito,"Lucas Sia Rissato");
assert.equal(m.porId.co.prefeito,"Júnior Felisbino");
for(const id of ids)assert(m.porId[id],"cidade ausente: "+id);
const adj=new Map(m.cidades.map(c=>[c.id,[]]));
for(const e of m.estradas){adj.get(e.A.id).push(e.B.id);adj.get(e.B.id).push(e.A.id);}
const vistos=new Set(["an"]),fila=["an"];
while(fila.length){const id=fila.shift();for(const n of adj.get(id)||[])if(!vistos.has(n)){vistos.add(n);fila.push(n);}}
assert.equal(vistos.size,m.cidades.length,"todas as cidades ligadas por rodovias");
const prefeituras=m.empresas.filter(e=>e.cat==="prefeitura");
assert.equal(prefeituras.length,m.cidades.length,"uma prefeitura por cidade");
for(const c of m.cidades){assert(c.prefeito,"prefeito ausente: "+c.nome);const p=prefeituras.find(e=>e.cidade===c);assert(p,"prefeitura ausente: "+c.nome);assert.equal(p.prefeito,c.prefeito,"nome do prefeito na prefeitura: "+c.nome);}
assert(m.ruas.some(r=>r.cidade.id==="spp"&&r.nome==="Avenida dos Imigrantes"),"Avenida dos Imigrantes em São Pedro");
assert(m.plaquinhas.some(p=>p.nome==="Bairro Coração Criança"),"bairro Coração Criança");
assert(m.comercios["creche-municipal"],"creche municipal em Artur Nogueira");
for(const id of ["shopping-parque-dom-pedro","shopping-iguatemi-campinas","thermas-sao-pedro","thermas-laranjais","parque-do-peao-barretos"]){assert(m.comercios[id],"ponto turístico ausente: "+id);assert(m.estacionamentosGrandes.some(p=>p.id===id),"estacionamento ausente: "+id);assert(m.vagasEstacionamento.filter(v=>v.shopping===id).length>=180,"estacionamento pequeno: "+id);}
assert(m.comercios["parque-pinheirinho"],"Parque Pinheirinho");
assert.equal(m.comercios["mercadao-sp"].nome,"Mercadão Municipal de São Paulo");
assert(m.ruas.some(r=>r.cidade.id==="sp"&&r.nome==="Rua 25 de Março"));
assert(m.camelôs.length>=40,"barracas de camelôs na 25 de Março");
assert(m.praias.some(p=>p.cidade.id==="gu"),"praia no Guarujá");
console.log("EXPANSAO OK: "+m.cidades.length+" cidades, "+m.estradas.length+" rodovias, "+prefeituras.length+" prefeituras, "+m.vagasEstacionamento.length+" vagas grandes.");