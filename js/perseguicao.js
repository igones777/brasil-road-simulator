// A patrulha segue o caminho percorrido, desacelerando nas curvas.
(function (global) {
  const ABERTURA = 220, DISTANCIA_FUGA = 350;
  const distancia = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  function criar() {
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
        if (!(grau>=0.48) || espera) return;
        formar(alvo);
        return "inicio";
      }
      let frente=percurso;
      for (const [i,v] of viaturas.entries()) {
        const margem=i?10:4.6, livre=Math.max(0,frente-v.s-margem);
        const curva=posicao(Math.min(v.s+14,trilha.at(-1).s)).ang-v.ang;
        const limite=(28+i*0.5)/(1+1.45*(1-Math.cos(curva)));
        const alvoV=Math.min(limite,livre*1.4);
        v.freando=v.v>alvoV;
        v.v+=Math.max(-11*dt,Math.min(5*dt,alvoV-v.v));
        const avanco=Math.min(livre,v.v*dt);
        v.s+=avanco; v.andou+=avanco;
        Object.assign(v,posicao(v.s));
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
    return {atualizar,viaturas,maisProxima,get viatura(){return viaturas[0]||null;},
      get fuga(){return longe;},abertura:ABERTURA,distanciaFuga:DISTANCIA_FUGA};
  }
  global.Perseguicao={criar};
})(globalThis);
