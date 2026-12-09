# 🚗 Brazil Road Simulator — Interior Paulista

Simulador de direção 3D no navegador pelas estradas do interior de São Paulo, com carro de passeio, câmbio manual e cockpit por dentro.
**Etapa 1 jogável**: tudo o que está listado em "O que funciona" foi testado no Chrome.

## Como jogar

**Jeito mais fácil:** abra o `index.html` no Chrome ou Edge (dois cliques). Não precisa instalar nada.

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

| Tecla | Ação |
|---|---|
| ↑ / ↓ | Acelerar / frear |
| ← / → | Volante |
| **Q** (segurar) | Embreagem |
| **Q + E** | Subir marcha (N → 1 → 2 … 5) |
| **Q + W** | Reduzir marcha (… 2 → 1 → N) |
| **Q + R** | Marcha à ré (com o carro parado) |
| I | Ligar/desligar o motor (segure Q ou deixe em N) |
| Espaço | Freio de mão |
| Z / X | Seta esquerda / direita (desliga sozinha depois da curva) |
| B | Pisca-alerta |
| L / K | Faróis / farol alto |
| H (segurar) | Buzina |
| P | Limpador (desligado → lento → rápido) |
| C ou 1–7 | Trocar câmera: interna, capô, para-choque, atrás, atrás longe, cinematográfica, aérea |
| V (segurar) | Olhar para trás |
| Mouse | Olhar em volta (clique para travar; duplo clique centraliza) |
| G | GPS: escolher destino |
| M | Mapa grande (clique numa cidade para traçar a rota) |
| J | Trabalhos |
| F | Interagir (abastecer/oficina no posto) |
| O | Som liga/desliga |
| Esc | Pausa (salvar, guincho, configurações, estatísticas) |

**Controle (gamepad/volante):** RT acelera, LT freia, analógico esquerdo vira, LB embreagem, A sobe, X reduz, B ré, Y câmera, RB freio de mão, Start pausa.

## O que funciona (etapa 1)

- **Mapa** com 6 cidades nas posições reais, em escala 1:6:
  - Cidades: Artur Nogueira, Cosmópolis, Paulínia, Campinas, Holambra e Jaguariúna.
  - SP-332 (Rod. Zeferino Vaz), duplicada de Paulínia a Campinas.
  - SP-340 (Rod. Adhemar de Barros), duplicada.
  - Estradas Holambra–Artur Nogueira, Jaguariúna–Holambra e Paulínia–Jaguariúna.
  - Rotatória com monumento em cada cidade, prédios (acesos à noite), canaviais, laranjais, eucaliptais e pastos.
  - Placas de direção com distâncias, limites de velocidade, "bem-vindo", radares, semáforos com faixa de pedestre e postes de luz.
- **Carro com interior:**
  - Painel com conta-giros, velocímetro, marcha, hodômetro e parcial, relógio, combustível, temperatura e luzes-espia (setas, farol, farol alto, freio de mão, bateria, motor, embreagem).
  - Volante que gira de verdade, alavanca do câmbio que se mexe no "H", freio de mão, 3 pedais animados, alavancas de seta e limpador, limpadores funcionando.
  - 3 retrovisores (são câmeras de verdade) e uma tela central com o GPS (vira câmera de ré em R).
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
- Ruas internas das cidades, pedágios, viadutos e relevo (o mapa é plano).
- Concessionária (comprar os veículos com dinheiro do jogo; hoje a garagem é livre), garagem 3D com personalização e placa Mercosul.
- Sair do carro e andar a pé.
- Chuva, neblina e pista molhada. O limpador já funciona, mas ainda não há chuva.
- Polícia que persegue, ambulância que pede passagem, oficinas e lojas de peças separadas.

## Estrutura

```
index.html, estilo.css   tela, menu e HUD
libs/three.min.js        three.js r158 (MIT)
js/config.js             teclas e opções       js/config-ui.js   tela de configurações
js/fisica.js             carro, câmbio, colisões
js/mapa.js               cidades, estradas e tudo que fica nelas (só dados)
js/gps.js                rotas, instruções, voz e telinha do painel
js/trafego.js            veículos do computador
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
