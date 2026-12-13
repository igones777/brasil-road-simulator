(function(global) {
  "use strict";
  function criar(api) {
    const $=id=>document.getElementById(id), tela=$("apps"), grana=Economia.reais;
    const apps={mod:["⚡","Mod Menu"],tigre:["🐯","Tigrinho"],armas:["🎯","Loja de armas"],banco:["💳","Banco"],pix:["◆","Pix"],usados:["🚙","Classificados"],novos:["🔑","Loja 0 km"],frota:["🅿️","Meus veículos"],oficina:["🔧","Oficina"],tuning:["🏎️","Preparação"],empresa:["🏪","Empresas"],imoveis:["🏠","Imóveis"],eventos:["📣","Convites"],perfil:["★","Reputação"],gps:["📍","GPS"],trabalho:["💼","Trabalhos"],garagem:["🏁","Garagem 3D"]};
    let pagina="inicio", pendente=null;
    const botao=(acao,txt,id="")=>'<button data-op="'+acao+'" data-id="'+id+'">'+txt+'</button>';
    const bloco=(titulo,legenda,controles="")=>'<article><strong>'+titulo+'</strong><p>'+legenda+'</p>'+controles+'</article>';
    const nome=id=>Fisica.CARROS[id].nome;
    const tempo=t=>Math.floor(t/60)+":"+String(t%60).padStart(2,"0");
    const nivel=n=>n<0?"Malvisto":n<10?"Recém-chegado":n<35?"Conhecido":n<70?"Parceiro":"Referência";
    function render(msg="") {
      const {j,c,m,cidade}=api.estado(), v=j.vida, e=v.evento;
      $("celHora").textContent=tempo(Math.floor(j.minutos)%1440);
      $("celTitulo").textContent=apps[pagina]?.[1]||"Minha região";
      $("celAviso").textContent=msg;
      $("celVoltar").disabled=pagina==="inicio";
      let h="";
      const saldo='<section class="saldo"><small>'+cidade.nome+' · Carteira</small><b>'+grana(j.dinheiro)+'</b>Conta digital　'+grana(v.banco)+'</section>';
      if(pagina==="inicio") {
        h=saldo+'<div class="icones">'+Object.entries(apps).map(([id,[icone,titulo]])=>botao("abrir",'<i>'+icone+'</i>'+titulo,id)).join("")+'</div>';
        if(e) h+=botao("abrir",(e.aceito?"Em andamento · ":"Novo convite · ")+Vida.eventos[e.tipo][0],"eventos");
      } else if(pagina==="mod"){
        h=saldo+bloco("Modo livre","As alterações afetam só sua partida. O noclip atravessa obstáculos no chão.",
          botao("livre",api.noclip()?"Desligar noclip":"Ligar noclip","noclip")+
          botao("livre","📍 TP · Escolher no mapa","tp")+botao("credito","+ R$ 10.000"))+
          bloco("A pé","Ao lado de um carro de NPC parado, toque em Roubar. A polícia pode vir atrás de você.",botao("abrir","Loja de armas","armas")+botao("abrir","Tigrinho","tigre"));
      } else if(pagina==="tigre"){
        h=saldo+bloco("🐯 Tigrinho · arcade","Somente dinheiro do jogo, sem saque. Trinca paga 8×, par paga 1× e três diferentes perdem a aposta. Quatro símbolos com chances iguais.",
          '<div class="rolos">'+(v.rolos||"🐯 🍊 ⭐")+'</div>'+[10,50,100].map(n=>botao("girar","Apostar "+grana(n),n)).join(""));
      } else if(pagina==="armas"){
        h=saldo+bloco("Equipamento","A pé, use o botão Atirar para atingir personagens do jogo à frente. Jogadores online não recebem dano.",
          api.itens.map(([nome,custo],i)=>botao("equipar",nome+" · "+(v.equipado===i?"Equipado":v.itens.includes(i)?"Equipar":grana(custo)),i)).join("")+botao("guardar","Guardar"));
      } else if(pagina==="banco"||pagina==="pix") {
        const pix=pagina==="pix";
        h=saldo+bloco(pix?"Enviar Pix fictício":"Movimentar dinheiro",pix?"Doação aos personagens do jogo. A primeira doação de R$ 100 ou mais por contato na cidade vale 3 pontos.":"Compras usam a carteira. O Pix usa a conta.",
          (pix?'<select aria-label="Contato" id="destPix">'+Vida.contatos.map(n=>'<option>'+n+'</option>').join("")+'</select>':'')+
          '<input aria-label="Valor" id="valorPix" placeholder="R$ 0,00" inputmode="decimal" maxlength="12">'+
          (pix?botao("pix","Revisar Pix"):botao("deposito","Depositar")+botao("saque","Sacar")+botao("abrir","Pix","pix")));
        h+='<h3>Movimentações recentes</h3>'+v.extrato.slice(0,15).map(x=>bloco(x.texto,tempo(x.minuto%1440)+" · "+grana(x.valor))).join("");
      } else if(pagina==="perfil") {
        h="<p>Entregas e eventos rendem 5 pontos na cidade. Multas tiram 4. Cada 5 pontos positivos dão 1% de bônus.</p>";
        for(const a of m.cidades) {
          const n=v.pontos[a.id]||0;
          h+=bloco(a.nome+" · "+n+" pts",nivel(n)+" · bônus de "+Math.max(0,n/5).toFixed(1)+"%");
        }
      } else if(pagina==="eventos") {
        if(!e) h=bloco("Nenhum convite agora","Continue jogando. Novas propostas chegam enquanto você circula.");
        else {
          const [titulo,,texto,preco]=Vida.eventos[e.tipo], p=Vida.local(m,e);
          h=bloco(titulo+" · "+grana(preco),texto+" Pare a até 24 m de "+p.nome+" em "+p.cidade.nome+". Restam "+tempo(Math.ceil(e.fim-j.stats.tempo))+".",
            botao("aceitar",e.aceito?"Retomar GPS":"Aceitar e traçar rota")+botao("recusar",e.aceito?"Cancelar":"Recusar"));
        }
      } else if(pagina==="imoveis") {
        h=saldo+"<p>Receba aluguel a cada entrega, corrida ou evento concluído. Revenda por 90% do preço.</p>";
        for(const a of m.cidades) for(const tipo of ["Casa","Terreno"]) {
          const o=Vida.imovel(j,a,tipo);
          h+=bloco(tipo+" · "+a.nome,(o.dono?"Seu imóvel · ":"")+"Renda de "+grana(o.renda),botao(o.dono?"revender":"adquirir",(o.dono?"Vender · ":"Comprar · ")+grana(o.dono?Math.round(o.custo*0.9):o.custo),o.chave)+(o.dono?botao("localizar","Localizar",o.chave):""));
        }
      } else if(pagina==="tuning") {
        h=saldo+bloco(nome(c.modeloId),"Instalação no veículo parado. Para mudar a cor, entre na Garagem 3D.",botao("abrir","Pintura","garagem"));
        for(const [k,[titulo,custo,efeito]] of Object.entries(Vida.catalogo))
          h+=bloco(titulo,efeito,v.pecas[c.modeloId]?.[k]?"Instalado":botao("equipar","Instalar · "+grana(custo),k));
      } else if(pagina==="empresa") {
        h=saldo+"<p>Construa no terreno da cidade atual. Cada trabalho ou evento concluído gera receita, com 50% extra na cidade da entrega. Retire o saldo pelo celular.</p>";
        for(const a of m.cidades) {
          const b=v.empresas[a.id];
          if(b) h+=bloco(Vida.negocios[b.tipo][0]+" · "+a.nome,"Caixa "+grana(b.caixa)+" · "+grana(Vida.renda(b))+" por serviço",
            botao("localizar","Localizar",a.id+"-Terreno")+botao("retirar","Retirar",a.id)+botao("encerrar","Encerrar",a.id));
          if(b?.tipo==="fretes"){
            const livres=Object.keys(v.frota).filter(id=>Fisica.CARROS[id]?.capacidade && id!==c.modeloId && !Vida.emServico(j,id));
            h+=b.caminhao?bloco("Motorista · "+nome(b.caminhao),a.nome,botao("liberar","Dispensar e liberar caminhão",a.id)):
              bloco("Contratar motorista · "+a.nome,"Estacione um caminhão próprio e selecione outro veículo. Lucro adicional de R$ 30 por tonelada de capacidade por serviço.",
              livres.map(id=>botao("motorista",nome(id)+" · R$ 500",a.id+"-"+id)).join(""));
          }
        }
        if(!v.empresas[cidade.id]) {
          if(!Vida.imovel(j,cidade,"Terreno").dono) h+=botao("abrir","Comprar terreno em "+cidade.nome,"imoveis");
          else for(const [k,[titulo,custo,renda]] of Object.entries(Vida.negocios))
            h+=bloco(titulo+" · "+cidade.nome,grana(renda)+" por serviço",botao("construir","Construir · "+grana(custo),k));
        }
      } else if(pagina==="oficina") {
        const reparo=orcamento(c);
        h=saldo+bloco(nome(c.modeloId),"Lataria com "+Math.round(c.dano)+"% de dano · motor com "+Math.round(c.danoMotor)+"% de dano. Atendimento móvel com o veículo parado.",reparo?botao("reparo","Reparar · "+grana(reparo)):"Sem danos")+
          bloco("Oficinas nos postos","Combustível, revisão e limpeza do tanque no local.",botao("posto","GPS para o posto da cidade"));
      } else if(pagina==="frota") {
        h="<p>A garagem 3D permite testar todos os modelos. Apenas veículos comprados têm valor de revenda.</p>";
        if(!Object.keys(v.frota).length) h+=botao("abrir","Procurar meu primeiro usado","usados");
        for(const id of Object.keys(v.frota)) {
          const ativo=id===c.modeloId, g=ativo?c:j.garagem[id];
          h+=bloco(nome(id),Math.round(g.odometro*6/1000)+" km · danos "+Math.round(g.dano)+"%",ativo?"Em uso · troque na garagem para vender":botao("dirigir","Dirigir",id)+botao("vender","Vender · "+grana(Vida.avaliacao(j,id)),id));
        }
        h+=botao("abrir","Garagem 3D","garagem");
      } else {
        const usado=pagina==="usados";
        h=saldo+"<p>Compre um modelo e encontre-o em Meus veículos. Uma unidade por modelo.</p>";
        for(const id of Object.keys(Fisica.CARROS).sort((a,b)=>Vida.oferta(a,usado).valor-Vida.oferta(b,usado).valor)) {
          const o=Vida.oferta(id,usado);
          h+=bloco(nome(id),o.km.toLocaleString("pt-BR")+" km · lataria "+o.dano+"% e motor "+o.danoMotor+"% de dano",v.frota[id]?"Na sua frota":id===c.modeloId?"Em uso · troque antes de comprar":botao("comprar","Comprar · "+grana(o.valor),id));
        }
      }
      tela.innerHTML=h; tela.scrollTop=0;
    }
    function orcamento(c) { return Math.ceil(c.dano*Economia.SERVICOS.lataria+c.danoMotor*Economia.SERVICOS.motor); }
    function abrir(id="inicio") {
      pendente=null;
      if(["gps","trabalho","garagem"].includes(id)) return api.atalho(id);
      pagina=id; render();
    }
    function confirmar(txt,fn) {
      pendente=fn;
      tela.innerHTML=bloco("Confirmar operação",txt,botao("sim","Confirmar")+botao("nao","Cancelar"));
      $("celAviso").textContent=""; tela.scrollTop=0;
    }
    function agir(op,id) {
      const {j,c,m,cidade}=api.estado(), v=j.vida;
      if(op==="livre") return api.livre(id);
      if(op==="credito"){ j.dinheiro+=10000; api.salvar(); return render("R$ 10.000 adicionados."); }
      if(op==="girar"){
        const n=Number(id);
        Vida.exigir([10,50,100].includes(n)&&j.dinheiro>=n,"Saldo insuficiente.");
        const r=Array.from({length:3},()=>["🐯","🍊","⭐","🍒"][Math.floor(Math.random()*4)]);
        const premio=[0,8,1,0][new Set(r).size]*n;
        j.dinheiro+=premio-n; v.rolos=r.join(" "); api.salvar();
        return render(premio===n?"Aposta devolvida":premio?"Prêmio de "+grana(premio):"Perdeu "+grana(n));
      }
      if(op==="equipar"||op==="guardar"){
        const i=Number(id);
        if(op==="equipar"&&!v.itens.includes(i)){
          const custo=api.itens[i][1]; Vida.exigir(j.dinheiro>=custo,"Saldo insuficiente.");
          j.dinheiro-=custo; v.itens.push(i);
        }
        v.equipado=op==="guardar"?-1:i; api.salvar(); return render("Equipamento atualizado.");
      }
      if(op==="abrir") return abrir(id);
      if(op==="nao") return abrir(pagina);
      if(op==="sim" && pendente) {
        const fn=pendente; pendente=null; fn();
        api.salvar(); render("Operação realizada."); return;
      }
      if(["deposito","saque","pix"].includes(op)) {
        const n=Number($("valorPix").value.trim().replace(",","."));
        Vida.exigir(Number.isFinite(n)&&n>0&&Math.round(n*100)/100===n,"Confira o valor em reais.");
        const alvo=op==="pix"?$("destPix").value:op;
        const nomeOp=op==="deposito"?"Depositar":op==="saque"?"Sacar":"Pix para "+alvo;
        return confirmar(nomeOp+" · "+grana(n),()=>Vida.pix(j,cidade,alvo,n));
      }
      if(op==="localizar")return api.localizar(id);
      if(op==="equipar") {
        Vida.exigir(Math.abs(c.v)<0.5,"Pare o veículo antes de instalar.");
        return confirmar(Vida.catalogo[id][0]+" · "+grana(Vida.catalogo[id][1]),()=>Vida.equipar(j,c.modeloId,id));
      }
      if(op==="liberar") return confirmar("Dispensar motorista em "+m.porId[id].nome,()=>Vida.motorista(j,id,null,c.modeloId));
      if(op==="motorista"){
        const [cidadeId,modelo]=id.split("-");
        return confirmar("Contratar por R$ 500 · "+nome(modelo),()=>Vida.motorista(j,cidadeId,modelo,c.modeloId));
      }
      if(op==="construir") return confirmar(Vida.negocios[id][0]+" · "+grana(Vida.negocios[id][1]),()=>Vida.construir(j,cidade,id));
      if(op==="retirar"||op==="encerrar") {
        const b=v.empresas[id], fechar=op==="encerrar";
        return confirmar((fechar?"Encerrar e receber metade do investimento mais o caixa":"Retirar "+grana(b.caixa))+" · "+m.porId[id].nome,()=>Vida.gerir(j,m.porId[id],fechar));
      }
      if(op==="comprar") {
        const usado=pagina==="usados";
        return confirmar(nome(id)+" · "+grana(Vida.oferta(id,usado).valor),()=>{ Vida.comprar(j,id,usado,c.modeloId); pagina="frota"; });
      }
      if(op==="vender") return confirmar("Vender "+nome(id)+" por "+grana(Vida.avaliacao(j,id)),()=>Vida.vender(j,id,c.modeloId));
      if(op==="dirigir") return api.dirigir(id);
      if(op==="adquirir"||op==="revender") {
        const [cid,tipo]=id.split("-"), a=m.porId[cid], venda=op==="revender", o=Vida.imovel(j,a,tipo);
        return confirmar((venda?"Vender ":"Comprar ")+tipo+" em "+a.nome+" · "+grana(venda?Math.round(o.custo*0.9):o.custo),()=>Vida.negociar(j,a,tipo,venda));
      }
      if(op==="reparo") {
        Vida.exigir(Math.abs(c.v)<0.5,"Pare para chamar a oficina.");
        const custo=orcamento(c);
        return confirmar("Reparar motor e lataria por "+grana(custo),()=>{Vida.pagar(j,custo,"Oficina móvel"); c.dano=c.danoMotor=0; j.stats.oficina+=custo;});
      }
      if(op==="posto") return api.rota({posto:m.postos.find(p=>p.cidade===cidade)});
      if(op==="aceitar") {
        Vida.exigir(!j.trabalho,"Termine o trabalho atual primeiro.");
        const e=v.evento,p=Vida.local(m,e);
        e.aceito=true; api.rota(p.vagas?{hotel:p}:{posto:p}); api.salvar(); return;
      }
      if(op==="recusar") { api.limparEvento(); v.evento=null; v.proximo=j.stats.tempo+45; api.salvar(); render(); }
    }
    tela.onclick=e=>{
      const b=e.target.closest("[data-op]");
      if(!b)return;
      try { agir(b.dataset.op,b.dataset.id); }
      catch(err){pendente=null;render(err.message);}
    };
    $("celVoltar").onclick=()=>abrir();
    $("celSair").onclick=api.fechar;
    return {abrir};
  }
  global.Celular={criar};
})(globalThis);
