// Portas no mundo e ambientes montados só durante a visita.
(function(global){
  const T=Modelos.T;
  function enderecos(m){
    const portas=m.empresas.filter(e=>["prefeitura","mercado","loja","banco","lanche","farmacia","padaria","pecas","academia","shopping","escola","universidade"].includes(e.cat))
      .map(e=>({loja:e.cat==="prefeitura"?"prefeitura":e.marca || (e.vitrine?e.id:null),nome:e.nome,prefeito:e.prefeito||e.cidade?.prefeito,app:({banco:"banco",pecas:"tuning",shopping:"shopping",mercadoSP:"shopping"})[e.cat],cidade:e.cidade,x:e.x-e.rx*(e.larg/2+1),z:e.z-e.rz*(e.larg/2+1),cor:e.fundo}));
    for(const cidade of m.cidades){
      const lotes=m.casas.filter(b=>b.cidade===cidade.id).sort((a,b)=>Math.hypot(a.x-cidade.x,a.z-cidade.z)-Math.hypot(b.x-cidade.x,b.z-cidade.z));
      for(const [i,b] of lotes.entries()){
        if(i===1)b.terreno=true;
        const x=b.x-5.6*Math.sin(b.ang),z=b.z+5.6*Math.cos(b.ang);
        portas.push({x,z,b,cidade,piso:m.altura(b.x,b.z),casa:true,chave:i<2?cidade.id+(i?"-Terreno":"-Casa"):null,nome:"Casa em "+cidade.nome});
      }
    }
    return portas;
  }
  function perto(portas,p){
    let melhor=null,d=3.5;
    for(const a of portas){
      if(Math.abs(a.x-p.x)>d || Math.abs(a.z-p.z)>d)continue;
      const r=Math.hypot(a.x-p.x,a.z-p.z);
      if(r<d){d=r;melhor=a;}
    }
    return melhor;
  }
  function liberar(obj){
    obj.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
    obj.removeFromParent();
  }
  function caixa(grupo,x,y,z,w,h,l,cor){
    const o=new T.Mesh(new T.BoxGeometry(w,h,l),new T.MeshLambertMaterial({color:cor}));
    o.position.set(x,y,z);grupo.add(o);return o;
  }
  function placa(grupo,nome,cor,y,z,w,h){
    const mapa=Modelos.texTexto(nome,"#ffffff",cor,1024,160,Math.min(94,1500/nome.length));
    const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:mapa,toneMapped:false}));
    o.position.set(0,y,z);grupo.add(o);
  }
  function atualizar(portas,j,scene){
    for(const a of portas){
      if(!a.chave)continue;
      const empresa=a.chave.endsWith("-Terreno") && j.vida.empresas[a.cidade.id];
      const tipo=empresa?empresa.tipo:j.vida.imoveis[a.chave]?"proprio":"livre";
      if(a.tipo===tipo && a.scene===scene)continue;
      if(a.grupo){liberar(a.grupo);a.grupo=null;}
      a.scene=scene;a.tipo=tipo;a.empresa=!!empresa;a.casa=!empresa;
      a.nome=empresa?Vida.negocios[tipo][0]:tipo==="proprio"?(a.chave.endsWith("-Casa")?"Minha casa":"Meu terreno"):a.chave==="an-Casa"?"Casa base · Artur Nogueira":"Casa em "+a.cidade.nome;
      if(tipo==="livre" && !a.b.terreno) continue;
      const g=a.grupo=new T.Group();scene.add(g);
      g.position.set(a.b.x,a.piso,a.b.z);g.rotation.y=-a.b.ang;
      a.cor=empresa?Vida.negocios[tipo][3]:"#136354";
      if(empresa){
        caixa(g,0,2.28,0,10,4.56,9.5,a.cor);
        caixa(g,0,2.35,4.78,10,4.7,.28,a.cor);
        for(const lado of [-1,1]) caixa(g,lado*2.9,1.6,4.98,3.35,2.3,.12,0x9bccd8);
        caixa(g,0,1.4,5,1.85,2.8,.16,0x243743);
        caixa(g,0,3.05,5.45,10,.16,1.45,0xffdf98);
      }
      if(a.b.terreno && !empresa){
        a.nome=tipo==="livre"?"Terreno à venda":"Meu terreno";
        for(const k of [-1,1]){
          caixa(g,0,.64,k*4.5,10,1.28,.15,0xbdb49d);
          caixa(g,5*k,.64,0,.15,1.28,9,0xbdb49d);
        }
        caixa(g,0,1.5,4.6,.15,2.9,.15,0x524831);
      }
      placa(g,a.nome,a.cor,empresa?3.9:3.25,5.03,empresa?8:4,empresa?1.24:.65);
    }
  }
  function entrar(a,renderer){
    const sala=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.05,30);
    sala.background=new T.Color(0xffefd6);
    sala.add(new T.HemisphereLight(0xfff4e4,0xb8bccb,1.9));
    const luz=new T.PointLight(0xffe3ae,15,11);luz.position.set(0,3,0);sala.add(luz);
    const obst=[];
    function movel(x,y,z,w,h,l,cor){
      caixa(sala,x,y,z,w,h,l,cor);obst.push({x,z,w:w/2+.28,l:l/2+.28});
    }
    const cor=a.cor||"#146c70";
    caixa(sala,0,3.6,0,10,.15,10,0xf0e7d3);
    for(let i=0;i<20;i++)caixa(sala,0,-.06,i*.5-4.75,10,.12,.495,i%2?0xb48760:0xc19772);
    for(const k of [-1,1]){
      caixa(sala,k*5,1.8,0,.2,3.6,10,0xe5dfd0);
      caixa(sala,0,1.8,k*5,10,3.6,.2,k<0?cor:0xf2e8d1);
      caixa(sala,k*2,3.48,0,1.2,.08,.42,0xffffff);
    }
    placa(sala,a.nome,cor,2.64,-4.86,6,.95);
    caixa(sala,0,1.25,4.85,1.8,2.5,.1,0x533523);
    let atendente;
    const portas=[],p=cam.position;
    let sentado=false,deitado=false;
    function porta(x,z,horizontal,aberta){
      const folha=caixa(sala,x,1.16,z,horizontal?1.2: .1,2.32,horizontal ? .1:1.2,0x875938);
      const bloco={x,z,w:horizontal ? .88: .33,l:horizontal ? .33: .88};
      const d={x,z,folha,bloco,horizontal,aberta,t:aberta?1:0};
      portas.push(d);
      if(!aberta)obst.push(bloco);
    }
    function alvo(){
      if(sentado||deitado)return "Levantar";
      const perto=(x,z,r)=>Math.hypot(p.x-x,p.z-z)<r;
      if(a.loja==="prefeitura"&&perto(0,.35,1.85))return "Urna eletrônica";
      if(!a.casa)return "";
      if(perto(0,4.85,1.55))return "Sair de casa";
      const d=portas.find(d=>perto(d.x,d.z,1.25));
      if(d)return d.aberta?"Fechar porta":"Abrir porta";
      if(perto(-3.45,-2.9,2.05))return "Dormir";
      if(perto(-3.78,2,1.95))return "Sentar no sofá";
      return "";
    }
    const antes=new T.Vector3();let rumoAntes=0;
    function agir(){
      const acao=alvo();
      if(acao==="Levantar"){p.copy(antes);cam.rotation.y=rumoAntes;sentado=deitado=false;cam.rotation.x=-.13;}
      else if(acao==="Sentar no sofá"){
        rumoAntes=cam.rotation.y;antes.copy(p);p.set(-3.9,1.12,2);cam.rotation.y=-Math.PI/2;sentado=true;
      }else if(acao.endsWith("porta")){
        const d=portas.find(d=>Math.hypot(d.x-p.x,d.z-p.z)<1.25);
        if(d.aberta){
          if(Math.abs(p.x-d.x)<d.bloco.w&&Math.abs(p.z-d.z)<d.bloco.l)return "Afaste-se para fechar";
          obst.push(d.bloco);
        }else obst.splice(obst.indexOf(d.bloco),1);
        d.aberta=!d.aberta;
      }
      return acao;
    }
    function acordar(){
      rumoAntes=cam.rotation.y;antes.copy(p);p.set(-3.5,1.06,-3.48);cam.rotation.set(-.22,Math.PI,0,"YXZ");deitado=true;
    }
    if(a.casa){
      const parede=(x,z,w,d)=>movel(x,1.7,z,w,3.4,d,0xf1e2c8);
      // Sala e cozinha na frente, quarto e banheiro nos fundos.
      parede(-4,0,2,.14);parede(.1,0,3.8,.14);parede(4.1,0,1.8,.14);
      porta(-2.4,0,true,false);porta(2.6,0,true,false);parede(.4,-2.5,.14,5);
      parede(.4,.65,.14,1.3);parede(.4,3.75,.14,2.5);porta(.4,1.9,false,true);
      caixa(sala,-2,.02,2.1,3.8,.03,2.8,0xa55640);
      movel(-3.95,.38,2,1.25,.72,2.7,0x236064);
      movel(-4.45,.92,2,.28,1.15,2.8,0x17494c);
      for(const z of [1.2,2,2.8])caixa(sala,-4.15,.9,z,.36,.6,.72,z===2?0xffbd4a:0xe5dfc8);
      movel(-.87,.31,2,.66,.62,2.2,0x71452a);
      caixa(sala,-.88,1.39,2,.14,1.26,2.18,0x12141b);
      caixa(sala,-.97,1.39,2,.04,1.1,2,0x356077);
      // Cozinha
      movel(4.12,1.07,.83,1.23,2.14,1.25,0xd7dddc);
      caixa(sala,3.49,1.53,.83,.05,.05,1.22,0x495a61);
      caixa(sala,3.46,1.05,.38,.07,.58,.06,0x35404a);
      movel(4.24,.47,3.25,1.04,.94,2.9,0x426461);
      caixa(sala,4.24,.98,3.25,1.18,.1,3,0xe0d6bc);
      movel(2,.79,3.4,1.54,.12,1,0xb67b43);
      caixa(sala,2,.38,3.4,.24,.76,.24,0x734627);
      for(const k of [-1,1]){
        movel(2,.27,3.4+k*.85,.62,.54,.56,0x6c452f);
        caixa(sala,2,.75,3.4+k*1.12,.62,.64,.08,0x6c452f);
      }
      // Quarto
      movel(-3.45,.35,-2.9,2.1,.7,2.9,0xe7e0d0);
      caixa(sala,-3.45,.73,-2.51,2.13,.16,2.1,0x317887);
      for(const x of [-4,-2.95])caixa(sala,x,.83,-3.91,.89,.22,.63,0xfff7eb);
      movel(-.27,1.32,-3,1,2.64,2.65,0x845135);
      // Banheiro
      caixa(sala,2.65,.02,-2.5,4.3,.03,4.8,0x9fc0bc);
      movel(1.19,.45,-2,.9,.9,1.22,0xe9f4f1);
      caixa(sala,.55,1.6,-2,.08,1.04,1.18,0x8aadb4);
      movel(3.9,.28,-3.87,.75,.56,1,0xf2f2ee);
      caixa(sala,3.9,.8,-4.32,.75,.8,.3,0xffffff);
      movel(4.15,1.08,-1.4,1.3,2.16,.06,0x87adaf);
      caixa(sala,4.43,2.27,-.72,.5,.12,.45,0xc1c9c6);
      for(const x of [-2.5,2.5])for(const z of [-2.5,2.5]){
        const foco=new T.PointLight(0xffe7bd,5,5);foco.position.set(x,3.1,z);sala.add(foco);
        caixa(sala,x,3.43,z,.92,.12,.54,0xfff4d2);
      }
    }else{
      atendente=Modelos.criarPessoa(cor,{detalhe:true});
      atendente.grupo.position.set(0,0,-3.66);
      atendente.grupo.rotation.y=-Math.PI/2;
      sala.add(atendente.grupo);
      obst.push({x:0,z:-3.66,w:.56,l:.54});
      movel(0,.55,-2.8,5,1.1,1,cor);
      caixa(sala,0,1.12,-2.8,5.2,.08,1.1,0xffedcc);
      caixa(sala,1.3,1.43,-2.8,.78,.5,.12,0x203444);
      for(const k of [-1,1]){
        if(a.app==="shopping"){
          for(const z of [-1.4,1.2]){
            movel(k*3.25,.72,z,1.1,1.44,3.1,0xe5e8eb);
            for(let n=0;n<4;n++)caixa(sala,k*3.25,.42+n*.3,z+1.58,.92,.18,.12,[0x3c83ad,0xe0a13b,0x4d9b66,0xc45d68][n]);
          }
          continue;
        }
        if(a.loja==="bras"){
          movel(k*3.6,.1,0,1.1,.2,5,0x454b50);
          for(const z of [-2.4,2.4])caixa(sala,k*3.6,1,z,.06,2,.06,0xa8b2ba);
          caixa(sala,k*3.6,2,0,.06,.06,4.9,0xa8b2ba);
          for(let i=0;i<16;i++){
            const z=i*.29-2.2,tecido=[0xd23937,0xffe8cf,0x205784,0x329d97,0xf3b62a][i%5];
            caixa(sala,k*3.6,1.92,z,.03,.15,.03,0x343434);
            caixa(sala,k*3.6,1.31,z,.64,1.05,.15,tecido);
            caixa(sala,k*3.6,1.65,z,1,.38,.15,tecido);
          }
          continue;
        }
        if(a.loja==="prefeitura"){
          for(const z of [0,2]){
            caixa(sala,k*3.6,.32,z,2,.49,.65,0x185d51);
            caixa(sala,k*3.6,.78,z+.28,2,.62,.12,0x185d51);
          }
          continue;
        }
        if(a.loja==="cinemania"){
          for(const z of [0,1.45,2.9]){
            movel(k*2.9,.45,z,2.7,.58,.85,0x951829);
            caixa(sala,k*2.9,1,z+.34,2.7,.79,.22,0x70223c);
          }
          continue;
        }
        if(a.loja==="veiling"){
          movel(k*3.5,.42,0,1.5,.84,5,0x78482b);
          for(let j=0;j<16;j++){
            caixa(sala,k*3.5,1.16,j*.3-2.2,1,.7,.28,0x337036);
            caixa(sala,k*3.5,1.5+.17*Math.cos(j),j*.3-2.2,.8,.32,.3,[0xe95c80,0xffdd41,0xdee9ff][j%3]);
          }
          continue;
        }
        if(a.loja==="construtor" || a.loja?.startsWith("marson")){
          movel(k*3.7,.16,0,1.6,.32,5,0x123878);
          for(const z of [-1.65,0,1.65]){
            caixa(sala,k*3.7,.79,z,.16,1,.18,0x34343a);
            const tambor=new T.Mesh(new T.CylinderGeometry(.49,.36,.8,12),new T.MeshLambertMaterial({color:0xf9bd14}));
            tambor.position.set(k*3.7,1.43,z);tambor.rotation.z=-k*1.05;sala.add(tambor);
          }
          continue;
        }
        if(["farmalar","buena","paguemenos","crocase","variedade"].includes(a.loja)){
          movel(k*4,1.18,0,1,2.36,5,0xf4eddc);
          for(let i=0;i<5;i++){
            caixa(sala,k*3.46,.19+i*.44,0,.52,.05,5,0x294982);
            for(let n=0;n<16;n++)caixa(sala,k*3.39,.38+i*.44,n*.301-2.26,.21,.31,.25,
              [0xf3ba31,0xffffff,0x179997,0xe35759,0x719fd5][(n+i)%5]);
          }
          continue;
        }
        movel(k*4,.95,0,1,1.9,5,0x594534);
        for(let i=0;i<3;i++)for(let n=0;n<9;n++)
          caixa(sala,k*3.42,.4+i*.64,n*.52-2,.25,.42,.38,[0xe78b22,0x259184,0xf7d260,0xbb423d][(i+n)%4]);
      }
    }
    if(a.loja==="prefeitura"){
      if(a.prefeito){
        const gestor=Modelos.criarPessoa("#1d3654",{detalhe:true,aparencia:{camisa:"#1d3654",calca:"#252b35",tenis:"#202020",cabelo:"#29201b",corte:"curto"}});
        gestor.grupo.position.set(0,0,-3.75);gestor.grupo.rotation.y=0;sala.add(gestor.grupo);
        placa(sala,"PREFEITO "+a.prefeito.toUpperCase(),"#174f3b",2.35,-4.82,8,.7);
      }
      movel(0,.52,.35,1.55,1.04,.8,0x41505c);
      caixa(sala,0,1.23,.35,1.25,.45,.58,0xf6f5ee);
      caixa(sala,-.24,1.23,.65,.63,.31,.03,0x246373);
      for(let i=0;i<9;i++)caixa(sala,.21+i%3*.13,1.34-Math.floor(i/3)*.105,.66,.104,.08,.04,0x202328);
      placa(sala,"VOTAÇÃO",0x184f6a,2.25,.22,2,.43);
    }
    cam.position.set(0,1.62,3.7);cam.rotation.x=-.13;cam.rotation.order="YXZ";
    function quadro(dt,seg,teclas,minutos){
      for(const d of portas){
        d.t+=((d.aberta?1:0)-d.t)*Math.min(1,dt*14);
        if(d.horizontal)d.folha.position.x=d.x+1.25*d.t;
        else d.folha.position.z=d.z+1.25*d.t;
      }
      const dia=Math.max(0,Math.sin(((minutos%1440)/720-.5)*Math.PI));
      sala.children[0].intensity=1.05+dia*.85;luz.intensity=dia*4+9;
      const giro=+!!teclas.ArrowLeft- +!!teclas.ArrowRight;
      cam.rotation.y+=giro*dt*2;
      const frente=+seg("peFrente")-seg("peTras"),lado=+seg("peDir")-seg("peEsq");
      const cos=Math.cos(cam.rotation.y),sin=Math.sin(cam.rotation.y),p=cam.position;
      const passo=sentado||deitado?0:dt*3/Math.max(1,Math.hypot(frente,lado));
      const livre=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<4.44&&!obst.some(b=>Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.l);
      const x=p.x+passo*(lado*cos-frente*sin),z=p.z-passo*(frente*cos+lado*sin);
      if(livre(x,p.z))p.x=x;
      if(livre(p.x,z))p.z=z;
      if(atendente){
        const alvo=Math.atan2(p.x,p.z+3.66);
        atendente.grupo.rotation.y=-Math.PI/2+Math.max(-1,Math.min(1,alvo));
        atendente.cabeca.rotation.z=.04*Math.sin(performance.now()*.003);
      }
      cam.aspect=renderer.domElement.width/renderer.domElement.height;cam.updateProjectionMatrix();
      renderer.render(sala,cam);
    }
    return {a,quadro,alvo,agir,acordar,cam,sair:()=>liberar(sala)};
  }
  global.Interiores={enderecos,perto,atualizar,entrar};
})(globalThis);
