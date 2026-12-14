// Portas no mundo e ambientes montados só durante a visita.
(function(global){
  const T=Modelos.T;
  function enderecos(m){
    const portas=m.empresas.filter(e=>["prefeitura","mercado","loja","banco","lanche","farmacia","padaria","pecas","academia"].includes(e.cat))
      .map(e=>({loja:e.marca || (e.vitrine?e.id:null),nome:e.nome,app:({banco:"banco",pecas:"tuning"})[e.cat],cidade:e.cidade,x:e.x-e.rx*(e.larg/2+1),z:e.z-e.rz*(e.larg/2+1),cor:e.fundo}));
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
      a.nome=empresa?Vida.negocios[tipo][0]:tipo==="proprio"?(a.chave.endsWith("-Casa")?"Minha casa":"Meu terreno"):"Casa em "+a.cidade.nome;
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
    if(a.casa){
      caixa(sala,0,.012,0,4.6,.02,3,0x984933);
      movel(-3,.4,0,1.35,.8,3.3,0x306570);
      movel(-3.6,.94,0,.35,.8,3.3,0x234957);
      for(const z of [-1,0,1]) caixa(sala,-3.2,1,z,.36,.56,.75,z?0xffbf55:0xfbf3db);
      movel(-.6,.28,0,1.25,.56,2.1,0x633f28);
      movel(3.8,.4,0,1,.8,3.2,0x643e29);
      movel(3.8,1.5,0,.15,1.4,2.6,0x142237);
      movel(0,.45,-4,5,.9,1,0xf7e6ca);
      for(let i=-2;i<=2;i++)caixa(sala,i,.91,-4,.95,.06,1,0x64472d);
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
    cam.position.set(0,1.62,3.7);cam.rotation.x=-.13;cam.rotation.order="YXZ";
    function quadro(dt,seg,teclas){
      const giro=+!!teclas.ArrowLeft- +!!teclas.ArrowRight;
      cam.rotation.y+=giro*dt*2;
      const frente=+seg("peFrente")-seg("peTras"),lado=+seg("peDir")-seg("peEsq");
      const cos=Math.cos(cam.rotation.y),sin=Math.sin(cam.rotation.y),p=cam.position;
      const passo=dt*3/Math.max(1,Math.hypot(frente,lado));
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
    return {a,quadro,sair:()=>liberar(sala)};
  }
  global.Interiores={enderecos,perto,atualizar,entrar};
})(globalThis);
