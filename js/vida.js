// Economia local. A partida guarda apenas valores e identificadores, nunca o mapa 3D.
(function(global) {
  "use strict";
  const eventos = [
    ["Comboio de clássicos","Hotel","Leve os credenciamentos ao encontro de carros antigos.",620],
    ["Feira de domingo","Posto","Entregue as caixas de frutas ao pessoal da feira.",470],
    ["Festival de inverno","Hotel","Leve os ingressos da equipe de produção.",540],
    ["Colheita de cana","Posto","Leve peças para o trator da cooperativa.",730]
  ];
  const contatos = ["Associação de moradores","Clube de carros antigos","Cooperativa rural"];
  const moeda = n=>Math.round(n*100)/100;
  function iniciar(j) {
    if (!j.vida) j.vida={banco:0,extrato:[],pontos:{},frota:{},imoveis:{},pix:{},evento:null,proximo:j.stats.tempo,sequencia:0};
    j.vida.empresas ??= {};
    j.vida.pecas ??= {};
    j.vida.itens ??= [0]; j.vida.equipado ??= 0;
    return j.vida;
  }
  function registrar(j,texto,valor) {
    const v=iniciar(j);
    v.extrato.unshift({texto,valor:moeda(valor),minuto:Math.floor(j.minutos)});
    v.extrato.length=Math.min(30,v.extrato.length);
  }
  function exigir(teste,msg) { if (!teste) throw Error(msg); }
  function pagar(j,n,texto) {
    exigir(Number.isFinite(n)&&n>0&&j.dinheiro>=n,"Saldo insuficiente na carteira.");
    j.dinheiro=moeda(j.dinheiro-n);
    registrar(j,texto,-n);
  }
  function creditar(j,n,texto) {
    j.dinheiro=moeda(j.dinheiro+n);
    registrar(j,texto,n);
  }
  function reputacao(j,c,pontos) {
    const v=iniciar(j);
    v.pontos[c.id]=Math.max(-50,Math.min(100,(v.pontos[c.id]||0)+pontos));
  }
  function pix(j,c,destino,valor) {
    const v=iniciar(j), n=Number(valor);
    exigir(Number.isFinite(n)&&n>=0.01&&n===moeda(n),"Informe um valor positivo com até duas casas decimais.");
    if (destino==="deposito") {
      pagar(j,n,"Depósito na conta"); v.banco=moeda(v.banco+n); return;
    }
    exigir(v.banco>=n,"Saldo insuficiente na conta.");
    if (destino==="saque") creditar(j,n,"Saque para a carteira");
    else {
      exigir(contatos.includes(destino),"Contato inválido.");
      const chave=c.id+destino;
      if (n>=100 && !v.pix[chave]) { reputacao(j,c,3); v.pix[chave]=true; }
      registrar(j,"Pix para "+destino+" · "+c.nome,-n);
    }
    v.banco=moeda(v.banco-n);
  }
  function preco(id) {
    const s=Fisica.CARROS[id];
    return Math.round((s.tipo==="moto"?2100:4800)+(s.peso||s.comp*260)*2+(s.relacoes[s.marchas]?.vmax*3.6||120)*9+(s.tipo==="esportivo"?12500:0));
  }
  function oferta(id,usado) {
    const indice=Object.keys(Fisica.CARROS).indexOf(id);
    const km=usado?12000+(indice*7643)%95000:0;
    const dano=usado?5+indice%16:0, danoMotor=usado?3+indice%11:0;
    return {km,dano,danoMotor,valor:Math.round(preco(id)*(usado?0.63-km/600000-dano/200:1))};
  }
  function comprar(j,id,usado,ativo) {
    const v=iniciar(j), s=Fisica.CARROS[id];
    exigir(s && s.naGaragem!==false && !v.frota[id] && id!==ativo,"Esse modelo não está mais disponível para compra. Escolha um veículo do catálogo atual.");
    const o=oferta(id,usado);
    pagar(j,o.valor,"Compra · "+s.nome);
    v.frota[id]={custo:o.valor,km:o.km};
    j.garagem[id]={combustivel:s.tanque*0.7,dano:o.dano,danoMotor:o.danoMotor,odometro:o.km*1000/6,etanol:0,contaminado:false,cor:s.corPadrao||"#2684ad"};
  }
  function avaliacao(j,id) {
    const a=j.vida.frota[id],g=j.garagem[id];
    return Math.round(a.custo*Math.max(0.2,0.83-g.dano*0.003-g.danoMotor*0.003-Math.max(0,g.odometro*6/1000-a.km)/500000));
  }
  function vender(j,id,ativo) {
    exigir(!emServico(j,id),"Libere o caminhão na transportadora.");
    exigir(j.vida.frota[id] && id!==ativo,"Estacione o veículo na garagem e selecione outro para vender.");
    creditar(j,avaliacao(j,id),"Venda · "+Fisica.CARROS[id].nome);
    if(j.vida.oleo)delete j.vida.oleo[id];
    delete j.vida.pecas[id];
    delete j.vida.frota[id]; delete j.garagem[id];
  }
  function imovel(j,c,tipo) {
    const chave=c.id+"-"+tipo, v=iniciar(j);
    const custo=(tipo==="Casa"?3200:1500)*c.porte;
    return {chave,custo,renda:Math.round(custo*0.035),dono:!!v.imoveis[chave]};
  }
  function negociar(j,c,tipo,venda) {
    const a=imovel(j,c,tipo), nome=tipo+" · "+c.nome;
    exigir(!(venda && tipo==="Terreno" && j.vida.empresas[c.id]),"Encerre a empresa antes de vender o terreno.");
    exigir(a.dono===venda,"Anúncio indisponível.");
    if (venda) { creditar(j,Math.round(a.custo*0.9),"Venda · "+nome); delete j.vida.imoveis[a.chave]; }
    else { pagar(j,a.custo,"Compra · "+nome); j.vida.imoveis[a.chave]=a.renda; }
  }
  const catalogo={
    motor:["Motor preparado",950,"+12% de força nas acelerações"],
    pneus:["Pneus esportivos",600,"+10% de aderência no asfalto"],
    freios:["Kit de freios",480,"+15% de frenagem, limitada pela aderência"]
  };
  const negocios={
    fretes:["Transportadora",3500,190,"#194975"],
    cafe:["Café da Serra",1200,115,"#953b23"],
    oficina:["Oficina Paulista",2100,210,"#115178"],
    mercado:["Mercadinho",2800,295,"#16714c"]
  };
  function equipar(j,id,k) {
    const v=iniciar(j), [nome,custo]=catalogo[k];
    exigir(!v.pecas[id]?.[k],"Peça já instalada.");
    pagar(j,custo,nome);
    (v.pecas[id] ??= {})[k]=true;
  }
  function construir(j,c,k) {
    const v=iniciar(j), [nome,custo]=negocios[k];
    exigir(imovel(j,c,"Terreno").dono && !v.empresas[c.id],"É preciso um terreno livre.");
    pagar(j,custo,nome+" · "+c.nome);
    v.empresas[c.id]={tipo:k,caixa:0};
  }
  function gerir(j,c,fechar) {
    const v=iniciar(j), b=v.empresas[c.id];
    exigir(b,"Empresa inexistente.");
    const total=b.caixa+(fechar?negocios[b.tipo][1]/2:0);
    exigir(total>0,"Caixa vazio.");
    creditar(j,total,(fechar?"Encerramento":"Retirada")+" · "+c.nome);
    j.stats.ganhos+=b.caixa;
    b.caixa=0;
    if(fechar) delete v.empresas[c.id];
  }
  function emServico(j,id) {
    return Object.values(j.vida.empresas).some(b=>b.caminhao===id);
  }
  function motorista(j,cidade,id,ativo) {
    const b=j.vida.empresas[cidade];
    exigir(b?.tipo==="fretes","Transportadora inexistente.");
    if(!id){ delete b.caminhao; return; }
    exigir(!b.caminhao && j.vida.frota[id] && Fisica.CARROS[id]?.capacidade &&
      id!==ativo && !emServico(j,id),"Escolha um caminhão próprio disponível.");
    pagar(j,500,"Contratação de motorista");
    b.caminhao=id;
  }
  function renda(b) {
    return negocios[b.tipo][2]+(b.caminhao?30*Fisica.CARROS[b.caminhao].capacidade:0);
  }
  function concluir(j,c,valor) {
    const v=iniciar(j);
    for (const [id,b] of Object.entries(v.empresas)) {
      b.caixa+=Math.round(renda(b)*(id===c.id?1.5:1));
    }
    const extra=Math.round(valor*Math.max(0,v.pontos[c.id]||0)/500)+Object.values(v.imoveis).reduce((a,b)=>a+b,0);
    reputacao(j,c,5);
    if (extra) { creditar(j,extra,"Aluguéis e bônus local"); j.stats.ganhos+=extra; }
    return extra;
  }
  function local(m,e) {
    return (eventos[e.tipo][1]==="Hotel"?m.hoteis:m.postos).find(p=>p.cidade.id===e.cidade);
  }
  function atualizar(j,m,alvo,livre) {
    const v=iniciar(j), t=j.stats.tempo, e=v.evento;
    if (!e) {
      if (t<v.proximo || !livre) return;
      const perto=m.cidades.slice().sort((a,b)=>Math.hypot(a.x-alvo.x,a.z-alvo.z)-Math.hypot(b.x-alvo.x,b.z-alvo.z));
      const c=perto[v.sequencia?Math.floor(Math.random()*3):0];
      const tipo=(v.ultimo+1+Math.floor(Math.random()*(eventos.length-1)))%eventos.length;
      v.ultimo=Number.isFinite(tipo)?tipo:Math.floor(Math.random()*eventos.length);
      v.evento={tipo:v.ultimo,cidade:c.id,fim:t+240,aceito:false};
      v.sequencia++;
      return "Novo convite · "+eventos[v.ultimo][0]+" · Tab abre o celular";
    }
    const p=local(m,e);
    if (t>=e.fim) { v.evento=null; v.proximo=t+45; return "Convite encerrado · "+eventos[e.tipo][0]; }
    if (livre && e.aceito && Math.abs(alvo.v)<0.5 && Math.hypot(p.x-alvo.x,p.z-alvo.z)<24) {
      const n=eventos[e.tipo][3];
      creditar(j,n,eventos[e.tipo][0]); j.stats.ganhos+=n;
      const extra=concluir(j,p.cidade,n);
      v.evento=null; v.proximo=t+60;
      return "Evento concluído · +"+Economia.reais(n+extra)+" · +5 de reputação";
    }
  }
  global.Vida={emServico,motorista,renda,catalogo,negocios,equipar,construir,gerir,iniciar,registrar,exigir,pagar,reputacao,pix,contatos,oferta,comprar,avaliacao,vender,imovel,negociar,concluir,eventos,local,atualizar};
})(globalThis);
