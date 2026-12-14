"use strict";
for(const f of ["fisica","mapa","trafego","pedestres"])require("../js/"+f);
const limite=(v,n=1e5)=>Number.isFinite(v)?Math.max(-n,Math.min(n,v)):0;
const perto=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<r;
function criar(){
  const mapa=Mapa.criar(),trafego=Trafego.criar(mapa),gente=Pedestres.criar(mapa,{});
  const retirados=new Set();
  let turno=0;
  function posicionar(j,m){
    const pe=m.aPe && !m.carona;
    j.pos={x:limite(pe?m.px:m.x),z:limite(pe?m.pz:m.z),ang:limite(m.ang,100),v:limite(m.v,120),comp:pe?.7:4.4,larg:pe?.7:1.85};
    j.visto=Date.now();
    j.policia=[];
    if(Array.isArray(m.policia))for(const p of m.policia.slice(0,3)){
      if(!p || !perto(j.pos,p,550))continue;
      const i=j.policia.length;
      j.policia.push({id:"pol-"+j.id+"-"+i,modelo:i===1?"suv":"sedan",tipo:"policia",giroflex:"policia",cor:"#f4f4f4",comp:4.6,larg:1.85,x:limite(p.x),z:limite(p.z),ang:limite(p.ang,100),v:limite(p.v,100)});
    }
  }
  function passo(jogadores,dt){
    const ativos=jogadores.filter(j=>j.pos && Date.now()-j.visto<10000);
    if(!ativos.length)return;
    const todos=ativos.map(j=>j.pos),foco=todos[turno++%todos.length];
    const t=Date.now()/1000;
    trafego.estado.tempo=t-dt;
    trafego.atualizar(dt,foco,trafego.carga(Math.floor(t/60)%24),todos);
    gente.atualizar(dt,foco,t/60%24,t,todos);
  }
  const campos=["id","tipo","modelo","cor","corBike","giroflex","x","z","ang","v","larg","comp","andou","freando","seta","alerta","caido","fase"];
  function reduzir(o){
    const p={};
    for(const k of campos)if(o[k]!==undefined)p[k]=typeof o[k]==="number"?Math.round(o[k]*1000)/1000:o[k];
    return p;
  }
  function quadro(j,todos){
    const carros=trafego.carros.filter(o=>perto(j.pos,o,550)).map(reduzir);
    for(const outro of todos)if(outro!==j && Date.now()-outro.visto<5000)
      for(const p of outro.policia||[])if(perto(j.pos,p,550))carros.push(p);
    return {t:"mundo",carros,gente:gente.lista.filter(o=>perto(j.pos,o,380)).map(reduzir)};
  }
  function evento(j,m){
    if(!j.pos)return;
    const base={t:"evento",acao:m.acao,id:j.id,x:j.pos.x,z:j.pos.z};
    const npc=gente.lista.find(p=>p.id===m.alvo);
    const carro=trafego.carros.find(o=>o.id===m.alvo);
    if(m.acao==="roubo"){
      if(!j.aPe||j.carona)return;
      let o=carro;
      if(typeof m.alvo==="string"){
        if(retirados.has(m.alvo))return;
        const [tipo,a,b]=m.alvo.split(":");
        if(tipo==="vaga" && m.alvo==="vaga:"+Number(a))o=mapa.estacionados[Number(a)];
        if(tipo==="hotel" && m.alvo==="hotel:"+Number(a)+":"+Number(b))o=mapa.hoteis[Number(a)]?.vagas[Number(b)];
      }
      if(!o || o.giroflex || !perto(o,j.pos,6) || Math.abs(o.v||0)>.25)return;
      if(carro)trafego.carros.splice(trafego.carros.indexOf(carro),1);
      else retirados.add(m.alvo);
      return {...base,alvo:m.alvo};
    }
    if(m.acao==="batida" && carro && perto(j.pos,carro,26)){
      if(trafego.estado.tempo-carro.batido<.75)return;
      Object.assign(carro,{batido:trafego.estado.tempo,vbx:limite(m.vbx,15),vbz:limite(m.vbz,15),giroBat:limite(m.giroBat,3)});
      return {...base,impacto:limite(m.impacto,20)};
    }
    if(m.acao==="disparo" || m.acao==="queda"){
      if(m.acao==="disparo" && (!j.aPe || j.carona))return;
      if(npc && !npc.caido && perto(j.pos,npc,m.acao==="queda"?24:36)){
        gente.derrubar(npc);return {...base,alvo:npc.id,x:npc.x,z:npc.z};
      }
      if(m.acao==="disparo")return base;
    }
  }
  return {posicionar,passo,quadro,evento,retirados};
}
module.exports={criar};
