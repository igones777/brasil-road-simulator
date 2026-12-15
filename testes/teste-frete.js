const assert=require("node:assert/strict");
for(const arq of ["fisica","mapa","economia","vida"]) require("../js/"+arq+".js");
const m=Mapa.criar(), c=m.porId.an, j={dinheiro:1000000,stats:{tempo:0,ganhos:0},garagem:{},minutos:420},v=Vida.iniciar(j);
for(const modelo of ["carga34","toco","truck","gigante"]){
  const capacidade=Fisica.CARROS[modelo].capacidade;
  for(const cidade of m.cidades){
    const ofertas=proprio=>Economia.gerarOfertas(m,m.cidades.length,null,{cidade:cidade.id,veiculo:"carga",capacidade,proprio});
    const lista=ofertas(false);
    assert.equal(lista.length,m.cidades.length-1);
    if(cidade===c) assert.equal(lista[0].destino.cidade.id,"co");
    assert(ofertas(true)[0].pagamento>lista[0].pagamento);
    for(const o of lista){
      assert(o.toneladas<=capacidade && o.origem.cidade===cidade);
      const d=o.destino.lote.doca;
      assert(Fisica.naVaga(Fisica.criarCarro({...d,modelo}),d).ok);
    }
  }
  function acelerar(toneladas){
    const a=Fisica.criarCarro({modelo,x:0,z:0,ang:0,automatico:true,freioMao:false});
    Fisica.ignicao(a); Fisica.subirMarcha(a);
    for(let i=0;i<600;i++)Fisica.atualizarCarro(a,{acelerar:1},1/60,{toneladas});
    return a.v*3.6;
  }
  const livre=acelerar(0),cheio=acelerar(capacidade);
  console.log(modelo,livre,cheio);
  assert(livre>cheio && cheio>5);
}
Vida.comprar(j,"truck",true,"hatch");
v.empresas.an={tipo:"fretes",caixa:0};
assert.throws(()=>Vida.motorista(j,"an","truck","truck"));
Vida.motorista(j,"an","truck","hatch");
assert(Vida.emServico(j,"truck"));
assert.throws(()=>Vida.vender(j,"truck","hatch"));
Vida.concluir(j,c,200);
assert.equal(v.empresas.an.caixa,870);
Vida.motorista(j,"an",null,"hatch");
Vida.vender(j,"truck","hatch");
