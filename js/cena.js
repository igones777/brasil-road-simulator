// =====================================================================
//  CENA 3D — desenha o mapa (estradas, rotatórias, cidades, campos,
//  placas, semáforos, postos), o carro do jogador com o cockpit, o
//  trânsito, os jogadores online, o dia/noite e as câmeras.
//  Ela só DESENHA: a lógica fica em fisica.js, trafego.js, gps.js e jogo.js.
//  Coordenadas: 3D (x, altura, z) = (x, y, z) da física; rotation.y = -ang.
// =====================================================================
(function (global) {
  "use strict";
  const MD = Modelos, T = MD.T, PI = Math.PI;
  const { fundir, caixaGeo, uvMundo, mat, tex, texturaCanvas, texTexto, texFachada } = MD;

  // ---------- texto em placas ----------
  function texPlaca(largura, altura, desenhar) {
    return texturaCanvas(largura, altura, (g, w, h) => { g.textBaseline = "middle"; desenhar(g, w, h); });
  }
  function placaDirecao(p) {
    const n = p.linhas.length;
    return texPlaca(512, 128 + n * 70, (g, w, h) => {
      g.fillStyle = "#0b6b3a"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#fff"; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = "#fff"; g.font = "bold 40px Arial"; g.textAlign = "left";
      if (p.sigla) { g.fillStyle = "#fff"; g.fillRect(24, 24, 150, 56); g.fillStyle = "#111"; g.font = "bold 36px Arial"; g.textAlign = "center"; g.fillText(p.sigla, 99, 54); }
      g.fillStyle = "#e8f5e9"; g.textAlign = "left"; g.font = "bold 28px Arial"; g.fillText(p.sigla ? "" : p.rodovia.slice(0, 26), 30, 54);
      p.linhas.forEach((l, i) => {
        const y = 120 + i * 70;
        g.fillStyle = "#fff"; g.textAlign = "left"; g.font = "bold 46px Arial"; g.fillText(l.nome.toUpperCase(), 30, y);
        g.textAlign = "right"; g.fillText(String(l.km).replace(".", ",") + " km", w - 30, y);
      });
    });
  }
  const texVelocidade = {};
  function placaVelocidade(v) {
    if (texVelocidade[v]) return texVelocidade[v];
    texVelocidade[v] = texPlaca(128, 128, (g) => {
      g.fillStyle = "#c8102e"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.fill();
      g.fillStyle = "#111"; g.font = "bold " + (v >= 100 ? 46 : 54) + "px Arial"; g.textAlign = "center"; g.fillText(v, 64, 68);
    });
    return texVelocidade[v];
  }

  // Fachadas da Avenida de Acesso. O eixo +Z local aponta para a calçada.
  function criarVitrine(l){
    const farmacia=l.id==="farmalar", w=l.comp,h=l.alt;
    const g=new T.Group(), partes=new Map();
    g.name=l.nome; g.position.set(l.x,0,l.z);g.rotation.y=-l.ang;
    const tinta=farmacia?0xe6dbc8:0xb52825, inox=0xc6ced3, luz=0xfff7d9;
    function p(c,x,y,z,a,b,d,r=0){
      if(!partes.has(c))partes.set(c,[]);
      partes.get(c).push(caixaGeo(a,b,d,x,y,z,r));
    }
    function painel(x,y,z,a,b,desenhar){
      const map=a<2?texturaCanvas(384,Math.round(384*b/a),(ctx,w,h)=>{ctx.scale(.25,.25);desenhar(ctx,w*4,h*4)}):texturaCanvas(1536,Math.round(1536*b/a),desenhar);
      const o=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map,toneMapped:false}));
      o.position.set(x,y,z);g.add(o);
    }
    if(l.marca){
      const giro=l.marca==="giro",ws=l.marca==="ws"||giro,itau=l.marca==="itau",nu=l.marca==="nubank",cor=parseInt(l.fundo.slice(1),16);
      p(0xaaa7a2,0,.04,3.15,12,.07,15.3);
      for(const x of [-5.7,-2,2,5.7])p(0xffcb18,x,.084,7.6,.08,.015,5.7);
      p(ws?0x252835:cor,0,h-.15,0,12.2,.3,9.3);
      if(ws){
        p(0x30323c,0,5.3,0,12,1.8,9);
        p(giro?0x153345:0xb9b1a4,0,2.25,-4.28,12,4.5,.44);
        for(const k of [-1,1]){
          p(0xe4dfcf,k*5.8,2.3,0,.4,4.6,9);
          p(0x303239,k*5.57,.9,0,.09,1.8,9);
          for(const z of [-2,1,3.5])p(luz,k*2.85,4.35,z,2.4,.08,.21);
          for(const dx of [-.9,.9])p(giro?0x24e6b5:0xd1212f,k*2.85+dx,.13,0,.32,.1,5.6);
        }
        for(const x of [-5.72,0,5.72]){
          p(0x212431,x,2.2,4.22,.56,4.4,.61);
          for(let i=0;i<7;i++)for(let j=0;j<2;j++)p((i+j)%2?0xffffff:0x141620,x-.14+.28*j,.24+i*.28,4.54,.28,.28,.03);
        }
        for(let i=0;i<4;i++){
          p(inox,-5.18,.26+i*.52,0,.75,.07,5.8);
          for(let j=0;j<16;j++)p([0xf1bf24,0xffffff,0xb31332,0x267670][(i+j)%4],-5.1,.49+i*.52,j*.34-2.6,.38,.37,.28);
        }
      }else{
        p(0x374457,0,h/2,-1,12,h,7);
        p(cor,0,(h+3.7)/2,3.7,12,h-3.7,2.7);
        for(const k of [-1,1]){
          p(cor,k*5.78,1.85,3.6,.44,3.7,2.5);
          p(luz,k*2.8,3.62,3.5,4.4,.08,.22);
          for(const u of [1.25,3.45,5.49])p(inox,k*u,1.86,4.55,.075,3.65,.09);
          p(inox,k*.13,1.5,4.56,.055,.72,.06);
          for(const u of [2.42,4.38]){
            if(l.cat==="prefeitura"){
              p(0xf7efd9,k*u,1.87,4.92,.44,3.74,.48);
              p(0xbca985,k*u,.22,4.92,.66,.44,.66);
              continue;
            }
            if(l.marca==="veiling"){
              p(0x88502e,k*u,.42,3.69,1.8,.58,.82);
              for(let i=0;i<9;i++){
                const x=k*u+(i-4)*.19,y=1.34+.36*Math.sin(i*4);
                p(0x377533,x,.9,3.75,.18,.94,.45);
                p([0xf83d79,0xffbb27,0xd573fb][i%3],x,y,3.83,.24,.23,.35);
              }
              continue;
            }
            if(l.marca==="cinemania"){
              painel(k*u,1.89,3.96,1.55,2.58,(c,w,h)=>{
                c.fillStyle=k<0?"#102436":"#6f2035";c.fillRect(0,0,w,h);
                c.fillStyle=u<3?"#f7b447":"#4bc1cd";c.beginPath();c.arc(w/2,635,410,0,Math.PI*2);c.fill();
                c.fillStyle="#fff";c.font="bold 155px Arial";c.textAlign="center";c.fillText((k<0?["NA ESTRADA","HORIZONTE"]:["ÚLTIMA VOLTA","SOL DO SUL"])[u<3?0:1],w/2,1560);
              });
              continue;
            }
            if(["crocase","variedade"].includes(l.marca)||l.cat==="mercado"){
              for(let i=0;i<4;i++){
                p(inox,k*u,.4+i*.54,3.6,1.91,.07,.6);
                for(let j=0;j<6;j++)p([0xfbde58,0xd94129,0x41a861,0xfff8de][(i+j)%4],k*u-.75+j*.3,.65+i*.54,3.7,.26,.4,.26);
              }
              continue;
            }
            if(l.marca==="construtor" || l.marca.startsWith("marson")){
              p(0x17396a,k*u,.28,3.65,1.68,.5,.8);
              p(0xffca22,k*u,1.13,3.63,1.05,.83,.78,k*.32);
              p(0x262833,k*u,.66,3.6,.18,.56,.18);
              continue;
            }
            const banco=itau||nu;
            p(banco?inox:0xe5dfcf,k*u,banco?1.1:.45,3.36,1.45,banco?2.2:.8,.85);
            p(banco?cor:0x161823,k*u,1.57,3.84,1.32,1.14,.16);
            p(banco?0x1c3046:0x299ccd,k*u,1.59,3.94,banco?.82:1.21,banco?.52:1,.06);
            if(banco)p(inox,k*u,1.1,4,.84,.06,.4);
          }
        }
        const v=new T.Mesh(new T.PlaneGeometry(11,3.5),new T.MeshBasicMaterial({color:0xa0d3fa,transparent:true,opacity:.19,depthWrite:false}));
        v.position.set(0,1.87,4.51);g.add(v);
      }
      if(l.cat==="mercado"){
        p(l.marca==="buena"?0x493c36:inox,0,3.69,5.31,12.3,.26,1.8);
        for(const k of [-1,1])p(inox,k*5.76,1.84,5.89,.13,3.65,.13);
      }
      if(l.cat==="prefeitura"){
        for(const y of [3.74,h])p(0xf7efd9,0,y,4.78,12.3,.18,1.35);
        p(inox,0,h+1.25,4,.065,2.5,.065);
        p(0x19804d,.85,h+1.9,4,1.7,1,.04);
        p(0xffcf19,.85,h+1.9,4.03,.64,.64,.04,PI/4);
        p(0x163b85,.85,h+1.9,4.06,.36,.36,.04);
      }
      if(l.marca==="marson_an")for(let j=-5;j<=5;j++){
        p(inox,j,h+.42,4.41,.04,.86,.04);
        p(j%2?0xffcf19:0xc92427,j+.24,h+.61,4.41,.48,.42,.038,.09);
      }
      if(l.marca==="variedade")for(let i=0;i<=22;i++){
        const a=i*Math.PI/22;
        p(i%2?0xffcc15:0xe91e21,2.5*Math.cos(a),.4+3.24*Math.sin(a),4.89,.46,.48,.46,a);
      }
      if(l.marca==="crocase")p(0x18f537,0,.26,4.6,11.2,.19,.12);
      if(l.marca==="veiling")p(0x694023,0,3.72,5.05,12,.28,1.2);
      painel(0,ws?5.16:(h+3.76)/2,ws?4.56:5.07,12,ws?1.45:h-3.76,(c,W,H)=>{
        c.fillStyle=l.fundo;c.fillRect(0,0,W,H);
        function txt(t,x,y,s){c.font="italic 900 "+s+"px Arial";c.textAlign="center";c.fillStyle="white";c.fillText(t,x,y);}
        if(giro){
          c.fillStyle="#43f2be";c.fillRect(0,H-12,W,12);
          txt("GIRO BAIXO",453,128,140);
          c.fillStyle="#43f2be";c.font="italic 900 96px Arial";c.fillText("CUSTOMS",1190,118);
        }else if(ws){
          txt("WS",242,152,180);txt("Troca de Óleo",777,81,72);txt("e Lubrificantes",777,151,65);
          txt("Nacionais e",1310,81,43);txt("Importados",1310,137,43);
        }else if(l.cat==="prefeitura"){
          txt("PREFEITURA MUNICIPAL",768,155,92);
          txt(l.cidade.nome.toUpperCase(),768,297,113);
        }else if(l.marca.startsWith("marson")){
          const clara=l.marca==="marson_co";
          c.fillStyle=clara?"#c32026":"#542435";c.fillRect(0,35,W,H-70);
          c.fillStyle="#fff7da";c.fillRect(116,63,245,252);
          c.fillStyle="#c31c29";c.font="900 220px Arial";c.fillText("M",145,267);
          txt("MARSON",942,214,188);txt("Casa & Construção",942,304,68);
        }else if(l.marca==="cinemania"){
          c.fillStyle="#dd6726";for(let x=0;x<W;x+=23)c.fillRect(x,0,4,H);
          c.fillStyle="#262536";c.fillRect(268,39,1000,H-78);
          txt("★ CINE MANIA ★",768,247,104);
        }else if(l.marca==="veiling"){
          c.fillStyle="#57351f";c.font="bold 152px Arial";c.textAlign="center";c.fillText("Veiling Holambra",768,241);
        }else if(l.marca==="crocase"){
          txt("cro",537,209,218);c.fillStyle="#21ef32";c.fillText("case",934,209);
          txt("CASES E ACESSÓRIOS",768,313,68);
        }else if(l.marca==="variedade"){
          txt("SHOPPING",768,174,166);c.fillStyle="#ffdf60";c.font="bold 109px Arial";c.fillText("DA VARIEDADE",768,312);
        }else if(l.marca==="construtor"){
          c.fillStyle="#082e62";c.fillRect(0,55,W,H-110);
          txt("ALUGUEL DE EQUIPAMENTOS",403,220,45);
          txt("Casa do",1120,184,112);txt("Construtor",1120,279,96);
          c.strokeStyle="#ffcd31";c.lineWidth=19;c.strokeRect(747,124,113,113);
        }else if(l.marca==="paguemenos"){
          c.fillStyle="#262932";c.fillRect(0,40,W,H-40);
          c.fillStyle="#bbbbbc";c.fillRect(332,40,872,H-40);
          c.fillStyle="#f06518";c.beginPath();c.arc(497,215,128,0,Math.PI*2);c.fill();
          txt("Pm",497,253,102);
          c.textAlign="center";c.fillStyle="#20212d";c.font="bold 48px Arial";c.fillText("SUPERMERCADOS",907,148);
          c.font="900 84px Arial";c.fillText("paguemenos",907,235);
          c.fillStyle="#de5207";c.font="bold 62px Arial";c.fillText("leve mais",907,306);
        }else if(l.marca==="buena"){
          c.fillStyle="#34433b";c.fillRect(0,85,854,178);
          c.fillStyle="#ffe9ac";for(let i=0;i<9;i++)c.fillRect(i*94,273,85,90);
          c.fillStyle="#203222";c.font="italic bold 116px Georgia";c.fillText("Buena",974,145);c.fillText("Gente",1092,245);
          c.font="bold 54px Arial";c.fillText("SUPERMERCADO",933,332);
        }else if(itau){
          c.fillStyle="#a33e0b";for(let x=0;x<W;x+=13)for(let y=0;y<H;y+=13)c.fillRect(x,y,4,4);
          c.fillStyle="#bababa";c.beginPath();c.moveTo(0,0);c.lineTo(401,0);c.quadraticCurveTo(832,361,478,H);c.lineTo(0,H);c.fill();
          c.fillStyle="#301578";c.beginPath();c.roundRect(870,90,380,380,80);c.fill();txt("itaú",1060,342,175);
        }else if(nu){
          for(let i=0;i<12;i++)for(let j=0;j<5;j++){
            c.fillStyle=["#7828a5","#f1effa","#443e54","#a5a1b9","#b57adc"][(i*i+j*3+i*j)%5];
            c.fillRect(i*128,j*114,125,111);
          }
          c.fillStyle=l.fundo;c.fillRect(515,90,506,380);txt("nu",768,381,325);
        }else{
          c.shadowColor="#382538";c.shadowOffsetY=9;
          txt(l.nome,768,246,l.marca==="montreal"?256:180);
          if(l.marca==="magalu")["#ffe122","#ff7222","#fa0081","#921cd0","#19df99"].forEach((t,i)=>{c.fillStyle=t;c.fillRect(i*308,H-25,308,25);});
        }
      });
    }else{
    p(tinta,0,h/2,-1,w,h,7);
    p(0xb7aea2,0,.032,8.9,w,.054,8.8);
    p(0xe5dfca,0,.085,3.52,w,.12,2.2);
    p(farmacia?0xffefbb:0x222a39,0,2,2.54,w-.2,4,.06);
    const n=farmacia?4:5;
    for(let i=0;i<=n;i++)p(0xffca20,(i-n/2)*(w-.5)/n,.065,8,.076,.01,6);
    for(const k of [-1,1]){
      p(tinta,k*(w/2-.19),h/2,3.55,.38,h,2.25);
      p(inox,k*(w/2-1.9),1.96,4.5,.055,3.8,.09);
      p(inox,k*1.28,1.96,4.5,.08,3.8,.12);
      p(0xeeeeee,k*.15,1.42,4.58,.04,.63,.045);
    }
    p(inox,0,.17,4.5,w,.11,.12);
    p(inox,0,3.76,4.5,w,.12,.12);
    p(tinta,0,(h+3.8)/2,3.7,w,h-3.8,2.7);
    for(const x of [-4,0,4])p(luz,x,3.72,3.8,1.3,.055,.5);
    if(farmacia){
      p(tinta,0,6.79,.5,9.6,1,7.8);
      p(0xfff8e9,0,6.7,4.42,7.9,.63,.07);
      p(tinta,0,3.97,4.7,w,.33,2.5);
      p(tinta,-6.28,2.02,5.1,.4,4,1.7);
      for(const k of [-1,1]){
        for(let i=0;i<6;i++){
          p(0xf9f1d3,k*3.72,.42+i*.47,3.15,4.12,.085,.75);
          for(let j=0;j<15;j++)p([0x30929e,0xfdce38,0xd74e43,0xf7f5ee,0x86b578][(j*3+i)%5],
            k*3.72-1.85+j*.26,.66+i*.47,3.24,.21,.32,.28);
        }
      }
      p(0xffffff,0,.69,3.25,2.62,1.04,.73);
      p(0x2a5688,0,.8,3.63,2.62,.18,.04);
      p(0x2c3543,.57,1.48,3.12,.68,.46,.1);
      p(0xffffff,-2.26,1.51,4.55,7.9,.14,.02);
      painel(0,5.18,5.97,w,2.22,(c,W,H)=>{
        c.fillStyle="#e6dbcd";c.fillRect(0,0,W,H);
        c.strokeStyle="#d8cbb9";c.lineWidth=2;
        for(let y=0;y<H;y+=18)for(let x=-(y%36?35:0);x<W;x+=70)c.strokeRect(x,y,70,18);
        c.fillStyle="#253c80";c.beginPath();c.roundRect(191,30,163,158,19);c.fill();
        c.fillStyle="white";c.beginPath();c.moveTo(193,92);c.lineTo(272,47);c.lineTo(352,92);c.lineTo(352,177);c.lineTo(193,177);c.fill();
        c.fillStyle="#ec4a55";c.beginPath();c.moveTo(193,106);c.lineTo(272,61);c.lineTo(352,106);c.lineTo(352,181);c.lineTo(193,181);c.fill();
        c.fillStyle="white";c.fillRect(259,96,28,68);c.fillRect(239,116,68,28);
        c.shadowColor="#82776d";c.shadowBlur=6;c.shadowOffsetY=5;
        c.fillStyle="#223b87";c.font="bold 202px Arial";c.fillText("Farmalar",374,182);
        c.shadowBlur=c.shadowOffsetY=0;c.fillStyle="#fffdf4";c.fillRect(0,H-55,W,55);
        c.fillStyle="#30343f";c.font="bold 36px Arial";c.fillText("FARMÁCIA   •   ARTUR NOGUEIRA",192,H-14);c.fillText("UNIDADE  2",1280,H-14);
      });
    }else{
      p(0x821d21,0,h+.08,0,w+.24,.19,9.6);
      p(tinta,0,h+.33,0,5.2,.4,9);
      for(const k of [-1,1])p(tinta,k*2.57,2.7,4.57,.55,5.4,.51);
      const roupas=[0xefeee6,0xc31c2f,0x3abdb1,0x314270,0xf3a958];
      for(let i=0;i<7;i++){
        const x=(i-3)*2.1;
        if(!x)continue;
        p(inox,x,2.54,3.08,1.8,.05,.12);
        for(let j=0;j<8;j++)p(roupas[(i+j)%5],x-.78+j*.22,1.74,3.08,.17,1.49,.43);
      }
      for(const [x,cor] of [[-6.3,0xfff2d7],[-4.6,0xb41120],[-1.8,0xfefefe],[1.8,0x19a898],[5,0x304d8b]]){
        const cab=new T.Mesh(new T.SphereGeometry(.205,12,8),new T.MeshStandardMaterial({color:0xfff9f0}));
        cab.scale.y=1.32;cab.position.set(x,2.23,4);g.add(cab);
        p(cor,x,1.55,4,.66,.93,.38);p(inox,x,.2,4,.87,.1,.67);
        for(const k of [-1,1]){
          p(0x253146,x+k*.17,.69,4,.27,.98,.35);
          p(cor,x+k*.42,1.78,4,.23,.44,.31,k*.29);
          p(0xfff6ea,x+k*.47,1.38,4,.145,.59,.19,k*.06);
        }
      }
      painel(0,6.44,5.08,w-.4,2.08,(c,W,H)=>{
        c.fillStyle="#861925";c.fillRect(0,0,W,H);c.fillStyle="#c13530";c.fillRect(5,6,W-10,H-12);
        c.textAlign="center";c.fillStyle="#fff2cc";c.beginPath();c.arc(128,102,85,0,Math.PI*2);c.fill();
        c.fillStyle="#a31925";c.font="italic 900 83px Arial";c.fillText("AB",128,130);
        c.shadowColor="#531522";c.shadowOffsetY=5;c.fillStyle="#ffdf36";c.font="italic 900 88px Arial";c.fillText("ATACADÃO DO BRÁS",835,86);
        c.font="italic 900 56px Arial";c.fillText("DIRETO DO BRÁS - SP",835,148);
        c.shadowOffsetY=0;c.fillStyle="white";c.font="31px Arial";c.fillText("Atacado e Varejo  •  Loja da Fábrica",835,188);
      });
      painel(0,4.52,5.08,w-.6,1.32,(c,W,H)=>{
        for(let i=0;i<12;i++){
          c.fillStyle="#ece4d8";c.fillRect(128*i+2,0,124,H);
          c.fillStyle=["#a12735","#253b59","#138991","#edab35"][i%4];
          c.save();c.translate(128*i+64,9);c.beginPath();
          for(const [x,y] of [[-17,4],[-49,21],[-34,48],[-24,40],[-24,101],[24,101],[24,40],[34,48],[49,21],[17,4],[0,20]])c.lineTo(x,y);
          c.fill();c.restore();
        }
      });
    }
    const vidro=new T.Mesh(new T.PlaneGeometry(w-.65,3.5),new T.MeshBasicMaterial({color:0xa4d5f4,transparent:true,opacity:.15,depthWrite:false}));
    vidro.position.set(0,1.96,4.53);g.add(vidro);
    }
    for(const [color,geos] of partes){
      const m=new T.Mesh(fundir(geos),new T.MeshStandardMaterial({color}));
      m.castShadow=m.receiveShadow=true;g.add(m);
    }
    return g;
  }

  function criarDismarlub(l){
    const grupo=new T.Group(), lotes=new Map();
    grupo.name="Dismarlub";
    grupo.position.set(l.x,0,l.z); grupo.rotation.y=-l.ang;
    const azul=0x084992,ouro=0xffc316,branco=0xf5f6f0,aco=0x424853,vidro=0x152d42;
    function bloco(c,x,y,z,w,h,d,rot=0){
      if(!lotes.has(c))lotes.set(c,[]);
      lotes.get(c).push(caixaGeo(w,h,d,x,y,z,rot));
    }
    function letreiro(x,y,z,w,h,desenhar){
      const map=texturaCanvas(1024,Math.max(96,Math.round(1024*h/w)),desenhar);
      const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
      m.position.set(x,y,z);grupo.add(m);
    }
    // Loja à esquerda e box aberto à direita.
    bloco(branco,-3.35,2.8,-6.5,13.3,5.6,13);
    bloco(azul,-3.35,.74,.014,13.3,1.44,.04);
    bloco(ouro,-3.35,1.53,.02,13.3,.17,.05);
    bloco(0xacaeaa,0,.027,-4.1,20,.05,17.8);
    bloco(0x747a80,6.5,.06,-6.35,6.4,.028,12.7);
    bloco(branco,9.85,2.8,-6.5,.3,5.6,13);
    bloco(0x969791,6.5,2.8,-12.85,6.5,5.6,.3);
    bloco(aco,6.55,5.5,-6.45,6.9,.19,13.5);
    for(const x of [3.39,9.67]){
      bloco(azul,x,.75,-6.4,.16,1.48,12.8);
      bloco(ouro,x,1.55,-6.4,.17,.16,12.8);
      bloco(ouro,x,.068,1,.22,.025,7.55);
    }
    for(let i=0;i<7;i++){
      const z=-.3-1.85*i;
      bloco(aco,6.5,5.29,z,6.55,.23,.14);
      bloco(0xffffdf,6.5,5.15,z,2.9,.055,.18);
      bloco(ouro,6.5,.085,3.9-i*2.35,.15,.022,1.05);
    }
    for(const x of [4.85,8.15])bloco(ouro,x,.086,-6,.1,.02,11.6);
    for(const x of [-6.75,-.48]){
      bloco(aco,x,1.95,.075,4.75,3.85,.13);
      for(const k of [-1,1]){
        bloco(vidro,x+k*1.16,1.96,.155,2.24,3.66,.05);
        bloco(0x40627e,x+k*1.16,3.24,.19,2.23,1.04,.02);
        bloco(0xaab9bc,x+k*.15,1.67,.22,.04,.63,.05);
      }
    }
    for(const x of [-7.86,-6.5])bloco(0xb7c9ed,x,2.35,.21,.35,2.5,.04,-.3);
    // Expositor de lubrificantes e tambores no fundo do box.
    for(const x of [-1.7,.8])bloco(aco,x,.92,.52,.06,1.76,.45);
    for(let i=0;i<3;i++){
      bloco(aco,-.45,.21+i*.54,.52,2.6,.07,.46);
      for(let j=0;j<8;j++){
        const x=-1.48+j*.29,y=.45+i*.54;
        bloco([azul,ouro,0xd63327,branco][(i+j)%4],x,y,.52,.24,.37,.22);
        bloco(branco,x,y,.64,.17,.13,.02);
        bloco(aco,x+.05,y+.22,.52,.1,.08,.1);
      }
    }
    for(let i=0;i<4;i++){
      const x=4.3+i*1.02;
      const m=new T.Mesh(new T.CylinderGeometry(.43,.43,1.26,16),new T.MeshStandardMaterial({color:i%2?azul:ouro}));
      m.position.set(x,.7,-11.85);grupo.add(m);
      bloco(branco,x,.72,-11.43,.54,.24,.04);
    }
    for(const [x,w] of [[-7.9,3.2],[-2.5,2.8],[1.55,1.8]]){
      bloco(0xd5d6ce,x,.28,1.5,w,.45,.75);
      for(let j=0;j<w*4;j++)bloco(j%2?0x65a029:0x3e7b22,x-w/2+.13+j*.24,.63,1.5,.22,.42+.18*Math.sin(j),.5,j%2?.28:-.28);
    }
    bloco(aco,-9.8,2.55,3.6,.14,5,.14);
    bloco(ouro,-9.8,3.3,3.6,.83,3.32,.16);
    letreiro(-9.8,3.3,3.7,.8,3.3,(g,w,h)=>{
      g.fillStyle="#ffcf10";g.fillRect(0,0,w,h);
      g.rotate(-PI/2);g.fillStyle="#102456";g.font="900 485px Arial";g.textAlign="center";g.fillText("TROCA DE ÓLEO",-h/2,w*.69,h*.92);
    });
    letreiro(-3.35,4.85,.12,13.3,1.64,(g,w,h)=>{
      g.fillStyle="#ffcd19";g.fillRect(0,0,w,h);
      g.fillStyle="#fff";g.beginPath();g.moveTo(0,0);g.lineTo(356,0);g.quadraticCurveTo(444,15,483,h);g.lineTo(0,h);g.fill();
      g.fillStyle="#103d79";g.beginPath();g.moveTo(44,17);g.bezierCurveTo(-29,104,113,107,44,17);g.fill();
      g.font="italic 900 65px Arial";g.fillText("Dismar",79,80);
      g.fillStyle="#df9b05";g.fillText("lub",294,80);
      g.fillStyle="#153e79";g.font="bold 17px Arial";g.fillText("ARTUR NOGUEIRA   •   ÓLEOS E FILTROS",72,109);
      g.font="italic bold 68px Arial";g.fillText("Lubrificantes",515,87);
    });
    letreiro(6.65,5.13,.36,6.7,1.14,(g,w,h)=>{
      g.fillStyle="#14295d";g.fillRect(0,0,w,h);g.textAlign="center";
      g.fillStyle="white";g.font="bold 82px Arial";g.fillText("TROCA DE ÓLEO",w/2,79);
      g.fillStyle="#ffcc18";g.font="bold 52px Arial";g.fillText("E S P E C I A L I Z A D A",w/2,145);
    });
    for(const [color,geos] of lotes){
      const m=new T.Mesh(fundir(geos),new T.MeshStandardMaterial({color}));
      m.castShadow=m.receiveShadow=true;grupo.add(m);
    }
    return grupo;
  }

  function criar(container, M, op) {
    op = op || {};
    const q = op.graficos || "medio", ultra = q === "ultra", alta = q === "alto" || ultra;
    const renderer = new T.WebGLRenderer({ antialias: q !== "baixo", powerPreference: "high-performance", preserveDrawingBuffer: !!op.capturavel });
    const pixelRatioMax=Math.min(window.devicePixelRatio||1,ultra?1.35:alta?1.05:q==="medio"?0.85:0.65);
    let pixelRatioAtual=pixelRatioMax,tempoRenderAnterior=0,mediaRender=16.7;
    renderer.setPixelRatio(pixelRatioAtual);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = alta;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);
    const VISTA = ultra ? 1650 : alta ? 1150 : q === "medio" ? 820 : 520;

    const scene = new T.Scene();
    scene.fog = new T.Fog(0xcfdde8, VISTA * 0.35, VISTA);
    scene.background = new T.Color(0xa9cbee);
    const mundo = new T.Group(); scene.add(mundo);
    const lotesArvores=[];
    const trens=[];
    // Reutiliza até oito marcas no chão, inclusive em aparelhos móveis.
    const manchas=[];
    const tinta=texturaCanvas(128,128,g=>{
      g.fillStyle="#98172a";
      for(const [x,y,r] of [[60,65,39],[38,47,20],[86,79,22],[103,42,7],[16,74,6],[78,113,5],[24,26,4]]){
        g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
      }
    });
    function mancha(x,z){
      let o=manchas.find(m=>!m.visible);
      if(!o && manchas.length<8){
        o=new T.Mesh(new T.PlaneGeometry(1.45,1.2),new T.MeshBasicMaterial({map:tinta,transparent:true,depthWrite:false}));
        o.rotation.x=-Math.PI/2;scene.add(o);manchas.push(o);
      }
      if(!o)o=manchas.reduce((a,b)=>a.ate<b.ate?a:b);
      o.visible=true;o.position.set(x,M.altura(x,z)+.16,z);o.ate=relogioCena+9;
    }
    const malha = (geos, material, sombra, recebe, pai) => {
      if (!geos.length) return null;
      const m = new T.Mesh(fundir(geos), material);
      m.castShadow = !!sombra && q !== "baixo"; m.receiveShadow = recebe !== false;
      (pai || mundo).add(m);
      return m;
    };
    // Junta geometria por setor espacial. Cada mesh fica com origem local,
    // permitindo ao frustum culling ignorar prédios e trechos distantes.
    const malhaSetorizada=(geos,material,sombra,recebe,pai,tamanho=1600)=>{
      if(!geos.length)return [];
      const setores=new Map();
      for(const geo of geos){
        if(!geo.boundingBox)geo.computeBoundingBox();
        const b=geo.boundingBox,x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2;
        const sx=Math.floor(x/tamanho),sz=Math.floor(z/tamanho),chave=sx+":"+sz;
        if(!setores.has(chave))setores.set(chave,{sx,sz,geos:[]});
        setores.get(chave).geos.push(geo);
      }
      const criadas=[];
      for(const setor of setores.values()){
        const x=(setor.sx+.5)*tamanho,z=(setor.sz+.5)*tamanho;
        for(const geo of setor.geos)geo.translate(-x,0,-z);
        const geometria=fundir(setor.geos);
        geometria.computeBoundingSphere();
        const mesh=new T.Mesh(geometria,material);
        mesh.position.set(x,0,z);
        mesh.castShadow=!!sombra&&q!=="baixo";mesh.receiveShadow=recebe!==false;
        (pai||mundo).add(mesh);criadas.push(mesh);
      }
      return criadas;
    };    const plano = (w, h, x, y, z, ang) => { const passo=y===.01?24:4; const g = new T.PlaneGeometry(w,h,Math.ceil(w/passo),Math.ceil(h/passo)); g.rotateX(-PI / 2); if (ang) g.rotateY(-ang); g.translate(x, y, z); return g; };
    // ---------- rios e pontes do interior paulista ----------
    for(const rio of (M.rios||[])){
      // Divide a agua em trechos curtos e omite os que cruzam pistas ou pontes.
      const pos=[],idx=[],uv=[];let uvN=0;
      const pertoDeVia=(x,z)=>{
        const rod=M.localizar?.(x,z,3);
        if(rod&&rod.e&&rod.dist<=rod.e.hw+rio.largura/2+3)return true;
        const rua=M.localizarRua?.(x,z);
        if(rua&&rua.e&&rua.dist<=rua.e.hw+rio.largura/2+3)return true;
        return (M.pontes||[]).some(p=>p.rio===rio.id&&Math.hypot(x-p.x,z-p.z)<p.comprimento/2+rio.largura+5);
      };
      for(let i=1;i<rio.pts.length;i++){
        const a=rio.pts[i-1],b=rio.pts[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;
        const passos=Math.max(1,Math.ceil(L/4)),nx=-dz/L,nz=dx/L,w=rio.largura/2;
        for(let j=0;j<passos;j++){
          const t0=j/passos,t1=(j+1)/passos,tm=(t0+t1)/2,mx=a.x+dx*tm,mz=a.z+dz*tm;
          if(pertoDeVia(mx,mz))continue;
          const x0=a.x+dx*t0,z0=a.z+dz*t0,x1=a.x+dx*t1,z1=a.z+dz*t1,k=pos.length/3;
          pos.push(x0+nx*w,-.22,z0+nz*w,x0-nx*w,-.22,z0-nz*w,x1+nx*w,-.22,z1+nz*w,x1-nx*w,-.22,z1-nz*w);
          uv.push(0,uvN,1,uvN,0,uvN+1,1,uvN+1);uvN++;
          idx.push(k,k+1,k+2,k+1,k+3,k+2);
        }
      }
      if(!idx.length)continue;
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
      geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
      const agua=new T.Mesh(geo,new T.MeshStandardMaterial({color:rio.id==="tiete"?0x477d91:0x4b91a0,roughness:.24,metalness:.08,transparent:true,opacity:.88,side:T.DoubleSide}));
      agua.receiveShadow=true;mundo.add(agua);
    }
    // Lagoa dos Pássaros: margem de terra, água rasa e reflexo suave.
    for(const lago of (M.lagos||[])){
      const g=new T.Group();g.position.set(lago.x,-.12,lago.z);g.rotation.y=-lago.ang;mundo.add(g);
      const margem=new T.Mesh(new T.CircleGeometry(1,64).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x6f7754,roughness:1}));
      margem.scale.set(lago.comprimento*.56,1,lago.largura*.56);g.add(margem);
      const agua=new T.Mesh(new T.CircleGeometry(1,64).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x397f91,roughness:.19,metalness:.08,transparent:true,opacity:.9}));
      agua.scale.set(lago.comprimento*.5,1,lago.largura*.5);agua.position.y=.045;g.add(agua);
      for(let i=0;i<18;i++){const a=i*Math.PI*2/18,rocha=new T.Mesh(new T.DodecahedronGeometry(.7+(i%3)*.18,0),new T.MeshStandardMaterial({color:i%2?0x777c6b:0x9a967f,roughness:1}));rocha.position.set(Math.cos(a)*lago.comprimento*.53,.12,Math.sin(a)*lago.largura*.53);rocha.scale.y=.55;g.add(rocha);}
      const placa=new T.Mesh(new T.BoxGeometry(9,1.6,.22),new T.MeshStandardMaterial({color:0x684a2b,roughness:.95}));placa.position.set(0,1.9,lago.largura*.57);g.add(placa);
      const nome=new T.Mesh(new T.PlaneGeometry(8.5,1.3),new T.MeshBasicMaterial({map:texTexto(lago.nome,"#ffffff","#31563a",768,128,48),toneMapped:false,side:T.DoubleSide}));nome.position.set(0,1.9,lago.largura*.695);g.add(nome);
    }
    for(const p of (M.pontes||[])){
      const g=new T.Group();g.position.set(p.x,p.altura-.24,p.z);g.rotation.y=-p.ang;mundo.add(g);
      const concreto=new T.MeshStandardMaterial({color:0x858d92,roughness:.86});
      const metal=new T.MeshStandardMaterial({color:0xb9c2c7,metalness:.72,roughness:.34});
      const tab=new T.Mesh(new T.BoxGeometry(p.comprimento,.48,p.largura),concreto);tab.position.y=0;tab.castShadow=true;g.add(tab);
      for(const lado of [-1,1]){
        const guarda=new T.Mesh(new T.BoxGeometry(p.comprimento,1.05,.2),metal);guarda.position.set(0,.78,lado*(p.largura/2-.08));g.add(guarda);
        for(let x=-p.comprimento/2+1;x<p.comprimento/2;x+=3.5){const poste=new T.Mesh(new T.BoxGeometry(.12,.82,.18),metal);poste.position.set(x,.55,lado*(p.largura/2-.08));g.add(poste);}
      }
      if(p.id==="viaduto-artur-cosmopolis"){
        // Pilares fora das faixas: nao podem formar uma barreira no meio da SP-332.
        for(const lado of [-1,1]){
          const pilar=new T.Mesh(new T.BoxGeometry(1.25,2.1,1.25),concreto);
          pilar.position.set(0,-1.28,lado*(p.largura/2+0.9));g.add(pilar);
        }
      }else{
        for(const x of [-p.comprimento*.32,p.comprimento*.32]){
          const pilar=new T.Mesh(new T.BoxGeometry(1.1,2.1,p.largura*.72),concreto);pilar.position.set(x,-1.28,0);g.add(pilar);
        }
      }
    }
    // ---------- trilhos e trens regionais/de carga ----------
    function pontoFerro(ferro,d){
      const pts=ferro.pts;let i=1;while(i<pts.length-1&&pts[i].s<d)i++;
      const a=pts[i-1],b=pts[i],f=Math.max(0,Math.min(1,(d-a.s)/Math.max(.001,b.s-a.s)));
      return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,tx:(b.x-a.x)/Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z)),tz:(b.z-a.z)/Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z))};
    }
    for(const [fi,ferro] of (M.ferrovias||[]).entries()){
      if(ferro.pts.length<3)continue;
      const trilhos=[];
      for(const lado of [-1,1]){
        const pontos=ferro.pts.map((p,i)=>{
          const a=ferro.pts[Math.max(0,i-1)],b=ferro.pts[Math.min(ferro.pts.length-1,i+1)],L=Math.hypot(b.x-a.x,b.z-a.z)||1;
          return new T.Vector3(p.x-(b.z-a.z)/L*1.15*lado,.12,p.z+(b.x-a.x)/L*1.15*lado);
        });
        const curva=new T.CatmullRomCurve3(pontos);
        const trilho=new T.Mesh(new T.TubeGeometry(curva,Math.max(64,ferro.pts.length),.085,6,false),new T.MeshStandardMaterial({color:0x737a7d,metalness:.82,roughness:.28}));
        mundo.add(trilho);trilhos.push(trilho);
      }
      const nDormentes=Math.floor(ferro.L/5),dormentes=new T.InstancedMesh(new T.BoxGeometry(2.9,.16,.32),new T.MeshStandardMaterial({color:0x57483a,roughness:.96}),nDormentes);
      const dummy=new T.Object3D();
      for(let i=0;i<nDormentes;i++){
        const p=pontoFerro(ferro,i*5);dummy.position.set(p.x,.02,p.z);dummy.rotation.set(0,-Math.atan2(p.tz,p.tx),0);dummy.updateMatrix();dormentes.setMatrixAt(i,dummy.matrix);
      }
      mundo.add(dormentes);
      const trem=new T.Group();
      const metal=new T.MeshStandardMaterial({color:fi===0?0x243b50:0x53606b,roughness:.78,metalness:.25});
      const claro=new T.MeshStandardMaterial({color:0xe2e5e6,roughness:.65});
      const janela=new T.MeshStandardMaterial({color:0x8bb4c4,metalness:.25,roughness:.2});
      const loco=new T.Group();trem.add(loco);
      const base=new T.Mesh(new T.BoxGeometry(11,2.5,3.25),metal);base.position.y=1.9;loco.add(base);
      const cabine=new T.Mesh(new T.BoxGeometry(3.6,2.1,3.1),claro);cabine.position.set(-2.8,3.95,0);loco.add(cabine);
      const vidro=new T.Mesh(new T.BoxGeometry(.08,1.15,2.3),janela);vidro.position.set(-.95,4,0);loco.add(vidro);
      const frente=new T.Mesh(new T.BoxGeometry(.25,.6,2.8),new T.MeshStandardMaterial({color:0xd6a33a}));frente.position.set(5.55,1.7,0);loco.add(frente);
      for(const x of [-3.8,3.8])for(const z of [-1.55,1.55]){const roda=new T.Mesh(new T.CylinderGeometry(.62,.62,.24,12),new T.MeshStandardMaterial({color:0x202326,metalness:.55}));roda.rotation.x=Math.PI/2;roda.position.set(x,.65,z);loco.add(roda);}
      for(let v=0;v<3;v++){
        const vagao=new T.Group();vagao.position.x=-14-v*14;trem.add(vagao);
        const caixa=new T.Mesh(new T.BoxGeometry(11,3,3.1),new T.MeshStandardMaterial({color:[0x8a4d36,0x315c78,0x6a7652][v],roughness:.9}));caixa.position.y=2.05;vagao.add(caixa);
        for(const x of [-3.7,3.7])for(const z of [-1.5,1.5]){const roda=new T.Mesh(new T.CylinderGeometry(.56,.56,.22,10),new T.MeshStandardMaterial({color:0x202326,metalness:.5}));roda.rotation.x=Math.PI/2;roda.position.set(x,.62,z);vagao.add(roda);}
      }
      mundo.add(trem);trens.push({grupo:trem,ferro,offset:fi*ferro.L*.43,velocidade:fi===0?13:10});
    }

    // Moradias de encosta em Brotas: alvenaria irregular, telha metálica e vielas estreitas.
    if(M.favelas?.length){
      const materiais=[0xb98b68,0xc5b49a,0x8f9c9e,0xc6b78e,0x9b7563,0xd0c3a4].map(color=>new T.MeshStandardMaterial({color,roughness:.94}));
      const telhas=[0x8e9696,0x737b7e,0x9b5d3f,0x5d686b].map(color=>new T.MeshStandardMaterial({color,roughness:.88,metalness:.22}));
      const janela=new T.MeshStandardMaterial({color:0x9bc2c9,roughness:.28,metalness:.12});
      for(const [i,casa] of M.favelas.entries()){
        const y=M.altura(casa.x,casa.z),g=new T.Group();g.position.set(casa.x,y,casa.z);g.rotation.y=-casa.ang;mundo.add(g);
        const parede=new T.Mesh(new T.BoxGeometry(casa.comp,casa.alt,casa.larg),materiais[i%materiais.length]);parede.position.y=casa.alt/2;parede.castShadow=true;parede.receiveShadow=true;g.add(parede);
        const telha=new T.Mesh(new T.BoxGeometry(casa.comp+1,.22,casa.larg+1),telhas[(i*3)%telhas.length]);telha.position.y=casa.alt+.18;telha.rotation.z=(i%2?-.07:.07);telha.castShadow=true;g.add(telha);
        const porta=new T.Mesh(new T.BoxGeometry(.95,2,.12),new T.MeshStandardMaterial({color:0x49382d}));porta.position.set(casa.comp*.18,1,casa.larg/2+.07);g.add(porta);
        for(const lado of [-1,1]){const vidro=new T.Mesh(new T.BoxGeometry(1.25,1,.1),janela);vidro.position.set(-casa.comp*.2,2.1,lado*(casa.larg/2+.06));g.add(vidro);}
        if(i%7===0){const caixaAgua=new T.Mesh(new T.CylinderGeometry(.85,.85,.95,10),new T.MeshStandardMaterial({color:0x315a76,roughness:.65}));caixaAgua.position.set(-casa.comp*.2,casa.alt+1.05,0);g.add(caixaAgua);}
      }
      const vielaMat=new T.MeshStandardMaterial({color:0x77746b,roughness:1});
      for(let i=0;i<5;i++){
        const x=M.porId.br.x+445+i*15;
        for(let j=0;j<11;j++){
          const z=M.porId.br.z+360+j*8;
          const viela=new T.Mesh(new T.BoxGeometry(2.8,.12,8.2),vielaMat);viela.position.set(x,M.altura(x,z)+.06,z);viela.rotation.y=-.08;mundo.add(viela);
        }
      }
      const escadaMat=new T.MeshStandardMaterial({color:0x9a9589,roughness:1});
      for(let i=0;i<6;i++)for(let j=0;j<14;j++){
        const x=M.porId.br.x+452+i*13+j*.45,z=M.porId.br.z+374+i*12;
        const degrau=new T.Mesh(new T.BoxGeometry(1.35,.18,1.1),escadaMat);degrau.position.set(x,M.altura(x,z)+.09,z);mundo.add(degrau);
      }
    }    // ---------- céu, sol, luzes ----------
    const ceuMat = new T.MeshBasicMaterial({ color: 0x9fc6ee, side: T.BackSide, fog: false, depthWrite: false });
    const ceu = new T.Mesh(new T.SphereGeometry(VISTA * 1.2, 24, 12), ceuMat);
    // Gradiente na geometria existente, mantendo o horizonte na cor da neblina.
    const alturas = ceu.geometry.attributes.position;
    const coresCeu = [];
    for (let i = 0; i < alturas.count; i++) {
      const t = Math.sqrt(Math.max(0, alturas.getY(i) / (VISTA * 1.2)));
      coresCeu.push(1 - 0.86*t, 1 - 0.55*t, 1 - 0.14*t);
    }
    ceu.geometry.setAttribute("color", new T.Float32BufferAttribute(coresCeu, 3));
    ceuMat.vertexColors = true;
    scene.add(ceu);
    const estrelasGeo = new T.BufferGeometry(), ev = [];
    for (let i = 0; i < 700; i++) { const a = Math.random() * 2 * PI, b = Math.random() * 0.45 * PI + 0.05; ev.push(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); }
    estrelasGeo.setAttribute("position", new T.Float32BufferAttribute(ev.map((v) => v * VISTA * 1.1), 3));
    const estrelasMat = new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
    const estrelas = new T.Points(estrelasGeo, estrelasMat); scene.add(estrelas);
    const hemi = new T.HemisphereLight(0xcfe3ff, 0x6b6256, 1.1); scene.add(hemi);
    const sol = new T.DirectionalLight(0xfff1dc, 2.6); scene.add(sol, sol.target);
    sol.castShadow = q !== "baixo";
    const somb = ultra ? 85 : 60;
    Object.assign(sol.shadow.camera, { left: -somb, right: somb, top: somb, bottom: -somb, near: 1, far: 300 });
    sol.shadow.mapSize.set(ultra ? 4096 : alta ? 2048 : 1024, ultra ? 4096 : alta ? 2048 : 1024);

    // reflexos nos carros (alto/ultra): um céu simples (azul em cima, horizonte claro, chão)
    // vira um mapa de ambiente pré-filtrado
    let reflexoRua=null;
    if (alta) {
      const ceuRef = new T.Scene();
      const gc = document.createElement("canvas"); gc.width = 4; gc.height = 256;
      const g2 = gc.getContext("2d"), gr = g2.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, "#5f95d6"); gr.addColorStop(0.46, "#d8e8f6"); gr.addColorStop(0.5, "#f4f1e6"); gr.addColorStop(0.53, "#6d7457"); gr.addColorStop(1, "#3c3a33");
      g2.fillStyle = gr; g2.fillRect(0, 0, 4, 256);
      const tc = new T.CanvasTexture(gc); tc.colorSpace = T.SRGBColorSpace;
      ceuRef.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ map: tc, side: T.BackSide })));
      const pm = new T.PMREMGenerator(renderer);
      reflexoRua=pm.fromScene(ceuRef,.02).texture;MD.definirReflexo(reflexoRua);
      pm.dispose(); tc.dispose();
    }
    sol.shadow.radius=alta?2:1;
    sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.04;
    const solBola = new T.Mesh(new T.SphereGeometry(30, 16, 8), new T.MeshBasicMaterial({ color: 0xfff3c4, fog: false }));
    scene.add(solBola);
    const disco = document.createElement("canvas");
    disco.width = disco.height = 128;
    const pincel = disco.getContext("2d");
    const halo = pincel.createRadialGradient(64,64,0,64,64,64);
    halo.addColorStop(0,"rgba(255,246,208,0.88)");
    halo.addColorStop(0.25,"rgba(255,201,127,0.30)");
    halo.addColorStop(1,"rgba(255,180,105,0)");
    pincel.fillStyle = halo;
    pincel.fillRect(0,0,128,128);
    const brilho = new T.Sprite(new T.SpriteMaterial({
      map:new T.CanvasTexture(disco), blending:T.AdditiveBlending, depthWrite:false, fog:false
    }));
    brilho.scale.set(300,300,1);
    solBola.add(brilho);

    // ---------- chão ----------
    const L = M.limites, cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2;
    const mGrama = mat("grama").clone(); mGrama.map = mGrama.map.clone(); mGrama.map.needsUpdate = true;
    mGrama.map.repeat.set((L.x1 - L.x0 + 4000) / 12, (L.z1 - L.z0 + 4000) / 12);
    const chao = new T.Mesh(new T.PlaneGeometry(L.x1 - L.x0 + 4000, L.z1 - L.z0 + 4000), mGrama);
    chao.rotation.x = -PI / 2; chao.position.set(cx, -0.02, cz); chao.receiveShadow = true;
    mundo.add(chao);

    // ---------- estradas ----------
    const mAsfalto = mat("asfalto").clone(); mAsfalto.map = mAsfalto.map.clone(); mAsfalto.map.needsUpdate = true; mAsfalto.map.repeat.set(1, 1);
    mAsfalto.envMap=reflexoRua; mAsfalto.polygonOffset = true; mAsfalto.polygonOffsetFactor = -1;
    const mLinha = new T.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3 });
    const mAmarela = new T.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3 });
    const mCanteiro = mat("concreto").clone(); mCanteiro.roughness = 0.92; mCanteiro.polygonOffset = true; mCanteiro.polygonOffsetFactor = -2;
    function fita(e, o0, o1, y, uvEsc) {
      const pos = [], uv = [], idx = [];
      e.pts.forEach((p, i) => {
        pos.push(p.x + p.nx * o0, y, p.z + p.nz * o0, p.x + p.nx * o1, y, p.z + p.nz * o1);
        uv.push(0, p.s / uvEsc, (o1 - o0) / uvEsc, p.s / uvEsc);
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }   // face para cima (antes ficava para baixo e sumia)
      });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g.toNonIndexed();
    }
    // linha ao longo da estrada (cheia ou tracejada)
    function linha(e, off, larg, traco, vazio, lista) {
      const passo = traco + (vazio || 0);
      for (let s = 2; s < e.L - 2; s += vazio ? passo : 6) {
        const s1 = Math.min(e.L - 1, s + (vazio ? traco : 6.05));
        if (e.cortes?.some(k => s1 > k.s-k.hw && s < k.s+k.hw)) continue;
        const a = M.pontoEm(e, s), b = M.pontoEm(e, s1);
        const ax = a.x + a.nx * off, az = a.z + a.nz * off, bx = b.x + b.nx * off, bz = b.z + b.nz * off;
        const comp = Math.hypot(bx - ax, bz - az);
        const g = new T.PlaneGeometry(comp, larg); g.rotateX(-PI / 2); g.rotateY(-Math.atan2(bz - az, bx - ax)); g.translate((ax + bx) / 2, 0.03, (az + bz) / 2);
        lista.push(g);
      }
    }
    // fita só nos trechos em que filtro(s) vale (ex.: calçada só na cidade)
    function fitaTrechos(e, o0, o1, y, uvEsc, filtro) {
      const lista = [];
      let ini = -1;
      e.pts.forEach((p, i) => {
        const ok = filtro(p.s);
        if (ok && ini < 0) ini = i;
        if ((!ok || i === e.pts.length - 1) && ini >= 0) {
          const fim = ok ? i : i - 1;
          if (fim > ini) lista.push(fita({ pts: e.pts.slice(ini, fim + 1) }, o0, o1, y, uvEsc));
          ini = -1;
        }
      });
      return lista;
    }
    const asf = [], brancas = [], amarelas = [], canteiros = [], calcadas = [];
    for (const e of M.estradas) {
      asf.push(fita(e, -e.hw, e.hw, 0.02, 8));
      // calçadas dos dois lados nos trechos urbanos (onde andam os pedestres)
      for (const lado of [-1, 1]) calcadas.push(...fitaTrechos(e, lado > 0 ? e.hw + 1.5 : -e.hw - 3.4, lado > 0 ? e.hw + 3.4 : -e.hw - 1.5, 0.03, 4, (s) => M.urbano(e, s) && s > 28 && s < e.L - 28));
      for (const lado of [-1, 1]) linha(e, lado * (e.hwPista + 0.1), 0.15, 6, 0, brancas);              // bordas
      if (e.faixas > 1) {
        canteiros.push(fita(e, -0.7, 0.7, 0.035, 8));
        for (const lado of [-1, 1]) {
          linha(e, lado * (e.med + 0.15), 0.12, 6, 0, amarelas);                                              // borda esquerda (amarela)
          for (let k = 1; k < e.faixas; k++) linha(e, lado * (e.med + k * M.LW), 0.12, 4, 8, brancas);        // entre faixas
        }
      } else {
        // eixo: amarela dupla — tracejada nas retas (pode ultrapassar), contínua nas curvas
        for (let s = 2; s < e.L - 6; s += 12) {
          const a = M.pontoEm(e, s), b = M.pontoEm(e, s + 12);
          const curva = Math.abs(a.tx * b.tz - a.tz * b.tx) > 0.012 || M.urbano(e, s);
          for (const off of [-0.12, 0.12]) {
            const ax = a.x + a.nx * off, az = a.z + a.nz * off;
            const fim = M.pontoEm(e, s + (curva ? 12.05 : 4));
            const bx = fim.x + fim.nx * off, bz = fim.z + fim.nz * off;
            const comp = Math.hypot(bx - ax, bz - az);
            const g = new T.PlaneGeometry(comp, 0.1); g.rotateX(-PI / 2); g.rotateY(-Math.atan2(bz - az, bx - ax)); g.translate((ax + bx) / 2, 0.03, (az + bz) / 2);
            amarelas.push(g);
          }
        }
      }
    }
    // faixas de pedestre e linhas de retenção dos semáforos
    for (const sm of M.semaforos) {
      const e = sm.e, p = M.pontoEm(e, sm.s), ang = Math.atan2(p.tz, p.tx);
      for (let o = -e.hwPista + 0.5; o < e.hwPista; o += 1.0) brancas.push(plano(3.2, 0.5, p.x + p.nx * o, 0.031, p.z + p.nz * o, ang));
      for (const dir of [1, -1]) {
        const l = M.pontoEm(e, sm.linhas[dir]);
        const meio = dir * (e.hwPista / 2 + e.med / 2);
        brancas.push(plano(0.4, e.hwPista - e.med, l.x + l.nx * meio, 0.031, l.z + l.nz * meio, ang));
      }
    }
    malha(asf, mAsfalto);
    malha(brancas, mLinha);
    malha(amarelas, mAmarela);
    malha(canteiros, mCanteiro);
    const mCalcada = mat("concreto").clone(); mCalcada.polygonOffset = true; mCalcada.polygonOffsetFactor = -1;
    malha(calcadas, mCalcada);

    // ---------- defensa metalica no canteiro central das rodovias ----------
    {
      let nPostes=0,nTrilhos=0;
      for(const e of M.estradas)if(e.med>0){nPostes+=Math.ceil(e.L/4);nTrilhos+=Math.ceil(e.L/4)*2;}
      const poste=new T.InstancedMesh(new T.BoxGeometry(.14,.82,.16),new T.MeshStandardMaterial({color:0x858b8e,metalness:.72,roughness:.38}),nPostes);
      const trilho=new T.InstancedMesh(new T.BoxGeometry(4.15,.16,.12),new T.MeshStandardMaterial({color:0xb7bdc0,metalness:.78,roughness:.32}),nTrilhos);
      const obj=new T.Object3D();let ip=0,it=0;
      for(const e of M.estradas)if(e.med>0)for(let d=0;d<e.L;d+=4){
        const p=M.pontoEm(e,d),ang=Math.atan2(p.tz,p.tx);
        obj.position.set(p.x,.43,p.z);obj.rotation.set(0,-ang,0);obj.scale.set(1,1,1);obj.updateMatrix();poste.setMatrixAt(ip++,obj.matrix);
        if(d+4<e.L){const b=M.pontoEm(e,Math.min(e.L,d+4)),cx=(p.x+b.x)/2,cz=(p.z+b.z)/2,rot=Math.atan2(b.z-p.z,b.x-p.x);
          for(const y of [.34,.68]){obj.position.set(cx,y,cz);obj.rotation.set(0,-rot,0);obj.updateMatrix();trilho.setMatrixAt(it++,obj.matrix);}}
      }
      poste.count=ip;trilho.count=it;poste.castShadow=q!=="baixo";trilho.castShadow=q!=="baixo";poste.receiveShadow=true;trilho.receiveShadow=true;mundo.add(poste,trilho);
    }

    // ---------- quadras esportivas publicas ----------
    for(const qd of (M.quadrasEsportivas||[])){
      const g=new T.Group();g.position.set(qd.x,.055,qd.z);g.rotation.y=-qd.ang;mundo.add(g);
      const base=new T.Mesh(new T.PlaneGeometry(qd.comp,qd.larg).rotateX(-PI/2),new T.MeshStandardMaterial({color:qd.tipo==="futebol"?0x397d3c:qd.tipo==="basquete"?0x3b6688:0x568b78,roughness:.94}));g.add(base);
      const tinta=new T.MeshBasicMaterial({color:0xf4f2df});
      function faixa(x,z,w,h){const o=new T.Mesh(new T.BoxGeometry(w,.025,h),tinta);o.position.set(x,.025,z);g.add(o);}
      faixa(0,-qd.larg/2,qd.comp,.12);faixa(0,qd.larg/2,qd.comp,.12);faixa(-qd.comp/2,0,.12,qd.larg);faixa(qd.comp/2,0,.12,qd.larg);faixa(0,0,.1,qd.larg);
      if(qd.tipo==="futebol"){
        const gol=new T.MeshStandardMaterial({color:0xe8e8e8,metalness:.35,roughness:.55});
        for(const x of [-qd.comp/2+.7,qd.comp/2-.7]){for(const z of [-3.1,3.1]){const p=new T.Mesh(new T.CylinderGeometry(.07,.07,2.25,8),gol);p.position.set(x,1.12,z);g.add(p);}const t=new T.Mesh(new T.BoxGeometry(.14,.14,6.2),gol);t.position.set(x,2.25,0);g.add(t);}
      }else if(qd.tipo==="volei"){
        const rede=new T.Mesh(new T.BoxGeometry(.09,2.25,qd.larg*.86),new T.MeshStandardMaterial({color:0xeeeeee,transparent:true,opacity:.8}));rede.position.set(0,1.15,0);g.add(rede);
        for(const z of [-qd.larg*.43,qd.larg*.43]){const p=new T.Mesh(new T.CylinderGeometry(.07,.07,2.5,8),new T.MeshStandardMaterial({color:0x777777,metalness:.7}));p.position.set(0,1.25,z);g.add(p);}
      }else{
        const aro=new T.MeshStandardMaterial({color:0xff8b28,metalness:.35,roughness:.45});
        for(const x of [-qd.comp/2+1.2,qd.comp/2-1.2]){const tabela=new T.Mesh(new T.BoxGeometry(.16,1.05,1.8),new T.MeshStandardMaterial({color:0xe8e8e8}));tabela.position.set(x,3.05,0);g.add(tabela);const anel=new T.Mesh(new T.TorusGeometry(.48,.055,6,20),aro);anel.rotation.x=Math.PI/2;anel.position.set(x+(x<0?1:-1)*.65,2.75,0);g.add(anel);const suporte=new T.Mesh(new T.BoxGeometry(1,.09,.09),aro);suporte.position.set(x+(x<0?1:-1)*.55,3.05,0);g.add(suporte);}
      }
    }

    // ---------- ruas das cidades ----------
    const sarjetas=[], CAL = Mapa.CALCADA, asfRua = [], calRua = [], amarRua = [], brancasRua = [];
    for (const r of M.ruas) {
      asfRua.push(fita(r, -r.hw, r.hw, 0.019, 8));
      const livre = s => !r.cortes.some(k => Math.abs(k.s-s) < k.hw+0.5) && (!r.acessoRodovia || s > 4);
      for (const ld of [-1, 1]) {
        sarjetas.push(...fitaTrechos(r,ld*r.hw-(ld>0 ? .26:0),ld*r.hw+(ld<0 ? .26:0),.029,4,livre));
        calRua.push(...fitaTrechos(r, ld > 0 ? r.hw : -r.hw-CAL, ld > 0 ? r.hw+CAL : -r.hw, 0.032, 4, livre));
        for (let faixa=1; faixa<r.faixas; faixa++) linha(r, ld*faixa*M.LW, 0.12, 3, 5, brancasRua);
      }
      linha(r, 0, 0.12, 6, 0, amarRua);
    }
    // Uma malha compartilhada, com o perfil amostrado pelos dois eixos.
    {
      const faixa=texturaCanvas(256,512,g=>{
        g.fillStyle="#23262a";g.fillRect(0,0,256,512);
        g.fillStyle="#ffca19";
        for(let y=-128;y<640;y+=80){
          g.beginPath();g.moveTo(0,y);g.lineTo(128,y+60);g.lineTo(256,y);
          g.lineTo(256,y+47);g.lineTo(128,y+107);g.lineTo(0,y+47);g.fill();
        }
        g.fillRect(0,0,10,512);g.fillRect(246,0,10,512);
      });
      const geo=new T.PlaneGeometry(3.7,2,12,1).rotateX(-PI/2);
      const pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++)pos.setY(i,M.perfilLombada(pos.getX(i)));
      geo.computeVertexNormals();
      const material=new T.MeshLambertMaterial({map:faixa});
      for(const cidade of M.cidades){
        const lista=M.lombadas.filter(l=>l.via.cidade===cidade);
        const inst=new T.InstancedMesh(geo,material,lista.length);
        lista.forEach(({x,z,tx,tz,meia,via},i)=>{
          const base=via.cortes ? .032 : via.u===via.a ? .068 : .053;
          const dy=(M.alturaMorro(x+tx,z+tz)-M.alturaMorro(x-tx,z-tz))/2;
          inst.setMatrixAt(i,new T.Matrix4().set(
            tx,0,-tz*meia,x, dy,lista[i].escala||1,0,M.alturaMorro(x,z)+base, tz,0,tx*meia,z, 0,0,0,1));
        });
        inst.receiveShadow=true;mundo.add(inst);
      }
    }
    // Cantos arredondados nas extremidades e faixa de retenção no lado de quem chega.
    for (const r of M.ruas) {
      for (const p of [r.pts[0],r.pts.at(-1)]) {
        asfRua.push(new T.CircleGeometry(r.hw,24).rotateX(-PI/2).translate(p.x,0.018,p.z));
      }
    }
    const marcasPare=[], tintaPare=texturaCanvas(512,256,g=>{
      g.fillStyle="#fff";g.font="900 166px Arial";g.textAlign="center";g.fillText("PARE",256,186);
    });
    for (const [indice,placa] of M.pares.entries()) {
      const p = M.pontoEm(placa.rua,placa.s), off = placa.rua.hw*placa.sentido/2;
      if(indice%5===0)for(let k=-placa.rua.hw+.5;k<placa.rua.hw;k+=.85)
        brancasRua.push(plano(1.75,.42,p.x+p.nx*k+1.4*Math.cos(placa.ang),.04,p.z+p.nz*k+1.4*Math.sin(placa.ang),placa.ang));
      marcasPare.push(plano(placa.rua.hw-.35,1.8,p.x+p.nx*off-2*Math.cos(placa.ang),.041,p.z+p.nz*off-2*Math.sin(placa.ang),placa.ang+PI/2));
      brancasRua.push(plano(0.38,placa.rua.hw-0.15,p.x+p.nx*off,0.032,p.z+p.nz*off,placa.ang));
    }
    malha(marcasPare,new T.MeshBasicMaterial({map:tintaPare,transparent:true,depthWrite:false}),false,false);
    malha(asfRua, mAsfalto);
    malha(calRua,mat("calcada"));malha(sarjetas,mat("metalEscuro"));
    malha(brancasRua, mLinha);
    malha(amarRua, mAmarela);
    // placas com o nome da rua (verde, como as de verdade)
    for (const pl of M.plaquinhas) {
      const g = new T.Group(); g.position.set(pl.x, 0, pl.z); g.rotation.y = -pl.ang;
      const haste = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.9, 6), mat("metal")); haste.position.y = 1.45; g.add(haste);
      const tx = texTexto(pl.nome, "#ffffff", "#0b5d2b", 512, 96, 46);
      for (const l of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(1.7, 0.32), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); m.position.set(0, 2.75, l * 0.03); if (l < 0) m.rotation.y = PI; g.add(m); }
      mundo.add(g);
    }

    // ---------- delegacias, empresas e marcos das cidades ----------
    const dismar=criarDismarlub(M.dismarlub);
    function mecanico(loja,x,z){
      const pessoa=MD.criarPessoa("#264f78",{detalhe:true}).grupo;
      pessoa.position.set(x,.1,z);pessoa.rotation.y=-Math.PI/2;
      loja.add(pessoa);
    }
    mecanico(dismar,2.7,.65);
    mundo.add(dismar);
    // Manifestações públicas: diversidade, cidadania e atos partidários em áreas distintas.
    const gruposManifestacao=[];
    for(const [ei,ev] of (M.manifestacoes||[]).entries()){
      const grupo=new T.Group();grupo.position.set(ev.x-ev.rx*8,0,ev.z-ev.rz*8);grupo.rotation.y=-ev.ang;mundo.add(grupo);
      const paleta=ev.tipo==="lgbtqia"?[0xe74c3c,0xf39c12,0xf1c40f,0x27ae60,0x2980b9,0x8e44ad]:ev.tipo==="pl"?[0x263d78,0xffffff,0x263d78]:[0xc62835,0xffffff,0xc62835];
      if(ev.tipo!=="lgbtqia"){
        const caminhao=new T.Group();caminhao.position.set(0,0,13);grupo.add(caminhao);
        const metal=new T.MeshStandardMaterial({color:0x27323b,metalness:.32,roughness:.65}),carroceria=new T.MeshStandardMaterial({color:ev.cor,roughness:.72});
        const chassi=new T.Mesh(new T.BoxGeometry(10,.9,3.2),metal);chassi.position.y=1.05;caminhao.add(chassi);
        const cabine=new T.Mesh(new T.BoxGeometry(3.2,2.2,3.05),carroceria);cabine.position.set(3.2,2.35,0);caminhao.add(cabine);
        const para=new T.Mesh(new T.BoxGeometry(3.2,.35,3.1),metal);para.position.set(3.2,1.2,0);caminhao.add(para);
        for(const x of [-3.5,-1.9,-.3,1.3])for(const z of [-.9,.9]){const caixa=new T.Mesh(new T.BoxGeometry(1.25,2.4,.7),metal);caixa.position.set(x,2.55,z);caminhao.add(caixa);const falante=new T.Mesh(new T.CylinderGeometry(.43,.43,.13,16),new T.MeshStandardMaterial({color:0x111111,roughness:.5}));falante.rotation.x=Math.PI/2;falante.position.set(x,2.65,z+(z>0?.38:-.38));caminhao.add(falante);}
        const vidro=new T.Mesh(new T.BoxGeometry(.08,.9,2.35),new T.MeshStandardMaterial({color:0x8bb9cc,metalness:.2,roughness:.2}));vidro.position.set(4.83,2.6,0);caminhao.add(vidro);
        for(const x of [-3.2,3.5])for(const z of [-1.35,1.35]){const roda=new T.Mesh(new T.CylinderGeometry(.55,.55,.32,16),mat("pneu"));roda.rotation.x=Math.PI/2;roda.position.set(x,.58,z);caminhao.add(roda);}
        const faixa=new T.Mesh(new T.PlaneGeometry(7.8,1.05),new T.MeshBasicMaterial({map:texTexto(ev.titulo.toUpperCase(),"#ffffff",ev.tipo==="pl"?"#263d78":"#c62835",1024,180,56),toneMapped:false,side:T.DoubleSide}));faixa.position.set(-1.1,4.05,1.63);caminhao.add(faixa);
      }
      const pessoas=[],bandeiras=[],tons=["#f1c9a5","#c98d65","#8d5a3c","#603b2d"];
      function texturaBandeira(tipo){
        const c=document.createElement("canvas");c.width=256;c.height=160;const x=c.getContext("2d");
        if(tipo==="pl"){
          x.fillStyle="#009b3a";x.fillRect(0,0,256,160);x.fillStyle="#ffdf00";x.beginPath();x.moveTo(128,18);x.lineTo(238,80);x.lineTo(128,142);x.lineTo(18,80);x.closePath();x.fill();x.fillStyle="#002776";x.beginPath();x.arc(128,80,31,0,Math.PI*2);x.fill();x.strokeStyle="#ffffff";x.lineWidth=5;x.beginPath();x.arc(128,80,31,Math.PI*1.08,Math.PI*1.92);x.stroke();
        }else if(tipo==="pt"){
          x.fillStyle="#e21b2d";x.fillRect(0,0,256,160);x.fillStyle="#ffffff";x.font="bold 92px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText("PT",128,80);x.fillStyle="#ffdf00";x.beginPath();x.arc(128,18,7,0,Math.PI*2);x.fill();
        }else{
          const cores=["#e40303","#ff8c00","#ffed00","#008026","#004dff","#750787"];cores.forEach((cor,i)=>{x.fillStyle=cor;x.fillRect(0,i*160/6,256,160/6+1);});
        }
        const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
      }
      const texBandeira=texturaBandeira(ev.tipo);
      const totalPessoas=ev.tipo==="pl"?84:ev.tipo==="pt"?14:24;
      for(let i=0;i<totalPessoas;i++){
        const colunas=ev.tipo==="pl"?12:7;
        const x=(i%colunas-(colunas-1)/2)*2.7,z=(Math.floor(i/colunas)-(Math.ceil(totalPessoas/colunas)-1)/2)*2.8-2;
        const cor=ev.tipo==="lgbtqia"?["#e74c3c","#f39c12","#27ae60","#2980b9","#8e44ad","#f1c40f"][i%6]:ev.tipo==="pl"?"#263d78":i%3===0?"#c62835":"#f1f1f1";
        const boneco=MD.criarPessoa(cor,{aparencia:{pele:tons[(i+ei)%tons.length],camisa:cor,calca:i%2?"#303a4c":"#4b5360",tenis:"#eeeeee",cabelo:"#241a15",corte:i%4===0?"cacheado":"curto"}});
        boneco.grupo.position.set(x,.08,z);boneco.grupo.rotation.y=(i%2?Math.PI:0);grupo.add(boneco.grupo);pessoas.push(boneco);
        const haste=new T.Mesh(new T.CylinderGeometry(.018,.025,.98,7),new T.MeshStandardMaterial({color:0x777777,metalness:.55,roughness:.4}));haste.position.set(.28,1.35,.12);boneco.grupo.add(haste);
        const panoGeo=new T.PlaneGeometry(1.08,.68,10,6),panoMat=new T.MeshBasicMaterial({map:texBandeira,side:T.DoubleSide});
        const pano=new T.Mesh(panoGeo,panoMat);pano.position.set(.82,1.79,.12);boneco.grupo.add(pano);
        bandeiras.push({geo:panoGeo,base:panoGeo.attributes.position.array.slice(),fase:i*.73+ei*1.7,forca:.75+(i%5)*.08});
      }
      for(let i=0;i<3;i++){const x=(i-1)*7,z=-10,haste=new T.Mesh(new T.CylinderGeometry(.055,.055,3.4,8),mat("metal"));haste.position.set(x,1.8,z);grupo.add(haste);
        if(ev.tipo==="lgbtqia"){for(let k=0;k<6;k++){const tira=new T.Mesh(new T.PlaneGeometry(3.5,.28),new T.MeshBasicMaterial({color:paleta[k],side:T.DoubleSide}));tira.position.set(x,3.12-k*.29,z);grupo.add(tira);}}
        else {const placa=new T.Mesh(new T.PlaneGeometry(4.3,1.45),new T.MeshBasicMaterial({map:texTexto(ev.tipo==="pl"?"PL · ATO PÚBLICO":"PT · ATO PÚBLICO","#ffffff",ev.tipo==="pl"?"#263d78":"#c62835",512,160,60),toneMapped:false,side:T.DoubleSide}));placa.position.set(x,3.2,z);grupo.add(placa);}
      }
      const titulo=new T.Mesh(new T.PlaneGeometry(12,1.4),new T.MeshBasicMaterial({map:texTexto(ev.titulo.toUpperCase(),"#ffffff",ev.tipo==="lgbtqia"?"#6b348b":ev.tipo==="pl"?"#263d78":"#b51f2a",1024,160,54),toneMapped:false,side:T.DoubleSide}));titulo.position.set(0,5.4,-12);grupo.add(titulo);
      gruposManifestacao.push({pessoas,bandeiras,grupo,tipo:ev.tipo});
    }
    const moinhos = [];
    const agencias=new Map();
    for (const em of M.empresas) {
      if(em.vitrine && (em.cat==="banco" || ["paguemenos","construtor","variedade","crocase","giro"].includes(em.marca))){
        if(!agencias.has(em.marca))agencias.set(em.marca,criarVitrine(em));
        const g=agencias.get(em.marca).clone();g.position.set(em.x,0,em.z);g.rotation.y=-em.ang;mundo.add(g);continue;
      }
      if(em.vitrine){
        const loja=criarVitrine(em);
        if(em.marca==="ws")mecanico(loja,5.25,3.65);
        mundo.add(loja);continue;
      }
      const b = em.predio;
      if(em.cat!=="parque"){
      const corpo = new T.Mesh(new T.BoxGeometry(b.comp, b.alt, b.larg), new T.MeshStandardMaterial({ color: em.cor, roughness: 0.75 }));
      corpo.position.set(b.x, b.alt / 2, b.z); corpo.rotation.y = -b.ang; corpo.castShadow = true; corpo.receiveShadow = true; mundo.add(corpo);
      const teto = new T.Mesh(new T.BoxGeometry(b.comp + 0.4, 0.5, b.larg + 0.4), new T.MeshStandardMaterial({ color: new T.Color(em.fundo), roughness: 0.6 }));
      teto.position.set(b.x, b.alt + 0.25, b.z); teto.rotation.y = -b.ang; mundo.add(teto);
      }
      const marco=new T.Group();marco.position.set(b.x,0,b.z);marco.rotation.y=-b.ang;
      if(em.cat==="estadio"){
        const sr=Math.min(b.comp,b.larg)*.48,corEstadio=em.corEstadio||0x315b88;
        const parede=new T.Mesh(new T.CylinderGeometry(sr*.9,sr,13,64,1,true),new T.MeshStandardMaterial({color:0x9ca5ae,roughness:.88,side:T.DoubleSide}));parede.scale.x=1.28;parede.position.y=8;marco.add(parede);
        for(const [raio,y] of [[sr*.78,8.5],[sr*.64,10.5]]){const anel=new T.Mesh(new T.TorusGeometry(raio,1.35,8,64),new T.MeshStandardMaterial({color:corEstadio,roughness:.8}));anel.scale.x=1.28;anel.rotation.x=PI/2;anel.position.y=y;marco.add(anel);}
        const gramado=new T.Mesh(new T.PlaneGeometry(sr*1.9,sr*1.12),new T.MeshStandardMaterial({color:0x278344,roughness:1}));gramado.rotation.x=-PI/2;gramado.position.y=5.2;marco.add(gramado);
        const linhaCampo=new T.MeshBasicMaterial({color:0xf2f1dc});
        for(const [x,z,w,h] of [[0,0,.12,sr*1.08],[0,-sr*.54,sr*1.82,.12],[0,sr*.54,sr*1.82,.12],[-sr*.91,0,.12,sr*1.08],[sr*.91,0,.12,sr*1.08]]){
          const l=new T.Mesh(new T.BoxGeometry(w,.035,h),linhaCampo);l.position.set(x,5.24,z);marco.add(l);
        }
        const faixaClube=new T.Mesh(new T.PlaneGeometry(sr*1.45,2.1),new T.MeshBasicMaterial({map:texTexto((em.clube||em.nome).toUpperCase(),"#ffffff",new T.Color(corEstadio).getStyle(),768,128,54),toneMapped:false,side:T.DoubleSide}));
        faixaClube.position.set(0,12.2,-sr*.72);faixaClube.rotation.y=PI;marco.add(faixaClube);
        for(const x of [-sr*.9,sr*.9])for(const z of [-sr*.62,sr*.62]){const poste=new T.Mesh(new T.CylinderGeometry(.22,.32,17,8),mat("metal"));poste.position.set(x,17,z);marco.add(poste);const luz=new T.Mesh(new T.BoxGeometry(3,.45,.8),new T.MeshBasicMaterial({color:0xfff2c2}));luz.position.set(x,25.5,z);marco.add(luz);}
      }else if(em.cat==="masp"){
        for(const x of [-17,17])for(const z of [-7,7]){const pilar=new T.Mesh(new T.BoxGeometry(1.6,11,1.6),new T.MeshStandardMaterial({color:0xb52d35}));pilar.position.set(x,5.5,z);marco.add(pilar);}
        const vao=new T.Mesh(new T.BoxGeometry(40,1.2,17),new T.MeshStandardMaterial({color:0xb52d35}));vao.position.y=11;marco.add(vao);
      }else if(em.cat==="copan"){
        for(let k=0;k<5;k++){const andar=new T.Mesh(new T.BoxGeometry(31-k*.8,7,20),new T.MeshStandardMaterial({color:k%2?0xb9b6ae:0xd0ccc2,roughness:.8}));andar.position.set(0,4+k*9,0);marco.add(andar);}
      }else if(em.cat==="ponte"){
        const tabuleiro=new T.Mesh(new T.BoxGeometry(40,1.4,7),new T.MeshStandardMaterial({color:0x9da8b4,metalness:.25}));tabuleiro.position.y=9;marco.add(tabuleiro);
        for(const x of [-9,9]){const torre=new T.Mesh(new T.BoxGeometry(1.6,26,1.6),new T.MeshStandardMaterial({color:0xd6dbe0}));torre.position.set(x,13,0);marco.add(torre);}
        const caboMat=new T.LineBasicMaterial({color:0xdde4eb});for(const x of [-9,9])for(const lado of [-1,1])for(let k=0;k<4;k++){const fimX=x+lado*(k+1)*4.2;const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(x,25,0),new T.Vector3(fimX,10,0)]);marco.add(new T.Line(geo,caboMat));}
      }else if(em.cat==="parque-aquatico"){
        const base=new T.Mesh(new T.PlaneGeometry(b.comp,b.larg),new T.MeshStandardMaterial({color:0x58a66b,roughness:1}));base.rotation.x=-PI/2;base.position.y=.08;marco.add(base);
        for(const [x,z,w,d] of [[-24,-12,32,22],[20,-15,34,24],[-18,20,28,18],[22,19,25,18]]){const borda=new T.Mesh(new T.BoxGeometry(w+2,.65,d+2),new T.MeshStandardMaterial({color:0xe7e5df}));borda.position.set(x,.36,z);marco.add(borda);const agua=new T.Mesh(new T.BoxGeometry(w,.12,d),new T.MeshStandardMaterial({color:0x20a9cf,roughness:.2,metalness:.08}));agua.position.set(x,.72,z);marco.add(agua);}
        for(let i=0;i<5;i++){const torre=new T.Mesh(new T.CylinderGeometry(1.1,1.5,9+i%2*3,12),new T.MeshStandardMaterial({color:0xe6e7e4}));torre.position.set(-35+i*17,5,-31);marco.add(torre);const escorrega=new T.Mesh(new T.TorusGeometry(5+i%3,1.15,8,28,Math.PI*1.25),new T.MeshStandardMaterial({color:[0xe43d36,0xf0c83d,0x248bd0,0x27a46a][i%4],roughness:.35}));escorrega.rotation.set(Math.PI/2,0,i*.38);escorrega.position.set(-35+i*17,7,-15);marco.add(escorrega);}
      }else if(em.cat==="rodeio"){
        const arena=new T.Mesh(new T.CylinderGeometry(31,33,1.4,64),new T.MeshStandardMaterial({color:0xc7a16d,roughness:1}));arena.position.y=.7;marco.add(arena);
        const pista=new T.Mesh(new T.CylinderGeometry(23,23,.12,64),new T.MeshStandardMaterial({color:0xd9bd8d,roughness:1}));pista.position.y=1.48;marco.add(pista);
        for(let i=0;i<48;i++){const a=i*Math.PI/24,x=Math.cos(a)*24,z=Math.sin(a)*24;const poste=new T.Mesh(new T.BoxGeometry(.35,2.4,.35),mat("metal"));poste.position.set(x,2.6,z);marco.add(poste);}
        for(let y=1.8;y<=3.4;y+=.65){const anel=new T.Mesh(new T.TorusGeometry(24,.13,5,64),mat("metal"));anel.rotation.x=Math.PI/2;anel.position.y=y;marco.add(anel);}
        for(let lado of [-1,1])for(let k=0;k<8;k++){const arquib=new T.Mesh(new T.BoxGeometry(46,1.1,4),new T.MeshStandardMaterial({color:0x7b858c}));arquib.position.set(0,2+k*.7,lado*(30+k*2.3));marco.add(arquib);}
        const placaR=new T.Mesh(new T.PlaneGeometry(28,3),new T.MeshBasicMaterial({map:texTexto("BARRETOS · RODEIO","#ffffff","#8a4b28",1024,160,70),toneMapped:false,side:T.DoubleSide}));placaR.position.set(0,8,-39);marco.add(placaR);
      }else if(em.cat==="parque"){
        const gramado=new T.Mesh(new T.PlaneGeometry(b.comp,b.larg),new T.MeshStandardMaterial({color:0x4d8c4c,roughness:1}));gramado.rotation.x=-PI/2;gramado.position.y=.12;marco.add(gramado);
        for(let x=-b.comp/2+6;x<b.comp/2;x+=11)for(let z=-b.larg/2+6;z<b.larg/2;z+=10){const tronco=new T.Mesh(new T.CylinderGeometry(.22,.32,2.4,7),mat("tronco"));tronco.position.set(x,1.2,z);marco.add(tronco);const copa=new T.Mesh(new T.SphereGeometry(2.2,8,7),new T.MeshStandardMaterial({color:0x367b3b}));copa.position.set(x,3.2,z);marco.add(copa);}
      }
      if(["estadio","masp","copan","ponte","parque","parque-aquatico","rodeio"].includes(em.cat))mundo.add(marco);
      // fachada: faixa de vidro, porta e o letreiro virado para a rua
      const frente = (d) => ({ x: b.x - em.rx * (b.larg / 2 + d), z: b.z - em.rz * (b.larg / 2 + d) });
      const rotF = Math.atan2(-em.rx, -em.rz);
      const vid = new T.Mesh(new T.PlaneGeometry(b.comp * 0.8, Math.min(2.6, b.alt * 0.35)), mat("vidro")); const pv = frente(0.03);
      vid.position.set(pv.x, 1.6, pv.z); vid.rotation.y = rotF; mundo.add(vid);
      const larguraL = Math.min(b.comp * 0.85, 4 + em.nome.length * 0.55);
      const letreiro = new T.Mesh(new T.PlaneGeometry(larguraL, 1.5), new T.MeshBasicMaterial({ map: texTexto(em.nome.toUpperCase(), em.letra, em.fundo, 1024, 140, 80), toneMapped: false }));
      const pl = frente(0.08); letreiro.position.set(pl.x, b.alt - 1.1, pl.z); letreiro.rotation.y = rotF; mundo.add(letreiro);
      if (em.cat === "delegacia") {
        const faixa = new T.Mesh(new T.PlaneGeometry(b.comp, 0.6), new T.MeshBasicMaterial({ color: 0x14306b })); const pf = frente(0.05);
        faixa.position.set(pf.x, 3.3, pf.z); faixa.rotation.y = rotF; mundo.add(faixa);
        const t190 = new T.Mesh(new T.PlaneGeometry(2.4, 1.1), new T.MeshBasicMaterial({ map: texTexto("190", "#ffffff", "#c62828", 256, 120, 90), toneMapped: false }));
        const p1 = frente(0.09); t190.position.set(p1.x + Math.cos(b.ang) * (b.comp / 2 - 2), 4.6, p1.z + Math.sin(b.ang) * (b.comp / 2 - 2)); t190.rotation.y = rotF; mundo.add(t190);
        // mastro com a bandeira
        const pm = frente(4.5), mastro = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 9, 8), mat("metal")); mastro.position.set(pm.x - Math.cos(b.ang) * 7, 4.5, pm.z - Math.sin(b.ang) * 7); mundo.add(mastro);
        const band = new T.Mesh(new T.PlaneGeometry(2.1, 1.4), new T.MeshStandardMaterial({ map: texTexto("◆", "#ffd200", "#009c3b", 256, 170, 150), side: T.DoubleSide })); band.position.set(mastro.position.x + 1.1, 8.1, mastro.position.z); mundo.add(band);
      }
      for (const o of em.extras || []) {
        if (o.tipo === "tanque" || o.tipo === "silo") {
          const t = new T.Mesh(new T.CylinderGeometry(o.r, o.r, o.h, 28), new T.MeshStandardMaterial({ color: o.tipo === "silo" ? 0xc9ced4 : 0xf2f2f2, metalness: 0.5, roughness: 0.35 }));
          t.position.set(o.x, o.h / 2, o.z); t.castShadow = true; mundo.add(t);
          const tp = new T.Mesh(new T.ConeGeometry(o.r, o.tipo === "silo" ? 2.2 : 0.8, 28), t.material); tp.position.set(o.x, o.h + (o.tipo === "silo" ? 1.1 : 0.4), o.z); mundo.add(tp);
        } else if (o.tipo === "chamine" || o.tipo === "tocha") {
          const c = new T.Mesh(new T.CylinderGeometry(o.r * 0.7, o.r, o.h, 16), new T.MeshStandardMaterial({ color: o.tijolo ? 0x9c4a2c : o.tipo === "tocha" ? 0xd9d9d9 : 0xb0b0b0, roughness: 0.8 }));
          c.position.set(o.x, o.h / 2, o.z); c.castShadow = true; mundo.add(c);
          for (let k = 1; k <= 2; k++) { const anel = new T.Mesh(new T.CylinderGeometry(o.r * 0.78, o.r * 0.78, 0.5, 16), new T.MeshStandardMaterial({ color: 0xc62828 })); anel.position.set(o.x, o.h - k * 1.4, o.z); mundo.add(anel); }
          if (o.tipo === "tocha") { const chama = new T.Mesh(new T.ConeGeometry(0.9, 3, 10), new T.MeshBasicMaterial({ color: 0xff8a1f })); chama.position.set(o.x, o.h + 1.5, o.z); mundo.add(chama); }
        } else if (o.tipo === "moinho") {
          const torre = new T.Mesh(new T.CylinderGeometry(o.r * 0.6, o.r, o.h, 8), new T.MeshStandardMaterial({ color: 0x8d5a3b, roughness: 0.9 })); torre.position.set(o.x, o.h / 2, o.z); torre.castShadow = true; mundo.add(torre);
          const chapeu = new T.Mesh(new T.ConeGeometry(o.r * 0.75, 3, 8), new T.MeshStandardMaterial({ color: 0x3e2a1e })); chapeu.position.set(o.x, o.h + 1.5, o.z); mundo.add(chapeu);
          const helice = new T.Group(); helice.position.set(o.x - em.rx * (o.r * 0.7), o.h - 0.5, o.z - em.rz * (o.r * 0.7)); helice.rotation.y = rotF;
          for (let k = 0; k < 4; k++) { const pa = new T.Mesh(new T.BoxGeometry(1.1, 7, 0.12), new T.MeshStandardMaterial({ color: 0xf1e6cf })); pa.position.y = 3.6; const braco = new T.Group(); braco.rotation.z = (k * PI) / 2; braco.add(pa); helice.add(braco); }
          mundo.add(helice); moinhos.push(helice);
        }
      }
    }

    // Camelôs e barracas de comércio popular na Rua 25 de Março.
    for(const b of M.camelôs||[]){
      const g=new T.Group();g.position.set(b.x,.02,b.z);g.rotation.y=-b.ang;
      const mesa=new T.Mesh(new T.BoxGeometry(3.2,.18,1.5),new T.MeshStandardMaterial({color:0x80522f}));mesa.position.y=.85;g.add(mesa);
      const lona=new T.Mesh(new T.BoxGeometry(3.6,.12,2.1),new T.MeshStandardMaterial({color:["#d84343","#e9c43c","#287bb7","#278b58"][M.camelôs.indexOf(b)%4],roughness:.8}));lona.position.y=2.35;g.add(lona);
      for(const x of [-1.65,1.65])for(const z of [-.9,.9]){const p=new T.Mesh(new T.CylinderGeometry(.045,.045,2.25,6),mat("metal"));p.position.set(x,1.15,z);g.add(p);}
      mundo.add(g);
    }
    // Praia do Guarujá: faixa de areia seguida pelo mar.
    for(const p of M.praias||[]){
      const areia=new T.Mesh(new T.PlaneGeometry(p.areiaComp,p.areiaLarg),new T.MeshStandardMaterial({color:0xe5cf9a,roughness:1}));areia.rotation.set(-PI/2,-p.ang,0);areia.position.set(p.x,0.06,p.z);mundo.add(areia);
      const mar=new T.Mesh(new T.PlaneGeometry(p.marComp,p.marLarg),new T.MeshStandardMaterial({color:0x238fbd,roughness:.24,metalness:.05}));mar.rotation.set(-PI/2,-p.ang,0);mar.position.set(p.x+Math.sin(p.ang)*(p.areiaLarg/2+p.marLarg/2),-.02,p.z+Math.cos(p.ang)*(p.areiaLarg/2+p.marLarg/2));mundo.add(mar);
    }
    // Praças de bairro com caminhos cruzados, bancos e chafariz central.
    const caminhos = [], bancos = [], agua = [], meioFio = [];
    for (const pr of M.pracas) {
      const local = geo => geo.rotateY(-pr.ang).translate(pr.x,0,pr.z);
      caminhos.push(local(new T.CircleGeometry(7,32).rotateX(-PI/2).translate(0,0.04,0)));
      for (let i=0;i<4;i++) {
        const giro = i*PI/2;
        const peca = g => local(g.rotateY(giro));
        caminhos.push(peca(caixaGeo(16,0.04,3,14,0.01,0)));
        bancos.push(peca(caixaGeo(0.62,0.17,3,6.7,0.5,3.2)),peca(caixaGeo(0.12,0.65,3,7,0.82,3.2)));
        for (const z of [2.2,4.2]) meioFio.push(peca(caixaGeo(0.5,0.45,0.2,6.7,0.22,z)));
      }
      meioFio.push(local(new T.CylinderGeometry(3.4,3.6,0.58,32).translate(0,0.29,0)));
      agua.push(local(new T.CylinderGeometry(3.12,3.12,0.04,32).translate(0,0.6,0)));
      meioFio.push(local(new T.CylinderGeometry(0.32,0.65,1.4,12).translate(0,1,0)),
        local(new T.CylinderGeometry(1.35,0.35,0.44,24).translate(0,1.78,0)));
      agua.push(local(new T.CylinderGeometry(1.2,1.2,0.04,24).translate(0,2.01,0)));
    }
    malha(caminhos,new T.MeshStandardMaterial({color:0xe2c796}));
    malha(meioFio,new T.MeshStandardMaterial({color:0xe7e3d5}),true);
    malha(agua,new T.MeshStandardMaterial({color:0x32bbd0,roughness:0.15}));
    malha(bancos,mat("tronco"),true);
    // ---------- rotatórias ----------
    const discos = [], ilhas = [], guias = [];
    for (const c of M.cidades.filter(c=>c.id!=="sp")) {
      const d = new T.CircleGeometry(M.R_ROT + 4, 48); d.rotateX(-PI / 2); d.translate(c.x, 0.015, c.z); discos.push(d);
      const il = new T.CylinderGeometry(M.ILHA - 0.3, M.ILHA - 0.3, 0.3, 40); il.translate(c.x, 0.15, c.z); ilhas.push(il);
      const gu = new T.CylinderGeometry(M.ILHA, M.ILHA, 0.25, 40, 1, true); gu.translate(c.x, 0.12, c.z); guias.push(gu);
    }
    malha(discos, mAsfalto);
    malha(ilhas, mat("grama"));
    malha(guias, new T.MeshStandardMaterial({ color: 0xe6e2da, side: T.DoubleSide, roughness: 0.8 }));
    // monumento com o nome da cidade no meio da rotatória
    for (const c of M.cidades.filter(c=>c.id!=="sp")) {
      const tx = texTexto(c.nome.toUpperCase(), "#ffffff", "#1d4f91", 1024, 160, 96);
      const g = new T.Group(); g.position.set(c.x, 0, c.z);
      const base = new T.Mesh(new T.BoxGeometry(9, 1.6, 0.6), mat("concreto")); base.position.y = 1.1; g.add(base);
      for (const lado of [1, -1]) {
        const pl = new T.Mesh(new T.PlaneGeometry(8.6, 1.35), new T.MeshBasicMaterial({ map: tx, toneMapped: false }));
        pl.position.set(0, 1.1, lado * 0.31); if (lado < 0) pl.rotation.y = PI; g.add(pl);
      }
      g.rotation.y = -c.estradas[0].ang + PI / 2;
      mundo.add(g);
    }

    // ---------- pátios: postos e centros de entrega ----------
    const patios = [];
    for (const a of M.postos.concat(M.lotes, M.hoteis)) patios.push(plano(a.comp, a.larg + 2, a.x, 0.025, a.z, a.ang));
    for(const p of M.estacionamentosGrandes||[])patios.push(plano(p.comp,p.larg,p.x,.028,p.z,p.ang));
    // ligação do pátio até o acostamento
    for (const a of M.postos.concat(M.lotes, M.hoteis)) {
      const p = M.pontoEm(a.e, a.s), off = a.e.hw * a.lado * (a.lado ? 1 : 1);
      const meioX = (a.x + p.x + p.nx * off * 1) / 2, meioZ = (a.z + p.z + p.nz * off) / 2;
      const dist = Math.hypot(a.x - (p.x + p.nx * off), a.z - (p.z + p.nz * off));
      patios.push(plano(a.comp * 0.8, dist, meioX, 0.022, meioZ, Math.atan2(p.tz, p.tx)));
    }
    malha(patios, mat("concreto"));
    // vagas pintadas
    const linhasVaga = [];
    for (const l of M.lotes) {
      const fx = Math.cos(l.ang), fz = Math.sin(l.ang);
      const d=l.doca;
      for(const sinal of [-1,1]){
        linhasVaga.push(plano(d.comp,.14,d.x-fz*sinal*d.larg/2,.036,d.z+fx*sinal*d.larg/2,d.ang));
        linhasVaga.push(plano(.14,d.larg,d.x+fx*sinal*d.comp/2,.036,d.z+fz*sinal*d.comp/2,d.ang));
      }
      for (let k = 0; k <= 5; k++) {
        const a = -14 + k * 5.6;
        const rx = -fz * l.lado, rz = fx * l.lado;
        linhasVaga.push(plano(0.12, 5.4, l.x + fx * a + rx * 4, 0.035, l.z + fz * a + rz * 4, l.ang));
      }
    }
    for(const v of (M.vagasEstacionamento||[])){const fx=Math.cos(v.ang),fz=Math.sin(v.ang);for(const lado of [-1,1])linhasVaga.push(plano(.11,v.comp,v.x+fx*lado*v.larg/2,.04,v.z+fz*lado*v.larg/2,v.ang));}
    // hotéis: vagas apertadas dos clientes e a vaga do manobrista
    const linhasAmarelas = [];
    for (const h of M.hoteis) {
      const fx = Math.cos(h.ang), fz = Math.sin(h.ang);
      for (const v of h.vagas.concat([h.vagaFunc])) for (const lado of [-1, 1]) {
        const a = (v.larg / 2 + 0.25) * lado;
        linhasVaga.push(plano(0.12, v.comp, v.x + fx * a, 0.035, v.z + fz * a, h.ang));
      }
      // portaria: retângulo amarelo de embarque/desembarque
      const en = h.entrada, rx = h.rx, rz = h.rz;
      for (const b of [-1, 1]) linhasAmarelas.push(plano(en.comp, 0.15, en.x + rx * b * en.larg / 2, 0.036, en.z + rz * b * en.larg / 2, h.ang));
      for (const a of [-1, 1]) linhasAmarelas.push(plano(0.15, en.larg, en.x + fx * a * en.comp / 2, 0.036, en.z + fz * a * en.comp / 2, h.ang));
    }
    malha(linhasVaga, mLinha);
    malha(linhasAmarelas, mAmarela);

    // ---------- postos ----------
    const precoTex = texPlaca(256, 384, (g, w, h) => {
      g.fillStyle = "#074690"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffd200"; g.fillRect(0, 0, w, 90);
      g.fillStyle = "#074690"; g.font = "bold 50px Arial"; g.textAlign = "center"; g.fillText("Ipiranga", w / 2, 62);
      const pr = Precos.lista();
      pr.forEach((p, i) => {
        g.fillStyle = "#fff"; g.textAlign = "left"; g.font = "bold 30px Arial"; g.fillText(p.nome.toUpperCase(), 14, 135 + i * 85);
        g.fillStyle = "#ffd200"; g.textAlign = "right"; g.font = "bold 40px Arial"; g.fillText(p.preco.toFixed(2).replace(".", ","), w - 12, 172 + i * 85);
      });
    });
    for (const p of M.postos) {
      const g = new T.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = -p.ang;
      const teto = new T.Mesh(new T.BoxGeometry(26, 0.6, 12), new T.MeshStandardMaterial({ color: 0xf4f4f4 })); teto.position.y = 5.4; teto.castShadow = true; g.add(teto);
      const faixa = new T.Mesh(new T.BoxGeometry(26.1, 0.35, 12.1), new T.MeshStandardMaterial({ color: 0x074690 })); faixa.position.y = 5.4; g.add(faixa);
      const amarelo = new T.Mesh(new T.BoxGeometry(26.12, 0.93, 12.12), new T.MeshStandardMaterial({ color: 0xffd200 })); amarelo.position.y = 5.92; g.add(amarelo);
      const friso=new T.Mesh(new T.BoxGeometry(26.14,.09,12.14),new T.MeshStandardMaterial({color:0xef4525}));
      friso.position.y=5.49;g.add(friso);
      for(const lado of [-1,1]){
        const logo=new T.Mesh(new T.PlaneGeometry(5,.83),new T.MeshBasicMaterial({map:texTexto("Ipiranga","#074690","#ffd200",768,128,113)}));
        logo.position.set(0,5.96,lado*6.08);logo.rotation.y=lado<0?PI:0;g.add(logo);
      }
      for (const x of [-11, 11]) for (const z of [-4.5, 4.5]) { const c = new T.Mesh(new T.BoxGeometry(0.4, 5.2, 0.4), mat("metal")); c.position.set(x, 2.6, z * p.lado); g.add(c); }
      const luz = new T.Mesh(new T.BoxGeometry(22, 0.05, 9), mat("lampada").clone()); luz.position.y = 5.08; g.add(luz); p.luzMat = luz.material;
      for (const b of p.bombas) {
        const bomba = new T.Group();
        const corpo = new T.Mesh(new T.BoxGeometry(1.2, 1.7, 0.8), new T.MeshStandardMaterial({ color: 0xdedede })); corpo.position.y = 0.95; bomba.add(corpo);
        const ilha = new T.Mesh(new T.BoxGeometry(4.2, 0.2, 1.4), mat("concreto")); ilha.position.y = 0.1; bomba.add(ilha);
        const visor = new T.Mesh(new T.BoxGeometry(1.22, 0.4, 0.5), new T.MeshStandardMaterial({ color: 0x074690, emissive: 0x074690, emissiveIntensity: 0.5 })); visor.position.y = 1.5; bomba.add(visor);
        bomba.position.set(b.x, 0, b.z); bomba.rotation.y = -b.ang + PI / 2; mundo.add(bomba);
      }
      const lj = p.loja;
      const loja = new T.Mesh(new T.BoxGeometry(lj.comp, lj.alt, lj.larg), new T.MeshStandardMaterial({ color: 0xeeeeee })); loja.position.set(lj.x, lj.alt / 2, lj.z); loja.rotation.y = -lj.ang; loja.castShadow = true; mundo.add(loja);
      const letreiro = new T.Mesh(new T.PlaneGeometry(10, 1.2), new T.MeshBasicMaterial({ map: texTexto("CONVENIÊNCIA 24h", "#fff", "#c0392b", 1024, 128, 80), toneMapped: false }));
      const fx = Math.cos(lj.ang), fz = Math.sin(lj.ang), rx = fz * p.lado, rz = -fx * p.lado;
      letreiro.position.set(lj.x + rx * (lj.larg / 2 + 0.05), lj.alt - 0.8, lj.z + rz * (lj.larg / 2 + 0.05));
      letreiro.rotation.y = Math.atan2(rx, rz); mundo.add(letreiro);
      // totem com os preços
      const tq = M.pontoEm(p.e, p.s), tOff = (p.e.hw + 3) * p.lado;
      const totem = new T.Group(); totem.position.set(tq.x + tq.nx * tOff + Math.cos(p.ang) * -16, 0, tq.z + tq.nz * tOff + Math.sin(p.ang) * -16);
      const haste = new T.Mesh(new T.BoxGeometry(0.4, 6, 0.4), mat("metal")); haste.position.y = 3; totem.add(haste);
      for (const lado of [1, -1]) { const pl = new T.Mesh(new T.PlaneGeometry(2.2, 3.3), new T.MeshBasicMaterial({ map: precoTex, toneMapped: false })); pl.position.set(0, 4.6, lado * 0.22); if (lado < 0) pl.rotation.y = PI; totem.add(pl); }
      totem.rotation.y = -p.ang; mundo.add(totem);
      mundo.add(g);
    }
    // centros de entrega
    for (const l of M.lotes) {
      const gp = l.galpao;
      const gal = new T.Mesh(new T.BoxGeometry(gp.comp, gp.alt, gp.larg), new T.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.7 }));
      gal.position.set(gp.x, gp.alt / 2, gp.z); gal.rotation.y = -gp.ang; gal.castShadow = true; mundo.add(gal);
      const fx = Math.cos(l.ang), fz = Math.sin(l.ang), rx = -fz * l.lado, rz = fx * l.lado;
      const let2 = new T.Mesh(new T.PlaneGeometry(14, 1.6), new T.MeshBasicMaterial({ map: texTexto("ENTREGAS · " + l.cidade.nome.toUpperCase(), "#fff", "#e67e22", 1024, 120, 64), toneMapped: false }));
      let2.position.set(gp.x - rx * (gp.larg / 2 + 0.05), gp.alt - 1.2, gp.z - rz * (gp.larg / 2 + 0.05));
      let2.rotation.y = Math.atan2(-rx, -rz); mundo.add(let2);
    }
    const giroflexParados = [];
    for (const c of M.estacionados) {
      const v = MD.criarVeiculo(c.modelo, c.cor, { giroflex: c.giroflex }); v.grupo.position.set(c.x, 0, c.z); v.grupo.rotation.y = -c.ang; mundo.add(v.grupo);
      c.ocultar=(oculto=true)=>{v.grupo.visible=!oculto;};
      if (v.giro) giroflexParados.push(v.giro);
    }

    // ---------- prédios (5 variantes, geometria junta) ----------
    const porVar = {};
    for (const b of M.predios) (porVar[b.variante] = porVar[b.variante] || []).push(uvMundo(caixaGeo(b.comp, b.alt, b.larg, b.x, b.alt / 2, b.z, 0, -b.ang), 12, true));
    const matsPredio = [];
    for (const v in porVar) {
      const dia = texFachada(Number(v), false), noite = texFachada(Number(v), true);
      const m = new T.MeshStandardMaterial({ map: dia.map, emissiveMap: noite.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.85 });
      matsPredio.push(m);
      malhaSetorizada(porVar[v], m, true, true, mundo, 1600);
    }

    // Uma geometria por componente, instanciada por cidade para descartar bairros distantes.
    {
      const paredes = [caixaGeo(10,3.3,9,0,1.65,0)], telhas = [], portas = [], janelas = [], molduras = [];
      for (const lado of [-1,1]) {
        telhas.push(caixaGeo(5.65,0.22,10,lado*2.65,3.83,0,-lado*0.25));
        molduras.push(caixaGeo(2.42,1.58,0.16,lado*3,1.8,4.52));
        janelas.push(caixaGeo(2.16,1.32,0.1,lado*3,1.8,4.61));
        molduras.push(caixaGeo(0.08,1.35,0.08,lado*3,1.8,4.68));
      }
      portas.push(caixaGeo(1.38,2.55,0.18,0,1.27,4.51));
      telhas.push(caixaGeo(2.6,0.13,1.6,0,2.77,5.1));
      const topo = new T.Shape();
      topo.moveTo(-5,3.3); topo.lineTo(0,4.55); topo.lineTo(5,3.3);
      paredes.push(new T.ExtrudeGeometry(topo,{depth:9,bevelEnabled:false}).translate(0,0,-4.5));
      const tinta = color => new T.MeshStandardMaterial({color,roughness:0.88});
      const paleta = [0xffe5ab,0x90c6bc,0xf1b397,0xe9e6db].map(cor=>new T.Color(cor));
      const componentes = [[paredes,tinta(0xffffff)],[telhas,tinta(0xae492d)],
        [portas,tinta(0x653820)],[janelas,mat("vidro")],[molduras,mat("branco")]];
      for (const [partes,material] of componentes) {
        const geometria = fundir(partes);
        for (const cidade of M.cidades) {
          const lotes = M.casas.filter(b=>!b.terreno && b.cidade===cidade.id && (partes!==telhas || b.andares!==2));
          if (!lotes.length) continue;
          const bloco = new T.InstancedMesh(geometria,material,lotes.length);
          lotes.forEach((b,i)=>{
            bloco.setMatrixAt(i,new T.Matrix4().makeRotationY(-b.ang).setPosition(b.x,0,b.z));
            if (partes===paredes) bloco.setColorAt(i,paleta[b.cor]);
          });
          bloco.castShadow = q !== "baixo" && (partes===paredes || partes===telhas);
          bloco.receiveShadow = true;
          mundo.add(bloco);
        }
      }
      // Parte das casas recebe segundo pavimento, laje/telhado e janelas alinhadas.
      const piso2=caixaGeo(9.8,3.05,8.8,0,4.92,0),telhado2=caixaGeo(10.35,.24,9.35,0,6.58,0);
      const janelas2=fundir([caixaGeo(2.15,1.05,.12,-2.65,5.05,4.48),caixaGeo(2.15,1.05,.12,2.65,5.05,4.48),
        caixaGeo(2.15,1.05,.12,-2.65,5.05,-4.48),caixaGeo(2.15,1.05,.12,2.65,5.05,-4.48)]);
      for(const cidade of M.cidades){const lotes=M.casas.filter(b=>b.andares===2&&b.cidade===cidade.id);if(!lotes.length)continue;
        const paredes2=new T.InstancedMesh(piso2,new T.MeshStandardMaterial({color:0xffffff,roughness:.88}),lotes.length);
        const coberturas=new T.InstancedMesh(telhado2,new T.MeshStandardMaterial({color:0x9b4932,roughness:.9}),lotes.length);
        const vidros2=new T.InstancedMesh(janelas2,mat("vidro"),lotes.length);
        lotes.forEach((b,i)=>{const matriz=new T.Matrix4().makeRotationY(-b.ang).setPosition(b.x,0,b.z);paredes2.setMatrixAt(i,matriz);coberturas.setMatrixAt(i,matriz);vidros2.setMatrixAt(i,matriz);paredes2.setColorAt(i,paleta[b.cor]);});
        paredes2.castShadow=coberturas.castShadow=q!=="baixo";paredes2.receiveShadow=true;coberturas.receiveShadow=true;mundo.add(paredes2,coberturas,vidros2);
      }
    }

    // Um lote de instâncias por material e setor. Somente os portões próximos se movem.
    const atualizarBairros=(()=>{
      const cubo=new T.BoxGeometry(), cilindro=new T.CylinderGeometry(.5,.45,1,10);
      const simples=new T.MeshLambertMaterial();
      function padrao(tipo){
        const mapa=texturaCanvas(256,128,g=>{
          g.fillStyle="#fff";g.fillRect(0,0,256,128);
          if(tipo==="ferro"||tipo==="chapa"){
            g.fillStyle=tipo==="ferro"?"#383838":"#b0b0b0";
            for(let i=0;i<256;i+=12)g.fillRect(i,0,tipo==="ferro"?6:2,128);
            for(const y of [0,26,99,124])g.fillRect(0,y,256,4);
          }else{
            const w=tipo==="bloco"?40:24,h=w/2;
            g.fillStyle="#bfbfbf";
            for(let y=0;y<128;y+=h){
              g.fillRect(0,y,256,1.6);
              for(let x=(y/h%2)*w/2;x<256;x+=w)g.fillRect(x,y,1.5,h);
            }
          }
        });
        return new T.MeshLambertMaterial({map:mapa});
      }
      const tijolo=padrao("tijolo"),bloco=padrao("bloco"),ferro=padrao("ferro"),chapa=padrao("chapa");
      const cores=[0xcf7044,0xa49d90,0xe7c681,0x76b6b0,0xe6d9c6,0xe99480,0xa7bf88,0x8ca8c7];
      const setores=[],aux=new T.Object3D(),tinta=new T.Color();
      function setor(x,z,ang,raio){
        const grupo=new T.Group(),portoes=[],lotes=new Map();
        grupo.position.set(x,0,z);grupo.rotation.y=-ang;mundo.add(grupo);
        setores.push({x,z,raio,grupo,portoes});
        function por(u,y,v,w,h,d,cor,material=simples,a=0,automatico=false){
          if(!lotes.has(material))lotes.set(material,[]);
          const lista=lotes.get(material);
          aux.position.set(u,y,v);aux.rotation.set(0,-a,0);aux.scale.set(w,h,d);aux.updateMatrix();
          lista.push({matriz:aux.matrix.clone(),cor,automatico});
          return aux;
        }
        function terminar(){
          for(const [material,lista] of lotes){
            const inst=new T.InstancedMesh(material===agua?cilindro:cubo,material,lista.length);
            lista.forEach(({matriz,cor,automatico},i)=>{
              inst.setMatrixAt(i,matriz);inst.setColorAt(i,tinta.setHex(cor));
              if(automatico)portoes.push({inst,i,x:x+matriz.elements[12],z:z+matriz.elements[14],y:matriz.elements[13]});
            });
            inst.receiveShadow=true;grupo.add(inst);
          }
        }
        return {grupo,por,terminar};
      }
      const agua=new T.MeshLambertMaterial(),quadras=new Map();
      for(const {b,i,lado,h,partes} of M.muros){
        const x=160*Math.floor(b.x/160)+80,z=160*Math.floor(b.z/160)+80,key=x+","+z;
        if(!quadras.has(key))quadras.set(key,setor(x,z,0,q==="baixo"?245:365));
        const {por}=quadras.get(key),t=i*13%cores.length;
        if(i%4===1){
          const u=-lado*3,v=8.55,xl=b.x-x+u*Math.cos(b.ang)-v*Math.sin(b.ang),zl=b.z-z+u*Math.sin(b.ang)+v*Math.cos(b.ang);
          por(xl,.48,zl,.53,.92,.48,0x225b53,simples,b.ang);
          por(xl,.97,zl,.62,.1,.55,0x243333,simples,b.ang);
        }
        for(const p of partes)por(p.x-x,h/2,p.z-z,p.comp,h,p.larg,cores[t],t===0?tijolo:t===1?bloco:simples,b.ang);
        for(const u of [0,2.98*lado]){
          const alt=u?2.08:1.92;
          por(b.x-x+u*Math.cos(b.ang)-7.94*Math.sin(b.ang),alt/2,b.z-z+u*Math.sin(b.ang)+7.94*Math.cos(b.ang),
            u?3.8:1.6,alt,.09,[0x455259,0xe6dfce,0x754332,0x536966,0x313438][i%5],i%3?chapa:ferro,b.ang,true);
        }
      }
      for(const s of quadras.values())s.terminar();
      for(const m of M.morros){
        const {grupo,por,terminar}=setor(m.box.x,m.box.z,m.ang,670);
        const verts=[],tons=[];
        function faixa(a,b,l,r,cor,offset=0){
          tinta.setHex(cor);
          for(const [u,v] of [[a,l],[a,r],[b,r],[a,l],[b,r],[b,l]]){
            verts.push(u,m.altura(u,v)+offset,v);tons.push(tinta.r,tinta.g,tinta.b);
          }
        }
        const cortes=[0,32,56,68,92,104,128,140,164,184,232];
        for(let i=1;i<cortes.length;i++){
          const a=cortes[i-1],b=cortes[i];
          for(const [l,r] of [[-66,-46],[-46,46],[46,66]])faixa(a,b,l,r,l===-46?0xba9268:0x818d4c,.018);
          if(a>=32&&a<164&&b-a===24){
            for(const k of [-1,1])for(let j=0;j<24;j+=.5){
              const y=m.nivel(a+j+.5);
              por(a+j+.25,y-.07,k*16.7,.5,.2,2.4,0xccc1ae);
            }
          }
        }
        for(const r of m.vias){
          const cor=r.terra?0xa96b40:0xaba9a1;
          if(r.u===r.a)faixa(r.u-r.hw,r.u+r.hw,r.v,r.b,cor,.065);
          else for(let i=1;i<cortes.length;i++){
            const a=Math.max(cortes[i-1],r.u),b=Math.min(cortes[i],r.a);
            if(a<b)faixa(a,b,r.v-r.hw,r.v+r.hw,cor,.05);
          }
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));
        geo.setAttribute("color",new T.Float32BufferAttribute(tons,3));geo.computeVertexNormals();
        grupo.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})));
        function placa(txt,u,y,v,w,h,rot){
          const map=texTexto(txt,"#fffada",txt==="BAR DA LAJE"?"#a43927":"#116359",512,96,Math.min(58,785/txt.length));
          const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
          p.position.set(u,y,v);p.rotation.y=rot;grupo.add(p);
        }
        for(const b of m.casas){
          const {u,v,comp:w,larg:d,seed:s,frente:k,loja}=b;
          const y=m.nivel(u),h=b.alt,top=y+h,f=v+k*(d/2+.06),t=s%8;
          por(u,y+h/2-.45,v,w,h+.9,d,cores[t],t<1||s%7===0?tijolo:t===1?bloco:simples);
          por(u,top,v,w+.38,.22,d+.42,0xbeb5a1,s%3===1?chapa:simples);
          // Marquise de entrada e soleira nivelada no aclive.
          por(u-1.5,y+2.29,f+k*.31,loja?3.4:1.65,.12,.81,loja?0xe5a72d:0xc6bca7);
          por(u-1.5,y-.28,f+k*.28,loja?3.1:1.5,.44,.68,0x908574);
          por(u-1.5,y+1,f,loja?2.9:1.22,2.28,.13,0x604032,loja?ferro:chapa);
          for(const j of h>5?[0,2.9]:[0]){
            por(u+1.35,y+1.6+j,f,2,1.36,.18,0xe9e3ca);
            por(u+1.35,y+1.6+j,f+k*.1,1.8,1.16,.09,0x345263,ferro);
          }
          if(loja)placa(loja,u,y+2.9,f+k*.13,w-.2,.88,k>0?0:PI);
          if(s%3!==1){
            por(u+1,top+.64,v-.8,1.7,1.14,1.7,0x22558b,agua);
            por(u+1,top+1.26,v-.8,1.85,.14,1.85,0x17395a,agua);
          }
          if(s%5===0)for(const a of [-1,1])por(u+a*2.7,top+.65,v, .19,1.4,.19,0x81776a);
          if(!loja&&s%2)por(u+1.45,y+.36,f+k*.22,3.2,1.15,.18,0xa8947e,bloco);
        }
        const fios=[];
        for(const k of [-1,1])for(let u=32;u<=176;u+=36){
          const v=k*5.35,y=m.nivel(u);
          por(u,y+4,v,.22,8,.22,0x76685b);por(u,y+7.6,v,.16,.14,2,0x473f35);
          if(u<170)for(const l of [-.7,0,.7])for(let j=0;j<4;j++)for(const t of [j/4,(j+1)/4])
            fios.push(u+36*t,y+7.7+m.subida*t-3*t*(1-t),v+l);
        }
        const linhas=new T.BufferGeometry();linhas.setAttribute("position",new T.Float32BufferAttribute(fios,3));
        grupo.add(new T.LineSegments(linhas,new T.LineBasicMaterial({color:0x222222})));
        placa(m.nome,18,5.7,0,8,1.35,-PI/2);
        for(const v of [-4.7,4.7])por(18,3.25,v,.16,6.5,.16,0x595a54);
        por(18,6.44,0,.18,.18,9.6,0x595a54);
        terminar();
      }
      return (c,pe,remotos,dt)=>{
        const foco=pe||c;
        for(const s of setores){
          const d=(s.x-foco.x)**2+(s.z-foco.z)**2;
          s.grupo.visible=d<s.raio*s.raio;
          if(d>150*150)continue;
          for(const p of s.portoes){
            if(!p.aberto && (Math.abs(p.x-foco.x)>26||Math.abs(p.z-foco.z)>26))continue;
            const perto=o=>Math.abs(o.x-p.x)<6&&Math.abs(o.z-p.z)<6;
            const base=M.alturaUrbana(p.x,p.z);
            const alvo=base+(perto(c)||pe&&perto(pe)||remotos.some(perto)?-p.y-.1:p.y);
            const a=p.inst.instanceMatrix,idx=p.i*16+13;
            if(Math.abs(a.array[idx]-alvo)<.001)continue;
            a.array[idx]+=Math.sign(alvo-a.array[idx])*Math.min(Math.abs(alvo-a.array[idx]),dt*12);
            p.aberto=Math.abs(a.array[idx]-base-p.y)>.001;
            a.needsUpdate=true;
          }
        }
      };
    })();

    // ---------- hotéis: prédio, letreiro, marquise e placas pintadas no chão ----------
    const matHotel = new T.MeshStandardMaterial({ map: texFachada(4, false).map, emissiveMap: texFachada(4, true).emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6, color: 0xf3e6cf });
    matsPredio.push(matHotel);
    malha(M.hoteis.map((h) => { const b = h.predio; return uvMundo(caixaGeo(b.comp, b.alt, b.larg, b.x, b.alt / 2, b.z, 0, -b.ang), 12, true); }), matHotel, true);
    const texChao = (t) => texTexto(t, "#f2c200", "rgba(0,0,0,0)", 1024, 160, 110);
    for (const h of M.hoteis) {
      const b = h.predio, rx = h.rx, rz = h.rz, fx = Math.cos(h.ang), fz = Math.sin(h.ang);
      const frente = (dist) => ({ x: b.x - rx * (b.larg / 2 + dist), z: b.z - rz * (b.larg / 2 + dist) });
      const nome = new T.Mesh(new T.PlaneGeometry(18, 2.4), new T.MeshBasicMaterial({ map: texTexto("★★★★ " + h.nome.toUpperCase(), "#ffe9a8", "#5b1a2b", 1536, 200, 96), toneMapped: false }));
      const pn = frente(0.06); nome.position.set(pn.x, b.alt - 2, pn.z); nome.rotation.y = Math.atan2(-rx, -rz); mundo.add(nome);
      // marquise sobre a portaria (só visual, alta o bastante para não bater)
      const en = h.entrada, prof = 12 - 4.2;
      const mq = new T.Mesh(new T.BoxGeometry(9, 0.35, prof), new T.MeshStandardMaterial({ color: 0x5b1a2b, roughness: 0.5 }));
      mq.position.set(en.x + rx * (prof / 2 - 1.4), 3.9, en.z + rz * (prof / 2 - 1.4)); mq.rotation.y = -h.ang; mq.castShadow = true; mundo.add(mq);
      const luzMq = new T.Mesh(new T.BoxGeometry(8, 0.05, prof - 1), mat("lampada").clone()); luzMq.position.copy(mq.position); luzMq.position.y = 3.7; luzMq.rotation.y = -h.ang; mundo.add(luzMq);
      h.luzMat = luzMq.material;
      // escritos no chão
      const esc = (texto, x, z, w) => { const m = new T.Mesh(new T.PlaneGeometry(w, w * 0.16), new T.MeshBasicMaterial({ map: texChao(texto), transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.rotation.z = -h.ang + (h.lado > 0 ? PI : 0); m.position.set(x, 0.04, z); mundo.add(m); };
      esc("EMBARQUE", en.x - rx * 2.6, en.z - rz * 2.6, 5);
      esc("MANOBRISTA", h.vagaFunc.x - rx * 3.6, h.vagaFunc.z - rz * 3.6, 4.5);
      // placa na beira da estrada
      const pp = M.pontoEm(h.e, h.s), off = (h.e.hw + 3) * h.lado;
      const totem = new T.Group(); totem.position.set(pp.x + pp.nx * off - fx * 18, 0, pp.z + pp.nz * off - fz * 18);
      const haste = new T.Mesh(new T.BoxGeometry(0.3, 4.2, 0.3), mat("metal")); haste.position.y = 2.1; totem.add(haste);
      for (const l of [1, -1]) { const pl = new T.Mesh(new T.PlaneGeometry(3.4, 1.4), new T.MeshBasicMaterial({ map: texTexto("🏨 HOTEL · MANOBRISTA", "#fff", "#5b1a2b", 768, 300, 70), toneMapped: false })); pl.position.set(0, 3.8, l * 0.17); if (l < 0) pl.rotation.y = PI; totem.add(pl); }
      totem.rotation.y = -h.ang; mundo.add(totem);
    }

    // ---------- campos ----------
    const canaLados = [], canaTopo = [], pastos = [], terras = [];
    for (const f of M.campos) {
      if(f.tipo==="cana" && M.morros.some(m=>{
        const p=m.ponto(126,0);
        return Math.abs(f.x-p.x)<f.comp/2+128 && Math.abs(f.z-p.z)<f.larg/2+108;
      }))continue;
      if (f.tipo === "cana") { canaLados.push(uvMundo(caixaGeo(f.comp, .22, f.larg, f.x, .11, f.z), 8)); canaTopo.push(uvMundo(plano(f.comp, f.larg, f.x, .23, f.z), 16)); }
      else if (f.tipo === "pasto" || f.tipo === "laranja") pastos.push(uvMundo(plano(f.comp, f.larg, f.x, 0.01, f.z), 20));
      else terras.push(uvMundo(plano(f.comp, f.larg, f.x, 0.01, f.z), 20));
    }
    malha(canaLados, mat("terra"), false);
    malha(canaTopo, mat("terra"), false);
    // Fileiras de cana com colmos e folhas; instanciadas para manter o mapa leve.
    {
      const limite=q==="baixo"?850:q==="medio"?1650:2450;
      const geoCana=fundir([new T.CylinderGeometry(.045,.065,2.05,5).translate(0,1.025,0),
        new T.ConeGeometry(.035,.95,4).rotateZ(.32).translate(.09,1.45,0),
        new T.ConeGeometry(.035,.9,4).rotateZ(-.34).translate(-.08,1.38,.025)]);
      const inst=new T.InstancedMesh(geoCana,new T.MeshStandardMaterial({color:0x648d3b,roughness:.94}),limite),d=new T.Object3D(),c=new T.Color();let n=0;
      for(const f of M.campos){if(f.tipo!=="cana")continue;const a=f.ang||0,ca=Math.cos(a),sa=Math.sin(a);
        for(let u=-f.comp/2+2;u<f.comp/2-2&&n<limite;u+=1.65)for(let v=-f.larg/2+2;v<f.larg/2-2&&n<limite;v+=1.35){
          const x=f.x+u*ca-v*sa+(Math.sin(n*4.7)*.12),z=f.z+u*sa+v*ca+(Math.cos(n*3.1)*.12);
          d.position.set(x,M.alturaMorro(x,z)+.22,z);d.rotation.set(0,(n%7)*.08,Math.sin(n*2.3)*.045);const h=.82+(n%5)*.065;d.scale.set(.85,h,.85);d.updateMatrix();inst.setMatrixAt(n,d.matrix);
          inst.setColorAt(n,c.setHSL(.25+(n%7)*.004,.43,.29+(n%4)*.018));n++;
        }if(n>=limite)break;
      }inst.count=n;inst.castShadow=q!=="baixo";inst.receiveShadow=true;mundo.add(inst);
    }
    malha(pastos, mat("pasto"), false);
    malha(terras, mat("terra"), false);

    // ---------- árvores (instâncias) ----------
    const dummy = new T.Object3D();
    // Copas com nível de detalhe proporcional à qualidade gráfica.
    // A quantidade de árvores permanece igual; reduzimos polígonos por árvore.
    const copaComumPartes=[
      new T.SphereGeometry(1.45,q==="baixo"?5:6,q==="baixo"?3:4).scale(1.12,.92,1).translate(0,3.15,0)
    ];
    if(q!=="baixo")copaComumPartes.push(
      new T.SphereGeometry(1.18,5,4).scale(1,1.08,1).translate(-.72,3.72,.12)
    );
    if(q==="ultra")copaComumPartes.push(
      new T.SphereGeometry(1.05,6,4).scale(1,1.12,1).translate(.48,4.15,.22)
    );
    const tiposArvore = {
      comum: { tronco: new T.CylinderGeometry(.14,.24,2.65,5).translate(0,1.325,0), copa: fundir(copaComumPartes), mt:"tronco", mc:"folhas" },
      laranja: { tronco: new T.CylinderGeometry(.1,.15,.9,5).translate(0,.45,0), copa: new T.SphereGeometry(1.5,6,4).scale(1,.85,1).translate(0,1.8,0), mt:"tronco", mc:"laranjeira" },
      eucalipto: { tronco: new T.CylinderGeometry(.12,.2,11,5).translate(0,5.5,0), copa: new T.SphereGeometry(1.6,6,4).scale(1,2.2,1).translate(0,11,0), mt:"troncoClaro", mc:"eucalipto" },
    };    // Árvores de calçada no lado oposto à garagem.
    const passeios=[];
    for(const {i,b,lado} of M.muros){
      if(i%7!==2)continue;
      const u=-lado*3.8,x=b.x+u*Math.cos(b.ang)-10*Math.sin(b.ang),z=b.z+u*Math.sin(b.ang)+10*Math.cos(b.ang);
      if(!M.postes.some(p=>(x-p.x)**2+(z-p.z)**2<3))
        passeios.push({x,z,s:.77+i%4*.075});
    }
    // Grade espacial: evita árvores sobre construções sem comparar milhares de pares.
    const gradeObstaculos=new Map(),celulaArvore=12;
    for(const o of M.circulos){
      if(o.tipo==="arvore"||o.tipo==="rotatoria")continue;
      const chave=Math.floor(o.x/celulaArvore)+":"+Math.floor(o.z/celulaArvore);
      if(!gradeObstaculos.has(chave))gradeObstaculos.set(chave,[]);
      gradeObstaculos.get(chave).push(o);
    }
    function bloqueiaArvore(x,z,raio){
      const cx=Math.floor(x/celulaArvore),cz=Math.floor(z/celulaArvore);
      for(let ix=cx-1;ix<=cx+1;ix++)for(let iz=cz-1;iz<=cz+1;iz++){
        const perto=gradeObstaculos.get(ix+":"+iz)||[];
        for(const o of perto)if(Math.hypot(o.x-x,o.z-z)<(o.r||.5)+raio)return true;
      }
      return false;
    }
    for (const tipo in tiposArvore) {
      const candidatas = M.arvores.filter((a) => a.tipo === tipo && Number.isFinite(a.x) && Number.isFinite(a.z));
      if(tipo==="comum")candidatas.push(...passeios);
      const lista=[],ocupadas=new Map(),minimo=tipo==="eucalipto"?5.5:tipo==="laranja"?5:4.2;
      for(const a of candidatas){
        const escala=a.s||1;
        const via=M.localizarRua(a.x,a.z),rod=M.localizar(a.x,a.z,2);
        if((via&&via.dist<via.e.hw+1.4)||(rod&&rod.dist<rod.e.hw+1.4))continue;
        if(bloqueiaArvore(a.x,a.z,1.6*escala))continue;
        const cx=Math.floor(a.x/celulaArvore),cz=Math.floor(a.z/celulaArvore);
        let proxima=false;
        for(let ix=cx-1;ix<=cx+1&&!proxima;ix++)for(let iz=cz-1;iz<=cz+1&&!proxima;iz++)
          for(const b of ocupadas.get(ix+":"+iz)||[])if((b.x-a.x)**2+(b.z-a.z)**2<minimo*minimo){proxima=true;break;}
        if(proxima)continue;
        const chave=cx+":"+cz;
        if(!ocupadas.has(chave))ocupadas.set(chave,[]);
        ocupadas.get(chave).push(a);lista.push(a);
      }
      if (!lista.length) continue;
      const t = tiposArvore[tipo];
      // Divide as árvores em setores espaciais para o Three.js descartar
      // lotes inteiros fora da câmera, sem remover vegetação do mapa.
      const tamanhoSetor=600, setores=new Map();
      const passoArvore=q==="ultra"?2:q==="alto"?3:q==="medio"?4:5; const arvoresVisiveis=lista.filter((_,i)=>i%passoArvore===0);
      for(const a of arvoresVisiveis){
        const sx=Math.floor(a.x/tamanhoSetor),sz=Math.floor(a.z/tamanhoSetor),chave=sx+":"+sz;
        if(!setores.has(chave))setores.set(chave,{sx,sz,itens:[]});
        setores.get(chave).itens.push(a);
      }
      for(const setor of setores.values()){
        const cx=(setor.sx+.5)*tamanhoSetor,cz=(setor.sz+.5)*tamanhoSetor;
        const itens=setor.itens;
        const tr=new T.InstancedMesh(t.tronco,mat(t.mt),itens.length);
        const cp=new T.InstancedMesh(t.copa,mat(t.mc),itens.length);
        tr.position.set(cx,0,cz);cp.position.set(cx,0,cz);
        itens.forEach((a,i)=>{
          dummy.position.set(a.x-cx,M.alturaMorro(a.x,a.z),a.z-cz);
          dummy.rotation.set(0,(i*1.7)%6.28,0);dummy.scale.setScalar(a.s);dummy.updateMatrix();
          tr.setMatrixAt(i,dummy.matrix);cp.setMatrixAt(i,dummy.matrix);
          cp.setColorAt(i,new T.Color().setRGB(.73+i%5*.065,.8+i%4*.065,.7+i%6*.05));
        });
        for(const im of [tr,cp]){
          im.castShadow=q!=="baixo";im.frustumCulled=true;
          if(im.computeBoundingSphere)im.computeBoundingSphere();
          mundo.add(im);
        }
        lotesArvores.push({x:cx,z:cz,meshes:[tr,cp]});
      }
    }

    // ---------- palmeiras urbanas (avenidas e calçadas) ----------
    // Vegetação ornamental inspirada em cidades do interior paulista; apenas visual,
    // instanciada para manter o custo baixo e sem alterar colisões ou rotas.
    {
      const locais=[], porCidade=new Map();
      for(const r of M.ruas){
        if(r.L<95)continue;
        const idCidade=r.cidade.id; if((porCidade.get(idCidade)||0)>=7)continue;
        for(let s=38;s<r.L-30;s+=68){
          if(r.cortes?.some(k=>Math.abs(k.s-s)<16))continue;
          const lado=(Math.floor(s/68)+r.cidade.porte)%2?1:-1;
          const off=(r.hw+1.75)*lado;
          const x=r.x0+r.tx*s+r.nx*off,z=r.z0+r.tz*s+r.nz*off;
          if(M.postes.some(p=>(p.x-x)**2+(p.z-z)**2<36))continue;
          if(M.empresas.some(e=>Math.hypot(e.x-x,e.z-z)<18))continue;
          if(M.casas?.some(c=>Math.hypot(c.x-x,c.z-z)<12))continue;
          if(locais.some(p=>(p.x-x)**2+(p.z-z)**2<42*42))continue;
          locais.push({x,z});
          if(locais.length>=42)break;
        }
        if(locais.length>=42)break;
      }
      if(locais.length){
        const tronco=new T.InstancedMesh(new T.CylinderGeometry(.2,.34,6.4,7),new T.MeshStandardMaterial({color:0x765137,roughness:1}),locais.length);
        const folhasGeo=new T.CylinderGeometry(.035,.17,4.4,5);
        const folhas=new T.InstancedMesh(folhasGeo,new T.MeshStandardMaterial({color:0x287447,roughness:.92,side:T.DoubleSide}),locais.length*7);
        const d=new T.Object3D();
        locais.forEach((p,i)=>{
          d.position.set(p.x,M.alturaMorro(p.x,p.z)+3.2,p.z);d.rotation.set(0,0,0);d.scale.set(1,1,1);d.updateMatrix();tronco.setMatrixAt(i,d.matrix);
          for(let k=0;k<7;k++){
            const a=k*Math.PI*2/7+(i%3)*.2;
            d.position.set(p.x+Math.cos(a)*.65,M.alturaMorro(p.x,p.z)+5.65-Math.sin(k*1.7)*.18,p.z+Math.sin(a)*.65);
            d.rotation.set(Math.cos(a)*.18, -a, Math.sin(a)*1.12);
            d.scale.set(1,1,1);d.updateMatrix();folhas.setMatrixAt(i*7+k,d.matrix);
          }
        });
        tronco.castShadow=folhas.castShadow=q!=="baixo";tronco.receiveShadow=folhas.receiveShadow=true;
        mundo.add(tronco,folhas);
      }
    }
    // ---------- vegeta??o rasteira rural (inst?ncias leves) ----------
    // Touceiras de capim e moitas d?o escala ao pasto sem criar milhares de meshes individuais.
    {
      const limite=q==="baixo"?650:q==="medio"?1350:2100;
      const passo=q==="baixo"?18:q==="medio"?13:10.5;
      const capimGeo=fundir([
        new T.ConeGeometry(.13,.78,4).translate(0,.39,0),
        new T.ConeGeometry(.12,.66,4).rotateZ(.34).translate(.13,.32,0),
        new T.ConeGeometry(.11,.7,4).rotateZ(-.31).translate(-.12,.35,.04),
        new T.ConeGeometry(.10,.58,4).rotateX(.28).translate(.03,.29,-.13)
      ]);
      const capimMat=new T.MeshStandardMaterial({color:0x9aa85a,roughness:1});
      const capim=new T.InstancedMesh(capimGeo,capimMat,limite), d=new T.Object3D(), cor=new T.Color();
      let n=0, semente=0;
      for(const f of M.campos){
        if(f.tipo!=="pasto")continue;
        for(let x=-f.comp/2+5;x<f.comp/2-4 && n<limite;x+=passo){
          for(let z=-f.larg/2+5;z<f.larg/2-4 && n<limite;z+=passo){
            const k=++semente, jx=Math.sin(k*12.9898)*1.8, jz=Math.cos(k*7.233)*1.8;
            d.position.set(f.x+x+jx,M.alturaMorro(f.x+x+jx,f.z+z+jz)+.02,f.z+z+jz);
            d.rotation.set(0,(k*2.399)%6.283,0);
            const h=.68+((Math.sin(k*4.17)+1)*.5)*.58;
            d.scale.set(.78+((Math.cos(k*2.31)+1)*.5)*.42,h,.78+((Math.sin(k*8.13)+1)*.5)*.42);
            d.updateMatrix();capim.setMatrixAt(n,d.matrix);
            const tom=.88+((Math.sin(k*3.71)+1)*.5)*.22;
            capim.setColorAt(n,cor.setRGB(tom,Math.min(1,tom*1.02),tom*.72));n++;
          }
        }
        if(n>=limite)break;
      }
      capim.count=n;capim.castShadow=false;capim.receiveShadow=false;mundo.add(capim);

      // Moitas baixas irregulares nas bordas dos pastos, sem bloquear as pistas.
      const maxMoitas=q==="baixo"?90:q==="medio"?170:260;
      const moitaGeo=fundir([
        new T.IcosahedronGeometry(.72,1).scale(1.15,.78,1).translate(-.42,.48,0),
        new T.IcosahedronGeometry(.78,1).scale(1,.82,.92).translate(.38,.52,.12),
        new T.IcosahedronGeometry(.56,1).scale(1.1,.9,1).translate(0,.82,-.22)
      ]);
      const moitas=new T.InstancedMesh(moitaGeo,new T.MeshStandardMaterial({color:0x426d36,roughness:1}),maxMoitas);
      let nm=0;
      for(const f of M.campos){
        if(f.tipo!=="pasto"||nm>=maxMoitas)continue;
        for(let a=-f.comp/2+7;a<f.comp/2-5 && nm<maxMoitas;a+=19){
          for(const lado of [-1,1]){
            const k=nm+1, z=f.z+lado*(f.larg/2-5)+Math.sin(k*2.7)*1.6;
            const mx=f.x+a+Math.cos(k*1.9)*1.5;
            d.position.set(mx,M.alturaMorro(mx,z)+.02,z);
            d.rotation.set(0,k*1.71,0);d.scale.set(.72+(k%4)*.12,.72+(k%3)*.1,.72+(k%5)*.08);d.updateMatrix();
            moitas.setMatrixAt(nm,d.matrix);moitas.setColorAt(nm,cor.setHSL(.27+(k%5)*.012,.34,.27+(k%4)*.025));nm++;
          }
        }
      }
      moitas.count=nm;moitas.castShadow=false;moitas.receiveShadow=true;mundo.add(moitas);
    }

    // ---------- animais rurais com modelos orgânicos e movimento físico ----------
    const animais=[];
    {
      const maxAnimais=q==="baixo"?4:q==="medio"?7:11;
      const campos=M.campos.filter(f=>f.tipo==="pasto"&&f.comp>72&&f.larg>72);
      const passo=Math.max(1,Math.floor(campos.length/maxAnimais));
      const escolhidos=[];
      for(let i=0;i<campos.length&&escolhidos.length<maxAnimais;i+=passo)escolhidos.push(campos[i]);
      const esfera=new T.SphereGeometry(1,14,12);
      const materiais={
        branco:new T.MeshStandardMaterial({color:0xe9e4d8,roughness:.94}),
        preto:new T.MeshStandardMaterial({color:0x242321,roughness:.96}),
        marrom:new T.MeshStandardMaterial({color:0x80502f,roughness:.9}),
        marromEscuro:new T.MeshStandardMaterial({color:0x38251c,roughness:.96}),
        rosa:new T.MeshStandardMaterial({color:0xc98279,roughness:.88}),
        casco:new T.MeshStandardMaterial({color:0x292725,roughness:.82}),
        chifre:new T.MeshStandardMaterial({color:0xd8d0b9,roughness:.75}),
        olho:new T.MeshStandardMaterial({color:0x171411,roughness:.35}),
        brilho:new T.MeshBasicMaterial({color:0xffffff})
      };
      const geometriaPata=new T.CylinderGeometry(.105,.13,.46,10);
      const geometriaCanela=new T.CylinderGeometry(.075,.095,.40,10);
      const geometriaCasco=new T.CylinderGeometry(.13,.16,.13,10);
      const geometriaOrelha=new T.SphereGeometry(1,10,8);
      const geometriaChifre=new T.ConeGeometry(.075,.28,9);
      function malhaAnimal(g,geo,material,x,y,z,sx,sy,sz,rz=0){
        const copia=geo.clone();
        const matriz=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,0,rz)),new T.Vector3(sx,sy,sz));
        copia.applyMatrix4(matriz);
        (g.userData.partes||(g.userData.partes=new Map()));
        const partes=g.userData.partes;
        if(!partes.has(material))partes.set(material,[]);
        partes.get(material).push(copia);
      }
      function finalizarAnimal(g){
        const partes=g.userData.partes;if(!partes)return;
        for(const [material,geometrias] of partes){
          const o=new T.Mesh(MD.fundir(geometrias),material);
          o.castShadow=false;o.receiveShadow=false;g.add(o);
        }
        delete g.userData.partes;
      }
      function criarAnimal(tipo,seed){
        const raiz=new T.Group(),corpo=new T.Group();raiz.add(corpo);mundo.add(raiz);
        const vaca=tipo==="vaca",pelagem=vaca?materiais.branco:materiais.marrom;
        malhaAnimal(corpo,esfera,pelagem,0,1.23,0,1.12,.64,.57);
        if(vaca){
          for(const [x,y,z,sx,sy] of [[-.55,.22,.49,.31,.27],[.12,.34,.48,.34,.22],[.62,-.12,.43,.24,.29],[-.35,-.28,-.49,.34,.22],[.48,.18,-.48,.29,.3]]){
            malhaAnimal(corpo,esfera,materiais.preto,x,1.23+y,z,sx,sy,.075);
          }
        }else{
          malhaAnimal(corpo,esfera,materiais.marromEscuro,.62,1.75,0,.12,.48,.19,-.42);
        }
        malhaAnimal(corpo,esfera,pelagem,.82,1.48,0,.39,.69,.34,-.43);
        finalizarAnimal(corpo);
        const cabeca=new T.Group();cabeca.position.set(1.13,1.73,0);corpo.add(cabeca);
        malhaAnimal(cabeca,esfera,pelagem,0,0,0,vaca?.36:.29,vaca?.42:.47,vaca?.31:.25,-.12);
        malhaAnimal(cabeca,esfera,vaca?materiais.rosa:materiais.marromEscuro,.22,-.22,0,.28,.19,.25);
        if(vaca){
          for(const lado of [-1,1]){
            malhaAnimal(cabeca,geometriaOrelha,materiais.preto,-.08,.22,lado*.34,.28,.105,.16,-lado*.12);
            malhaAnimal(cabeca,geometriaChifre,materiais.chifre,-.08,.39,lado*.19,1,1,1,-.22);
          }
        }else{
          for(const lado of [-1,1])malhaAnimal(cabeca,geometriaOrelha,materiais.marromEscuro,-.03,.42,lado*.17,.11,.29,.10,-.16);
          malhaAnimal(cabeca,esfera,materiais.marromEscuro,-.18,.26,0,.12,.36,.28,-.35);
        }
        for(const lado of [-1,1]){
          malhaAnimal(cabeca,esfera,materiais.olho,.19,.09,lado*(vaca?.275:.225),.055,.065,.035);
          malhaAnimal(cabeca,esfera,materiais.brilho,.205,.11,lado*(vaca?.302:.25),.018,.02,.012);
          if(vaca)malhaAnimal(cabeca,esfera,materiais.preto,.34,-.21,lado*.13,.035,.025,.025);
        }
        finalizarAnimal(cabeca);
        const pernas=[];
        for(const x of [-.66,.68])for(const z of [-.34,.34]){
          const perna=new T.Group();perna.position.set(x,.94,z);raiz.add(perna);
          malhaAnimal(perna,geometriaPata,pelagem,0,-.23,0,1,1,1);
          const joelho=new T.Group();joelho.position.y=-.46;perna.add(joelho);
          malhaAnimal(joelho,geometriaCanela,pelagem,0,-.20,0,1,1,1);
          malhaAnimal(joelho,geometriaCasco,materiais.casco,.015,-.46,0,1,1,1);
          finalizarAnimal(perna);finalizarAnimal(joelho);
          pernas.push({perna,joelho,fase:(x>0?Math.PI:0)+(z>0?Math.PI:0)});
        }
        const cauda=new T.Group();cauda.position.set(-1.03,1.42,0);corpo.add(cauda);
        malhaAnimal(cauda,new T.CylinderGeometry(.035,.07,.48,8),vaca?materiais.preto:materiais.marromEscuro,0,-.22,0,1,1,1,-.18);
        malhaAnimal(cauda,esfera,vaca?materiais.preto:materiais.marromEscuro,-.035,-.47,0,.10,.19,.10);
        finalizarAnimal(cauda);
        if(corpo.children[0]){corpo.children[0].castShadow=q!=="baixo";corpo.children[0].receiveShadow=true;}
        if(cabeca.children[0]){cabeca.children[0].castShadow=q!=="baixo";cabeca.children[0].receiveShadow=true;}
        return {raiz,corpo,cabeca,cauda,pernas,tipo,passo:seed*1.71,vel:0,alvoVel:.34,ang:seed*.91,
          alvoAng:seed*.91,tempo:1.5+(seed%5)*.7,seed};
      }
      escolhidos.forEach((f,i)=>{
        const seed=(i+1)*37+Math.floor(f.x*.13+f.z*.17);
        const tipo=((Math.abs(seed)%5)===0)?"cavalo":"vaca";
        const animal=criarAnimal(tipo,Math.abs(seed));
        const px=f.x+((seed%3)-1)*Math.min(7,f.comp*.12);
        const pz=f.z+(((seed>>2)%3)-1)*Math.min(7,f.larg*.12);
        animal.x=px;animal.z=pz;animal.campo=f;
        animal.meiaX=f.comp/2-12;animal.meiaZ=f.larg/2-12;
        animal.obstaculos=M.arvores.filter(a=>a.x>f.x-f.comp/2-3&&a.x<f.x+f.comp/2+3&&a.z>f.z-f.larg/2-3&&a.z<f.z+f.larg/2+3);
        animal.raiz.position.set(px,M.altura(px,pz),pz);animal.raiz.rotation.y=-animal.ang;
        animais.push(animal);
      });
    }
    function atualizarAnimais(dt,carro){
      const passoDt=Math.min(.05,Math.max(0,dt||0));
      if(!passoDt)return;
      for(const a of animais){
        const f=a.campo;
        a.tempo-=passoDt;
        if(a.tempo<=0){
          const n=Math.sin(a.seed*12.31+a.passo*1.7);
          a.alvoAng=a.ang+n*1.15;
          a.alvoVel=.18+(.5+.5*Math.sin(a.seed*4.7+a.passo))*(a.tipo==="cavalo"?.42:.28);
          a.tempo=2.8+(Math.sin(a.seed*2.3+a.passo*2)+1)*1.8;
          a.passo+=1;
        }
        const lx=a.x-f.x,lz=a.z-f.z;
        let desvioX=0,desvioZ=0;
        const margemX=a.meiaX,margemZ=a.meiaZ;
        if(lx>margemX-5)desvioX-=2+(lx-(margemX-5))*.8;
        if(lx< -margemX+5)desvioX+=2+(-margemX+5-lx)*.8;
        if(lz>margemZ-5)desvioZ-=2+(lz-(margemZ-5))*.8;
        if(lz< -margemZ+5)desvioZ+=2+(-margemZ+5-lz)*.8;
        for(const o of a.obstaculos){
          const dx=a.x-o.x,dz=a.z-o.z,dist=Math.hypot(dx,dz);
          if(dist<3.1&&dist>.01){const força=(3.1-dist)/dist;desvioX+=dx*força*2;desvioZ+=dz*força*2;}
        }
        for(const b of animais){
          if(b===a)continue;
          const dx=a.x-b.x,dz=a.z-b.z,dist=Math.hypot(dx,dz);
          if(dist<3.4&&dist>.01){const força=(3.4-dist)/dist;desvioX+=dx*força*2.2;desvioZ+=dz*força*2.2;}
        }
        if(carro&&Math.hypot(a.x-carro.x,a.z-carro.z)<5.5){
          const dx=a.x-carro.x,dz=a.z-carro.z,dist=Math.max(.1,Math.hypot(dx,dz));
          desvioX+=dx/dist*4;desvioZ+=dz/dist*4;
        }
        if(Math.hypot(desvioX,desvioZ)>1){
          a.alvoAng=Math.atan2(desvioZ,desvioX);
          a.alvoVel=Math.min(a.alvoVel,.24);
        }
        const delta=Math.atan2(Math.sin(a.alvoAng-a.ang),Math.cos(a.alvoAng-a.ang));
        a.ang+=delta*Math.min(1,passoDt*(a.tipo==="cavalo"?1.25:.9));
        a.vel+=(a.alvoVel-a.vel)*Math.min(1,passoDt*.7);
        const nx=a.x+Math.cos(a.ang)*a.vel*passoDt,nz=a.z+Math.sin(a.ang)*a.vel*passoDt;
        const dentro=Math.abs(nx-f.x)<margemX&&Math.abs(nz-f.z)<margemZ;
        if(dentro&&M.folgaEstrada(nx,nz)>3){a.x=nx;a.z=nz;}
        else{a.alvoAng=Math.atan2(f.z-a.z,f.x-a.x);a.alvoVel=.12;}
        const chao=M.altura(a.x,a.z);
        const frente=Math.cos(a.ang),lado=Math.sin(a.ang);
        const inclina=Math.atan((M.altura(a.x+frente*.8,a.z+lado*.8)-M.altura(a.x-frente*.8,a.z-lado*.8))/1.6);
        a.raiz.position.set(a.x,chao,a.z);
        a.raiz.rotation.set(0,-a.ang,0);
        a.corpo.position.y=Math.abs(Math.sin(a.passo*2+a.vel*8))*.025;
        a.corpo.rotation.z=inclina*.35;
        a.cabeca.rotation.z=Math.sin(a.passo*1.3)*.035;
        a.cauda.rotation.z=Math.sin(a.passo*2.1)*.22;
        const andando=a.vel>.07,ritmo=andando?(a.tipo==="cavalo"?8.5:6.2):1.2;
        for(const p of a.pernas){
          const fase=a.passo*ritmo+p.fase,swing=andando?Math.sin(fase)*.38:Math.sin(a.passo+p.fase)*.025;
          p.perna.rotation.z=swing;
          p.joelho.rotation.z=andando?Math.max(0,-Math.sin(fase))*.48:0;
        }
        a.passo+=passoDt*(andando?1:0.35);
      }
    }
    // ---------- postes de luz ----------
    const postesGeo = [], lampadasGeo = [],cabos=[];
    let anterior;
    for(const p of M.postes){
      if(anterior&&p.ruaFio&&anterior.ruaFio===p.ruaFio&&Math.hypot(p.x-anterior.x,p.z-anterior.z)<45){
        const h0=M.altura(anterior.x,anterior.z),h1=M.altura(p.x,p.z);
        for(const alt of [6.7,7.1])for(const f of [0,.5,.5,1])
          cabos.push(anterior.x*(1-f)+p.x*f,h0*(1-f)+h1*f+alt-2.2*f*(1-f),anterior.z*(1-f)+p.z*f);
      }
      anterior=p;
    }
    const linhasRua=new T.BufferGeometry();
    linhasRua.setAttribute("position",new T.Float32BufferAttribute(cabos,3));
    scene.add(new T.LineSegments(linhasRua,new T.LineBasicMaterial({color:0x242631})));
    for (const p of M.postes) {
      const fx = Math.cos(p.ang), fz = Math.sin(p.ang);
      postesGeo.push(new T.CylinderGeometry(0.09, 0.13, 8, 6).translate(p.x, 4, p.z));
      postesGeo.push(caixaGeo(2.2, 0.1, 0.1, p.x + fx * 1.0, 7.9, p.z + fz * 1.0, 0, -p.ang));
      lampadasGeo.push(caixaGeo(0.7, 0.15, 0.35, p.x + fx * 2.0, 7.8, p.z + fz * 2.0, 0, -p.ang));
    }
    malha(postesGeo, mat("metalEscuro"), true);
    const haloRua=new T.MeshBasicMaterial({map:brilho.material.map,depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:0xffcd85});
    const brilhosRua=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),haloRua,4);
    brilhosRua.frustumCulled=false;scene.add(brilhosRua);
    const matLampada = new T.MeshStandardMaterial({ color: 0xdddddd, emissive: 0xffd9a0, emissiveIntensity: 0 });
    malha(lampadasGeo, matLampada);
    // 4 luzes de verdade que acompanham os postes mais próximos (à noite)
    const luzesPoste = [0, 1, 2, 3].map(() => { const l = new T.PointLight(0xffd7a0, 0, 32, 2); scene.add(l); return l; });

    // ---------- placas ----------
    const hastes = [];
    const pareTex = texPlaca(256,256,(g,w,h)=>{
      g.fillStyle="#bc121c"; g.fillRect(0,0,w,h);
      g.strokeStyle="white"; g.lineWidth=7; g.beginPath();
      for (let i=0;i<8;i++) {
        const a=PI/8+i*PI/4;
        g.lineTo(128+117*Math.cos(a),128+117*Math.sin(a));
      }
      g.closePath(); g.stroke();
      g.font="bold 68px Arial"; g.textAlign="center"; g.fillStyle="white";
      g.fillText("PARE",128,132);
    });
    const facesPare=[], costasPare=[];
    for (const p of M.pares) {
      const frente = new T.CircleGeometry(0.63,8,PI/8);
      facesPare.push(frente.rotateY(-PI/2-p.ang).translate(p.x,2.18,p.z));
      costasPare.push(new T.CircleGeometry(0.63,8,PI/8).rotateY(PI/2-p.ang).translate(p.x+0.025*Math.cos(p.ang),2.18,p.z+0.025*Math.sin(p.ang)));
      hastes.push(new T.CylinderGeometry(0.045,0.045,1.7,6).translate(p.x,0.85,p.z));
    }
    // Placas de logradouro nos postes de PARE, com um único atlas.
    {
      const faces=[],nomes=[...new Set(M.pares.map(p=>p.rua.nome))];
      const atlas=texturaCanvas(1024,1024,g=>{
        nomes.forEach((nome,i)=>{
          const x=i%4*256,y=Math.floor(i/4)*64;
          g.fillStyle="#184380";g.fillRect(x,y,256,64);
          g.strokeStyle="#e5f2ff";g.lineWidth=2;g.strokeRect(x+4,y+4,248,56);
          g.font="bold 24px Arial";g.textAlign="center";g.fillStyle="white";g.fillText(nome,x+128,y+40,233);
        });
      });
      for(const p of M.pares){
        const i=nomes.indexOf(p.rua.nome);
        if(i>=64)continue;
        const placa=new T.PlaneGeometry(1.55,.39);
        const uv=placa.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setXY(j,(i%4+uv.getX(j))/4,1-(Math.floor(i/4)+1-uv.getY(j))/16);
        faces.push(placa.rotateY(-PI/2-p.ang).translate(p.x,3.09,p.z));
        hastes.push(new T.CylinderGeometry(.035,.035,.5,5).translate(p.x,2.85,p.z));
      }
      malha(faces,new T.MeshLambertMaterial({map:atlas}));
    }
    malha(facesPare,new T.MeshStandardMaterial({map:pareTex,emissiveMap:pareTex,emissive:0xffffff,emissiveIntensity:0.22}));
    malha(costasPare,mat("metal"));
    for (const p of M.placas) {
      const phi = -p.ang + PI / 2;      // frente da placa virada para quem chega
      let tx, w, h, y;
      if (p.tipo === "direcao") { tx = placaDirecao(p); w = 6; h = w * (tx.image.height / tx.image.width); y = 3.6; }
      else if (p.tipo === "velocidade") { tx = placaVelocidade(p.valor); w = h = 1.0; y = 2.4; }
      else if (p.tipo === "cidade") { tx = texTexto(p.nome.toUpperCase(), "#ffffff", "#1d4f91", 768, 160, 84); w = 5; h = 1.05; y = 2.6; }
      else if (p.tipo === "radar") {
        tx = texPlaca(256, 256, (g, W, H) => { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.strokeStyle = "#111"; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = "#111"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText("FISCALIZAÇÃO", W / 2, 52); g.fillText("ELETRÔNICA", W / 2, 84); g.fillStyle = "#c8102e"; g.beginPath(); g.arc(W / 2, 165, 62, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(W / 2, 165, 48, 0, 7); g.fill(); g.fillStyle = "#111"; g.font = "bold 46px Arial"; g.fillText(p.valor, W / 2, 168); });
        w = h = 1.5; y = 2.6;
      } else { tx = texTexto(p.texto, "#ffffff", "#0b6b3a", 768, 96, 44); w = 3.2; h = 0.4; y = 2.0; }
      const pl = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.05 }));
      pl.position.set(p.x, y, p.z); pl.rotation.y = phi; mundo.add(pl);
      const costas = new T.Mesh(new T.PlaneGeometry(w, h), mat("metal")); costas.position.set(p.x, y, p.z); costas.rotation.y = phi + PI; costas.translateZ(0.01); mundo.add(costas);
      const fx = Math.cos(p.ang + PI / 2), fz = Math.sin(p.ang + PI / 2);
      if (p.tipo === "direcao") for (const o of [-w / 2 + 0.3, w / 2 - 0.3]) hastes.push(new T.CylinderGeometry(0.08, 0.08, y, 6).translate(p.x + fx * o, y / 2, p.z + fz * o));
      else hastes.push(new T.CylinderGeometry(0.05, 0.05, y, 6).translate(p.x, y / 2 - h / 4, p.z));
    }
    // radares (poste com câmera)
    for (const r of M.radares) {
      hastes.push(new T.CylinderGeometry(0.12, 0.12, 5.5, 8).translate(r.x, 2.75, r.z));
      const cam = new T.Mesh(new T.BoxGeometry(0.9, 0.45, 0.45), new T.MeshStandardMaterial({ color: 0xf2f2f2 }));
      cam.position.set(r.x, 5.3, r.z); cam.rotation.y = -r.ang; mundo.add(cam);
    }

    // ---------- semáforos ----------
    const semaforos3D = [];
    const lampada = new T.SphereGeometry(0.13, 10, 8);
    for (const sm of M.semaforos) {
      const mats = {}, cores = { vermelho: 0xff2020, amarelo: 0xffb000, verde: 0x20ff60 };
      for (const cor in cores) mats[cor] = new T.MeshStandardMaterial({ color: 0x222222, emissive: cores[cor], emissiveIntensity: 0 });
      for (const dir of [1, -1]) {
        const p = M.pontoEm(sm.e, sm.linhas[dir] + dir * 1.5), off = (sm.e.hw + 0.6) * dir;
        const x = p.x + p.nx * off, z = p.z + p.nz * off, ang = Math.atan2(p.tz * dir, p.tx * dir);
        hastes.push(new T.CylinderGeometry(0.09, 0.11, 4.2, 8).translate(x, 2.1, z));
        const cx2 = x - p.nx * dir * 1.4, cz2 = z - p.nz * dir * 1.4;
        hastes.push(caixaGeo(1.6, 0.1, 0.1, (x + cx2) / 2, 4.15, (z + cz2) / 2, 0, -Math.atan2(cz2 - z, cx2 - x)));
        const caixa = new T.Mesh(new T.BoxGeometry(0.32, 1.0, 0.34), mat("escuro")); caixa.position.set(cx2, 3.55, cz2); caixa.rotation.y = -ang; mundo.add(caixa);
        ["vermelho", "amarelo", "verde"].forEach((cor, k) => {
          const l = new T.Mesh(lampada, mats[cor]);
          l.position.set(cx2 - Math.cos(ang) * 0.18, 3.87 - k * 0.32, cz2 - Math.sin(ang) * 0.18); mundo.add(l);
        });
      }
      semaforos3D.push({ sm, mats, estado: "" });
    }
    malha(hastes, mat("metal"), true);

    // Pintura das bordas quebradas, remendos e tampas de inspeção.
    function pavimento(lista,tipo){
      const mapa=texturaCanvas(128,128,g=>{
        if(tipo==="tampa"){
          g.fillStyle="#444747";g.beginPath();g.arc(64,64,62,0,2*PI);g.fill();
          g.strokeStyle="#939086";g.lineWidth=5;
          for(const r of [43,58]){g.beginPath();g.arc(64,64,r,0,2*PI);g.stroke();}
          for(let x=39;x<=90;x+=12)g.fillRect(x,36,5,56);
          g.fillStyle="#aaa";g.font="bold 18px Arial";g.fillText("ÁGUA",38,70);
        }else if(tipo==="remendo"){
          g.fillStyle="#2b2c2e";g.fillRect(0,0,128,128);g.strokeStyle="#161819";g.lineWidth=6;g.strokeRect(0,0,128,128);
        }else{
          for(const [r,c] of [[54,"#777064"],[47,"#473e36"],[38,"#171719"]]){
            g.fillStyle=c;g.beginPath();
            for(let j=0;j<27;j++){
              const a=2*PI*j/27,d=r*(.95+.17*Math.sin(j*7.9));
              g.lineTo(64+d*Math.cos(a),64+d*Math.sin(a));
            }g.closePath();g.fill();
          }
        }
      });
      const material=new T.MeshStandardMaterial({map:mapa,alphaTest:.4,roughness:.86});
      const inst=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),material,lista.length);
      lista.forEach((p,i)=>{
        const a=p.ang+(tipo==="buraco"?i*.71:0),d=p.r*2;
        inst.setMatrixAt(i,new T.Matrix4().makeRotationY(-a).scale(new T.Vector3(d,1,d*(tipo==="remendo" ? .62:1))).setPosition(p.x,.046,p.z));
      });
      mundo.add(inst);return material;
    }
    const asfaltoQuebrado=pavimento(M.buracos,"buraco");
    pavimento(M.remendos,"remendo");
    pavimento(M.ruas.map(r=>({x:r.x0+r.tx*16+r.nx*(r.hw-.72),z:r.z0+r.tz*16+r.nz*(r.hw-.72),ang:0,r:.34})),"tampa");
    const pocas=new T.MeshStandardMaterial({envMap:reflexoRua,color:0x7594a4,roughness:.09,metalness:.18,transparent:true,depthWrite:false});
    const laminas=new T.InstancedMesh(new T.CircleGeometry(1,12).rotateX(-PI/2),pocas,M.buracos.length);
    M.buracos.forEach(({x,z,r,ang},i)=>{
      laminas.setMatrixAt(i,new T.Matrix4().makeRotationY(-ang).scale(new T.Vector3(.61*r,1,.46*r)).setPosition(x,.052,z));
    });
    mundo.add(laminas);
    const nuvem=new T.Color(0x748692),gotasGeo=new T.BufferGeometry();
    const gotas=new Float32Array((q==="baixo"?320:850)*6);
    for(let i=0;i<gotas.length;i+=6){
      gotas[i]=Math.random()*46-23;gotas[i+1]=Math.random()*20;gotas[i+2]=Math.random()*46-23;
      gotas[i+3]=gotas[i]+.08;gotas[i+4]=gotas[i+1]-.48;gotas[i+5]=gotas[i+2];
    }
    gotasGeo.setAttribute("position",new T.BufferAttribute(gotas,3));
    const chuva3d=new T.LineSegments(gotasGeo,new T.LineBasicMaterial({color:0xc6e5fa,transparent:true,depthWrite:false}));
    chuva3d.frustumCulled=false;scene.add(chuva3d);
        // Reserva única para as rodas do jogador e veículos próximos.
    const limite=q==="baixo"?36:alta?216:96;
    const respingos=new T.BufferGeometry(),posSpray=new T.BufferAttribute(new Float32Array(limite*3),3);
    respingos.setAttribute("position",posSpray);
    const spray=new T.Points(respingos,new T.PointsMaterial({color:0xd5edff,size:.09,transparent:true,depthWrite:false}));
    spray.frustumCulled=false;scene.add(spray);
    const vidro=document.getElementById("vidroChuva"),gVidro=vidro.getContext("2d");
    let ultimoVidro=-1;
    function aguaPneus(estado,p,m){
      const t=performance.now()/1000;
      let n=0;
      function rodas(v){
        const vel=Math.abs(v.v||0);
        if(vel<3||v.aPe||n>=limite||(v.x-p.x)**2+(v.z-p.z)**2>55**2)return;
        const dx=Math.cos(v.ang||0),dz=Math.sin(v.ang||0),h=M.altura(v.x,v.z);
        const moto=Fisica.ehMoto(v.modeloId||v.modelo);
        for(let i=0;i<36&&n<limite;i++){
          const f=(i*.618+t*2.9)%1;
          const a=-Math.sign(v.v)*((moto? .65:1.3)+f*Math.min(4,vel*.16));
          const b=(i%2?1:-1)*((moto?0:.71)+f*(.28+.25*Math.sin(i*17)));
          posSpray.setXYZ(n++,v.x+dx*a-dz*b,h+.1+f*(1-f)*(1+Math.cos(i))*Math.min(2,vel*.09),v.z+dz*a+dx*b);
        }
      }
      if(m>.07){
        rodas(estado.carro);
        for(const v of estado.remotos)rodas(v);
        for(const v of estado.trafego){if(n>=limite)break;rodas(v);}
      }
      spray.visible=n>0;
      if(n){respingos.setDrawRange(0,n);posSpray.needsUpdate=true;spray.material.opacity=.48*m;}
      vidro.hidden=estado.modo!=="interna"||!!estado.ape||estado.chuva<.02||!!jogador.moto;
      if(vidro.hidden||t-ultimoVidro<.05)return;
      ultimoVidro=t;
      const g=gVidro,l=estado.carro.luzes.limpador;
      g.clearRect(0,0,800,450);
      g.strokeStyle="rgba(240,250,255,.65)";g.fillStyle="rgba(66,92,118,.26)";
      for(let i=0;i<(alta?155:75)*estado.chuva;i++){
        const x=(i*137.4)%800,y=(i*73.7+t*(7+i%23))%308;
        if(l&&Math.hypot(x-400,y-370)<360&&(t*(l===1? .55:1.1)+x/2200)%1<.76)continue;
        g.beginPath();g.ellipse(x,y,1+i%3,2+i%5,.07,0,Math.PI*2);g.fill();
        g.beginPath();g.arc(x,y,1+i%3,.5,2.7);g.stroke();
      }
    }

    function tempoAtmosferico(p,chuva,dt,estado){
      const m=estado.molhado??chuva;
      aguaPneus(estado,p,m);
      mAsfalto.envMapIntensity=m*(.12+sol.intensity*.13);
      pocas.envMapIntensity=m*.6;
      laminas.visible=m>.24;chuva3d.visible=chuva>.01;pocas.opacity=.85*(m-.24);
      scene.fog.far=VISTA*(1-.5*chuva);scene.fog.near=VISTA*(.35-.27*chuva);
      mAsfalto.roughness=.95-.76*m;mAsfalto.color.setScalar(1-.49*m);
      asfaltoQuebrado.roughness=.86-.8*m;
      if(!chuva3d.visible)return;
      scene.fog.color.lerp(nuvem,chuva*.42);ceuMat.color.copy(scene.fog.color);
      sol.intensity*=1-.64*chuva;brilho.material.opacity*=1-chuva;solBola.visible=solBola.visible&&chuva<.65;
      chuva3d.material.opacity=.46*chuva;
      chuva3d.position.set(p.x,M.altura(p.x,p.z)-3,p.z);
      for(let i=1;i<gotas.length;i+=6){
        gotas[i]=(gotas[i]+20-dt*18)%20;gotas[i+3]=gotas[i]-.48;
      }
      gotasGeo.attributes.position.needsUpdate=true;
    }
    // Assenta o cenário estático uma vez. A altura dos objetos móveis é lida no mesmo perfil.
    mundo.updateMatrixWorld(true);
    const vertice=new T.Vector3(),inversa=new T.Matrix4(),matriz=new T.Matrix4();
    function ajustarInstancia(mat,x=mat.elements[12],z=mat.elements[14]){
      const e=mat.elements,h=M.alturaUrbana(x,z);
      if(!h)return;
      const dx=(M.alturaUrbana(x+1,z)-M.alturaUrbana(x-1,z))/2;
      const dz=(M.alturaUrbana(x,z+1)-M.alturaUrbana(x,z-1))/2;
      e[13]+=h+dx*(e[12]-x)+dz*(e[14]-z);
      for(const i of [0,4,8])e[i+1]+=dx*e[i]+dz*e[i+2];
    }
    mundo.traverse(o=>{
      if(!o.isMesh||o===chao)return;
      const world=o.matrixWorld;
      if(o.isInstancedMesh){
        inversa.copy(world).invert();
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matriz);matriz.premultiply(world);
          ajustarInstancia(matriz);
          o.setMatrixAt(i,matriz.premultiply(inversa));
        }
        o.instanceMatrix.needsUpdate=true;
        o.boundingSphere=null;o.boundingBox=null;
        return;
      }
      const g=o.geometry;
      if(!g.boundingSphere)g.computeBoundingSphere();
      const centro=vertice.copy(g.boundingSphere.center).applyMatrix4(world);
      const raio=g.boundingSphere.radius*world.getMaxScaleOnAxis();
      if(!M.colinas.some(c=>Math.abs(c.x-centro.x)<c.dx+raio&&Math.abs(c.z-centro.z)<c.dz+raio))return;
      // As malhas pequenas repetidas preservam a geometria compartilhada.
      if(raio<12){
        matriz.copy(world);
        ajustarInstancia(matriz,centro.x,centro.z);
        o.matrix.multiplyMatrices(inversa.copy(o.parent.matrixWorld).invert(),matriz);
        o.matrixAutoUpdate=false;o.matrixWorldNeedsUpdate=true;
        return;
      }
      // Componentes fundidos podem cruzar várias cidades.
      if(o.parent!==mundo || g.attributes.position.count<200)o.geometry=g.clone();
      const geo=o.geometry,p=geo.attributes.position;
      inversa.copy(world).invert();
      for(let j=0;j<p.count;j++){
        vertice.fromBufferAttribute(p,j).applyMatrix4(world);
        const h=M.alturaUrbana(vertice.x,vertice.z);
        if(!h)continue;
        vertice.y+=h;vertice.applyMatrix4(inversa);
        p.setXYZ(j,vertice.x,vertice.y,vertice.z);
      }
      p.needsUpdate=true;geo.boundingSphere=null;geo.boundingBox=null;
    });
    for(const {r,largura} of M.colinas){
      const geo=new T.PlaneGeometry(r.L,largura*2,Math.ceil(r.L/6),Math.ceil(largura/4)).rotateX(-PI/2);
      const p=geo.attributes.position,uv=geo.attributes.uv;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i)+r.L/2,v=p.getZ(i);
        const x=r.x0+r.tx*u+r.nx*v,z=r.z0+r.tz*u+r.nz*v;
        p.setXYZ(i,x,M.alturaUrbana(x,z)-.065,z);
        uv.setXY(i,(x-cx)/(L.x1-L.x0+4000)+.5,.5-(z-cz)/(L.z1-L.z0+4000));
      }
      geo.computeVertexNormals();
      const solo=new T.Mesh(geo,mGrama);solo.receiveShadow=true;mundo.add(solo);
    }

    // ---------- veículo do jogador + cockpit (troca na garagem) ----------
    let jogador = null, cockpit = null, inclinacao = 0;
    const farol = new T.SpotLight(0xfff4e0, 0, 90, 0.5, 0.55, 1.6);
    const luzRe = new T.PointLight(0xffffff, 0, 8, 2);

    // ---------- marcador da vaga de entrega/coleta ----------
    const marcador = new T.Group(); marcador.visible = false; scene.add(marcador);
    const mMarca = new T.MeshBasicMaterial({ color: 0xffc400, transparent: true, opacity: 0.3, depthWrite: false });
    const fundoMarca = new T.Mesh(new T.PlaneGeometry(5.4, 2.9), mMarca); fundoMarca.rotation.x = -PI / 2; fundoMarca.position.y = 0.04; marcador.add(fundoMarca);
    const feixe = new T.Mesh(new T.CylinderGeometry(1, 1, 6, 4, 1, true).rotateY(PI / 4), new T.MeshBasicMaterial({ map: tex("feixe"), color: 0xffc400, transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    feixe.scale.set(5.4 / Math.SQRT2, 1, 2.9 / Math.SQRT2); feixe.position.y = 3; marcador.add(feixe);
    function definirMarcador(v) {
      marcador.visible = !!v;
      if (v) { marcador.position.set(v.x, M.altura(v.x,v.z), v.z); marcador.rotation.y = -v.ang; marcador.scale.set((v.comp || 5.4) / 5.4, 1, (v.larg || 2.9) / 2.9); }
    }

    // ---------- veículos do trânsito e jogadores online ----------
    // o id do carro da física pode usar outra carroceria (ex.: sedã japonês → "sedan")
    const carroceria = (id) => (Fisica.CARROS[id] && Fisica.CARROS[id].modelo) || id;
    const veiculos = new Map();
    function descartarKit(o){
      if(!o.kit)return;
      o.kit.led.dispose();
      for(const g of [o.kit.som,o.kit.neon])for(const m of g.children)if(m.geometry?.type==="BoxGeometry")m.geometry.dispose();
    }
    function removerRemoto(o){
      descartarKit(o);
      scene.remove(o.grupo);
      Object.values(o.mats).forEach(m=>m.dispose());
      for(const sp of o.grupo.children) if(sp.isSprite && sp.userData.rotulo){
        sp.material.map.dispose(); sp.material.dispose();
      }
    }
    // Materiais por veículo, geometrias compartilhadas entre as oficinas e o online.
    const aroGeo=new T.TorusGeometry(1,.055,6,28), discoGeo=new T.CircleGeometry(1,24);
    const gabinete=mat("escuro"),cone=mat("borracha");
    const tubo=new T.CylinderGeometry(1,1,1,14,1,true).rotateZ(PI/2);
    const boca=new T.RingGeometry(.72,1,16).rotateY(-PI/2);
    const fundoEscape=new T.CircleGeometry(.76,16).rotateY(-PI/2);
    const metais=[0,0xe0e7f0,0x50545c,0x598eff,0xf0b864].map(color=>new T.MeshStandardMaterial({color,metalness:.45,roughness:.28,side:T.DoubleSide}));
    const jato=new T.ConeGeometry(1,1,9).rotateZ(PI/2).translate(-.5,0,0);
    const fogo=[0xff540a,0xffed94].map(color=>new T.MeshBasicMaterial({
      color,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending
    }));
    function labaredas(o,corte){
      if(!corte&&!o.chamas)return;
      if(!o.chamas){
        o.chamas=[];
        for(const ponta of o.saida.children){
          const chama=new T.Group();
          fogo.forEach((mat,i)=>{
            const malha=new T.Mesh(jato,mat);
            malha.scale.set(i ? .62:1,i ? .048:.085,i ? .048:.085);
            chama.add(malha);
          });
          ponta.add(chama);o.chamas.push(chama);
        }
      }
      const fase=(performance.now()/(o.moto?84:112))%1;
      for(const chama of o.chamas){
        chama.visible=!!corte&&fase<.61;
        if(chama.visible){
          const pulso=Math.sin(PI*fase/.61);
          chama.scale.set((o.moto ? .48:.78)*pulso,.45+pulso,.45+pulso);
          chama.rotation.z=-.08* Math.random();
        }
      }
    }
    function ponteiras(o,id){
      if(o.escapeId===id)return;
      o.escapeId=id;
      if(o.saida)o.grupo.remove(o.saida);
      o.chamas=null;
      if(!metais[id])id=0;
      const p=o.perfil,n=[1,1,2,1,4][id],m=o.moto;
      const g=o.saida=new T.Group();o.grupo.add(g);
      for(let i=0;i<n;i++){
        const r=(id===0 ? .046:id===3 ? .103:.078)*(m ? .72:1);
        const z=(i<n/2?1:-1)*((m ? .21:p.W*.36)-(n===4?i%2*r*2.2:0));
        const a=new T.Group();a.position.set(m?-p.eixo*.53:-p.L/2-.12,m ? .42:p.carga ? .54:.265,z);
        if(m)a.rotation.z=-.32;
        for(const [geo,x,mat] of [[tubo,.23,metais[id]],[boca,0,metais[id]],[fundoEscape,.008,cone]]){
          const b=new T.Mesh(geo,mat);b.position.x=x;b.scale.set(.46,r,r);a.add(b);
        }
        g.add(a);
      }
    }
    const vermelhoSom=new T.MeshStandardMaterial({color:0xf42528,emissive:0x600508});
    const faceSom=new T.MeshBasicMaterial({map:texturaCanvas(256,256,g=>{
      const grad=g.createRadialGradient(117,112,0,128,128,128);
      for(const [r,c] of [[0,"#818691"],[.22,"#333843"],[.25,"#090a0d"],[.72,"#404854"],[.77,"#0b0c11"],[.86,"#393c42"],[.91,"#090c12"],[.97,"#464952"],[1,"#101114"]])grad.addColorStop(r,c);
      g.fillStyle=grad;g.fillRect(0,0,256,256);
      g.fillStyle="#aaa";
      for(let i=0;i<8;i++){g.beginPath();g.arc(128+119*Math.cos(i*PI/4),128+119*Math.sin(i*PI/4),2,0,2*PI);g.fill();}
    })});
    function visual(o,op={},pulso=0,corte=false){
      ponteiras(o,op.escape||0);
      labaredas(o,corte);
      const p=o.perfil;
      o.mats.farol.emissive.set(op.farol||"#fff4e0");
      if(o===jogador)farol.color.set(op.farol||"#fff4e0");
      if(!o.kit && !(op.neon||op.som||op.rodas))return;
      if(!o.kit){
        const led=new T.MeshBasicMaterial(),grupos=[new T.Group(),new T.Group(),new T.Group()];
        const [neon,som,rodas]=grupos;
        o.grupo.add(...grupos);
        const moto=o.moto,larg=moto ? .54:p.W*.81,comp=moto?p.eixo:p.L;
        const caixa=(g,x,y,z,w,h,d,m)=>{
          const obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);obj.position.set(x,y,z);g.add(obj);
        };
        for(const l of [-1,1])caixa(neon,0,.23,l*larg*.55,comp*.46,.042,.055,led);
        for(const r of o.rodas){
          const eixo=moto?r:r.parent;
          const z=moto?0:eixo.position.z;
          for(const lado of (moto?[-1,1]:[Math.sign(z)])){
            const aro=new T.Mesh(aroGeo,led);aro.scale.setScalar(p.r*.69);
            const largura=moto?(r===o.rodas[0]?p.lrF:p.lrT):r.geometry.parameters?.height;
            aro.position.z=lado*((largura||.18)/2+.006);
            r.add(aro);
          }
        }
        const falantes=[];
        const picape=!!p.cacamba;
        const normal=!picape&&!moto&&!p.carga&&Number.isFinite(p.mala);
        const w=picape?p.W-.22:normal?p.W*.68:larg;
        const passo=w/(picape?4:normal?3:moto?2:4);
        const h=picape?4*passo:normal?Math.min(.54,passo*1.37):passo;
        const d=picape? .54:normal? .16:.24;
        const base=picape?p.mala+.12:normal?p.mala-h+.08:moto? .83:1;
        som.position.set(picape?-comp/2+.28:moto?-p.eixo*.45:-comp/2-.055,base,0);
        som.name=picape?"Paredão de caçamba":normal?"Som no porta-malas":"Som compacto";
        const frente=-d/2;
        caixa(som,0,h/2,0,d,h,w,gabinete);
        const bordas=[],cones=[];
        const moldura=(y,z,altura,largura)=>bordas.push(caixaGeo(.032,altura,largura,frente-.014,y,z));
        function alto(y,z,r){
          cones.push(new T.CircleGeometry(r,28).rotateY(-PI/2).translate(frente-.036,y,z));
          if(r<.1)return;
          const miolo=new T.Mesh(discoGeo,led);
          miolo.position.set(frente-.04,y,z);miolo.rotation.y=-PI/2;
          miolo.userData.raio=r*.135;som.add(miolo);falantes.push(miolo);
        }
        if(picape){
          for(let i=0;i<=4;i++){
            moldura(i*passo,0,.022,w);
            moldura(h/2,(i-2)*passo,h,.022);
          }
          for(let i=0;i<4;i++)for(let j=0;j<4;j++){
            const y=(i+.5)*passo,z=(j-1.5)*passo;
            if(i===3&&(j===0||j===3)){
              for(const a of [-1,1])for(const b of [-1,1])alto(y+a*passo*.23,z+b*passo*.23,passo*(a>0? .14:.21));
            }else alto(y,z,passo*.46);
          }
          // Tampa abaixada e piso estriado.
          caixa(som,-.56,-.105,0,.6,.07,w,o.pinturaMat);
          for(let i=-5;i<=5;i++)caixa(som,-.56,-.062,i*w/12,.56,.02,.055,cone);
        }else{
          for(const y of [0,h])moldura(y,0,.022,w);
          for(let i=0,n=normal?3:moto?2:4;i<n;i++)alto(h*.5,(i-(n-1)/2)*passo,Math.min(h,passo)*.46);
          if(normal){
            // A tampa gira em torno da borda superior do vão.
            const tampa=new T.Group();tampa.position.set(.12,h-.04,0);
            tampa.rotation.z=-1.02;som.add(tampa);
            const comprimento=Math.max(.56,Math.min(.92,p.xVT+comp/2));
            caixa(tampa,-comprimento/2,0,0,comprimento,.065,w+.11,o.pinturaMat);
            caixa(tampa,-comprimento/2,-.039,0,comprimento*.86,.023,w-.03,gabinete);
            caixa(tampa,-comprimento,.035,0,.065,.15,w+.11,o.pinturaMat);
            for(const lado of [-1,1]){
              caixa(som,0,h/2,lado*w/2,d,.99*h,.035,gabinete);
              som.add(new T.Mesh(MD.barraGeo(.08,h-.19,-.14,h+.37,lado*w*.46,.022),mat("cromado")));
            }
          }
        }
        som.add(new T.Mesh(fundir(bordas),picape?vermelhoSom:led),new T.Mesh(fundir(cones),faceSom));
        o.kit={led,neon,som,rodas,falantes};
      }
      const k=o.kit;k.led.color.set(op.led||"#16e8b2");
      k.neon.visible=!!op.neon;k.som.visible=!!op.som;for(const r of o.rodas)for(const filho of r.children)if(filho.geometry===aroGeo)filho.visible=!!op.rodas;
      if(k.som.visible)for(const obj of k.falantes)obj.scale.setScalar(obj.userData.raio*(1+.48*pulso));
    }
    function suspensao(o,baixo){
      const limite=o.moto?.045:o.perfil.carga?.30:.30;
      const queda=typeof baixo==="number"?Math.max(-.08,Math.min(limite,baixo)):(baixo?(o.moto?.045:o.perfil.carga?.30:.095):0);
      o.grupo.position.y=-queda;
      if(o.queda===queda)return;
      o.queda=queda;
      for(const roda of o.rodas){
        const p=o.moto?roda:roda.parent;
        p.userData.alturaOriginal??=p.position.y;
        p.position.y=p.userData.alturaOriginal+queda;
      }
    }
    function suspensaoIndependente(o,c){
      if(!o || o.moto || !Array.isArray(c.suspensaoRodas))return;
      const rodasTrator=o.engate?Math.min(6,o.rodas.length):o.rodas.length;
      const eixos=Math.max(1,Math.ceil(rodasTrator/2));
      for(let i=0;i<rodasTrator;i++){
        const p=o.rodas[i].parent;if(!p)continue;
        const lado=i%2, eixo=Math.floor(i/2), t=eixos>1?eixo/(eixos-1):0;
        const dianteira=c.suspensaoRodas[lado]||0,traseira=c.suspensaoRodas[2+lado]||0;
        const deslocamento=dianteira+(traseira-dianteira)*t;
        const original=p.userData.alturaOriginal??p.position.y;
        p.position.y=original+(o.queda||0)+deslocamento;
      }
    }
    function sincronizar(lista, prefixo) {
      const vistos = new Set();
      for (const m of lista) {
        const k = prefixo + m.id;
        vistos.add(k);
        let o = veiculos.get(k);
        if(prefixo==="r" && o && (o.estado.modelo!==m.modelo || o.estado.cor!==m.cor)){
          removerRemoto(o); o=null;
        }
        if (!o) {
          o = MD.criarVeiculo(carroceria(m.modelo), m.cor, { proprios: true, giroflex: m.giroflex });
          if (m.nome) {
            const sp = new T.Sprite(new T.SpriteMaterial({ map: texTexto(m.nome, "#ffffff", "rgba(0,0,0,0.55)", 256, 64, 34), depthTest: false }));
            o.rotulo=sp; sp.userData.rotulo=true; sp.scale.set(3, 0.75, 1); sp.position.y = 2.6; o.grupo.add(sp);
          }
          scene.add(o.grupo); veiculos.set(k, o);
        }
        if(o.rotulo)o.rotulo.visible=!m.aPe;
        if(o.piloto)o.piloto.visible=!m.aPe;
        o.grupo.position.set(m.x, 0, m.z);
        if(prefixo==="r"){suspensao(o,m.altura??m.baixo);visual(o,m.custom,m.fm?pulsoFM:0,m.cortando&&!m.aPe);}
        o.grupo.rotation.set(0,-m.ang,0,"YZX");
        if(o.engate)o.engate.rotation.y=-(m.dobra||0);
        const raioVisual=o.perfil?.r||.33; o.rodas.forEach((r) => (r.rotation.z = -(m.andou || 0) / raioVisual));
        if (o.pivos) o.pivos.forEach((pv) => (pv.rotation.y = -(m.direcao || 0)));
        if (o.moto) {
          const lat = ((m.v || 0) ** 2 / o.perfil.eixo) * Math.tan(m.direcao || 0);
          const alvo = m.caido ? 1.38 : Math.max(-0.74, Math.min(0.74, Math.atan(lat / 9.8)));   // derrubada: deitada
          o.inc = (o.inc || 0) + (alvo - (o.inc || 0)) * 0.11;
          o.grupo.rotation.x = o.inc;
        }
        assentar(o,m);
        o.estado = m;
      }
      for (const [k, o] of veiculos) if (k.startsWith(prefixo) && !vistos.has(k)) { if(prefixo==="r") removerRemoto(o); else scene.remove(o.grupo); veiculos.delete(k); }
    }

    // ---------- o jogador a pé: boneco e câmera de 1ª, 2ª e 3ª pessoa ----------
    let pessoa = null, corPessoa = null, estiloPessoa = null;
    const camPe = new T.PerspectiveCamera(72, container.clientWidth / container.clientHeight, 0.05, VISTA * 1.3);
    // Acessório de arcade reutilizado entre as câmeras.
    const acessorio=new T.Group(),visaoMao=new T.Group();
    acessorio.name="acessorio-arcade";
    const esmalte=new T.MeshStandardMaterial({color:0x303951,metalness:.25,roughness:.45});
    const detalhe=new T.MeshBasicMaterial({color:0x6dffe4});
    acessorio.add(new T.Mesh(fundir([
      caixaGeo(.28,.079,.075,.082,.087,0),caixaGeo(.078,.14,.064,-.011,.01,0,-.18)
    ]),esmalte));
    acessorio.add(new T.Mesh(caixaGeo(.039,.083,.079,.154,.088,0),detalhe));
    scene.add(visaoMao);
    function atualizarApe(pe, cor, olhar, dt, agora, aparencia) {
      acessorio.visible=false;visaoMao.visible=false;
      if (!pe) { if (pessoa) pessoa.grupo.visible = false; if (jogador && jogador.piloto) jogador.piloto.visible = true; return; }
      const chaveAparencia=JSON.stringify(aparencia||{});
      if (!pessoa || corPessoa !== cor || estiloPessoa!==chaveAparencia) { if (pessoa) scene.remove(pessoa.grupo); pessoa = MD.criarPessoa(cor || "#c0392b", { detalhe: true,aparencia:aparencia||{} }); corPessoa = cor;estiloPessoa=chaveAparencia; scene.add(pessoa.grupo); }
      if (jogador && jogador.piloto) jogador.piloto.visible = false;          // desceu da moto
      const g = pessoa.grupo, P = pessoa;
      g.visible = !pe.carona && pe.cam !== 0;
      g.position.set(pe.x, pe.y || 0, pe.z);
      g.rotation.set(0, -pe.ang, 0);
      // passada: a fase anda com a distância; correndo, passos mais longos e joelho mais dobrado
      const v = pe.v || 0, correndo = v > 3, noAr = (pe.y || 0) > 0.02;
      const fase = pe.andou * (correndo ? 2.3 : 3.4), amp = Math.min(correndo ? 0.95 : 0.55, 0.2 + v * 0.16);
      const anda = v > 0.15 ? 1 : 0, sF = Math.sin(fase), cF = Math.cos(fase);
      const k = Math.min(1, (dt || 0.016) * 14), suave = (o, alvo) => (o.rotation.z += (alvo - o.rotation.z) * k);
      for (const i of [0, 1]) {
        const sg = i ? -1 : 1, sw = sF * sg;
        suave(P.pernas[i], noAr ? (i ? -0.2 : 0.75) : sw * amp * anda);
        // o joelho dobra quando a perna volta (pé saindo do chão)
        suave(P.canelas[i], noAr ? -1.1 : -Math.max(0, -cF * sg) * amp * 1.3 * anda - 0.04);
        suave(P.bracos[i], noAr ? -0.6 : -sw * amp * 0.85 * anda);
        P.bracos[i].rotation.x = noAr ? sg * 0.5 : sg * 0.06;
        suave(P.antebracos[i], (correndo ? 1.35 : 0.25 + 0.2 * anda) + (noAr ? 0.4 : 0));
      }
      const idade=agora-(pe.disparo?.tempo??-10);
      const exibindo=idade>=0 && idade<.9 && !pe.caido && !pe.carona;
      if(exibindo){
        const impulso=Math.max(0,1-idade/.19)**2;
        acessorio.visible=true;
        esmalte.color.setHex([0x384460,0x9499a3,0xf4b729][pe.disparo.estilo]||0x384460);
        if(pe.cam!==0){
          if(acessorio.parent!==P.maos[0])P.maos[0].add(acessorio);
          acessorio.rotation.set(0,0,-PI/2);
          g.rotation.y=-(pe.camAng??pe.ang)-(pe.cam===1?PI:0);
          P.bracos[0].rotation.z=1.24+impulso*.14;
          P.antebracos[0].rotation.z=.33;
        }
      }
      // tronco: inclina para a frente correndo, sobe e desce com os passos, respira parado
      P.corpo.rotation.z += ((correndo ? -0.22 : -0.03 * anda) - P.corpo.rotation.z) * k;
      P.corpo.position.y = anda && !noAr ? Math.abs(cF) * 0.04 * Math.min(1, v / 2) : Math.sin(relogioCena * 1.7) * 0.006;
      // cabeça acompanha a câmera (até ~70° para os lados)
      const rel = Math.max(-1.2, Math.min(1.2, normAng((pe.camAng !== undefined ? pe.camAng : pe.ang) - pe.ang)));
      P.cabeca.rotation.y = pe.cam === 1 ? 0 : -rel; P.cabeca.rotation.z = Math.max(-0.5, Math.min(0.5, olhar.pitch || 0));
      if (pe.caido) { g.rotation.z = -PI / 2; g.position.y = 0.15; }
      const piso=M.altura(pe.x,pe.z)+M.relevoLombada(pe.x,pe.z);g.position.y+=piso;
      // câmeras
      const yaw = pe.camAng !== undefined ? pe.camAng : pe.ang - (olhar.yaw || 0), pit = olhar.pitch || 0;
      const fx = Math.cos(yaw), fz = Math.sin(yaw), y0 = pe.y || 0;
      if(pe.carona){
        const d=Math.max(6,pe.carona.comp*.72+4);
        camPe.position.set(pe.x-fx*d,piso+Math.max(1.5,d*.52-pit*3),pe.z-fz*d);
        camPe.lookAt(pe.x,piso+1.15,pe.z);
        return;
      }
      if (pe.cam === 0) {
        camPe.position.set(pe.x + Math.cos(pe.ang) * 0.12, piso + (pe.caido ? 0.35 : 1.68) + y0 + P.corpo.position.y, pe.z + Math.sin(pe.ang) * 0.12);
        camPe.lookAt(camPe.position.x + fx * Math.cos(pit), camPe.position.y + Math.sin(pit), camPe.position.z + fz * Math.cos(pit));
        if(exibindo){
          if(!visaoMao.children.length){
            const pele=P.maos[0].material;
            visaoMao.add(new T.Mesh(fundir([caixaGeo(.1,.098,.09,0,0,0),caixaGeo(.105,.105,.32,.03,-.09,.14,.05)]),pele));
          }
          if(acessorio.parent!==visaoMao)visaoMao.add(acessorio);
          acessorio.rotation.set(0,PI/2,0);
          visaoMao.visible=true;
          visaoMao.position.copy(camPe.position);visaoMao.quaternion.copy(camPe.quaternion);
          visaoMao.translateX(Math.min(.16,camPe.aspect*.19));visaoMao.translateY(-.23);visaoMao.translateZ(-.44);
          visaoMao.rotateX(.16*Math.max(0,1-idade/.19)**2);
        }
      } else if (pe.cam === 1) {
        camPe.position.set(pe.x + fx * 3.2, piso + 1.7 - pit * 2 + y0 * 0.5, pe.z + fz * 3.2);
        camPe.lookAt(pe.x, piso + 1.25 + y0, pe.z);
      } else {
        const dist = 3.8, alt = Math.max(0.5, 2.1 - pit * 3);
        camPe.position.set(pe.x - fx * dist, piso + alt + y0 * 0.6, pe.z - fz * dist);
        camPe.lookAt(pe.x + fx * 1.5, piso + 1.35 + y0 * 0.6, pe.z + fz * 1.5);
      }
    }
    const normAng = (a) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
    let relogioCena = 0;
    const fumacasDrift=[];
    let proximaFumaca=0;
    const geoFumaca=new T.SphereGeometry(.17,7,5);
    for(let i=0;i<8;i++){
      const mesh=new T.Mesh(geoFumaca,new T.MeshBasicMaterial({color:0xb9bdc2,transparent:true,opacity:0,depthWrite:false}));
      mesh.visible=false;scene.add(mesh);fumacasDrift.push({mesh,vida:0,vx:0,vy:0,vz:0});
    }
    function atualizarFumacaDrift(c,dt,S){
      if(c.derrapando && (c.deriva||0)>.075 && Math.abs(c.v)>7 && relogioCena>=proximaFumaca){
        const fx=Math.cos(c.ang),fz=Math.sin(c.ang),ladoX=-Math.sin(c.ang),ladoZ=Math.cos(c.ang);
        for(const lado of [-1,1]){
          const p=fumacasDrift.find(q=>q.vida<=0);if(!p)break;
          const x=c.x-fx*S.entreEixos*.42+ladoX*lado*S.larg*.34;
          const z=c.z-fz*S.entreEixos*.42+ladoZ*lado*S.larg*.34;
          p.mesh.position.set(x,M.altura(x,z)+M.relevoLombada(x,z)+.09,z);
          p.mesh.scale.setScalar(.65);p.vida=1;
          p.vx=-fx*.22+(Math.random()-.5)*.45;
          p.vz=-fz*.22+(Math.random()-.5)*.45;p.vy=.42+Math.random()*.22;
          p.mesh.visible=true;
        }
        proximaFumaca=relogioCena+.105;
      }
      for(const p of fumacasDrift){
        if(p.vida<=0)continue;
        p.vida=Math.max(0,p.vida-dt*1.35);
        p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.mesh.position.z+=p.vz*dt;
        p.mesh.scale.setScalar(.65+(1-p.vida)*1.9);
        p.mesh.material.opacity=p.vida*.24;
        if(p.vida<=0)p.mesh.visible=false;
      }
    }

    // porta do motorista: abre ao entrar/sair e fecha sozinha depois
    let portaAte = -1;
    function abrirPorta(seg) { portaAte = relogioCena + (seg || 1.4); }
    function atualizarPorta(dt) {
      const pt = jogador && jogador.porta;
      if (!pt) return;
      const alvo = relogioCena < portaAte ? 1 : 0;
      const antes = pt.aberta;
      pt.aberta += Math.max(-dt * 2.6, Math.min(dt * 3.2, alvo - pt.aberta));
      pt.pivo.rotation.y = -1.15 * (1 - Math.pow(1 - pt.aberta, 2));
      pt.pivo.visible = pt.vao.visible = pt.aberta > 0.005;
      if (antes > 0.005 && pt.aberta <= 0.005 && aoFecharPorta) aoFecharPorta();
    }
    let aoFecharPorta = null;

    // ---------- estilhaços das batidas (pedaços de lataria, vidro e faísca) ----------
    const cacos = [];
    const geoCaco = new T.BoxGeometry(0.09, 0.03, 0.12);
    const matsCaco = [new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.6, roughness: 0.4 }), new T.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.7 }),
      new T.MeshBasicMaterial({ color: 0xffb347 }), new T.MeshStandardMaterial({ color: 0x1b1b1b })];
    function estilhacos(x, z, forca, cor) {
      const n = Math.min(26, Math.round(6 + forca * 2.2));
      for (let i = 0; i < n; i++) {
        let k = cacos.find((q) => q.vida <= 0);
        if (!k) { if (cacos.length >= 80) break; k = { malha: new T.Mesh(geoCaco, matsCaco[0]) }; scene.add(k.malha); cacos.push(k); }
        const tipo = i % 4;
        k.malha.material = tipo === 0 && cor ? cor : matsCaco[tipo];
        const a = Math.random() * PI * 2, v = 1.5 + Math.random() * forca * 0.6;
        k.malha.position.set(x, M.altura(x,z)+0.5 + Math.random() * 0.5, z);
        k.vx = Math.cos(a) * v; k.vz = Math.sin(a) * v; k.vy = 1.5 + Math.random() * 3.5;
        k.gx = (Math.random() - 0.5) * 18; k.gz = (Math.random() - 0.5) * 18;
        k.vida = tipo === 2 ? 0.35 : 6; k.malha.visible = true; k.malha.scale.setScalar(tipo === 2 ? 0.6 : 0.7 + Math.random() * 0.9);
      }
    }
    function atualizarCacos(dt) {
      for (const k of cacos) {
        if (k.vida <= 0) continue;
        k.vida -= dt;
        const m = k.malha;
        const piso=M.altura(m.position.x,m.position.z)+.03;
        if (m.position.y > piso || k.vy > 0) {
          k.vy -= 9.8 * dt; m.position.x += k.vx * dt; m.position.y += k.vy * dt; m.position.z += k.vz * dt;
          m.rotation.x += k.gx * dt; m.rotation.z += k.gz * dt;
          if (m.position.y <= piso) { m.position.y = piso; k.vy = 0; m.rotation.x = 0; m.rotation.z = 0; }
        }
        if (k.vida <= 0) m.visible = false;
      }
    }

    // ---------- pedestres e ciclistas ----------
    const gente = new Map();
    // Passageiros são filhos do veículo, acompanhando até a rotação da carroceria.
    const sentados=new Map();
    function sincronizarBancos(lista,estado){
      const ocupados=new Map(),vistos=new Set();
      const passageiros=lista.filter(p=>p.carona);
      if(estado.ape?.carona)passageiros.push({id:estado.meuId,carona:estado.ape.carona.id,cor:estado.corPessoa});
      for(const p of passageiros.sort((a,b)=>a.id.localeCompare(b.id))){
        const auto=p.carona===estado.meuId?jogador:veiculos.get("r"+p.carona);
        if(!auto || auto.moto)continue;
        const f=auto.perfil,k=ocupados.get(auto)||0;
        if(k>=3 || (k && (f.doisLugares||(f.cacamba&&!f.dupla)||f.carga)))continue;
        ocupados.set(auto,k+1);vistos.add(p.id);
        let corpo=sentados.get(p.id);
        if(!corpo){
          const boneco=MD.criarPessoa(p.cor);
          corpo=boneco.grupo;corpo.name="carona-"+p.id;
          for(const perna of boneco.pernas)perna.rotation.z=1.45;
          for(const braco of boneco.bracos)braco.rotation.z=.6;
          sentados.set(p.id,corpo);
        }
        if(corpo.parent!==auto.grupo)auto.grupo.add(corpo);
        const y=f.capo-(f.carga?.28:0);
        const escala=Math.max(.35,Math.min(.82,(f.teto-y-.06)/.9));
        corpo.scale.setScalar(escala);
        corpo.position.set(k?Math.max(f.xTT+.15,-1.3)-.1:f.cacamba&&!f.dupla?f.xTT+.34:f.xPB-1.42,y-.88*escala,k===1?-.37:.37);
      }
      for(const [id,g] of sentados)if(!vistos.has(id)){
        g.parent?.remove(g);g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});sentados.delete(id);
      }
    }
    function sincronizarGente(lista) {
      const vistos = new Set();
      for (const p of lista) {
        vistos.add(p.id);
        let o = gente.get(p.id);
        if (o && o.tipo !== p.tipo) { scene.remove(o.grupo); o = null; }   // id reaproveitado numa partida nova
        if (!o) {
          o = p.tipo === "bike" ? MD.criarBicicleta(p.corBike, p.cor) : MD.criarPessoa(p.cor,{aparencia:p.aparencia||{}});
          if(p.tipo==="online"){
            const sp=new T.Sprite(new T.SpriteMaterial({map:texTexto(p.nome,"#ffffff","rgba(0,0,0,0.6)",256,64,34),depthTest:false}));
            o.item=acessorio.clone();
            o.item.position.y=-.55;o.item.rotation.z=-PI/2;
            o.bracos[0].add(o.item);
            sp.scale.set(2.5,.625,1);sp.position.y=2.2;o.grupo.add(sp);o.rotulo=sp;
          }
          o.tipo = p.tipo; scene.add(o.grupo); gente.set(p.id, o);
        }
        o.grupo.position.set(p.x, M.altura(p.x,p.z), p.z);
        o.grupo.rotation.set(0, -p.ang, 0);
        const fase = p.andou * (p.tipo === "bike" ? 1.6 : 3.2);
        if (p.caido) {                       // atropelado: deitado no chão
          o.grupo.rotation.z = p.tipo === "bike" ? 0 : -PI / 2; o.grupo.rotation.x = p.tipo === "bike" ? PI / 2 : 0;
          o.grupo.position.y += p.tipo === "bike" ? 0.1 : 0.15;
        } else if (p.tipo === "bike") {
          o.pernas[0].rotation.z = 0.9 + Math.sin(fase) * 0.55; o.pernas[1].rotation.z = 0.9 - Math.sin(fase) * 0.55;
        } else {
          const balanco = p.fase === "esperando" ? 0 : Math.sin(fase) * 0.5;
          o.pernas[0].rotation.z = balanco; o.pernas[1].rotation.z = -balanco;
          if(o.item)o.item.visible=!!p.efeito;
          o.bracos[0].rotation.z = p.efeito?PI/2:-balanco*.8; o.bracos[1].rotation.z = balanco * 0.8;
        }
      }
      for (const [id, o] of gente) if (!vistos.has(id)) { if(o.rotulo){o.rotulo.material.map.dispose();o.rotulo.material.dispose();} scene.remove(o.grupo); gente.delete(id); }
    }

    // ---------- câmeras ----------
    const aspecto = container.clientWidth / container.clientHeight;
    const nova = (fov) => { const c = new T.PerspectiveCamera(fov, aspecto, 0.05, VISTA * 1.3); c.rotation.order = "YXZ"; return c; };
    const camInterna = nova(70), camCapo = nova(68), camPara = nova(72);
    function trocarVeiculo(modelo, cor, custom) {
      if (jogador) {
        descartarKit(jogador);
        scene.remove(jogador.grupo);
        cockpit.descartar();
        Object.values(jogador.mats).forEach((m) => m.dispose());   // materiais de luz só deste veículo
        // (as geometrias da lataria são compartilhadas com os carros do trânsito: não descartar)
      }
      jogador = MD.criarVeiculo(carroceria(modelo), cor || op.cor || "#c0392b", { jogador: true, proprios: true, aro: custom?.aro ?? 0 });
      scene.add(jogador.grupo);
      cockpit = jogador.moto ? Cockpit.criarMoto(jogador, q) : Cockpit.criar(jogador, q);
      const p = jogador.perfil;
      farol.position.set(jogador.moto ? p.xFarol + 0.05 : p.L / 2 - 0.1, jogador.moto ? p.yFarol : 0.75, 0);
      farol.target.position.set(25, -1.2, 0);
      luzRe.position.set(-p.L / 2 - 0.4, 0.8, 0);
      jogador.grupo.add(farol, farol.target, luzRe, camInterna, camCapo, camPara);
      if(jogador.engate)jogador.carreta.add(luzRe);
      camInterna.position.copy(cockpit.olho);
      if (jogador.moto) camCapo.position.set(p.gb[0] + 0.1, p.gb[1] + 0.12, 0);
      else camCapo.position.set(p.carga?p.L/2+.1:Math.min(0.4, p.xPB - 0.1), p.capo + 0.35, 0);
      camPara.position.set(p.L / 2 + 0.1, jogador.moto ? p.r + 0.15 : 0.45, 0);
      inclinacao = 0;
      return jogador;
    }
    trocarVeiculo(op.modelo || "hatch", op.cor, { aro: op.aro ?? 0 });
    const camFora = nova(60), camLonge = nova(55), camAerea = nova(55), camCinema = nova(45);
    const CAMERAS = [
      { id: "interna", nome: "Interna (motorista)", cam: camInterna },
      { id: "capo", nome: "Capô", cam: camCapo },
      { id: "parachoque", nome: "Para-choque", cam: camPara },
      { id: "perto", nome: "Atrás do carro", cam: camFora },
      { id: "longe", nome: "Atrás (longe)", cam: camLonge },
      { id: "cinema", nome: "Cinematográfica (beira da estrada)", cam: camCinema },
      { id: "aerea", nome: "Aérea", cam: camAerea },
    ];
    function redimensionar() {
      const w = container.clientWidth, h = container.clientHeight;
      renderer.setSize(w, h);
      CAMERAS.forEach((c) => { c.cam.aspect = w / h; c.cam.updateProjectionMatrix(); });
      camPe.aspect = w / h; camPe.updateProjectionMatrix();
    }
    window.addEventListener("resize", redimensionar);

    // ---------- bandos de passaros no ceu ----------
    // Silhuetas leves, sem sombras e sem fisica: acompanham a regiao do jogador.
    const bandos=[];
    {
      const forma=new T.Shape();
      forma.moveTo(0,0);forma.lineTo(.95,.2);forma.lineTo(.42,.13);forma.lineTo(.12,.28);forma.closePath();
      const asaGeo=new T.ShapeGeometry(forma);
      const asaMat=new T.MeshBasicMaterial({color:0x202a32,side:T.DoubleSide,fog:false,depthWrite:false});
      for(let b=0;b<2;b++){
        const bando=new T.Group();
        for(let i=0;i<7;i++){
          const ave=new T.Group();
          const esq=new T.Group(),dir=new T.Group();
          const a1=new T.Mesh(asaGeo,asaMat),a2=new T.Mesh(asaGeo,asaMat);
          esq.add(a1);dir.add(a2);esq.position.x=-.05;dir.position.x=.05;
          a2.scale.x=-1;
          ave.add(esq,dir);
          ave.position.set((i-3)*2.1,Math.sin(i*2.4)*.65,-Math.abs(i-3)*1.25);
          ave.scale.setScalar(.72+(i%3)*.1);
          bando.add(ave);bandos.push({ave,esq,dir,indice:i+b*7,grupo:bando});
        }
        scene.add(bando);
      }
    }
    // ---------- dia e noite ----------
    let noite = 0;
    const corDia = new T.Color(0xa9cbee), corNoite = new T.Color(0x182438), corPor = new T.Color(0xf0a060), tmp = new T.Color();
    const lua = new T.DirectionalLight(0x9db8e8, 0); scene.add(lua);
    function ceuPelaHora(hora, px, pz) {
      // Protege a cena contra horário inválido vindo de saves antigos.
      hora = Number.isFinite(Number(hora)) ? ((Number(hora) % 24) + 24) % 24 : 12;
      const a = ((hora - 6) / 24) * 2 * PI;                  // 6h nasce, 18h se põe
      const alt = Math.sin(a), luz = Math.max(0, Math.min(1, alt * 3 + 0.25));
      noite = 1 - luz;
      const por = Math.max(0, 1 - Math.abs(alt) * 2.7) * (alt > -0.25 ? 1 : 0);
      tmp.copy(corNoite).lerp(corDia, luz).lerp(corPor, por * 0.64);
      scene.background.copy(tmp); scene.fog.color.copy(tmp); ceuMat.color.copy(tmp);
      hemi.intensity = 0.42 + luz * 0.78;
      lua.intensity = noite * 0.62;
      MD.luzReflexo(0.2 + luz * 0.8);
      sol.intensity = luz * 2.6;
      sol.color.set(0xfff1dc).lerp(new T.Color(0xffa060), por);
      const dx = Math.cos(a) * 0.6, dy = Math.max(0.08, alt), dz = 0.45;
      const cota=M.altura(px,pz);sol.position.set(px + dx * 120, cota+dy * 120, pz + dz * 120); sol.target.position.set(px, cota, pz); sol.target.updateMatrixWorld();
      lua.position.set(px - dx * 100, cota + Math.max(0.35, -alt) * 110, pz - dz * 100); lua.target.position.set(px, cota, pz); lua.target.updateMatrixWorld();
      solBola.position.set(px + Math.cos(a) * VISTA, Math.sin(a) * VISTA, pz + 0.3 * VISTA); solBola.visible = alt > -0.05;
      brilho.material.opacity = luz * (0.58 + por * 0.42);
      ceu.position.set(px, 0, pz); estrelas.position.set(px, 0, pz);
      estrelasMat.opacity = Math.max(0, noite - 0.3);
      matsPredio.forEach((m) => (m.emissiveIntensity = noite * 1.1));
      matLampada.emissiveIntensity = noite > 0.5 ? 2.5 : 0;
      M.postos.concat(M.hoteis).forEach((p) => p.luzMat && (p.luzMat.emissiveIntensity = noite > 0.5 ? 2.5 : 0.6));
      return noite;
    }

    // ---------- atualizar tudo ----------
    let pulsoFM=0;
    let tremor = 0, iniciouFora = false, cinemaPonto = null;
    const alvo = new T.Vector3(), tmpV = new T.Vector3();
    // A inclinação é visual. A simulação continua no plano x,z.
    function assentar(o,c){
      const x=c.x,z=c.z,h=M.altura(x,z);
      const e=(o.perfil?.eixo || Fisica.CARROS[c.modeloId||c.modelo]?.entreEixos || 2.6)/2;
      const ex=Math.cos(c.ang||0)*e,ez=Math.sin(c.ang||0)*e;
      const frente=M.relevoLombada(x+ex,z+ez),tras=M.relevoLombada(x-ex,z-ez);
      const largura=o.moto?0:(o.perfil?.W||1.7)*.39;
      const lx=-Math.sin(c.ang||0)*largura,lz=Math.cos(c.ang||0)*largura;
      const queda=(a,b)=>(M.buracoEm(a+lx,b+lz)||M.buracoEm(a-lx,b-lz))?.profundidade||0;
      const qf=queda(x+ex,z+ez),qt=queda(x-ex,z-ez);
      // Altura absoluta por quadro: evita acumular relevo e deslocamento da suspensão.
      o.grupo.position.y=-(o.queda||0)+h+(frente+tras-qf-qt)/2;
      o.grupo.rotation.z+=Math.atan((qt-qf)/(2*e));
      o.grupo.rotation.z+=Math.atan((frente-tras)/(2*e));
      if(!h)return;
      const a=c.ang||0,dx=Math.cos(a)*1.5,dz=Math.sin(a)*1.5;
      o.grupo.rotation.z+=Math.atan((M.altura(x+dx,z+dz)-M.altura(x-dx,z-dz))/3);
      o.grupo.rotation.x-=Math.atan((M.altura(x-dz,z+dx)-M.altura(x+dz,z-dx))/3);
    }
    const faiscas = [];
    const geoFaisca = new T.BoxGeometry(.018,.018,.11);
    const matFaisca = new T.MeshBasicMaterial({color:0xffa12b,transparent:true,opacity:1});
    let proximaFaisca=0;
    function faiscarSobCarro(c,dt,altura){
      for(let i=faiscas.length-1;i>=0;i--){
        const f=faiscas[i];f.vida-=dt;
        f.mesh.position.x+=f.vx*dt;f.mesh.position.y+=f.vy*dt;f.mesh.position.z+=f.vz*dt;
        f.vy-=5.5*dt;f.mesh.material.opacity=Math.max(0,f.vida/.24);
        if(f.vida<=0){scene.remove(f.mesh);faiscas.splice(i,1);}
      }
      const rebaixamento=Math.max(0,Number(altura)||0);
      if(rebaixamento<.18||Math.abs(c.v||0)<1.1||relogioCena<proximaFaisca)return;
      const a=c.ang||0,fx=Math.cos(a),fz=Math.sin(a),lado=-Math.sin(a),ladoZ=Math.cos(a);
      const base=M.altura(c.x,c.z)+M.relevoLombada(c.x,c.z)+.035;
      // Dois pontos de contato sob as laterais do assoalho; lombadas aumentam o atrito visual.
      const lombada=M.relevoLombada(c.x+fx*.45,c.z+fz*.45)>M.relevoLombada(c.x-fx*.45,c.z-fz*.45);
      const quantidade=lombada?7:4;
      for(let i=0;i<quantidade&&faiscas.length<48;i++){
        const ladoCarro=i%2?1:-1,atraso=(Math.random()-.5)*.75;
        const mesh=new T.Mesh(geoFaisca,matFaisca.clone());
        mesh.position.set(c.x-fx*.25+fx*atraso+lado*ladoCarro*.58,base,c.z-fz*.25+fz*atraso+ladoZ*ladoCarro*.58);
        mesh.rotation.set(Math.random()*1.4,Math.random()*Math.PI,a);
        scene.add(mesh);
        faiscas.push({mesh,vida:.16+Math.random()*.12,vx:-fx*(.7+Math.random()*1.8)+lado*(Math.random()-.5)*1.2,vy:1.2+Math.random()*2.4,vz:-fz*(.7+Math.random()*1.8)+ladoZ*(Math.random()-.5)*1.2});
      }
      proximaFaisca=relogioCena+(lombada?.045:.095);
    }
    function atualizar(estado) {
      pulsoFM=estado.pulso||0;
      for(const o of manchas){
        const t=o.ate-relogioCena;
        o.visible=t>0;o.material.opacity=Math.min(.9,Math.max(0,t/2));
        o.scale.setScalar(Math.min(1,.25+(9-t)*1.8));
      }
      const { carro: c, dt, hora, modo, olhar, pisca, trafego, remotos, tempoSemaforo } = estado;
      // Culling por distância: a neblina oculta os setores além do alcance.
      const alcanceArvores=VISTA+150, alcanceArvores2=alcanceArvores*alcanceArvores;
      for(const lote of lotesArvores){
        const dx=lote.x-c.x,dz=lote.z-c.z,vis=dx*dx+dz*dz<=alcanceArvores2;
        if(lote.meshes[0].visible!==vis){lote.meshes[0].visible=vis;lote.meshes[1].visible=vis;}
      }
      const S = Fisica.ficha(c);
      ceuPelaHora(hora, c.x, c.z);
      tempoAtmosferico(estado.ape||c,estado.chuva||0,dt||0,estado);
      atualizarCacos(dt || 0);
      for (const h of moinhos) h.rotation.z += (dt || 0) * 0.6;
      const tPisca = performance.now() / 1000;
      for (const g of giroflexParados) { const lig = Math.floor(tPisca * 3) % 2 === 0; g.mA.emissiveIntensity = lig ? 2.5 : 0.1; g.mB.emissiveIntensity = lig ? 0.1 : 2.5; }
      relogioCena += dt || 0;
      for(const trem of trens){const d=(relogioCena*trem.velocidade+trem.offset)%trem.ferro.L,p=pontoFerro(trem.ferro,d);trem.grupo.position.set(p.x,M.altura(p.x,p.z)+.08,p.z);trem.grupo.rotation.y=-Math.atan2(p.tz,p.tx);}
      atualizarFumacaDrift(c,dt||0,S);
      atualizarAnimais(dt||0,c);
      const solo=M.altura(c.x,c.z);
      const direcao=c.ang||0;
      for(let b=0;b<2;b++){
        const ang=direcao+(b===0?-.48:.62)+Math.sin(relogioCena*.11+b)*.12;
        const cx=c.x+Math.cos(ang)*48,cz=c.z+Math.sin(ang)*48;
        const grupo=bandos[b*7].grupo;
        grupo.position.set(cx,solo+31+b*8+Math.sin(relogioCena*1.7+b)*1.8,cz);
        grupo.rotation.y=-ang+Math.PI/2;
      }
      for(const p of bandos){
        const flap=Math.sin(relogioCena*8+p.indice*.9)*.48;
        p.esq.rotation.z=flap;p.dir.rotation.z=-flap;
      }
      atualizarBairros(c,estado.ape,remotos||[],dt||0);
      atualizarApe(estado.ape, estado.corPessoa, olhar || {}, dt,estado.relogio,estado.aparenciaPessoa);
      for(const [i,g] of gruposManifestacao.entries()){
        for(const [j,p] of g.pessoas.entries()){
          const fase=relogioCena*2.2+j*.83+i,passo=Math.sin(fase);
          for(let k=0;k<p.bracos.length;k++)p.bracos[k].rotation.z=Math.sin(fase+k*Math.PI)*.42;
          for(let k=0;k<p.pernas.length;k++)p.pernas[k].rotation.z=Math.sin(fase+k*Math.PI)*.22;
          p.grupo.position.y=.08+Math.abs(passo)*.045;
        }
        for(const b of g.bandeiras){
          const a=b.geo.attributes.position;
          for(let v=0;v<a.count;v++){
            const n=v*3,x=b.base[n],y=b.base[n+1],z=b.base[n+2];
            const peso=(x+.54)/1.08,onda=Math.sin(relogioCena*5.2+b.fase+x*5.5+y*2.2);
            a.array[n]=x;a.array[n+1]=y+Math.sin(relogioCena*3+b.fase+x*2)*.025*peso;
            a.array[n+2]=z+(onda*.105*b.forca*peso)-(peso*peso*.055);
          }
          a.needsUpdate=true;b.geo.computeVertexNormals();
        }
      }
      atualizarPorta(dt || 0);
      // carro do jogador
      jogador.grupo.position.set(c.x, 0, c.z);
      suspensao(jogador,estado.altura??estado.baixo);visual(jogador,estado.custom,estado.pulso,c.cortando&&c.rpm>S.corte*.87);
      suspensaoIndependente(jogador,c);
      jogador.grupo.rotation.order = "YZX";          // vira (y), depois arfagem (z) e rolagem (x) no próprio eixo do carro
      jogador.grupo.rotation.y = -c.ang;
      if(jogador.engate) jogador.engate.rotation.y=-c.dobra;
      else if (!jogador.moto) { jogador.grupo.rotation.z = c.arfagem || 0; jogador.grupo.rotation.x = c.rolagem || 0; }
      // moto deita na curva: tan(inclinação) = aceleração lateral / g
      if (jogador.moto) {
        const lat = (c.v * c.v / S.entreEixos) * Math.tan(c.direcao) * (c.derrapando ? 0.7 : 1);
        let alvoInc = Math.max(-0.74, Math.min(0.74, Math.atan(lat / 9.8)));
        if (c.caido) alvoInc = inclinacao >= 0 ? 1.38 : -1.38;          // caiu: moto deitada no chão
        inclinacao += (alvoInc - inclinacao) * Math.min(1, dt * 5);
        jogador.grupo.rotation.x = inclinacao * (1 - 0.7 * c.grau);
        // Gire moto e piloto em torno do eixo da roda traseira, mantendo o pneu no chão.
        const eixo = jogador.rodas[1].position;
        jogador.grupo.rotation.z = c.grau;
        if (c.grau) {
          const deslocamento = eixo.clone().applyQuaternion(jogador.grupo.quaternion);
          jogador.grupo.position.x += eixo.x * Math.cos(c.ang) - deslocamento.x;
          jogador.grupo.position.z += eixo.x * Math.sin(c.ang) - deslocamento.z;
          jogador.grupo.position.y = eixo.y - deslocamento.y;
        }
      }
      assentar(jogador,c);
      faiscarSobCarro(c,dt||0,estado.altura??(estado.baixo?.095:0));
      jogador.pivos.forEach((pv) => (pv.rotation.y = -c.direcao));
      jogador.rodas.forEach((r,i) => (r.rotation.z = jogador.engate && i>=6 ? -c.giroBau : -c.giroRodas));
      const lz = c.luzes, aceso = lz.farol > 0;
      jogador.mats.lanterna.emissiveIntensity = c.freando ? 3.2 : aceso ? 1.1 : 0.15;
      jogador.mats.re.emissiveIntensity = c.marcha === "R" ? 2.5 : 0;
      jogador.mats.farol.emissiveIntensity = aceso ? (lz.alto ? 3 : 2) : 0.15;
      jogador.mats.setaE.emissiveIntensity = (lz.seta < 0 || lz.alerta) && pisca ? 3 : 0;
      jogador.mats.setaD.emissiveIntensity = (lz.seta > 0 || lz.alerta) && pisca ? 3 : 0;
      farol.intensity = aceso ? (lz.alto ? 260 : 120) : 0;
      farol.distance = lz.alto ? 160 : 75;
      farol.angle = lz.alto ? 0.42 : 0.55;
      farol.target.position.set(lz.alto ? 40 : 22, lz.alto ? 0 : -1.4, 0);
      luzRe.intensity = c.marcha === "R" && noite > 0.4 ? 3 : 0;
      cockpit.atualizar(c, { dt, pisca, hora: estado.horaTxt, limite: estado.limite });

      // trânsito e online
      sincronizar(trafego, "t");
      for(const r of remotos||[])r.pulso=estado.pulso;
      sincronizar(remotos || [], "r");
      sincronizarBancos(remotos||[],estado);
      sincronizar(estado.estacionados || [], "h");     // carros parados no hotel (manobrista)
      const amigos=(remotos||[]).filter(r=>r.aPe && !r.carona && Number.isFinite(r.px) && Number.isFinite(r.pz));
      sincronizarGente((estado.gente||[]).concat(amigos.map(r=>({
        id:"online-"+r.id,tipo:"online",efeito:r.efeito,nome:r.nome,cor:r.cor,x:r.px,z:r.pz,ang:r.angPe,
        andou:r.passo,fase:r.andando?"andando":"esperando"
      }))));
      for (const [, o] of veiculos) {
        const m = o.estado;
        o.mats.lanterna.emissiveIntensity = m.freando ? 3 : noite > 0.4 ? 1 : 0.15;
        o.mats.farol.emissiveIntensity = noite > 0.4 || m.farol ? 2 : 0.15;
        const sE = (m.seta < 0 || m.alerta) && pisca, sD = (m.seta > 0 || m.alerta) && pisca;
        o.mats.setaE.emissiveIntensity = sE ? 3 : 0; o.mats.setaD.emissiveIntensity = sD ? 3 : 0;
        if (o.giro) { const f = Math.floor(performance.now() / 160) % 2; o.giro.mA.emissiveIntensity = f ? 4 : 0; o.giro.mB.emissiveIntensity = f ? 0 : 4; }
      }
      // semáforos
      for (const s3 of semaforos3D) {
        const e = Mapa.estadoSemaforo(s3.sm, tempoSemaforo);
        if (e === s3.estado) continue;
        s3.estado = e;
        for (const cor in s3.mats) s3.mats[cor].emissiveIntensity = cor === e ? 3.2 : 0;
      }
      brilhosRua.visible=noite>.5&&estado.molhado>.03;
      haloRua.opacity=.62*estado.molhado;
      // luzes dos postes mais perto (só à noite)
      if (noite > 0.5) {
        const perto = M.postes.map((p) => [p, (p.x - c.x) ** 2 + (p.z - c.z) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 4);
        luzesPoste.forEach((l, i) => {
          const p = perto[i] && perto[i][0];
          if (!p) { l.intensity = 0; return; }
          if(brilhosRua.visible){
            const dx=Math.cos(p.ang),dz=Math.sin(p.ang),x=p.x+3*dx,z=p.z+3*dz;
            const dy=(M.altura(x-dz,z+dx)-M.altura(x+dz,z-dx))/2;
            const dh=(M.altura(x+dx,z+dz)-M.altura(x-dx,z-dz))/2;
            brilhosRua.setMatrixAt(i,new T.Matrix4().set(3*dx,0,-8*dz,x,3*dh,1,8*dy,M.altura(x,z)+.067,3*dz,0,8*dx,z,0,0,0,1));
            brilhosRua.instanceMatrix.needsUpdate=true;
          }
          l.position.set(p.x + Math.cos(p.ang) * 2, M.altura(p.x,p.z)+7.5, p.z + Math.sin(p.ang) * 2); l.intensity = 160;
        });
      } else luzesPoste.forEach((l) => (l.intensity = 0));
      // marcador pulsa
      if (marcador.visible) feixe.material.opacity = 0.25 + 0.12 * Math.sin(performance.now() / 300);

      // ---- câmeras ----
      tremor = Math.max(0, tremor - dt * 2.5);
      const vib = c.motorLigado ? 0.0012 + (c.rpm / 6000) * 0.0015 : 0;
      const fx = Math.cos(c.ang), fz = Math.sin(c.ang);
      camInterna.rotation.y = -PI / 2 - olhar.yaw - (estado.olharTras ? PI : 0);
      // Preserve a visão da pista em movimento. Parado, permita examinar todo o console.
      const pisoOlhar = -.8 + .69 * Math.min(1, Math.abs(c.v) / 5);
      const vertical = jogador.moto ? olhar.pitch : Math.max(pisoOlhar, olhar.pitch);
      camInterna.rotation.x = (cockpit.inclinacaoOlhar || -0.1) + vertical - (jogador.moto ? c.grau * 0.72 : 0);
      camInterna.rotation.z = jogador.moto ? inclinacao * 0.45 : 0;   // o piloto segura um pouco a cabeça na curva
      const inclina = Math.max(-1, Math.min(1, olhar.yaw / 1.5));
      // olhando para trás o motorista gira o tronco e põe a cabeça para o meio do carro
      const vira = Math.max(0, Math.min(1, (Math.abs(olhar.yaw) - 1.1) / 1.2)) * (jogador.moto ? 0 : 1);
      camInterna.position.set(cockpit.olho.x + (Math.random() - 0.5) * (tremor * 0.08 + vib) + vira * 0.12, cockpit.olho.y + (Math.random() - 0.5) * (tremor * 0.08 + vib) + vira * 0.06, cockpit.olho.z + inclina * 0.12 * (1 - vira) + vira * 0.36);
      camCapo.rotation.set(-0.04 + olhar.pitch, -PI / 2 - olhar.yaw - (estado.olharTras ? PI : 0), 0);
      camPara.rotation.set(-0.02 + olhar.pitch * 0.5, -PI / 2 - olhar.yaw * 0.5, 0);
      if (modo === "perto" || modo === "longe") {
        const cam = modo === "perto" ? camFora : camLonge;
        const pesado=jogador.perfil.carga;
        const dist = pesado ? Math.max(12,jogador.perfil.L+2)*(modo==="perto"?1:1.5) : (modo==="perto"?6.5:12);
        const base = pesado ? .41 : modo === "perto" ? 0.3 : 0.38;
        const elev = Math.max(0.03, Math.min(1.3, base - olhar.pitch));
        // Enquadra o meio do conjunto mesmo quando o baú fecha a curva.
        const d=jogador.engate?c.dobra:0;
        const x=c.x+6*(fx-Math.cos(c.ang+d)), z=c.z+6*(fz-Math.sin(c.ang+d));
        const a = c.ang + d*.5 + olhar.yaw + (estado.olharTras ? PI : 0);
        tmpV.set(x - Math.cos(a) * dist * Math.cos(elev), solo + 1.0 + Math.sin(elev) * dist, z - Math.sin(a) * dist * Math.cos(elev));
        if (!iniciouFora) { cam.position.copy(tmpV); iniciouFora = true; }
        cam.position.lerp(tmpV, 1 - Math.exp(-dt * 7));
        alvo.set(x + fx * 2, solo + 1.0, z + fz * 2);
        cam.lookAt(alvo);
      } else iniciouFora = false;
      if (modo === "aerea") {
        camAerea.position.set(c.x - fx * 6, solo + 45, c.z - fz * 6);
        camAerea.up.set(fx, 0, fz); camAerea.lookAt(c.x + fx * 4, solo, c.z + fz * 4);
      }
      if (modo === "cinema") {
        // câmera parada na beira da estrada; quando o carro se afasta, pula para frente
        if (!cinemaPonto || Math.hypot(cinemaPonto.x - c.x, cinemaPonto.z - c.z) > 90) {
          const v = Math.max(5, Math.abs(c.v));
          const lado = Math.random() < 0.5 ? 1 : -1;
          cinemaPonto = { x: c.x + fx * v * 3 - fz * 9 * lado, z: c.z + fz * v * 3 + fx * 9 * lado };
        }
        camCinema.position.set(cinemaPonto.x, M.altura(cinemaPonto.x,cinemaPonto.z)+1.6, cinemaPonto.z);
        camCinema.lookAt(c.x, solo + 0.9, c.z);
      }
      jogador.grupo.visible = true;
      if (jogador.moto) jogador.cabeca.visible = modo !== "interna";
    }

    // ---------- desenhar ----------
    // Contador de FPS da partida: overlay leve, sem capturar cliques.
    const visorFPS=document.createElement("div");
    visorFPS.id="brs-fps";
    visorFPS.textContent="FPS --";
    Object.assign(visorFPS.style,{
      position:"fixed",top:"12px",right:"14px",zIndex:"10000",
      padding:"6px 10px",borderRadius:"7px",
      background:"rgba(8,15,24,.78)",border:"1px solid rgba(255,255,255,.18)",
      color:"#62e6a5",font:"700 13px/1.2 monospace",
      letterSpacing:".4px",pointerEvents:"none",userSelect:"none",
      textShadow:"0 1px 2px #000",backdropFilter:"blur(4px)"
    });
    document.getElementById("brs-fps")?.remove();
    (document.body||container).appendChild(visorFPS);
    let quadro = 0, fpsQuadros=0, fpsInicio=performance.now(), fpsAtual=0;
    function renderizar(modo, carro) {
      quadro++;
      fpsQuadros++;
      const agoraFPS=performance.now();
      const janelaFPS=agoraFPS-fpsInicio;
      if(janelaFPS>=500){
        fpsAtual=Math.round(fpsQuadros*1000/janelaFPS);
        visorFPS.textContent="FPS "+fpsAtual;
        visorFPS.style.color=fpsAtual>=50?"#62e6a5":fpsAtual>=30?"#ffd166":"#ff6b6b";
        fpsQuadros=0;
        fpsInicio=agoraFPS;
      }
      // Resolução adaptativa: se o tempo de quadro sobe, reduz pixels renderizados;
      // quando sobra desempenho, recupera qualidade gradualmente sem recarregar.
      const agoraRender=performance.now();
      if(tempoRenderAnterior){
        const intervalo=Math.min(80,agoraRender-tempoRenderAnterior);
        mediaRender=mediaRender*.9+intervalo*.1;
        if(quadro%30===0){
          let alvo=pixelRatioAtual;
          if(mediaRender>28)alvo=Math.max(.5,pixelRatioAtual-.18);
          else if(mediaRender>20)alvo=Math.max(.5,pixelRatioAtual-.12);
          else if(mediaRender<15.5)alvo=Math.min(pixelRatioMax,pixelRatioAtual+.025);
          if(Math.abs(alvo-pixelRatioAtual)>=.049){
            pixelRatioAtual=alvo;
            renderer.setPixelRatio(pixelRatioAtual);
            renderer.setSize(container.clientWidth,container.clientHeight,false);
          }
        }
      }
      tempoRenderAnterior=agoraRender;
      const cam = /^pe[0-2]$/.test(modo) ? camPe : CAMERAS.find((c) => c.id === modo).cam;
      const interna = modo === "interna";
      const portaAberta = !!(jogador && jogador.porta && jogador.porta.aberta > 0.05);
      // por fora o carro mostra o interior escuro atrás dos vidros (se a porta abre, mostra a cabine detalhada)
      cockpit.grupo.visible = jogador.perfil.carga || cockpit.moto || interna || portaAberta || modo === "perto" || /^pe/.test(modo);
      if (cockpit.definirMotorista) cockpit.definirMotorista(!/^pe[0-2]$/.test(modo),interna);
      if (jogador && jogador.interior) jogador.interior.visible = !cockpit.grupo.visible;
      if (interna) {
        // um retrovisor por quadro (economiza processamento)
        cockpit.espelhos.forEach((e) => (e.malha.visible = false));
        cockpit.tela.visible = false;
        const e = cockpit.espelhos[quadro % cockpit.espelhos.length];
        if (e && quadro % (ultra ? 2 : alta ? 4 : q === "medio" ? 6 : 8) === 0) { renderer.setRenderTarget(e.rt); renderer.render(scene, e.cam); }
        if (carro.marcha === "R" && cockpit.multimidia && (quadro % (ultra || alta ? 4 : q === "medio" ? 6 : 8) === 0 || cockpit.tela.material.map !== cockpit.rtRe.texture)) { renderer.setRenderTarget(cockpit.rtRe); renderer.render(scene, cockpit.camRe); }
        cockpit.espelhos.forEach((e2) => (e2.malha.visible = true));
        cockpit.tela.visible = true;
        renderer.setRenderTarget(null);
      }
      cockpit.mostrarTela(interna && carro.marcha === "R");
      renderer.render(scene, cam);
    }

    return {
      mancha, graficos: q, renderer, scene, CAMERAS, atualizar, renderizar, redimensionar, definirMarcador, trocarVeiculo, abrirPorta,
      set aoFecharPorta(f) { aoFecharPorta = f; }, get portaAberta() { return !!(jogador && jogador.porta && jogador.porta.aberta > 0.5); },
      sacudir: (f) => (tremor = Math.min(1, tremor + f)),
      estilhacos: (x, z, forca) => estilhacos(x, z, forca, jogador && jogador.grupo.children[0].material),
      get cockpit() { return cockpit; }, get jogador() { return jogador; }, noite: () => noite,
      info: () => ({ chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles, geometrias: renderer.info.memory.geometries, texturas: renderer.info.memory.textures }),
    };
  }

  global.Cena = { criar, criarVitrine, criarDismarlub };
})(window);
