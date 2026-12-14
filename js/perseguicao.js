// A patrulha segue o caminho percorrido, desacelerando nas curvas.
(function (global) {
  const ABERTURA = 220, DISTANCIA_FUGA = 350;
  const distancia = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  function criar(viaLivre=()=>false) {
    let intensidade=0, motivo="", excesso=false;
    const trilha = [], viaturas = [];
    let longe = 0, perto = 0, espera = 0, percurso = 0, anterior = null;
    function encerrar(resultado) {
      viaturas.length = 0;
      longe = perto = 0;
      espera = 6;
      return resultado;
    }
    function posicao(s) {
      let lo = 0, hi = trilha.length-1;
      while (hi-lo>1) {
        const m = (lo+hi)>>1;
        if (trilha[m].s < s) lo=m; else hi=m;
      }
      const a=trilha[lo], b=trilha[hi], f=(s-a.s)/Math.max(0.001,b.s-a.s);
      return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,ang:Math.atan2(b.z-a.z,b.x-a.x)};
    }
    function formar(alvo) {
      const inicio = trilha[0];
      if (inicio.s>percurso-85) {
        const d = inicio.s-(percurso-85);
        trilha.unshift({x:inicio.x-d*Math.cos(inicio.ang),z:inicio.z-d*Math.sin(inicio.ang),s:percurso-85,ang:inicio.ang});
      }
      for (const [i,recuo] of [30,53,78].entries()) {
        const s=percurso-recuo;
        viaturas.push({...posicao(s),s,id:"patrulha"+i,modelo:i===1?"suv":"sedan",tipo:"policia",
          giroflex:"policia",cor:"#f4f4f4",comp:4.6,larg:1.85,v:Math.max(6,Math.min(20,Math.abs(alvo.v))),andou:0});
      }
    }
    function maisProxima(alvo) {
      return Math.min(...viaturas.map(v=>distancia(v,alvo)));
    }
    function atualizar(dt,alvo,grau) {
      espera=Math.max(0,espera-dt);
      let passo=anterior?distancia(anterior,alvo):0;
      const salto=passo>12;
      if (salto) {
        // Reposicionamento pelo guincho não conta como fuga.
        passo=0; trilha.length=0; longe=perto=0;
      }
      anterior={x:alvo.x,z:alvo.z};
      percurso+=passo;
      if (!trilha.length || percurso-trilha.at(-1).s>=0.8)
        trilha.push({...anterior,ang:alvo.ang,s:percurso});
      if (salto && viaturas.length) { viaturas.length=0; formar(alvo); }
      const corte=Math.min(percurso-90,viaturas.at(-1)?.s ?? Infinity);
      while (trilha.length>2 && trilha[1].s<corte) trilha.shift();
      if (!viaturas.length) {
        if (!(grau>=0.48 || excesso) || espera) return;
        motivo=excesso||"Grau em via pública";
        excesso=false;
        formar(alvo);
        return "inicio";
      }
      // Aumenta a pressão quando o jogador abre distância ou repete a manobra.
      intensidade=Math.min(1,intensidade+dt*(grau>=0.48 ? .13 : .025));
      let frente=percurso;
      for (const [i,v] of viaturas.entries()) {
        const margem=i?10:4.6, livre=Math.max(0,frente-v.s-margem);
        // Procura uma conexão curta em retornos e cruzamentos. O carro
        // percorre a ligação em velocidade normal, sem saltar entre pontos.
        v.rever=(v.rever||0)-dt;
        if(!v.corte && v.rever<=0 && livre>22){
          v.rever=.55+i*.08;
          for(let salto=Math.min(livre,110);salto>=22;salto-=9){
            const fim=v.s+salto,p=posicao(fim),d=distancia(v,p);
            if(d<5 || d>38 || d>salto*.8 || !viaLivre(v,p))continue;
            v.corte={fim,p};break;
          }
        }
        const olhar=Math.min(trilha.at(-1).s,v.s+Math.max(10,v.v*1.05));
        const curva=v.corte?0:posicao(olhar).ang-v.ang;
        const limite=(28+i*0.5+intensidade*5+Math.min(3,livre/60))/(1+1.45*(1-Math.cos(curva)));
        const alvoV=Math.min(limite,livre*1.4,Math.sqrt(22*livre)+1);
        v.freando=v.v>alvoV;
        v.v+=Math.max(-11*dt,Math.min(5*dt,alvoV-v.v));
        const avanco=Math.min(livre,v.v*dt);
        if(v.corte){
          const {p,fim}=v.corte,d=distancia(v,p),f=Math.min(1,avanco/Math.max(.001,d));
          v.ang=Math.atan2(p.z-v.z,p.x-v.x);
          v.x+=(p.x-v.x)*f;v.z+=(p.z-v.z)*f;
          v.s+=(fim-v.s)*f;v.andou+=d*f;
          if(f===1)v.corte=null;
        }else{
          v.s+=avanco; v.andou+=avanco;
          Object.assign(v,posicao(v.s));
        }
        frente=v.s;
      }
      const d=maisProxima(alvo);
      longe=d>ABERTURA ? longe+passo : 0;
      perto=d<7 && Math.abs(alvo.v)<2 ? perto+dt : 0;
      if (perto>=2) return encerrar("multa");
      if (longe>=DISTANCIA_FUGA) return encerrar("fuga");
      // Limita o histórico mesmo em circuitos repetidos.
      if (percurso-viaturas.at(-1).s>2500) {
        viaturas.length=0; formar(alvo); longe=0;
      }
    }
    return {atualizar,alertar(causa="Excesso de velocidade"){if(!espera && !viaturas.length)excesso=causa;},
      get motivo(){return motivo;},
      get estrategia(){return viaturas.some(v=>v.corte)?"Interceptação":intensidade>.65?"Pressão máxima":"Acompanhamento";},
      viaturas,maisProxima,get viatura(){return viaturas[0]||null;},
      get fuga(){return longe;},abertura:ABERTURA,distanciaFuga:DISTANCIA_FUGA};
  }
  global.Perseguicao={criar};
})(globalThis);
