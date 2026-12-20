(function(global) {
  "use strict";
  function criar(api) {
    const $=id=>document.getElementById(id), tela=$("apps"), grana=Economia.reais;
    const apps={zap:["💬","WhatsZap"],radio:["🎵","Som do carro"],mod:["⚡","Mod Menu"],tigre:["🐯","Tigrinho"],armas:["🎯","Loja de armas"],banco:["💳","Banco"],pix:["◆","Pix"],usados:["🚙","Classificados"],novos:["🔑","Loja 0 km"],frota:["🅿️","Meus veículos"],oficina:["🔧","Oficina"],tuning:["🏎️","Preparação"],empresa:["🏪","Empresas"],imoveis:["🏠","Imóveis"],eventos:["📣","Convites"],manifestacoes:["📢","Manifestações"],google:["🌐","Google"],perfil:["★","Reputação"],gps:["📍","GPS"],trabalho:["💼","Trabalhos"],garagem:["🏁","Garagem 3D"]};
    const simbolos=["🐯","🍊","⭐","🍒"];
    let musica=true, pulso=null, girando=false, pesquisaGoogle="tabela do brasileirão";
    function trilha(ligar){
      clearInterval(pulso); pulso=null;
      if(!ligar || !musica)return;
      Som.iniciar();
      let i=0;
      const tocar=()=>{if(!document.hidden)Som.jazz(i++%32);};
      tocar(); pulso=setInterval(tocar,210);
    }
    function rolos(valor){
      const linha=(valor||"🐯 🍊 ⭐").split(" ");
      return '<div class="rolos" aria-label="'+linha.filter(x=>simbolos.includes(x)).join(" ")+'">'+linha.map(x=>{
        const k=Math.max(0,simbolos.indexOf(x));
        return '<div class="janela"><div class="cilindro" data-inicio="'+k+'">'+Array.from({length:8},(_,i)=>
          '<span style="transform:rotateX('+i*45+'deg) translateZ(58px)">'+simbolos[(k+i)%4]+'</span>').join("")+'</div></div>';
      }).join("")+'</div>';
    }
    function rodar(resultado,msg){
      girando=true;
      $("celAviso").textContent="Girando…";
      tela.querySelectorAll('[data-op="girar"]').forEach(b=>b.disabled=true);
      const leve=matchMedia("(prefers-reduced-motion: reduce)").matches;
      const giros=[...tela.querySelectorAll(".cilindro")].map((el,i)=>{
        const passos=(simbolos.indexOf(resultado[i])-Number(el.dataset.inicio)+4)%4;
        const fim=-360*(3+i)-45*passos;
        const key=(a,offset,easing)=>({transform:"rotateX("+a+"deg)",offset,easing});
        const quadros=leve?[{opacity:.5},{opacity:1}]:[
          key(0,0,"ease-in"),key(fim*.08,.16,"linear"),key(fim*.74,.64,"ease-out"),
          key(fim-6,.94,"ease-in-out"),key(fim,1,"linear")];
        return el.animate(quadros,{duration:leve?180:1600+420*i,fill:"forwards"}).finished
          .then(()=>{if(el.isConnected && pagina==="tigre")Som.clique();}).catch(()=>{});
      });
      Promise.all(giros).then(()=>{girando=false;if(pagina==="tigre")render(msg);});
    }

    // A fila fica no aparelho, sem enviar arquivos ao servidor.
    const player=new Audio();
    let fila=[],faixa=0,arquivo="",ultimoLink="";
    try{ultimoLink=localStorage.getItem("brs.spotify")||"";}catch{}
    function atualizarRadio(){
      const nome=$("faixaAtual");
      if(!nome)return;
      nome.textContent=fila.length?(faixa+1)+"/"+fila.length+" · "+fila[faixa].name:"Nenhum arquivo selecionado";
      $("tocarRadio").textContent=player.paused?"▶ Tocar":"Ⅱ Pausar";
    }
    function tocarFaixa(n){
      if(!fila.length)return;
      faixa=(n+fila.length)%fila.length;
      if(arquivo)URL.revokeObjectURL(arquivo);
      arquivo=URL.createObjectURL(fila[faixa]);player.src=arquivo;
      player.play().catch(()=>{$("celAviso").textContent="Não foi possível tocar este arquivo.";});
      atualizarRadio();
    }
    player.onplay=player.onpause=atualizarRadio;
    player.onended=()=>{if(faixa+1<fila.length)tocarFaixa(faixa+1);else atualizarRadio();};
    const fm=new Audio();
    let bloqueada=false,ouvindo=true,fonte="",batida=-1,atualizacao=0;
    const originais=["Via Anhanguera","Noite em Campinas","Curva do Sol","Ponte de Neon","Flores de Holambra","Posto 24h","Interior","Marginal","Céu de Maio","Reta Final"];
    function canal(){
      const r=api.rede(),s=r?.sintonia();
      if(!s)return;
      const nomes=s.faixas.length?s.faixas.map(f=>f.nome):originais;
      $("fm").textContent=(ouvindo?"🔊 ":"🔇 ")+nomes[s.i]+" · "+Math.floor(Math.max(0,s.pos))+" s";
      if(!$("sintonia").options.length)nomes.forEach((n,i)=>$("sintonia").add(new Option((i+1)+" · "+n,i)));
      $("muteFM").textContent=ouvindo?"Silenciar rádio":"Ouvir rádio";
    }
    function atualizarFM(){
      const r=api.rede(),s=r?.sintonia();
      if(!s || !ouvindo || !player.paused || pagina==="tigre" || s.pos<0){
        if(!fm.paused)fm.pause();return;
      }
      const f=s.faixas[s.i];
      if(f){
        if(fonte!==f.url){fonte=f.url;fm.src=fonte;fm.volume=.5;}
        if(fm.readyState && Math.abs(fm.currentTime-s.pos)>.7)fm.currentTime=s.pos;
        if(fm.paused && !fm.error && !bloqueada)fm.play().catch(e=>{
          if(e.name==="NotAllowedError"){bloqueada=true;ouvindo=false;}
        });
      }else{
        const passo=Math.floor(s.pos*8),id=passo+s.i*512;
        if(id!==batida){batida=id;Som.radio(s.i,passo);}
      }
    }
    function conversa(){
      const r=api.rede();
      if(!r?.pronto){tela.innerHTML=bloco("WhatsZap","Entre no servidor atualizado para conversar.");return;}
      tela.innerHTML='<select id="para" aria-label="Destinatário"></select><div id="historico" role="log"></div><input type="text" maxlength="240" id="mensagem" placeholder="Digite uma mensagem">'+botao("enviar","Enviar");
      $("para").onchange=historico;
      $("mensagem").onkeydown=e=>{if(e.key==="Enter"&&!e.repeat)agir("enviar","");};
      contatos();historico();
    }
    function contatos(){
      if(!$("para"))return;
      const pessoas=api.rede().lista(),sel=$("para"),id=sel.value;
      const chave=pessoas.map(o=>o.id).join();
      if(sel.dataset.chave===chave)return;
      sel.dataset.chave=chave;sel.replaceChildren(new Option("Grupo · Todos",""));
      for(const p of pessoas)sel.add(new Option(p.nome+" · "+p.id.slice(-4),p.id));
      if(id && pessoas.some(p=>p.id===id))sel.value=id;
      else if(id){sel.add(new Option("Jogador desconectado",id));sel.value=id;}
      historico();
    }
    function historico(){
      const r=api.rede(),lista=$("historico");
      if(!r||!lista)return;
      const p=$("para").value;
      lista.replaceChildren();
      for(const m of r.chat){
        const meu=m.id===r.meuId;
        if(p?(meu?m.para!==p:m.id!==p||!m.para):!!m.para)continue;
        const linha=document.createElement("p"),nome=document.createElement("strong");
        nome.textContent=meu?"Você":m.nome+" · "+m.id.slice(-4);
        linha.className=meu?"eu":"amigo";linha.append(nome);
        if(/^https:\/\/open\.spotify\.com\//.test(m.texto)){
          const a=document.createElement("a");a.href=m.texto;a.textContent="Ouvir no Spotify";a.target="_blank";a.rel="noopener noreferrer";linha.append(a);
        }else linha.append(document.createTextNode(m.texto));
        lista.append(linha);
      }
      lista.scrollTop=lista.scrollHeight;
    }
    function atualizar(){
      atualizarFM();
      if(performance.now()<atualizacao)return;
      atualizacao=performance.now()+400;
      if(pagina==="zap")contatos();
      if(pagina==="radio" && $("fm"))canal();
    }
    function radio(){
      tela.innerHTML=bloco("Spotify","Cole o link de uma música, álbum ou playlist ou digite uma busca. A reprodução acontece no Spotify.",
        '<input type="text" id="spotify" aria-label="Link ou busca no Spotify" placeholder="Artista, música ou link">'+botao("spotify","Abrir no Spotify"))+
        bloco("Músicas do aparelho","Escolha uma ou mais músicas. Feche o celular para continuar dirigindo.",
        '<input id="arquivos" aria-label="Selecionar músicas" type="file" accept="audio/*" multiple><p id="faixaAtual"></p>'+
        botao("anterior","⏮")+'<button id="tocarRadio" data-op="play"></button>'+botao("proxima","⏭")+
        '<input id="volRadio" aria-label="Volume do rádio" type="range" min="0" max="1" step=".01">');
      if(api.rede()?.pronto){
        tela.insertAdjacentHTML("afterbegin",bloco("Rádio Rodovia · ao vivo","A seleção muda para todos. O volume é individual.",
          '<p id="fm"></p><select id="sintonia" aria-label="Faixa"></select>'+botao("sintonizar","Tocar para todos")+'<button data-op="mute" id="muteFM"></button>'));
        $("spotify").insertAdjacentHTML("afterend",botao("compartilhar","Enviar ao grupo"));
        canal();
      }
      $("spotify").insertAdjacentHTML("beforebegin",'<p><a style="color:#82efb7" target="_blank" rel="noopener noreferrer" href="https://open.spotify.com/intl-pt/track/5XWuDSv0V4Ao0Rcmi2EAly">10 · Hit do Ano 3 ↗ Spotify</a></p>');
      $("spotify").value=ultimoLink;
      $("arquivos").onchange=e=>{if(e.target.files.length){fila=Array.from(e.target.files);tocarFaixa(0);}};
      $("volRadio").value=player.volume;
      $("volRadio").oninput=e=>player.volume=Number(e.target.value);
      atualizarRadio();
    }
    function spotify(compartilhar=false){
      const valor=$("spotify").value.trim();
      let link="https://open.spotify.com/search/"+encodeURIComponent(valor);
      if(/^https?:/i.test(valor)){
        const u=new URL(valor);
        Vida.exigir(u.protocol==="https:"&&u.hostname==="open.spotify.com"&&/^\/(intl-[a-z-]+\/)?(track|album|playlist|artist)\/[a-zA-Z0-9]+\/?$/.test(u.pathname),"Use um link de open.spotify.com.");
        link="https://open.spotify.com"+u.pathname;
      }
      ultimoLink=valor;
      try{localStorage.setItem("brs.spotify",valor);}catch{}
      if(compartilhar){
        Vida.exigir(valor && api.rede().mensagem(link),"Confira o link ou a conexão.");
        $("celAviso").textContent="Enviado ao grupo.";return;
      }
      ouvindo=false;player.pause();window.open(link,"_blank","noopener,noreferrer");
    }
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
      if(pagina==="zap"){conversa();return;}
      if(pagina==="radio"){radio();tela.scrollTop=0;return;}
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
          rolos(v.rolos)+botao("musica",musica?"♫ Música ligada":"♫ Música desligada")+[10,50,100].map(n=>botao("girar","Apostar "+grana(n),n)).join(""));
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
      } else if(pagina==="google") {
        const q=pesquisaGoogle.toLocaleLowerCase("pt-BR"),tab=Calendario.tabela(),lista=Calendario.fimDeSemana(j.calendario.dia);
        h=saldo+'<section class="bloco"><h3>🌐 Google</h3><input id="googleBusca" value="'+pesquisaGoogle.replace(/"/g,"&quot;")+'" placeholder="Pesquisar"><button data-op="searchGoogle">Pesquisar</button><p><button data-op="googleAtalho" data-id="tabela do brasileirão">Brasileirão</button> <button data-op="googleAtalho" data-id="jogos do fim de semana">Jogos</button> <button data-op="googleAtalho" data-id="carreata bolsonaro">Bolsonaro</button> <button data-op="googleAtalho" data-id="carreata lula">Lula</button> <button data-op="googleAtalho" data-id="parada lgbt">LGBTQIA+</button> <button data-op="googleAtalho" data-id="presidentes do brasil">Presidentes</button> <button data-op="googleAtalho" data-id="bairros artur nogueira">Bairros</button></p></section>';
        if(q.includes("tabela")||q.includes("brasileir")||q.includes("série")||q.includes("serie")){
          h+='<section class="bloco"><h3>Série A · 2026</h3><small>Classificação final oficial · CBF</small>'+tab.A.map(x=>'<p>'+x[1]+'º · '+x[0]+' · '+x[2]+' pontos</p>').join("")+'<a href="https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a" target="_blank" rel="noopener">Tabela oficial da CBF ↗</a></section>';
          h+='<section class="bloco"><h3>Série B · 2026</h3><p>20º · Ponte Preta · 15 pontos</p><p>O Guarani não disputou a Série B oficial de 2026; aparece na agenda fictícia do simulador.</p><a href="https://www.cbf.com.br/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-b/2026" target="_blank" rel="noopener">Tabela oficial da CBF ↗</a></section>';
        }
        if(q.includes("jogo")||q.includes("partida")||q.includes("agenda")||q.includes("sábado")||q.includes("domingo")||q.includes("sabado")){
          h+='<section class="bloco"><h3>Jogos no simulador · '+Calendario.data(j.calendario.dia)+'</h3><small>Agenda fictícia, não é calendário oficial.</small>'+(lista.length?lista.map(x=>'<p><b>'+x.mandante+' x '+x.visitante+'</b><br>'+x.estadio+' · '+x.data+' · '+x.dia+' '+x.horario+'</p>').join(""):'<p>Sem partidas hoje. Haverá jogos no próximo sábado e domingo.</p>')+'</section>';
        }
        if(q.includes("são paulo")||q.includes("sao paulo"))h+='<p>São Paulo · Morumbi · 11º na Série A.</p>';
        if(q.includes("corinthians"))h+='<p>Corinthians · Neo Química Arena · 12º na Série A.</p>';
        if(q.includes("palmeiras"))h+='<p>Palmeiras · Allianz Parque · 2º na Série A.</p>';
        if(q.includes("santos"))h+='<p>Santos · Vila Belmiro · 7º na Série A.</p>';
        if(q.includes("ponte"))h+='<p>Ponte Preta · Moisés Lucarelli · 20º na Série B.</p>';
        if(q.includes("guarani"))h+='<p>Guarani · Brinco de Ouro · agenda fictícia do simulador.</p>';        if(q.includes("bolsonaro")||q.includes("carreata bolsonaro"))h+='<section class="bloco"><h3>Carreata do Bolsonaro</h3><p>Eventos do simulador com comboio de carros, bandeiras e apoiadores. Jair Bolsonaro foi presidente de 2019 a 2022.</p><a href="https://www.tse.jus.br/" target="_blank" rel="noopener">TSE · informações eleitorais ↗</a></section>';
        if(q.includes("lula")||q.includes("carreata lula"))h+='<section class="bloco"><h3>Carreata do Lula</h3><p>Eventos do simulador com comboio, bandeiras e apoiadores. Lula exerceu a Presidência de 2003 a 2010 e desde 2023.</p><a href="https://www.gov.br/planalto/pt-br" target="_blank" rel="noopener">Presidência da República ↗</a></section>';
        if(q.includes("lgbt")||q.includes("orgulho")||q.includes("parada"))h+='<section class="bloco"><h3>Parada LGBTQIA+</h3><p>Pesquisa sobre parada do orgulho, concentração, bandeiras e participantes. O evento também aparece no app Manifestações.</p><a href="https://www.gov.br/mdh/pt-br" target="_blank" rel="noopener">Direitos Humanos ↗</a></section>';
        if(q.includes("presidente")||q.includes("eleição")||q.includes("eleicao"))h+='<section class="bloco"><h3>Presidentes do Brasil</h3><p>Lula: mandatos 2003–2010 e desde 2023. Bolsonaro: mandato 2019–2022.</p><a href="https://www.gov.br/planalto/pt-br/conheca-a-presidencia" target="_blank" rel="noopener">Conheça a Presidência ↗</a> <a href="https://www.tse.jus.br/" target="_blank" rel="noopener">TSE ↗</a></section>';
        if(q.includes("bairro")||q.includes("rezek")||q.includes("conservani")||q.includes("itamaraty")||q.includes("sacilotto")||q.includes("trabalhadores"))h+='<section class="bloco"><h3>Bairros de Artur Nogueira</h3><p>Jardim Rezek · Jardim Rezek 1 · Jardim Rezek 2 · Jardim Conservani · Parque Residencial Itamaraty · Parque dos Trabalhadores · Jardim Sacilotto.</p><small>Referências solicitadas para a expansão do mapa.</small></section>';
        if(q.includes("artur")||q.includes("guidolim")||q.includes("café")||q.includes("cafe")||q.includes("pizzaria")||q.includes("esfiha")||q.includes("comércio")||q.includes("comercio"))h+='<section class="bloco"><h3>Comércios de Artur Nogueira</h3><p>Supermercado Guidolim · Café do Rodrigo · Max Pizzaria · Esfiha Lanchonete.</p><small>Locais solicitados; endereços e fachadas precisam ser conferidos antes de posicionar os prédios.</small></section>';
        if(q.includes("escola")||q.includes("lídia")||q.includes("lidia")||q.includes("munhoz"))h+='<section class="bloco"><h3>Escolas da região</h3><p>E.E. Profº José Apparecido Munhoz · Cosmópolis.</p><p>E.E. Profª Lídia Onélia Kalil Aun Crepaldi.</p><small>Reprodução visual pendente de fotos e localização confirmadas.</small></section>';
      } else if(pagina==="manifestacoes") {
        const atos=m.manifestacoes||[];
        h=saldo+bloco("Manifestações da cidade","Escolha um evento para ir direto até o local. O teleporte posiciona você na via mais próxima.");
        h+=atos.map((a,i)=>bloco(a.titulo,a.cidade+" · "+(a.tipo==="pl"?"Ato do PL":a.tipo==="pt"?"Ato do PT":"Parada do Orgulho"),botao("tpEvento","📍 Ir para o local",String(i)))).join("");
        if(!atos.length)h+=bloco("Nenhuma manifestação disponível","Não há eventos cadastrados neste mapa.");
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
        for(const id of Object.keys(Fisica.CARROS).filter(id=>Fisica.CARROS[id].naGaragem!==false).sort((a,b)=>Vida.oferta(a,usado).valor-Vida.oferta(b,usado).valor)) {
          const o=Vida.oferta(id,usado);
          h+=bloco(nome(id),o.km.toLocaleString("pt-BR")+" km · lataria "+o.dano+"% e motor "+o.danoMotor+"% de dano",v.frota[id]?"Na sua frota":id===c.modeloId?"Em uso · troque antes de comprar":botao("comprar","Comprar · "+grana(o.valor),id));
        }
      }
      tela.innerHTML=h; tela.scrollTop=0;
      if(girando)tela.querySelectorAll('[data-op="girar"]').forEach(b=>b.disabled=true);
    }
    function orcamento(c) { return Math.ceil(c.dano*Economia.SERVICOS.lataria+c.danoMotor*Economia.SERVICOS.motor); }
    function abrir(id="inicio") {
      pendente=null;
      trilha(id==="tigre");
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
      if(op==="tpEvento") return api.tpManifestacao(Number(id));
      if(op==="googleAtalho"){pesquisaGoogle=id;return render();}
      if(op==="searchGoogle"){pesquisaGoogle=($("googleBusca")?.value||"").trim()||"tabela do brasileirão";return render();}
      if(op==="credito"){ j.dinheiro+=10000; api.salvar(); return render("R$ 10.000 adicionados."); }
      if(op==="enviar"){
        const input=$("mensagem"),p=$("para").value;
        if(p && !api.rede().lista().some(o=>o.id===p))return $("celAviso").textContent="Jogador desconectado.";
        if(input.value.trim() && api.rede().mensagem(input.value.trim(),p))input.value="";
        return;
      }
      if(op==="mute"){
        bloqueada=false;ouvindo=!ouvindo;
        if(ouvindo){player.pause();atualizarFM();}else fm.pause();
        canal();return;
      }
      if(op==="sintonizar"){bloqueada=false;player.pause();ouvindo=true;atualizarFM();api.rede().sintonizar(Number($("sintonia").value));return;}
      if(op==="compartilhar")return spotify(true);
      if(op==="spotify")return spotify();
      if(op==="play"){
        Vida.exigir(fila.length,"Selecione uma música primeiro.");
        return player.paused?player.play().catch(()=>{$("celAviso").textContent="Áudio indisponível.";}):player.pause();
      }
      if(op==="anterior"||op==="proxima")return tocarFaixa(faixa+(op==="anterior"?-1:1));
      if(op==="musica"){
        musica=!musica;trilha(true);
        tela.querySelector('[data-op="musica"]').textContent=musica?"♫ Música ligada":"♫ Música desligada";
        return;
      }
      if(op==="girar"){
        if(girando)return;
        const n=Number(id);
        Vida.exigir([10,50,100].includes(n)&&j.dinheiro>=n,"Saldo insuficiente.");
        const r=Array.from({length:3},()=>["🐯","🍊","⭐","🍒"][Math.floor(Math.random()*4)]);
        const premio=[0,8,1,0][new Set(r).size]*n;
        j.dinheiro+=premio-n; v.rolos=r.join(" "); api.salvar();
        return rodar(r,premio===n?"Aposta devolvida":premio?"Prêmio de "+grana(premio):"Perdeu "+grana(n));
      }
      if((op==="equipar" && pagina==="armas")||op==="guardar"){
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
    function pulsoSom(grave,local,rua){
      if(player.paused && fm.paused)return 0;
      Som.conectarSom([player,fm]);return Som.pulso(grave,local,rua);
    }
    return {abrir,emitindo:()=>ouvindo&&!fm.paused,pulso:pulsoSom,atualizar,historico,fechar(){pagina="inicio";trilha(false);},pararRadio(){player.pause();fm.pause();}};
  }
  global.Celular={criar};
})(globalThis);
