// Ano fictício de 365 dias. 04/10 é o dia zero da campanha.
(function(g){
  const nomes=["Flávio Bolsonaro · PL","Jair Bolsonaro · PL","Lula · PT"];
  function iniciar(j){
    if(j.calendario)return j.calendario;
    const ordem=[0,1,2];
    for(let i=2;i>0;i--){
      const k=Math.floor(Math.random()*(i+1));[ordem[i],ordem[k]]=[ordem[k],ordem[i]];
    }
    // Distribuição simétrica sem maioria absoluta, para simular sempre os dois turnos.
    const votos=[25,25,25];
    for(let n=0;n<25;){
      const i=Math.floor(Math.random()*3);
      if(votos[i]<48){votos[i]++;n++;}
    }
    return j.calendario={dia:0,ordem,votos,confirmados:[],avisado:-1};
  }
  function data(d){
    const meses=[31,28,31,30,31,30,31,31,30,31,30,31];
    let n=(d+276)%365,m=0;
    while(n>=meses[m])n-=meses[m++];
    return String(n+1).padStart(2,"0")+"/"+String(m+1).padStart(2,"0");
  }
  function avancar(j,n){
    const c=iniciar(j);
    c.dia+=n;
    if(c.dia>21&&!c.segundo)apurar(c);
    if(c.dia>=365){const resto=c.dia%365;delete j.calendario;iniciar(j).dia=resto;}
  }
  function turno(c){return c.dia===0?1:c.dia===21?2:0;}
  function finalistas(c){
    return [...c.ordem].sort((a,b)=>c.votos[b]-c.votos[a]).slice(0,2).sort();
  }
  function opcoes(c){return turno(c)===1?[0,1,2]:turno(c)===2?finalistas(c):[];}
  function apurar(c){
    const f=finalistas(c);
    c.segundo=[0,0,0];
    for(let i=0;i<100;i++)c.segundo[f[Math.floor(Math.random()*2)]]++;
  }
  function confirmar(c,t,id){
    if(!t||turno(c)!==t||c.confirmados.includes(t)||!opcoes(c).includes(id))return false;
    if(t===1)c.votos[id]++;
    else{
      apurar(c);
      c.segundo[id]++;
    }
    c.confirmados.push(t);
    return true;
  }
  const clubes=[
    {nome:"São Paulo",estadio:"Estádio do Morumbi",serie:"A"},
    {nome:"Corinthians",estadio:"Neo Química Arena",serie:"A"},
    {nome:"Palmeiras",estadio:"Allianz Parque",serie:"A"},
    {nome:"Santos",estadio:"Vila Belmiro",serie:"A"},
    {nome:"Ponte Preta",estadio:"Moisés Lucarelli",serie:"B"},
    {nome:"Guarani",estadio:"Brinco de Ouro da Princesa",serie:"B"}
  ];
  const adversarios=["Flamengo","Cruzeiro","Fluminense","Bahia","Athletico-PR","Red Bull Bragantino","Vasco","Atlético-MG","Coritiba","Vitória"];
  function jogos(d){
    const data=new Date(Date.UTC(2026,9,4)+Math.max(0,d)*86400000),semana=data.getUTCDay();
    if(semana!==0&&semana!==6)return [];
    const rodada=Math.floor((d+2)/7);
    return clubes.map((c,i)=>({mandante:c.nome,visitante:adversarios[(rodada*3+i*2)%adversarios.length],estadio:c.estadio,serie:c.serie,horario:semana===6?"16:00":"18:30",dia:semana===6?"Sábado":"Domingo",data:String(data.getUTCDate()).padStart(2,"0")+"/"+String(data.getUTCMonth()+1).padStart(2,"0")+"/2026",simulado:true}));
  }
  const classificacao={A:[["Palmeiras",2,75],["Santos",7,56],["São Paulo",11,49],["Corinthians",12,47]],B:[["Ponte Preta",20,15]]};
  function fimDeSemana(d){const r=[];for(let i=0;i<7;i++){const lista=jogos(d+i);if(lista.length)r.push(...lista);}return r;}
  function tabela(){return classificacao;}
  g.Calendario={iniciar,data,avancar,turno,finalistas,opcoes,confirmar,nomes,jogos,fimDeSemana,tabela,clubes};
})(globalThis);
