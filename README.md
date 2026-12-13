# 🚗 Brazil Road Simulator — Interior Paulista
Confira os controles e as novidades em [LEIA-ME.txt](LEIA-ME.txt).

Simulador de direção 3D no navegador pelas estradas do interior de São Paulo, com carro de passeio, câmbio manual e cockpit por dentro.
**Etapa 1 jogável**: tudo o que está listado em "O que funciona" foi testado no Chrome.

## Como jogar

**Jeito mais fácil:** abra o `index.html` no Chrome ou Edge (dois cliques). Não precisa instalar nada.

No Windows, extraia o ZIP, instale o Node.js LTS e abra **JOGAR-ONLINE.bat**. Mantenha a janela aberta durante a partida. Para iniciar manualmente, siga os passos abaixo.

**Para jogar online com os amigos** (precisa do [Node.js](https://nodejs.org) 18 ou mais novo):

```bash
cd servidor
npm install        # só na primeira vez (instala o pacote "ws")
npm start          # abre na porta 8080
```

O servidor mostra os endereços. No seu PC: `http://localhost:8080`. Na mesma rede (Wi-Fi de casa): `http://192.168.x.x:8080`.
Cada um abre o endereço, clica em **Jogar online** e depois em **Conectar e jogar** (o endereço do servidor já vem preenchido).

Para amigos **fora da sua casa**:
- **Liberar a porta 8080 no roteador** (encaminhamento de porta para o IP do seu PC). Os amigos usam `http://SEU-IP-PÚBLICO:8080`.
- **Ou hospedar a pasta inteira** num serviço que rode Node.js (Render, Railway, Fly.io, uma VPS…), com o comando `node servidor/servidor.js`. A porta vem da variável `PORT`. Com HTTPS o jogo usa `wss://` sozinho.
- Para testar sem servidor, clique em **Testar com outra aba**. Duas abas do mesmo navegador se veem.

## Controles (todos podem ser trocados em Configurações)

Há dois perfis prontos em **Configurações → Teclas**: **WASD** (o padrão) e **Setas** (o esquema antigo). As teclas de dirigir e as de andar a pé são separadas: a mesma tecla pode fazer uma coisa no carro e outra a pé.

| Dirigindo | WASD | Setas |
|---|---|---|
| Acelerar / frear | W / S | ↑ / ↓ |
| Volante | A / D | ← / → |
| Embreagem (segurar) | Q | Q |
| Subir / reduzir marcha (com embreagem) | Y / T | Y / T |
| Marcha à ré (com embreagem) | R | R |
| Ligar / desligar o motor | ↑ | I |
| Freio de mão | Espaço | Espaço |
| Seta esquerda / direita · pisca-alerta | G / H · J | Z / X · B |
| Faróis / farol alto | L / K | L / K |
| Grau (moto em movimento) / farol da moto | Dose L / Shift+L | Dose L / Shift+L |
| Buzina (segurar) · limpador | B · P | H · P |
| Olhar para trás (segurar) | C | V |
| Interagir (posto, entrega, hotel) | Enter | F |

| A pé | Tecla |
|---|---|
| Andar (em relação à câmera) | W A S D (as setas também: ↑ ↓ andam, ← → giram a câmera) |
| Correr (segurar) · pular | Shift · Espaço |
| Olhar em volta | Mouse |

| Nos dois | WASD | Setas |
|---|---|---|
| Entrar / sair do veículo (a porta abre) | E | E |
| Celular | Tab | Tab |
| Trocar câmera / visão | V | C |
| Mapa · GPS · trabalhos | M · N · U | M · G · J |
| Som · pausa | O · Esc | O · Esc |

Mouse: olhar em volta (clique para travar; duplo clique centraliza). De dentro do carro dá para virar a cabeça até o banco de trás. As teclas 1–7 escolhem a câmera direto.

**Controle (gamepad/volante):** RT acelera, LT freia, analógico esquerdo vira, LB embreagem, A sobe, X reduz, B ré, Y câmera, RB freio de mão, Start pausa.

## O que funciona (etapa 1)

- **Mapa** com 6 cidades nas posições reais, em escala 1:6:
  - Cidades: Artur Nogueira, Cosmópolis, Paulínia, Campinas, Holambra e Jaguariúna.
  - SP-332 (Rod. Zeferino Vaz), duplicada de Paulínia a Campinas.
  - SP-340 (Rod. Adhemar de Barros), duplicada.
  - Estradas Holambra–Artur Nogueira, Jaguariúna–Holambra e Paulínia–Jaguariúna.
  - Rotatória com monumento em cada cidade, prédios (acesos à noite), canaviais, laranjais, eucaliptais e pastos.
  - Placas de direção com distâncias, limites de velocidade, "bem-vindo", radares, semáforos com faixa de pedestre e postes de luz.
  - **Ruas dentro das cidades** (2 a 16 por cidade), com nome de verdade nas placas verdes da esquina (Rua XV de Novembro, Av. Brasil…). Saem da rodovia, têm calçada, postes, faixa amarela e terminam num balão de retorno. Limite de 40 km/h. Têm trânsito próprio: os carros sobem, fazem a volta no balão e descem.
  - **Delegacia de Polícia** em cada cidade (viaturas paradas com giroflex, mastro com a bandeira, "190"), 🚓 no mapa.
  - **Empresas** nas ruas: supermercado, lanchonete, banco, farmácia, magazine, padaria, autopeças e academia, com nomes do jogo (Supermercado Bom Preço, Mega Burguer, Banco Paulistano…). Não usamos marcas registradas de verdade.
  - **Marco de cada cidade:** cerâmica com chaminé (Artur Nogueira), usina de açúcar e etanol (Cosmópolis), refinaria com tanques e tocha (Paulínia), shopping (Campinas), cooperativa de flores com moinho que gira (Holambra) e fábrica de bebidas com silos (Jaguariúna).
- **Carro com interior (diferente em cada carro):**
  - Cada modelo tem cor de painel, forro e bancos próprios: tecido listrado no hatch, xadrez no hot hatch, couro caramelo no Besouro, banco inteiriço vinho no clássico.
  - Os bancos podem ser normais, concha (esportivos) ou inteiriços (clássico e perua), e o painel pode ter friso de madeira, alumínio ou carbono.
  - Os volantes também mudam: fino de dois raios nos antigos, esportivo de 3 raios com marca vermelha, e quase deitado na perua (o motorista senta lá na frente).
  - Os quadros de instrumentos são de quatro tipos: clássico com aros cromados (só velocímetro nos carros simples), normal, esportivo com luz de troca de marcha e digital (esportivo japonês e superesportivo).
  - Os 22 carros com rádio têm mostrador de frequência decorativo e relógio do jogo. O minimapa permanece disponível.
  - Mãos do motorista no volante ("10 e 2"), que acompanham o giro e trocam de pegada nas curvas fechadas.
  - Banco de trás no mesmo tecido da frente, tapetes, quebra-sóis, luz de teto, porta-luvas, cintos, e portas com maçaneta, alto-falante, bolsa e manivela (antigos) ou botões do vidro elétrico.
  - Painel com conta-giros, velocímetro, marcha, hodômetro e parcial, relógio, combustível, temperatura e luzes-espia (setas, farol, farol alto, freio de mão, bateria, motor, embreagem).
  - Volante que gira de verdade, alavanca do câmbio que se mexe no "H", freio de mão, 3 pedais animados, alavancas de seta e limpador, limpadores funcionando.
  - Três retrovisores. Os 11 modelos com multimídia têm GPS central e imagem traseira ao engatar a ré.
- **Garagem** (menu Esc → Garagem, ou na tela de Novo jogo): troque de veículo com ele parado. Cada um guarda o próprio combustível, danos e quilometragem.

  | Veículo | Tipo | Marchas | 0–100 | Máxima |
  |---|---|---|---|---|
  | Hatch 1.0 (inspirado no Gol) | 🇧🇷 carro | 5 | ~14 s | ~155 km/h |
  | Quadradinho 1.0 (inspirado no Uno) | 🇧🇷 carro | 5 | ~16 s | ~145 km/h |
  | Besouro 1300 (inspirado no Fusca) | 🇧🇷 carro, valente na terra | 4 | ~23 s | ~126 km/h |
  | Sedã clássico 4.1 (inspirado no Opala) | 🇧🇷 carro, 6 cilindros, ronco grave | 4 | ~8 s | ~184 km/h |
  | Perua de carga (inspirada na Kombi) | 🇧🇷 carro, alta e lenta | 4 | ~35 s | ~108 km/h |
  | Sedã japonês 2.0 (inspirado no Corolla) | 🇯🇵 carro | 6 | ~10 s | ~191 km/h |
  | Mini italiano 1.4 (inspirado no Fiat 500) | 🇮🇹 carro | 5 | ~13 s | ~150 km/h |
  | Picape americana V8 (inspirada na F-150) | 🇺🇸 carro, boa na terra | 6 | ~8 s | ~181 km/h |
  | Hot hatch alemão 2.0 turbo (inspirado no Golf GTI) | 🇩🇪 esportivo | 6 | ~6 s | ~236 km/h |
  | Esportivo japonês turbo (inspirado no Supra/Skyline) | 🇯🇵 esportivo, aerofólio | 6 | ~4,7 s | ~267 km/h |
  | Cupê GT 2.0 Turbo | esportivo | 6 | ~5,5 s | ~255 km/h |
  | Muscle V8 5.0 | esportivo (ronco grave, faixas, tomada no capô) | 6 | ~4,3 s | ~258 km/h |
  | Superesportivo V10 | esportivo, motor central, 2 lugares | 6 | ~3,1 s | ~328 km/h |
  | Street 160 | moto | 5 | ~13 s | ~127 km/h |
  | Trail 300 | moto (quase não perde velocidade na terra) | 6 | ~9 s | ~158 km/h |
  | Esportiva 1000 | moto com carenagem | 6 | ~3,1 s | ~300 km/h |

  - Os esportivos têm mais aderência e menos arrasto. O conta-giros e o velocímetro mudam de escala conforme o veículo.
  - Nas motos: visão de dentro do capacete com painel digital, GPS ao lado e 2 retrovisores de verdade. A moto deita nas curvas e as manetes de embreagem e freio se mexem. Bater forte derruba o piloto.
  - Os carros são genéricos (nenhuma marca ou logotipo), só inspirados nos modelos. Na garagem ficam separados em nacionais, importados, esportivos e motos.
  - Esportivos, motos e os carros novos também aparecem no trânsito e como hóspedes no hotel, e os amigos no online veem o veículo que você escolheu.
- **Física:**
  - Motor com curva de torque, embreagem e câmbio manual de 5 marchas, ou automático.
  - O motor morre se você soltar a embreagem parado em marcha alta, ou segurando no freio.
  - Reduzir rápido demais passa do giro e estraga o motor. Marcha alta devagar fica sem força.
  - Direção mais pesada em alta velocidade e limite de aderência: fora do asfalto o carro escorrega mais e anda mais devagar.
  - Consumo em litros e temperatura do motor.
  - Cada carro freia conforme o peso: de 100 a 0 km/h em ~39 m no superesportivo e em ~60 m na perua.
  - Suspensão: a carroceria mergulha na freada, agacha na arrancada e inclina na curva (mais no Besouro e na perua, quase nada no superesportivo).
  - O câmbio automático troca de marcha conforme o giro de cada motor.
  - **Tração** de cada carro: dianteira (hatch, sedã…), traseira (Besouro, clássico, muscle, esportivo japonês…) ou integral (superesportivo). Ela limita a arrancada, e os pneus cantam quando patinam.
  - **Batidas:** batida fora do centro faz o carro rodar e deslizar. O carro atingido é empurrado e gira (os leves vão mais longe que caminhão e ônibus), depois volta devagar para a faixa com o pisca-alerta. Voam pedaços de lataria, vidro e faíscas. Moto atingida cai com o piloto, e na sua moto você cai e fica no chão uns segundos.
- **A pé:** pare o veículo e aperte E (T no perfil Setas). O freio de mão é puxado sozinho, a porta do motorista abre (com som do trinco e da batida ao fechar) e você sai. O personagem tem joelhos, cotovelos, mãos, pés e cabeça que acompanha o olhar. Anda para onde a câmera aponta, anda de lado, corre inclinando o corpo, pula e faz barulho de passos. Visões em 1ª, 2ª e 3ª pessoa. Anda e corre pelas calçadas, esbarra em prédios, postes e carros, e um carro rápido te derruba. O trânsito para para você passar. Não dá para sair durante o turno de manobrista.
- **Sons:** cada motor tem a sua voz: o Besouro e a perua batidos e roucos, o clássico de 6 cilindros, o V8 borbulhando, o assobio do turbo nos esportivos e o V10 gritando. Há também chiado de freio, portas, passos, passarinhos de dia e grilos à noite.
- **Gráficos:** Básico, Médio, Alto e Ultra. No Alto e no Ultra os carros têm reflexos (pintura, cromados e vidros) e tudo faz sombra. O Ultra tem sombras mais nítidas e vista mais longe. Trocar no meio do jogo salva, recarrega e continua de onde parou.
- **Luzes:** setas, alerta, faróis baixo/alto (iluminam de verdade à noite), luz de freio, luz de ré.
- **Dia e noite:** 1 segundo = 1 minuto do jogo. Estrelas, pôr do sol, prédios e postes acesos.
- **Trânsito:**
  - Carros, picapes, vans, caminhões, ônibus, motos, polícia e ambulância (com giroflex e sirene).
  - Mantêm distância (de você também), param no semáforo e dão preferência na rotatória.
  - Usam a seta, ultrapassam pela esquerda na pista dupla e voltam para a direita.
  - Mais movimento nos horários de pico.
- **Pedestres e ciclistas:**
  - Gente andando nas calçadas das cidades, que atravessa na faixa quando o sinal fecha para os carros.
  - Ciclistas pedalando no acostamento das estradas, de 15 a 23 km/h. À noite tem menos gente.
  - Atropelar alguém dá multa gravíssima triplicada e a ambulância é chamada.
- **GPS:**
  - Rota pela rede de estradas, "na rotatória, pegue a 2ª saída", distância, tempo de chegada, limite e nome da estrada.
  - Recalcula quando você sai da rota e manda fazer o retorno quando o destino fica para trás.
  - Voz em português (a do navegador).
- **Regras:**
  - O radar multa pelos valores do CTB, com tolerância.
  - Avançar o sinal vermelho dá multa gravíssima.
  - Uma viatura que vê você correndo também multa.
- **Economia:**
  - Você começa com R$ 5.000.
  - Postos com gasolina, etanol e diesel: pare, desligue o motor e aperte F. Diesel no carro flex estraga e precisa de guincho.
  - Oficina no posto (lataria e motor) e guincho pelo menu de pausa.
- **Trabalhos:** entrega, corrida de app, documentos e autopeças entre cidades.
  - Busque na vaga amarela do centro de entregas, estacione e puxe o freio de mão.
  - Leve até o destino no prazo. Batidas e atraso descontam do pagamento.
  - Os trabalhos dependem do veículo: de moto só moto-táxi e documentos, de esportivo aparecem corridas Black.
- **Motorista de app (Pop, Black e moto-táxi):** o passageiro sente o jeito de dirigir.
  - Freada brusca, arrancada, curva rápida, excesso de velocidade, batida e multa geram reclamação e derrubam a nota.
  - No fim ele dá de 1 a 5 estrelas: 5★ rende 20% de gorjeta e 4★ rende 8%. A média das últimas 30 é a sua nota no app.
  - A corrida Black só aparece de esportivo e com nota 4,5 ou mais. O passageiro dela é mais exigente.
- **Manobrista de hotel:** há um hotel em cada cidade (GPS → Hotéis, 🏨 no mapa). Pare no pátio e aperte F.
  - Seu veículo fica na vaga do manobrista. O turno tem 4 carros de hóspedes, do hatch ao superesportivo.
  - Na chegada, estacione o carro do hóspede na vaga indicada, puxe o freio de mão e desligue o motor. Na saída, busque o carro na vaga e leve até a portaria.
  - Ganha R$ 25 por carro, com gorjeta para quem é rápido. Correr acima de 20 km/h tira a gorjeta, arranhão é descontado e sair com o carro do hóspede dá polícia e multa.
- **Salvamento:**
  - Automático a cada 30 s e ao terminar um trabalho, além do botão "Salvar agora".
  - Fica no IndexedDB, com cópia no localStorage. "Continuar" volta exatamente de onde parou.
- **Online:** os amigos aparecem na estrada, com nome em cima do carro e no minimapa/mapa. Também dá para bater neles.
- **Configurações:**
  - Todas as teclas e o mouse.
  - Câmbio manual ou automático e qualidade gráfica (baixa/média/alta).
  - Volume, voz do GPS, tela cheia, nome e cor.

## Ainda não feito (próximas etapas)

Fica para depois, sem botão decorativo no jogo:
- Mais cidades: Americana, Limeira, Piracicaba, Mogi Mirim/Guaçu, Araras, Rio Claro, São Carlos, Araraquara, Sumaré, Hortolândia, Indaiatuba, Jundiaí, São Paulo. Também a Anhanguera, a Bandeirantes e a Dom Pedro I.
- Cruzamentos entre as ruas da cidade e GPS por dentro delas, pedágios, viadutos e relevo (o mapa é plano).
- Chuva, neblina e pista molhada. O limpador já funciona, mas ainda não há chuva.
- Ambulância que pede passagem, oficinas e lojas de peças separadas.

## Estrutura

```
index.html, estilo.css   tela, menu e HUD
libs/three.min.js        three.js r158 (MIT)
js/config.js             teclas e opções       js/config-ui.js   tela de configurações
js/fisica.js             carro, câmbio, colisões
js/mapa.js               cidades, estradas e tudo que fica nelas (só dados)
js/gps.js                rotas, instruções, voz e telinha do painel
js/trafego.js            veículos do computador (rodovias e ruas)
js/pedestres.js          pedestres e ciclistas js/ape.js         andar a pé
js/economia.js           preços, multas, trabalhos
js/modelos.js            texturas, materiais e veículos 3D
js/cockpit.js            interior do carro     js/cena.js        mundo 3D, luzes, câmeras
js/audio.js              sons gerados na hora  js/salvar.js      IndexedDB
js/rede.js               modo online (cliente) servidor/         servidor online (Node + ws)
js/jogo.js               junta tudo
testes/                  testes automáticos
```

## Testes

```bash
node testes/teste-logica.js      # física, GPS e trânsito (sem navegador)
node testes/teste-servidor.mjs   # servidor online (precisa do npm install em servidor/)
node testes/teste-jogo.mjs       # abre o Chrome sem janela e joga: menu, câmbio, câmeras, GPS, posto, trabalho, radar, salvar, online
```

## Grau e perseguição
Na moto em movimento, use a câmera 4 e segure L até o indicador entrar no verde.
Alterne toques e pausas para equilibrar. Acelerar aumenta a força de subida.
Frear baixa a roda. Passar do limite reduz a velocidade e exige soltar L.
Shift + L aciona o farol nas motos.

Três viaturas seguem o trajeto do jogador, inclusive a pé. Para escapar,
abra mais de 220 m da viatura mais próxima e percorra mais 350 m sem perder
essa vantagem. Se a distância cair para 220 m ou menos, a contagem recomeça.
Se ficar a menos de 7 m de uma viatura e abaixo de 7,2 km/h por 2 segundos,
o jogo aplica uma multa.

## Bairros
Há 160 vias urbanas. Ruas residenciais têm uma faixa por sentido. Avenidas
e rodovias têm duas por sentido. Os círculos verdes no mapa marcam as praças.
As transversais têm placas de PARE e linhas de retenção antes da avenida.
Em curvas fechadas na cidade, o jogo reduz a velocidade progressivamente
quando o volante se aproxima do batente.

Caminhões e fretes
------------------
Escolha um 3/4 (3 t), Toco (7 t), Truck (13 t) ou Gigante 540 Baú (30 t) na Garagem 3D. Abasteça com diesel S10.
O Gigante tem seis eixos e 16,8 m de comprimento. A carreta articula até 75°. Na ré, manobre devagar e avance para alinhar se fechar demais. Use as câmeras 4 e 5 para manobrar.
Abra Trabalhos pelo celular (Tab) ou use U no perfil WASD. Em Artur Nogueira, a primeira oferta leva cana a Cosmópolis.
Siga o GPS, alinhe o caminhão inteiro na doca amarela e puxe o freio de mão. Aguarde a confirmação e repita na entrega.
Com carga, comece a frear mais cedo. Use 1 para dirigir da cabine.
O caminhão próprio rende 45% a mais no frete. Para comprá-lo, selecione outro veículo e abra Classificados ou Loja 0 km.
Com terreno livre, abra Empresas e construa a Transportadora. Você pode contratar um motorista por R$ 500 para um caminhão próprio disponível.
A receita entra no caixa por trabalho ou evento concluído. Dispense o motorista antes de usar ou vender o caminhão.

## Dismarlub em Artur Nogueira

![Prévia do modelo 3D da Dismarlub](docs/dismarlub.png)

No GPS, escolha **Dismarlub · Troca de óleo**. A loja fica a cerca de 200 metros da rotatória na Avenida de Acesso. Entre no box à direita das vitrines, pare, desligue o motor e use o comando de interação indicado na tela.

No jogo, a troca de óleo e filtro custa R$ 55 para motos, R$ 159 para carros ou R$ 390 para caminhões. A economia de combustível de 5% dura 5.000 km e fica registrada por veículo.

## Farmalar e Atacadão do Brás

Na Avenida de Acesso de Artur Nogueira, siga da rotatória em direção ao bairro. Depois da Dismarlub, a Farmalar Unidade 2 fica à esquerda e o Atacadão do Brás à direita, mais adiante. Selecione a loja pelo GPS, estacione e aperte Enter a pé junto à porta para visitar o interior. Esc sai da loja.

| Farmalar · Unidade 2 | Atacadão do Brás |
| --- | --- |
| ![Fachada da Farmalar](docs/farmalar.png) | ![Fachada do Atacadão](docs/bras.png) |

### Amigos e rádio online

Todos devem usar a mesma versão do jogo e o mesmo servidor. Abra o celular com Tab. WhatsZap tem grupo e mensagens diretas da sessão. Som do carro permite escolher uma faixa para todo o servidor. Silenciar afeta só o seu dispositivo. Se o navegador bloquear o áudio automático, toque em Ouvir rádio. Arquivos escolhidos no aparelho e Spotify são locais.

O servidor envia o relógio e a posição da faixa. Cada navegador baixa a música diretamente da pasta radio. A lista em servidor/radio.json registra nome, URL relativa e duração em segundos de até dez faixas. Ao modificar servidor ou músicas, publique a versão atualizada também no Render.
