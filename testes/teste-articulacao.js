const assert = require("node:assert/strict");
require("../js/fisica.js");
const F=Fisica, modelo="gigante", {limite,pino,eixo}=F.CARROS[modelo].articulacao;
const criar=(dobra,ang=0)=>F.criarCarro({modelo,x:0,z:0,ang,freioMao:false,dobra});
const proximo=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" ≠ "+b);
function eixoBau(c){
  const b=F.corpos(c)[1], a=b.ang, offset=eixo-(pino+1.69);
  return {x:b.x-offset*Math.cos(a),z:b.z-offset*Math.sin(a),a};
}
function andar(c,v,n,controle={}){
  for(let i=0;i<n;i++){
    const inicio=eixoBau(c);
    c.v=v;
    F.atualizarCarro(c,controle,1/60,{toneladas:30});
    const fim=eixoBau(c);
    assert(Math.abs(c.dobra)<=limite);
    if(Math.abs(c.dobra)<limite-.001){
      // A roda da carreta rola sem escorregar lateralmente.
      proximo((fim.x-inicio.x)*Math.sin(fim.a),(fim.z-inicio.z)*Math.cos(fim.a));
    }
  }
}
const c=criar();
assert.equal(c.dobra,0);
andar(c,4,55,{direita:true});
assert(c.dobra<-.5 && c.ang+c.dobra>0);
assert(c.giroBau<c.giroRodas);
andar(c,5,600);
assert(Math.abs(c.dobra)<.02);
const re=criar(.35);
andar(re,-2,120);
assert(re.dobra>.45);
andar(re,-2,600);
assert.equal(re.v,0);
andar(re,3,120);
assert(re.dobra<1);
const volta=criar(0,Math.PI-.02);
andar(volta,3,25,{direita:true});
assert(volta.ang<0 && Math.abs(volta.dobra)<.4);
const vaga={x:0,z:0,ang:0,comp:22,larg:5.6};
assert(F.naVaga(criar(),vaga).ok && !F.naVaga(criar(.7),vaga).ok);
const curvo=criar(1), b=F.corpos(curvo)[1];
const obstaculo=(x,z)=>F.criarColisor([{x,z,ang:0,comp:.4,larg:.4}],[]);
F.colisoes(curvo,obstaculo(-6,0),[],1,{});
proximo(curvo.x,0);proximo(curvo.z,0);
curvo.v=-2;
F.colisoes(curvo,obstaculo(b.x-6.65*Math.cos(b.ang),b.z-6.65*Math.sin(b.ang)),[],2,{});
assert(Math.hypot(curvo.x,curvo.z)>.05 && curvo.dano>0);
console.log("OK curva, retorno, ré, batente, doca e colisões do semirreboque");
