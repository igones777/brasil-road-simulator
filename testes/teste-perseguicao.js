const assert = require("node:assert/strict");
require("../js/perseguicao.js");
for (const v of [0,50]) {
  const busca = Perseguicao.criar(), alvo = {x:0,z:0,ang:0,v};
  assert.equal(busca.atualizar(.05,alvo,0),undefined);
  assert.equal(busca.atualizar(.05,alvo,.6),"inicio");
  let resultado;
  for (let i=0;i<800 && !resultado;i++) {
    alvo.x += v*.05;
    resultado = busca.atualizar(.05,alvo,0);
  }
  assert.equal(resultado,v?"fuga":"multa");
  assert.equal(busca.viatura,null);
}
// Quatro segundos longe, parar ou usar o guincho não encerram a busca.
{
  const busca = Perseguicao.criar(), alvo = {x:0,z:0,ang:0,v:50};
  busca.atualizar(.05,alvo,.7);
  assert.equal(busca.viaturas.length,3);
  while (busca.fuga<230 && alvo.x<1500) {
    alvo.x+=2.5;
    assert.equal(busca.atualizar(.05,alvo,0),undefined);
  }
  assert.ok(busca.fuga>=230);
  alvo.v=0;
  for(let i=0;i<100;i++) assert.equal(busca.atualizar(.05,alvo,0),undefined);
  while(busca.fuga>0) assert.equal(busca.atualizar(.05,alvo,0),undefined);
  alvo.z+=400;
  assert.equal(busca.atualizar(.05,alvo,0),undefined);
  assert.equal(busca.viaturas.length,3);
  assert.equal(busca.fuga,0);
}
// Um retorno fechado só admite interceptação se a ligação estiver livre.
for(const livre of [false,true]){
  const busca=Perseguicao.criar(()=>livre),alvo={x:0,z:0,ang:0,v:22};
  busca.alertar();
  assert.equal(busca.atualizar(.05,alvo,0),"inicio");
  assert.equal(busca.motivo,"Excesso de velocidade");
  let interceptou=false;
  for(let i=0;i<160;i++){
    const antes=busca.viaturas.map(v=>[v.x,v.z]);
    const a=i*.10;
    alvo.x=11*Math.sin(a);alvo.z=11*(1-Math.cos(a));alvo.ang=a;
    busca.atualizar(.05,alvo,0);
    busca.viaturas.forEach((v,k)=>{
      if(v.corte)interceptou=true;
      assert(Math.hypot(v.x-antes[k][0],v.z-antes[k][1])<2.1,"viatura se deslocou em salto");
    });
  }
  assert.equal(interceptou,livre);
}
