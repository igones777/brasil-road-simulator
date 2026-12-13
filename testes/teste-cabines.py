"""Execute da raiz do jogo com Python, Playwright e Chromium."""
from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"),
                                args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page()
    for path in ["libs/three.min.js", "js/fisica.js", "js/modelos.js", "js/cockpit.js"]:
        page.add_script_tag(path=path)
    print(page.evaluate("""()=>{
      const contagem={radio:0,multimidia:0,moto:0};
      for(const [id,ficha] of Object.entries(Fisica.CARROS)){
        const v=Modelos.criarVeiculo(ficha.modelo,"#ac5041",{jogador:true,proprios:true});
        const c=Fisica.criarCarro({modelo:id});
        const painel=v.moto?Cockpit.criarMoto(v,"baixo"):Cockpit.criar(v,"medio");
        const classe=v.moto?"moto":painel.multimidia?"multimidia":"radio";
        contagem[classe]++;
        if(ficha.capacidade){
          const motorista=painel.grupo.getObjectByName("motoristaCarga");
          for(const [embarcado,interna,esperado] of [[true,false,true],[true,true,false],[false,false,false]]){
            painel.definirMotorista(embarcado,interna);
            if(motorista.visible!==esperado)throw Error(id+" motorista na câmera errada");
          }
          if(id==="gigante"){
            if(v.rodas.length!==12 || painel.camRe.parent!==v.carreta)throw Error("Carreta incompleta");
            c.x=c.z=c.ang=0;
            c.dobra=.92;
            v.engate.rotation.y=-c.dobra;
            const pos=i=>v.rodas[i].getWorldPosition(new THREE.Vector3());
            const centro=pos(8).lerp(pos(9),.5);
            const b=Fisica.corpos(c)[1];
            const local=Fisica.paraLocal(centro.x,centro.z,b);
            if(Math.abs(local.lz)>1e-6 || Math.abs(local.lx+4.11)>1e-6)throw Error("Eixo fora do baú");
            if(Math.abs(pos(0).x-7.1)>1e-6)throw Error("Cavalo girou com a carreta");
          }
        }
        for(const marcha of ["1","R","N"]){
          c.marcha=marcha;
          painel.atualizar(c,{hora:"14:00",dt:.016,limite:60,pisca:true});
          painel.mostrarTela(marcha==="R");
          const textura=marcha==="R" && painel.multimidia ? painel.rtRe.texture : painel.texGps;
          if(painel.tela.material.map!==textura)throw Error(id+" entrada de vídeo incorreta");
        }
        if(classe==="radio" && painel.rtRe)throw Error(id+" câmera desnecessária");
        v.grupo.updateMatrixWorld(true);
        painel.grupo.traverse(o=>{
          if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(id+" transformação inválida");
        });
        if(!v.moto){
          if(v.perfil.xPB-painel.olho.x<1)throw Error(id+" câmera perto demais");
          const rua=Modelos.criarVeiculo(ficha.modelo,"#ffffff",{});
          if(!ficha.capacidade && rua.grupo.children[0].geometry===v.grupo.children[0].geometry)throw Error(id+" carroceria compartilhada");
        }
        painel.descartar();
      }
      if(!contagem.radio||!contagem.multimidia||!contagem.moto)throw Error("Falta um tipo de painel");
      return contagem;
    }"""))
    browser.close()
