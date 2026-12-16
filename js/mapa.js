// =====================================================================
//  MAPA — o interior paulista em escala reduzida (1:6).
//  Cidades nas posições reais (latitude/longitude), ligadas por
//  rodovias com curvas, faixas, acostamento, rotatórias, semáforos,
//  postos, radares, placas, prédios, canaviais, laranjais e eucaliptos.
//  Agora com estradas reais do OpenStreetMap (mapa-osm.js).
//  Este arquivo só gera DADOS (nada de 3D): física, GPS, trânsito e
//  cena leem daqui.
// =====================================================================
(function (global) {
  "use strict";
  const PI = Math.PI;
  const ESCALA = 6;
  const LAT0 = -22.57, LON0 = -47.2;
  const LW = 3.6;          // largura da faixa
  const ACOST = 2.5;       // acostamento
  const R_ROT = 26;        // raio da área da rotatória (onde as estradas terminam)
  const ILHA = 9;          // canteiro central da rotatória
  const ANEL = 13.5;       // raio da faixa de quem circula na rotatória
  const PASSO = 6;         // distância entre pontos da estrada (m)
  const CALCADA = 3.0;     // largura da calçada nas ruas e trechos urbanos

  const CIDADES = [
    { id: "an", nome: "Artur Nogueira", lat: -22.5727, lon: -47.1727, porte: 1 },
    { id: "co", nome: "Cosmópolis", lat: -22.6458, lon: -47.1961, porte: 1 },
    { id: "pa", nome: "Paulínia", lat: -22.7612, lon: -47.1543, porte: 2 },
    { id: "ca", nome: "Campinas", lat: -22.9056, lon: -47.0608, porte: 3 },
    { id: "ho", nome: "Holambra", lat: -22.6331, lon: -47.0553, porte: 1 },
    { id: "ja", nome: "Jaguariúna", lat: -22.7059, lon: -46.9857, porte: 2 },
    { id: "sp", nome: "São Paulo", lat: -23.5505, lon: -46.6333, porte: 9 },
    { id: "va", nome: "Valinhos", lat: -22.9707, lon: -46.9959, porte: 2 },
    { id: "vn", nome: "Vinhedo", lat: -23.0302, lon: -46.9833, porte: 2 },
    { id: "lv", nome: "Louveira", lat: -23.0864, lon: -46.9503, porte: 1 },
    { id: "jd", nome: "Jundiaí", lat: -23.1852, lon: -46.8974, porte: 2 },
    { id: "cj", nome: "Cajamar", lat: -23.3555, lon: -46.8783, porte: 1 },
    { id: "ht", nome: "Hortolândia", lat: -22.8583, lon: -47.2142, porte: 2 },
    { id: "sm", nome: "Sumaré", lat: -22.8210, lon: -47.2660, porte: 2 },
    { id: "ac", nome: "Americana", lat: -22.7372, lon: -47.3331, porte: 2 },
    { id: "li", nome: "Limeira", lat: -22.5645, lon: -47.4017, porte: 2 },
    { id: "ar", nome: "Araras", lat: -22.3572, lon: -47.3842, porte: 1 },
    { id: "rc", nome: "Rio Claro", lat: -22.4114, lon: -47.5615, porte: 2 },
    { id: "sc", nome: "São Carlos", lat: -22.0174, lon: -47.8909, porte: 2 },
    { id: "pi", nome: "Piracicaba", lat: -22.7253, lon: -47.6492, porte: 2 },
    { id: "mi", nome: "Mogi Mirim", lat: -22.4319, lon: -46.9578, porte: 1 },
    { id: "am", nome: "Amparo", lat: -22.7087, lon: -46.7675, porte: 1 },
    { id: "sn", nome: "Serra Negra", lat: -22.6129, lon: -46.7004, porte: 1 },
    { id: "br", nome: "Brotas", lat: -22.2842, lon: -48.1267, porte: 1 },
    { id: "in", nome: "Indaiatuba", lat: -23.0884, lon: -47.2113, porte: 2 },
    { id: "it", nome: "Itu", lat: -23.2642, lon: -47.2992, porte: 2 },
    { id: "at", nome: "Atibaia", lat: -23.1171, lon: -46.5563, porte: 2 },
    { id: "mg", nome: "Mogi Guaçu", lat: -22.3674, lon: -46.9421, porte: 2 },
    { id: "ip", nome: "Itapira", lat: -22.4361, lon: -46.8224, porte: 1 },
    { id: "mm", nome: "Monte Mor", lat: -22.9463, lon: -47.3158, porte: 2 },
    { id:"sb",nome:"Santa Bárbara d'Oeste",lat:-22.7550,lon:-47.4140,porte:2 },
    { id:"sg",nome:"Santa Gertrudes",lat:-22.4570,lon:-47.5300,porte:1 },
    { id:"le",nome:"Leme",lat:-22.1850,lon:-47.3900,porte:2 },
    { id:"pr",nome:"Pirassununga",lat:-21.9960,lon:-47.4260,porte:2 },
    { id:"pf",nome:"Porto Ferreira",lat:-21.8530,lon:-47.4790,porte:2 },
    { id:"ir",nome:"Itirapina",lat:-22.2570,lon:-47.8220,porte:1 },
    { id:"cb",nome:"Corumbataí",lat:-22.2210,lon:-47.6210,porte:1 },
    { id:"al",nome:"Analândia",lat:-22.1280,lon:-47.6610,porte:1 },
    { id:"spp",nome:"São Pedro",lat:-22.5480,lon:-47.9130,porte:2 },
    { id:"aq",nome:"Araraquara",lat:-21.7940,lon:-48.1760,porte:3 },
    { id:"ba",nome:"Barretos",lat:-20.5530,lon:-48.5690,porte:2 },
    { id:"ja2",nome:"Jaú",lat:-22.2960,lon:-48.5590,porte:2 },
    { id:"bu",nome:"Bauru",lat:-22.3140,lon:-49.0610,porte:3 },
    { id:"lp",nome:"Lençóis Paulista",lat:-22.5980,lon:-48.8000,porte:2 },
    { id:"so",nome:"Sorocaba",lat:-23.5010,lon:-47.4580,porte:3 },
    { id:"mc",nome:"Mogi das Cruzes",lat:-23.5230,lon:-46.1870,porte:2 },
    { id:"sa",nome:"Santos",lat:-23.9610,lon:-46.3330,porte:3 },
    { id:"gu",nome:"Guarujá",lat:-23.9930,lon:-46.2560,porte:2 },
    { id:"bp",nome:"Bragança Paulista",lat:-22.9520,lon:-46.5410,porte:2 },
    { id:"sj",nome:"São José dos Campos",lat:-23.1890,lon:-45.8840,porte:3 },
    { id:"cj2",nome:"Campos do Jordão",lat:-22.7390,lon:-45.5910,porte:1 },
    { id:"ub",nome:"Ubatuba",lat:-23.4330,lon:-45.0830,porte:2 },
    { id:"cg",nome:"Caraguatatuba",lat:-23.6200,lon:-45.4130,porte:2 },
    { id:"ss",nome:"São Sebastião",lat:-23.8060,lon:-45.4020,porte:2 },
    { id:"pa2",nome:"Paraty",lat:-23.2180,lon:-44.7170,porte:2 },
    { id:"mo",nome:"Mococa",lat:-21.4680,lon:-47.0040,porte:2 },
    { id:"cr",nome:"Cravinhos",lat:-21.3400,lon:-47.7290,porte:1 },
    { id:"rp",nome:"Ribeirão Preto",lat:-21.1770,lon:-47.8100,porte:3 },
    { id:"bt",nome:"Batatais",lat:-20.8920,lon:-47.5850,porte:2 },
    { id:"fr",nome:"Franca",lat:-20.5380,lon:-47.4000,porte:3 },
    { id:"ol",nome:"Olímpia",lat:-20.7370,lon:-48.9140,porte:2 },
    { id:"and",nome:"Andradina",lat:-20.8960,lon:-51.3790,porte:2 },
    { id:"sf",nome:"Santa Fé do Sul",lat:-20.2110,lon:-50.9250,porte:1 },
    { id:"ps",nome:"Passos",lat:-20.7180,lon:-46.6090,porte:2,estado:"MG" },
    { id:"cn",nome:"Caldas Novas",lat:-17.7440,lon:-48.6250,porte:2,estado:"GO" },
  ];
  const ESTRADAS = [
    { id: "zv1", nome: "Rod. Zeferino Vaz", sigla: "SP-332", de: "an", para: "co", faixas: 2, vel: 80, curva: 0.06 },
    { id: "zv2", nome: "Rod. Zeferino Vaz", sigla: "SP-332", de: "co", para: "pa", faixas: 2, vel: 80, curva: 0.05 },
    { id: "zv3", nome: "Rod. Zeferino Vaz", sigla: "SP-332", de: "pa", para: "ca", faixas: 2, vel: 100, curva: 0.04 },
    { id: "ad", nome: "Rod. Adhemar de Barros", sigla: "SP-340", de: "ca", para: "ja", faixas: 2, vel: 110, curva: 0.035 },
    { id: "jh", nome: "Estrada Jaguariúna–Holambra", sigla: "", de: "ja", para: "ho", faixas: 2, vel: 70, curva: 0.07 },
    { id: "ha", nome: "Estrada Holambra–Artur Nogueira", sigla: "", de: "ho", para: "an", faixas: 2, vel: 70, curva: 0.07 },
    { id: "pj", nome: "Estrada Paulínia–Jaguariúna", sigla: "", de: "pa", para: "ja", faixas: 2, vel: 80, curva: 0.05 },
    { id: "sp1", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "ca", para: "va", faixas: 3, vel: 110, curva: 0.025 },
    { id: "vavn", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "va", para: "vn", faixas: 3, vel: 110, curva: 0.02 },
    { id: "vnlj", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "vn", para: "lv", faixas: 3, vel: 110, curva: 0.02 },
    { id: "lvjd", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "lv", para: "jd", faixas: 3, vel: 110, curva: 0.02 },
    { id: "jdsp", nome: "Rodovia dos Bandeirantes", sigla: "SP-348", de: "jd", para: "cj", faixas: 3, vel: 110, curva: 0.025 },
    { id: "cjsp", nome: "Via Anhanguera / Marginal Tietê", sigla: "SP-330", de: "cj", para: "sp", faixas: 3, vel: 100, curva: 0.12 },
    { id: "caht", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "ca", para: "ht", faixas: 2, vel: 100, curva: 0.025 },
    { id: "htsm", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "ht", para: "sm", faixas: 2, vel: 100, curva: 0.025 },
    { id: "smac", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "sm", para: "ac", faixas: 2, vel: 100, curva: 0.025 },
    { id: "acli", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "ac", para: "li", faixas: 2, vel: 100, curva: 0.035 },
    { id: "liar", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "li", para: "ar", faixas: 2, vel: 100, curva: 0.035 },
    { id: "arrc", nome: "Rodovia Anhanguera", sigla: "SP-330", de: "ar", para: "rc", faixas: 2, vel: 100, curva: 0.04 },
    { id: "rcsc", nome: "Rodovia Washington Luís", sigla: "SP-310", de: "rc", para: "sc", faixas: 2, vel: 110, curva: 0.035 },
    { id: "lipi", nome: "Rodovia Limeira–Piracicaba", sigla: "SP-147", de: "li", para: "pi", faixas: 2, vel: 90, curva: 0.05 },
    { id: "pibr", nome: "Rodovia Piracicaba–Brotas", sigla: "SP-304", de: "pi", para: "br", faixas: 2, vel: 90, curva: 0.05 },
    { id: "scbr", nome: "Rodovia São Carlos–Brotas", sigla: "SP-225", de: "sc", para: "br", faixas: 2, vel: 90, curva: 0.045 },
    { id: "jami", nome: "Rodovia Campinas–Mogi Mirim", sigla: "SP-340", de: "ja", para: "mi", faixas: 2, vel: 90, curva: 0.04 },
    { id: "miam", nome: "Rodovia Mogi Mirim–Amparo", sigla: "SP-147", de: "mi", para: "am", faixas: 2, vel: 80, curva: 0.045 },
    { id: "amsn", nome: "Rodovia Serra Negra", sigla: "SP-360", de: "am", para: "sn", faixas: 2, vel: 70, curva: 0.05 },
    { id: "init", nome: "Rodovia Waldomiro Corrêa de Camargo", sigla: "SP-079", de: "in", para: "it", faixas: 2, vel: 90, curva: 0.04 },
    { id: "jdat", nome: "Rodovia Dom Gabriel Paulino Bueno Couto", sigla: "SP-300", de: "jd", para: "it", faixas: 2, vel: 90, curva: 0.04 },
    { id: "jdatb", nome: "Rodovia Dom Pedro I", sigla: "SP-065", de: "jd", para: "at", faixas: 2, vel: 100, curva: 0.04 },
    { id: "mimg", nome: "Rodovia Deputado Nagib Chaib", sigla: "SP-340", de: "mi", para: "mg", faixas: 2, vel: 80, curva: 0.035 },
    { id: "mgip", nome: "Rodovia SP-352", sigla: "SP-352", de: "mg", para: "ip", faixas: 2, vel: 80, curva: 0.04 },
    { id: "camm", nome: "Rodovia Jornalista Francisco Aguirre Proença", sigla: "SP-101", de: "ca", para: "mm", faixas: 2, vel: 90, curva: 0.035 },
    { id: "mmin", nome: "Ligação Monte Mor–Indaiatuba", sigla: "", de: "mm", para: "in", faixas: 2, vel: 70, curva: 0.045 },
    { id:"acsb",nome:"Rodovia Luiz de Queiroz",sigla:"SP-304",de:"ac",para:"sb",faixas:2,vel:90,curva:.035 },
    { id:"smpi",nome:"Rodovia Luiz de Queiroz · Trecho Santa Bárbara–Piracicaba",sigla:"SP-304",de:"sb",para:"pi",faixas:2,vel:90,curva:.04 },
    { id:"lisg",nome:"Rodovia Limeira–Santa Gertrudes",sigla:"SP-316",de:"li",para:"sg",faixas:2,vel:80,curva:.04 },
    { id:"sgrc",nome:"Rodovia Washington Luís",sigla:"SP-310",de:"sg",para:"rc",faixas:2,vel:100,curva:.035 },
    { id:"arle",nome:"Rodovia Anhanguera",sigla:"SP-330",de:"ar",para:"le",faixas:2,vel:100,curva:.035 },
    { id:"lepr",nome:"Rodovia Anhanguera",sigla:"SP-330",de:"le",para:"pr",faixas:2,vel:100,curva:.035 },
    { id:"prpf",nome:"Rodovia Anhanguera",sigla:"SP-330",de:"pr",para:"pf",faixas:2,vel:100,curva:.035 },
    { id:"pfsc",nome:"Rodovia Deputado Vicente Botta",sigla:"SP-215",de:"pf",para:"sc",faixas:2,vel:90,curva:.04 },
    { id:"rccb",nome:"Rodovia Washington Luís",sigla:"SP-310",de:"rc",para:"cb",faixas:2,vel:90,curva:.04 },
    { id:"cbir",nome:"Rodovia Ayrton Senna",sigla:"SP-225",de:"cb",para:"ir",faixas:2,vel:80,curva:.04 },
    { id:"iral",nome:"Estrada Itirapina–Analândia",sigla:"",de:"ir",para:"al",faixas:2,vel:60,curva:.055 },
    { id:"alcb",nome:"Estrada Analândia–Corumbataí",sigla:"",de:"al",para:"cb",faixas:2,vel:60,curva:.05 },
    { id:"irbr",nome:"Rodovia Eng. Paulo Nilo Romano",sigla:"SP-225",de:"ir",para:"br",faixas:2,vel:90,curva:.045 },
    { id:"pispp",nome:"Rodovia Geraldo de Barros",sigla:"SP-304",de:"pi",para:"spp",faixas:2,vel:90,curva:.04 },
    { id:"sppbr",nome:"Rodovia SP-304",sigla:"SP-304",de:"spp",para:"br",faixas:2,vel:90,curva:.04 },
    { id:"scaq",nome:"Rodovia Washington Luís",sigla:"SP-310",de:"sc",para:"aq",faixas:2,vel:100,curva:.035 },
    { id:"aqja",nome:"Rodovia Comandante João Ribeiro de Barros",sigla:"SP-255",de:"aq",para:"ja2",faixas:2,vel:90,curva:.04 },
    { id:"jabu",nome:"Rodovia Comandante João Ribeiro de Barros",sigla:"SP-225",de:"ja2",para:"bu",faixas:2,vel:100,curva:.035 },
    { id:"bulp",nome:"Rodovia Marechal Rondon",sigla:"SP-300",de:"bu",para:"lp",faixas:2,vel:100,curva:.04 },
    { id:"lpja",nome:"Rodovia Osni Mateus",sigla:"SP-261",de:"lp",para:"ja2",faixas:2,vel:80,curva:.04 },
    { id:"itso",nome:"Rodovia Castelo Branco",sigla:"SP-280",de:"it",para:"so",faixas:2,vel:100,curva:.035 },
    { id:"sosp",nome:"Rodovia Raposo Tavares",sigla:"SP-270",de:"so",para:"sp",faixas:2,vel:100,curva:.04 },
    { id:"spmc",nome:"Rodovia Ayrton Senna",sigla:"SP-070",de:"sp",para:"mc",faixas:2,vel:100,curva:.04 },
    { id:"mcsj",nome:"Rodovia Mogi–Dutra / Carvalho Pinto",sigla:"SP-088",de:"mc",para:"sj",faixas:2,vel:100,curva:.04 },
    { id:"sjbp",nome:"Rodovia Dom Pedro I",sigla:"SP-065",de:"sj",para:"bp",faixas:2,vel:100,curva:.04 },
    { id:"bpat",nome:"Rodovia Fernão Dias",sigla:"BR-381",de:"bp",para:"at",faixas:2,vel:100,curva:.04 },
    { id:"sjcj",nome:"Rodovia Floriano Rodrigues Pinheiro",sigla:"SP-123",de:"sj",para:"cj2",faixas:2,vel:80,curva:.06 },
    { id:"spsa",nome:"Rodovia Anchieta",sigla:"SP-150",de:"sp",para:"sa",faixas:2,vel:100,curva:.05 },
    { id:"sagu",nome:"Travessia Santos–Guarujá",sigla:"Balsa",de:"sa",para:"gu",faixas:2,vel:30,curva:.015 },
    { id:"gucg",nome:"Rodovia Cônego Domênico Rangoni",sigla:"SP-055",de:"gu",para:"cg",faixas:2,vel:80,curva:.05 },
    { id:"cgub",nome:"Rodovia Rio–Santos",sigla:"BR-101",de:"cg",para:"ub",faixas:2,vel:70,curva:.055 },
    { id:"cgss",nome:"Rodovia Rio–Santos",sigla:"BR-101",de:"cg",para:"ss",faixas:2,vel:70,curva:.055 },
    { id:"sspa",nome:"Rodovia Rio–Santos",sigla:"BR-101",de:"ss",para:"pa2",faixas:2,vel:70,curva:.06 },
    { id:"ubpa",nome:"Rodovia Rio–Santos",sigla:"BR-101",de:"ub",para:"pa2",faixas:2,vel:70,curva:.055 },
    { id:"mgmo",nome:"Rodovia Prefeito José André de Lima",sigla:"SP-340",de:"mg",para:"mo",faixas:2,vel:80,curva:.04 },
    { id:"mofr",nome:"Rodovia Cândido Portinari",sigla:"SP-334",de:"mo",para:"fr",faixas:2,vel:90,curva:.045 },
    { id:"frbt",nome:"Rodovia Cândido Portinari",sigla:"SP-334",de:"fr",para:"bt",faixas:2,vel:100,curva:.035 },
    { id:"btrp",nome:"Rodovia Cândido Portinari",sigla:"SP-334",de:"bt",para:"rp",faixas:2,vel:100,curva:.035 },
    { id:"rpcr",nome:"Rodovia Anhanguera",sigla:"SP-330",de:"rp",para:"cr",faixas:2,vel:100,curva:.035 },
    { id:"craq",nome:"Rodovia Antônio Machado Sant'Anna",sigla:"SP-255",de:"cr",para:"aq",faixas:2,vel:90,curva:.04 },
    { id:"rpol",nome:"Rodovia Assis Chateaubriand",sigla:"SP-425",de:"rp",para:"ol",faixas:2,vel:90,curva:.045 },
    { id:"olba",nome:"Rodovia Brigadeiro Faria Lima",sigla:"SP-326",de:"ol",para:"ba",faixas:2,vel:100,curva:.04 },
    { id:"frps",nome:"Rodovia Cássia dos Coqueiros",sigla:"",de:"fr",para:"ps",faixas:2,vel:70,curva:.06 },
    { id:"adbu",nome:"Rodovia Marechal Rondon",sigla:"SP-300",de:"and",para:"bu",faixas:2,vel:100,curva:.05 },
    { id:"adsf",nome:"Rodovia Euclides da Cunha",sigla:"SP-320",de:"and",para:"sf",faixas:2,vel:100,curva:.04 },
    { id:"cnol",nome:"Rodovia GO-139",sigla:"GO-139",de:"cn",para:"ol",faixas:2,vel:100,curva:.06 }
  ];
  const PREFEITOS = {
    an:"Lucas Sia Rissato",co:"Júnior Felisbino",pa:"Danilo Barros",ca:"Dário Saadi",ho:"Fernando Capato",ja:"Davi Neto",sp:"Ricardo Nunes",va:"Franklin Duarte de Lima",vn:"Dario Pacheco de Morais",lv:"Paulo Finamore",jd:"Gustavo Martinelli",cj:"Kauãn Berto Sousa Santos",ht:"Zezé Gomes",sm:"Henrique do Paraíso",ac:"Chico Sardelli",li:"Murilo Félix",ar:"Irineu Marretto",rc:"Gustavo Perissinotto",sc:"Netto Donato",pi:"Helinho Zanatta",mi:"Paulo Silva",am:"Carlos Alberto",sn:"Elmir Chedid",br:"Leca Berto",in:"Dr. Custódio",it:"Herculano",at:"Daniel Martini",mg:"Rodrigo Falsetti",ip:"Toninho Bellini",mm:"Murilo Rinaldo",
    sb:"Rafael Piovezan",sg:"Gino da Farmácia",le:"Claudemir Borges",pr:"Fernando Lubrechet",pf:"André Braga",ir:"Maria da Graça Zucchi Moraes",cb:"Joãozinho Altarugio",al:"Silvana Perin",spp:"Thiago Silvério da Silva",aq:"Dr. Lapena",ba:"Odair Silva",ja2:"Ivan Cassaro",bu:"Suéllen Rosim",lp:"Cagarete André Sasso",so:"Rodrigo Manga",mc:"Mara Bertaiolli",sa:"Rogério Santos",gu:"Farid Madi",bp:"Edmir Chedid",sj:"Anderson Farias",cj2:"Caê",ub:"Flávia Pascoal",cg:"Mateus Silva",ss:"Reinaldinho",pa2:"José Carlos Porto Neto",mo:"Eduardo Barison",cr:"Itamar Bueno",rp:"Ricardo Silva",bt:"Juninho Gaspar",fr:"Alexandre Ferreira",ol:"Geninho",and:"Mario Celso Lopes",sf:"Evandro Mura",ps:"Maurício Antônio da Silva",cn:"Kleber Luiz Marra"
  };
  function gerador(semente) {
    let s = semente >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const xy = (lat, lon) => ({ x: ((lon - LON0) * 102600) / ESCALA, z: ((LAT0 - lat) * 111000) / ESCALA });

  // Catmull-Rom pelos pontos de controle, reamostrado a cada PASSO metros
  function spline(ctrl) {
    const denso = [];
    const P = [ctrl[0]].concat(ctrl, [ctrl[ctrl.length - 1]]);
    for (let i = 1; i < P.length - 2; i++) {
      const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      for (let k = 0; k < 80; k++) {
        const t = k / 80, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        denso.push({ x: f(p0.x, p1.x, p2.x, p3.x), z: f(p0.z, p1.z, p2.z, p3.z) });
      }
    }
    denso.push(ctrl[ctrl.length - 1]);
    const r = [denso[0]];
    let acc = 0;
    for (let i = 1; i < denso.length; i++) {
      const a = denso[i - 1], b = denso[i], d = Math.hypot(b.x - a.x, b.z - a.z);
      acc += d;
      while (acc >= PASSO) {
        acc -= PASSO;
        const t = 1 - acc / d;
        r.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      }
    }
    r.push(denso[denso.length - 1]);
    return r;
  }

  function criar() {
    const rand = gerador(1977);
    const M = {
      ESCALA, LW, ACOST, R_ROT, ILHA, ANEL,
      cidades: [], estradas: [], porId: {}, estacionamentosGrandes:[], vagasEstacionamento:[], praias:[], camelôs:[],
      predios: [], campos: [], arvores: [], placas: [], radares: [], postos: [], lotes: [], vagas: [], hoteis: [], quadrasEsportivas: [],
      semaforos: [], rotatoriasUrbanas: [], postes: [], estacionados: [], caixas: [], circulos: [], reservas: [], ruas: [], empresas: [], plaquinhas: [],
      rios: [], lagos: [], aguas: [], pontes: [], ferrovias: [], favelas: [], manifestacoes: [], limites: null,
    };

    // ---------- cidades ----------
    for (const c of CIDADES) {
      const p = xy(c.lat, c.lon);
      const cid = Object.assign({}, c, p, { urbano: 220 + c.porte * 110, estradas: [], prefeito:PREFEITOS[c.id]||null });
      M.cidades.push(cid); M.porId[c.id] = cid;
    }
    const lagoPassaros=xy(-22.5750,-47.1667);
    M.lagos.push({id:"lagoa-dos-passaros",nome:"Lagoa dos Pássaros",cidade:"an",x:lagoPassaros.x,z:lagoPassaros.z,comprimento:118,largura:76,ang:-.28});

    // ---------- estradas ----------
    for (const def of ESTRADAS) {
      const A = M.porId[def.de], B = M.porId[def.para];
      const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
      const nx = -dz / L, nz = dx / L;
      const ctrl = [{ x: A.x, z: A.z }];
      [0.22, 0.5, 0.78].forEach((t) => {
        const off = def.id === "sp1" ? -L * (t === 0.22 ? 0.08 : t === 0.5 ? 0.04 : 0) : (rand() * 2 - 1) * L * def.curva;
        ctrl.push({ x: A.x + dx * t + nx * off, z: A.z + dz * t + nz * off });
      });
      ctrl.push({ x: B.x, z: B.z });
      let pts = spline(ctrl);
      // corta as pontas dentro das rotatórias
      pts = pts.filter((p) => Math.hypot(p.x - A.x, p.z - A.z) >= R_ROT && Math.hypot(p.x - B.x, p.z - B.z) >= R_ROT);
      for (const [p,c] of [[pts[0],A],[pts[pts.length-1],B]]) {
        const k = R_ROT / Math.hypot(p.x-c.x,p.z-c.z);
        p.x = c.x+(p.x-c.x)*k; p.z = c.z+(p.z-c.z)*k;
      }
      let s = 0;
      pts.forEach((p, i) => {
        if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
        p.s = s;
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l;
        p.nx = -p.tz; p.nz = p.tx;                  // direita de quem vai de A para B
      });
      const med = def.faixas > 1 ? 2 : 0;
      const e = Object.assign({}, def, {
        idx: M.estradas.length, A, B, pts, L: s, med,
        hw: def.faixas * LW + med + ACOST,        // meia-largura (até a borda do acostamento)
        hwPista: def.faixas * LW + med,           // meia-largura só das faixas
      });
      M.estradas.push(e);
      M.porId[e.id] = e;
      const p0 = pts[0], p1 = pts[pts.length - 1];
      A.estradas.push({ e, ponta: "ini", ang: Math.atan2(p0.z - A.z, p0.x - A.x) });
      B.estradas.push({ e, ponta: "fim", ang: Math.atan2(p1.z - B.z, p1.x - B.x) });
    }

    // ---------- rios, pontes rodoviárias e corredores ferroviários ----------
    const riosDef = [
      { id:"tiete", nome:"Rio Tietê", largura:34, coords:[[-23.492,-46.835],[-23.500,-46.775],[-23.506,-46.715],[-23.515,-46.655],[-23.525,-46.600]] },
      { id:"atibaia", nome:"Rio Atibaia", largura:20, coords:[[-22.850,-47.230],[-22.875,-47.170],[-22.900,-47.110],[-22.930,-47.060]] },
      { id:"piracicaba", nome:"Rio Piracicaba", largura:26, coords:[[-22.735,-47.705],[-22.720,-47.660],[-22.708,-47.615],[-22.690,-47.575]] },
      { id:"jaguari", nome:"Rio Jaguari", largura:18, coords:[[-22.620,-47.010],[-22.660,-46.975],[-22.700,-46.935],[-22.735,-46.900]] },
      { id:"corrego-nogueira",nome:"Córrego Nogueira",largura:9,coords:[[-22.5550,-47.1930],[-22.5630,-47.1840],[-22.5720,-47.1750],[-22.5810,-47.1660],[-22.5900,-47.1580]] },
      { id:"jacare", nome:"Rio Jacaré-Pepira", largura:22, coords:[[-22.250,-48.170],[-22.285,-48.125],[-22.315,-48.080],[-22.340,-48.035]] },
    ];
    M.rios=riosDef.map(r=>({...r,pts:r.coords.map(([lat,lon])=>xy(lat,lon))}));
    const cruzamento=(a,b,c,d)=>{
      const rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,den=rx*sz-rz*sx;
      if(Math.abs(den)<1e-7)return null;
      const t=((c.x-a.x)*sz-(c.z-a.z)*sx)/den,u=((c.x-a.x)*rz-(c.z-a.z)*rx)/den;
      return t>.015&&t<.985&&u>.015&&u<.985?{x:a.x+t*rx,z:a.z+t*rz,t}:null;
    };
    for(const rio of M.rios)for(const e of M.estradas){
      let adicionada=false;
      for(let i=1;i<e.pts.length&&!adicionada;i++)for(let j=1;j<rio.pts.length&&!adicionada;j++){
        const c=rio.pts[j-1],d=rio.pts[j];
        const hit=cruzamento(e.pts[i-1],e.pts[i],c,d);
        if(!hit)continue;
        const a=e.pts[i-1],b=e.pts[i],ang=Math.atan2(b.z-a.z,b.x-a.x);
        const s=a.s+(b.s-a.s)*hit.t;
        const lr=Math.hypot(b.x-a.x,b.z-a.z),ls=Math.hypot(d.x-c.x,d.z-c.z);
        const seno=Math.max(.25,Math.abs((b.x-a.x)*(d.z-c.z)-(b.z-a.z)*(d.x-c.x))/(lr*ls));
        const comprimento=Math.min(120,Math.max(30,rio.largura/seno+12));
        M.pontes.push({id:"ponte-"+rio.id+"-"+e.id,rio:rio.id,estrada:e.id,x:hit.x,z:hit.z,ang,s,largura:e.hwPista*2+2,comprimento,altura:.18});
        adicionada=true;
      }
    }
    const trilhos=(ids,nome)=>{
      const pts=[];
      for(const id of ids){
        const e=M.porId[id];if(!e)continue;
        for(let i=0;i<e.pts.length;i+=2){
          const p=e.pts[i],off=18;
          pts.push({x:p.x+p.nx*off,z:p.z+p.nz*off});
        }
      }
      let L=0;for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);pts[i].s=L;}
      if(pts.length>2)M.ferrovias.push({id:"ferrovia-"+M.ferrovias.length,nome,pts,L});
    };
    trilhos(["sp1","vavn","vnlj","lvjd","jdsp","cjsp"],"Ferrovia Santos–Jundiaí");
    trilhos(["caht","htsm","smac","acli","liar","arrc","rcsc"],"Ferrovia Paulista");
    // ---------- índice espacial dos pontos das estradas ----------
    const CEL = 50, grade = new Map();
    const ch = (i, j) => i * 100003 + j;
    M.estradas.forEach((e) => e.pts.forEach((p, i) => {
      const k = ch(Math.floor(p.x / CEL), Math.floor(p.z / CEL));
      if (!grade.has(k)) grade.set(k, []);
      grade.get(k).push([e, i]);
    }));
    // ponto de estrada mais próximo (busca nas células vizinhas)
    M.localizar = function (x, z, raioCelulas) {
      const ci = Math.floor(x / CEL), cj = Math.floor(z / CEL), r = raioCelulas || 1;
      let melhor = null, md = Infinity;
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
        const l = grade.get(ch(i, j));
        if (!l) continue;
        for (const [e, k] of l) {
          const p = e.pts[k], d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
          if (d < md) { md = d; melhor = [e, k]; }
        }
      }
      if (!melhor) return null;
      const [e, k] = melhor, p = e.pts[k];
      // projeta no segmento para ter s e deslocamento lateral precisos
      const lat = (x - p.x) * p.nx + (z - p.z) * p.nz;
      const lon = (x - p.x) * p.tx + (z - p.z) * p.tz;
      return { e, i: k, s: Math.max(0, Math.min(e.L, p.s + lon)), lat, dist: Math.hypot(lat, Math.max(0, -p.s-lon, p.s+lon-e.L)), p };
    };
    M.cidadeEm = (x, z, raio) => M.cidades.find((c) => c.id !== "sp" && Math.hypot(c.x - x, c.z - z) < (raio || R_ROT));
    // distância (descontada a meia-largura) até a estrada mais próxima
    M.folgaEstrada = function (x, z) {
      const l = M.localizar(x, z, 2);
      let f = l ? l.dist - l.e.hw : 999;
      for (const c of M.cidades) f = Math.min(f, Math.hypot(c.x - x, c.z - z) - R_ROT);
      const r = M.localizarRua(x, z);
      if (r) f = Math.min(f, r.dist - r.e.hw - CALCADA);
      return f;
    };
    // Índice espacial das ruas: consultas locais não precisam varrer os 600+ segmentos.
    const CEL_RUA=60,gradeRuas=new Map(),chRua=(i,j)=>i*100003+j;
    M.indexarRua=r=>{for(let d=0;d<=r.L;d+=20){const p=M.pontoEm(r,d),k=chRua(Math.floor(p.x/CEL_RUA),Math.floor(p.z/CEL_RUA));if(!gradeRuas.has(k))gradeRuas.set(k,[]);gradeRuas.get(k).push(r);}};
    // rua da cidade mais próxima (as ruas são retas: projeta direto no segmento)
    M.localizarRua = function (x, z) {
      let melhor = null;const candidatas=new Set(),cx=Math.floor(x/CEL_RUA),cz=Math.floor(z/CEL_RUA);
      for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++)for(const r of gradeRuas.get(chRua(i,j))||[])candidatas.add(r);
      for (const r of candidatas) {
        const dx = x - r.x0, dz = z - r.z0, lon = dx * r.tx + dz * r.tz;
        if (lon < -25 || lon > r.L + 25) continue;
        const lat = dx * r.nx + dz * r.nz;
        const dist = Math.hypot(lat, Math.max(0, -lon, lon-r.L));
        if (!melhor || dist-r.hw < melhor.dist-melhor.e.hw) melhor = { e: r, s: Math.max(0, Math.min(r.L, lon)), lat, dist, rua: true };
      }
      return melhor;
    };
    M.ruasProximas=(x,z,raio=2)=>{const set=new Set(),cx=Math.floor(x/CEL_RUA),cz=Math.floor(z/CEL_RUA);for(let i=cx-raio;i<=cx+raio;i++)for(let j=cz-raio;j<=cz+raio;j++)for(const r of gradeRuas.get(chRua(i,j))||[])set.add(r);return [...set];};
    M.pontoEm = function (e, s) {
      const pts = e.pts;
      s = Math.max(0, Math.min(e.L, s));
      let lo = 0, hi = pts.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s <= s) lo = m; else hi = m; }
      const a = pts[lo], b = pts[hi], t = (s - a.s) / Math.max(1e-6, b.s - a.s);
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: a.tx + (b.tx - a.tx) * t, tz: a.tz + (b.tz - a.tz) * t, nx: a.nx + (b.nx - a.nx) * t, nz: a.nz + (b.nz - a.nz) * t };
    };
    // centro da faixa k (0 = faixa da direita) para quem anda no sentido dir (+1: A→B, -1: B→A)
    M.offsetFaixa = (e, k) => e.med + (e.faixas - 0.5 - k) * (e.tipo==="rua" ? e.hw/e.faixas : LW);
    M.pontoFaixa = function (e, s, dir, k) {
      const p = M.pontoEm(e, s), off = M.offsetFaixa(e, k) * dir;
      return { x: p.x + p.nx * off, z: p.z + p.nz * off, ang: Math.atan2(p.tz * dir, p.tx * dir) };
    };
    // limite de velocidade num ponto da estrada (dentro da cidade: 50; Campinas: 60)
    M.limite = function (e, s) {
      if (s < e.A.urbano - R_ROT) return e.A.porte >= 3 ? 60 : 50;
      if (e.L - s < e.B.urbano - R_ROT) return e.B.porte >= 3 ? 60 : 50;
      return e.vel;
    };
    M.urbano = (e, s) => e.tipo==="rua" || s < e.A.urbano - R_ROT || e.L - s < e.B.urbano - R_ROT;

    const CEL_RESERVA=40,gradeReservas=new Map(),chReserva=(i,j)=>i*100003+j;
    const reservar=(x,z,r)=>{
      const q={x,z,r};M.reservas.push(q);
      for(let i=Math.floor((x-r)/CEL_RESERVA);i<=Math.floor((x+r)/CEL_RESERVA);i++)
        for(let j=Math.floor((z-r)/CEL_RESERVA);j<=Math.floor((z+r)/CEL_RESERVA);j++){
          const k=chReserva(i,j);if(!gradeReservas.has(k))gradeReservas.set(k,[]);gradeReservas.get(k).push(q);
        }
    };
    const livre=(x,z,r)=>{
      const vistos=new Set();
      for(let i=Math.floor((x-r)/CEL_RESERVA);i<=Math.floor((x+r)/CEL_RESERVA);i++)
        for(let j=Math.floor((z-r)/CEL_RESERVA);j<=Math.floor((z+r)/CEL_RESERVA);j++)
          for(const q of gradeReservas.get(chReserva(i,j))||[])if(!vistos.has(q)){vistos.add(q);if(Math.hypot(q.x-x,q.z-z)<=q.r+r)return false;}
      return true;
    };
    const caixa = (o) => { M.caixas.push(o); return o; };

    // ---------- semáforos (com faixa de pedestre) na entrada de cada cidade ----------
    function adicionarSemaforo(e, s, cidade) {
      M.semaforos.push({ e, s, cidade, atraso: Math.floor(rand() * 40),
        linhas: { 1: s - 7, "-1": s + 7 } });
    }
    for (const e of M.estradas) {
      for (const [cid, sBase, dirChegada] of [[e.A, 140, -1], [e.B, e.L - 140, 1]]) {
        if (e.L < 700) continue;
        adicionarSemaforo(e, sBase, cid);
        void dirChegada;
      }
    }

    // ---------- postos (um por cidade, à direita de quem sai da cidade) ----------
    M.cidades.forEach((c, ci) => {
      const ref = c.estradas[ci % c.estradas.length];
      const e = ref.e, saindo = ref.ponta === "ini" ? 1 : -1;
      const s = ref.ponta === "ini" ? 210 : e.L - 210;
      const p = M.pontoEm(e, s);
      const lado = saindo;                         // direita de quem sai
      const off = e.hw + 14;
      const cx = p.x + p.nx * off * lado, cz = p.z + p.nz * off * lado;
      const ang = Math.atan2(p.tz, p.tx);
      const posto = { cidade: c, nome: "Ipiranga · " + c.nome, x: cx, z: cz, ang, comp: 40, larg: 22, e, s, lado };
      M.postos.push(posto);
      reservar(cx, cz, 30);
      // bombas (ilhas) e loja: obstáculos
      const loc = (a, b) => ({ x: cx + Math.cos(ang) * a - Math.sin(ang) * b * lado, z: cz + Math.sin(ang) * a + Math.cos(ang) * b * lado });
      posto.bombas = [-7, 7].map((a) => { const q = loc(a, 0); return caixa({ tipo: "bomba", x: q.x, z: q.z, ang, comp: 4, larg: 1.2, alt: 1.6 }); });
      const lj = loc(0, 8.5);
      posto.loja = caixa({ tipo: "loja", x: lj.x, z: lj.z, ang, comp: 16, larg: 5, alt: 4.2, letreiro: "CONVENIÊNCIA" });
      // pontos de parada ao lado das bombas
      posto.paradas = [-7, 7].flatMap((a) => [-2.6, 2.6].map((b) => ({ ...loc(a, b), ang })));
    });

    // Postos de estrada em trechos rurais, longe dos centros urbanos.
    for(const [id,fracao,nome] of [
      ["pibr",.53,"Ipiranga · Estrada de Brotas"],
      ["rcsc",.48,"Ipiranga · Washington Luís"],
      ["miam",.52,"Ipiranga · Circuito das Águas"]
    ]){
      const e=M.porId[id],s=e.L*fracao,p=M.pontoEm(e,s),lado=1,off=e.hw+15;
      const x=p.x+p.nx*off*lado,z=p.z+p.nz*off*lado,ang=Math.atan2(p.tz,p.tx),cidade=e.A;
      const posto={cidade,nome,x,z,ang,comp:40,larg:22,e,s,lado,rural:true};
      M.postos.push(posto);reservar(x,z,30);
      const loc=(a,b)=>({x:x+Math.cos(ang)*a-Math.sin(ang)*b*lado,z:z+Math.sin(ang)*a+Math.cos(ang)*b*lado});
      posto.bombas=[-7,7].map(a=>caixa({tipo:"bomba",...loc(a,0),ang,comp:4,larg:1.2,alt:1.6}));
      const lj=loc(0,8.5);posto.loja=caixa({tipo:"loja",...lj,ang,comp:16,larg:5,alt:4.2,letreiro:"CONVENIÊNCIA"});
      posto.paradas=[-7,7].flatMap(a=>[-2.6,2.6].map(b=>({...loc(a,b),ang})));
    }
    // ---------- pontos de entrega (estacionamento com vagas) do outro lado ----------
    M.cidades.forEach((c, ci) => {
      const ref = c.estradas[(ci + 1) % c.estradas.length];
      const e = ref.e;
      const s = ref.ponta === "ini" ? 300 : e.L - 300;
      const lado = ref.ponta === "ini" ? -1 : 1;    // esquerda de quem sai = direita de quem chega
      const p = M.pontoEm(e, s), ang = Math.atan2(p.tz, p.tx);
      const off = e.hw + 13;
      const cx = p.x + p.nx * off * lado, cz = p.z + p.nz * off * lado;
      const lote = { cidade: c, nome: "Centro de entregas " + c.nome, x: cx, z: cz, ang, comp: 34, larg: 20, e, s, lado };
      // Doca paralela à rodovia, separada das vagas de passeio.
      lote.doca={cidade:c,lote,x:cx-p.nx*lado*5,z:cz-p.nz*lado*5,ang,comp:22,larg:5.6,n:"Carga"};
      M.lotes.push(lote);
      reservar(cx, cz, 26);
      const fx = Math.cos(ang), fz = Math.sin(ang), rx = -fz * lado, rz = fx * lado;   // r aponta para longe da estrada
      const angVaga = Math.atan2(rz, rx);
      for (let k = 0; k < 5; k++) {
        const a = -11.2 + k * 5.6;
        const vx = cx + fx * a + rx * 4, vz = cz + fz * a + rz * 4;
        const vaga = { cidade: c, lote, x: vx, z: vz, ang: angVaga, comp: 5.4, larg: 2.9, n: k + 1 };
        if (k === 1 || k === 3) {
          M.estacionados.push({ x: vx, z: vz, ang: angVaga + (rand() < 0.5 ? 0 : PI), modelo: rand() < 0.5 ? "sedan" : "hatch", cor: ["#c0392b", "#7f8c8d", "#ecf0f1", "#2c3e50"][k % 4] });
          // Mantém a sequência aleatória do mapa e as vagas de entrega livres.
          const raro={an:["maverick_gt_1974","#ff762d",4.55,1.79],pa:["opala_diplomata_1992","#59243d",4.78,1.76],ja:["escort_xr3_1993","#18b9ac",4.04,1.69]}[c.id];
          const especial=raro && k===3;
          if(especial)Object.assign(M.estacionados.at(-1),{modelo:raro[0],cor:raro[1],raro:true});
          caixa({ tipo: "carro", x: vx, z: vz, ang: angVaga, comp: especial?raro[2]:4.3, larg: especial?raro[3]:1.8, alt: 1.4, invisivel: true });
        } else M.vagas.push(vaga);
      }
      const gx = cx + rx * 12.5, gz = cz + rz * 12.5;
      lote.galpao = caixa({ tipo: "galpao", x: gx, z: gz, ang, comp: 30, larg: 6, alt: 6, letreiro: "ENTREGAS" });
    });

    // ---------- hotéis (manobrista): na estrada do posto, do outro lado da pista ----------
    const NOMES_HOTEL = { an: "Hotel Nogueirense", co: "Cosmópolis Plaza Hotel", pa: "Paulínia Palace Hotel", ca: "Grand Hotel Campinas", ho: "Pousada das Flores", ja: "Jaguariúna Park Hotel" };
    M.cidades.forEach((c, ci) => {
      const ref = c.estradas[ci % c.estradas.length];
      const e = ref.e;
      const s = ref.ponta === "ini" ? 235 : e.L - (c.id==="sp"?340:235);
      const lado = ref.ponta === "ini" ? -1 : 1;        // oposto ao posto
      const p = M.pontoEm(e, s), ang = Math.atan2(p.tz, p.tx);
      const off = e.hw + 14;
      const cx = p.x + p.nx * off * lado, cz = p.z + p.nz * off * lado;
      const fx = Math.cos(ang), fz = Math.sin(ang), rx = -fz * lado, rz = fx * lado;   // r: para longe da estrada
      const loc = (a, b) => ({ x: cx + fx * a + rx * b, z: cz + fz * a + rz * b });
      const hotel = { cidade: c, nome: NOMES_HOTEL[c.id] || "Hotel " + c.nome, x: cx, z: cz, ang, comp: 44, larg: 22, e, s, lado, rx, rz, vagas: [] };
      reservar(cx, cz, 32);
      // portaria: embarque e desembarque, paralela à estrada, na frente da porta
      hotel.entrada = Object.assign(loc(-11, 6), { ang, comp: 6.6, larg: 3.3, hotel, entrada: true });
      // vagas dos clientes (perpendiculares e apertadas) e a vaga do manobrista
      const angVaga = Math.atan2(rz, rx);
      for (let k = 0; k < 5; k++) hotel.vagas.push(Object.assign(loc(4 + k * 3.4, 5.6), { ang: angVaga, comp: 5.4, larg: 2.9, n: k + 1, hotel }));
      hotel.vagaFunc = Object.assign(loc(-19.2, 5.6), { ang: angVaga, comp: 5.4, larg: 2.9, n: 0, hotel });
      const pr = loc(-2, 16);
      hotel.predio = caixa({ tipo: "hotel", x: pr.x, z: pr.z, ang, comp: 36, larg: 9, alt: c.porte >= 3 ? 26 : c.porte === 2 ? 19 : 13, letreiro: "HOTEL" });
      M.hoteis.push(hotel);
    });

    // ---------- radares ----------
    for (const e of M.estradas) {
      if (e.L < 1500) continue;
      M.radares.push({ e, s: e.L * 0.5, dir: 1 }, { e, s: e.L * 0.62, dir: -1 });
    }

    // ---------- placas ----------
    // distância (m) entre cidades pela rede (para as placas de direção)
    const distCid = {};
    M.cidades.forEach((c) => {
      const d = {}; d[c.id] = 0;
      const fila = [c];
      const viz = (x) => x.estradas.map((r) => [r.ponta === "ini" ? r.e.B : r.e.A, r.e.L + 2 * R_ROT]);
      while (fila.length) {
        fila.sort((a, b) => d[a.id] - d[b.id]);
        const u = fila.shift();
        for (const [v, l] of viz(u)) if (d[v.id] === undefined || d[u.id] + l < d[v.id]) { d[v.id] = d[u.id] + l; fila.push(v); }
      }
      distCid[c.id] = d;
    });
    M.distCid = distCid;
    for (const e of M.estradas) {
      for (const dir of [1, -1]) {
        const orig = dir > 0 ? e.A : e.B, dest = dir > 0 ? e.B : e.A;
        const sEm = (d) => (dir > 0 ? d : e.L - d);
        const placa = (tipo, d, extra) => {
          const s = sEm(d);
          if (s < 20 || s > e.L - 20) return;
          const p = M.pontoEm(e, s), off = (e.hw + 2.2) * dir;
          M.placas.push(Object.assign({ tipo, e, s, dir, x: p.x + p.nx * off, z: p.z + p.nz * off, ang: Math.atan2(p.tz * dir, p.tx * dir) }, extra));
        };
        // placa de direção: próxima cidade e a seguinte pelo melhor caminho
        const restante = e.L - (orig.urbano + 40) + R_ROT;
        const km = (m) => Math.round(m / 100) / 10;
        const linhas = [{ nome: dest.nome, km: km(restante) }];
        const depois = M.cidades.filter((c) => c !== dest && c !== orig && distCid[orig.id][c.id] > distCid[orig.id][dest.id] && Math.abs(distCid[dest.id][c.id] + distCid[orig.id][dest.id] - distCid[orig.id][c.id]) < 1)
          .sort((a, b) => distCid[orig.id][a.id] - distCid[orig.id][b.id])[0];
        if (depois) linhas.push({ nome: depois.nome, km: km(restante + distCid[dest.id][depois.id]) });
        placa("direcao", orig.urbano + 40, { linhas, sigla: e.sigla, rodovia: e.nome });
        placa("velocidade", orig.urbano + 90, { valor: e.vel });
        placa("velocidade", e.L - (dest.urbano - R_ROT) - 20 + R_ROT, { valor: dest.porte >= 3 ? 60 : 50 });
        placa("cidade", e.L - (dest.urbano - R_ROT) - 5 + R_ROT, { nome: dest.nome });
        if (e.L > 1400) placa("km", e.L / 2, { texto: (e.sigla || "Estrada") + " · " + dest.nome + " " + (Math.round(e.L / 200) / 10).toLocaleString("pt-BR") + " km" });
      }
    }
    for (const r of M.radares) {
      const p = M.pontoEm(r.e, r.s), off = (r.e.hw + 1.8) * r.dir;
      r.x = p.x + p.nx * off; r.z = p.z + p.nz * off; r.ang = Math.atan2(p.tz * r.dir, p.tx * r.dir);
      const sAviso = r.s - r.dir * 150;
      const q = M.pontoEm(r.e, sAviso);
      M.placas.push({ tipo: "radar", e: r.e, s: sAviso, dir: r.dir, x: q.x + q.nx * off, z: q.z + q.nz * off, ang: r.ang, valor: r.e.vel });
    }
    M.placas.forEach((p) => reservar(p.x, p.z, 2));

    // =====================================================================
    // Malha urbana ligada às rotatórias
    const NOMES_RUA = [
      "Rua XV de Novembro", "Rua Sete de Setembro", "Av. Brasil", "Rua Tiradentes", "Rua Dom Pedro II",
      "Rua das Flores", "Av. Independência", "Rua São Paulo", "Rua Santos Dumont", "Rua José Bonifácio",
      "Rua Rui Barbosa", "Rua Treze de Maio", "Rua Floriano Peixoto", "Rua Duque de Caxias",
      "Rua Marechal Deodoro", "Rua Campos Sales", "Av. Santa Isabel", "Rua Barão do Rio Branco",
      "Rua Quintino Bocaiúva", "Rua Bento Gonçalves", "Rua Padre Anchieta", "Rua General Osório",
      "Av. Ipiranga", "Rua Visconde de Mauá", "Rua Princesa Isabel", "Rua Benjamin Constant",
      "Rua Cel. Silva Teles", "Rua do Comércio", "Rua da Matriz", "Rua do Rosário", "Rua das Palmeiras",
      "Av. Getúlio Vargas", "Rua Prudente de Moraes", "Rua Coronel Fonseca", "Rua Dr. Moraes",
      "Av. Presidente Kennedy", "Rua das Acácias", "Rua dos Ipês", "Rua das Orquídeas"
    ];
    let nRua = 0;

    M.pracas = [];
    M.pares = [];
    // Cidades satélites têm malha compacta; as metrópoles preservam os bairros completos.
    const CIDADES_COMPACTAS=new Set(["va","vn","lv","jd","cj","ht","sm","ac","li","ar","rc","sc","pi","mi","am","sn","br","in","it","at","mg","ip","mm","sb","sg","le","pr","pf","ir","cb","al","spp","ba","ja2","lp","mc","gu","bp","cj2","ub","cg","ss","pa2","mo","cr","bt","ol","and","sf","ps","cn"]);
    // Cada bairro ocupa um setor livre entre duas saídas da rotatória.
    // A avenida radial e as transversais compartilham as mesmas coordenadas.
    for (const c of M.cidades) {
      const angulos = c.estradas.filter(ref=>!(c.id==="ca"&&ref.e.id==="cain")).map(ref => ref.ang).sort((a,b) => a-b);
      const setores = angulos.map((a,i) => {
        const abertura = (angulos[i+1] ?? angulos[0] + 2*PI) - a;
        return { abertura, ang: a + abertura / 2 };
      }).sort((a,b) => b.abertura - a.abertura);

      // Sao Paulo: seis setores urbanos de malha metropolitana.
      if (c.id === "sp") {
        const EXT=450, step=90, offsets=Array.from({length:11},(_,i)=>(i-5)*step), vias=[];
        function criar(eixo,off,a0,b0,avenida,nome){
          const horiz=eixo==="x",a=horiz?{x:c.x+a0,z:c.z+off}:{x:c.x+off,z:c.z+a0},b=horiz?{x:c.x+b0,z:c.z+off}:{x:c.x+off,z:c.z+b0};
          const L=Math.hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/L,tz=(b.z-a.z)/L,hw=avenida?2*LW:3.1,pts=[],n=Math.ceil(L/2);
          for(let i=0;i<=n;i++){const d=i*L/n;pts.push({s:d,x:a.x+tx*d,z:a.z+tz*d,tx,tz,nx:-tz,nz:tx});}
          const r={id:"sp-grid-"+vias.length,nome,cidade:c,A:c,B:c,tipo:"rua",avenida,acessoRodovia:nome.startsWith("Acesso"),x0:a.x,z0:a.z,tx,tz,nx:-tz,nz:tx,pts,L,faixas:avenida?2:1,hw,hwPista:hw,med:0,vel:avenida?50:40,curva:0,cortes:[],paradas:{1:[],"-1":[]},balao:{...b,r:hw+3.4}};
          M.ruas.push(r);M.porId[r.id]=r;M.indexarRua(r);vias.push({r,eixo,off});
          if(avenida&&Math.abs(off)<.01)adicionarSemaforo(r,L*.5,c);
          for(let d=35;d<L-20;d+=90){const q=M.pontoEm(r,d);M.postes.push({ruaFio:M.ruas.length,x:q.x+q.nx*(hw+1.5),z:q.z+q.nz*(hw+1.5),ang:Math.atan2(-q.nz,-q.nx)});}
          const q=M.pontoEm(r,Math.min(35,L*.35));M.plaquinhas.push({nome,x:q.x+q.nx*(hw+1),z:q.z+q.nz*(hw+1),ang:Math.atan2(tz,tx)});
        }
        // Avenida central e ruas paralelas formam quadras retangulares.
        criar("x",0,-R_ROT,EXT,true,"Avenida Central de São Paulo");
        for(const z of offsets.filter(v=>v!==0))criar("x",z,-EXT,EXT,Math.abs(z)===180,"Rua transversal de São Paulo");
        for(const x of offsets)criar("z",x,-EXT,EXT,Math.abs(x)===180,"Avenida longitudinal de São Paulo");
        // Cada rodovia entra por uma avenida curta e independente, conectada à malha.
        for(const ref of c.estradas){const p=ref.ponta==="ini"?ref.e.pts[0]:ref.e.pts.at(-1),dx=p.x-c.x,sign=dx<0?-1:1,target=sign*360;criar("x",p.z-c.z,p.x-c.x,target,true,"Acesso de São Paulo");}
        // Cruzamentos ortogonais e linhas de retenção nas ruas locais.
        for(const a of vias)for(const b of vias){if(a.eixo===b.eixo)continue;const h=a.eixo==="x"?a:b,v=a.eixo==="z"?a:b,hs=c.x+v.off-h.r.x0,vs=c.z+h.off-v.r.z0;if(hs<0||hs>h.r.L||vs<0||vs>v.r.L)continue;h.r.cortes.push({s:hs,hw:v.r.hw});v.r.cortes.push({s:vs,hw:h.r.hw});for(const [r,d] of [[h.r,hs],[v.r,vs]])if(!r.avenida)for(const sentido of [-1,1]){const stop=d-sentido*(r.hw+2.5);if(stop<5||stop>r.L-5)continue;r.paradas[sentido].push(stop);const q=M.pontoEm(r,stop),off=(r.hw+1.4)*sentido;M.pares.push({x:q.x+off*q.nx,z:q.z+off*q.nz,ang:Math.atan2(q.tz*sentido,q.tx*sentido),rua:r,s:stop,sentido});}}
        // Praças de bairro ocupam quadras livres, sem invadir ruas.
        for(const [px,pz] of [[-135,-135],[135,-135],[-135,135],[135,135],[-315,135],[315,-135]]){const q={x:c.x+px,z:c.z+pz,cidade:c,ang:0};M.pracas.push(q);reservar(q.x,q.z,25);M.circulos.push({...q,r:3.2,tipo:"fonte"});for(const dx of [-12,12])for(const dz of [-12,12])M.arvores.push({tipo:"comum",s:1.6,x:q.x+dx,z:q.z+dz});}
        continue;
      }
      if (c.id === "sp") setores.splice(0, setores.length, ...Array.from({length:6},(_,i)=>({abertura:PI/3,ang:(i+.5)*PI/3}))); // seis bairros em setores recortados, sem grades sobrepostas
      if(CIDADES_COMPACTAS.has(c.id))setores.splice(1);
      // Campinas ocupa dois setores radiais com avenidas independentes.
      if (c.id === "ca") {
        const principal=setores.shift(),secundario=setores.shift(),abertura=principal.abertura/2;
        setores.splice(0);
        setores.unshift(...[-1,1].map(lado=>({abertura,ang:principal.ang+lado*abertura/2})));
        if(secundario)setores.push(secundario);
      }
      for (const [bairro, setor] of setores.entries()) {
        if (bairro && c.id!=="sp" && c.id!=="ca" && (setor.abertura < 1.85)) continue;
        const ux = Math.cos(setor.ang), uz = Math.sin(setor.ang);
        const pos = (u,v) => ({x:c.x + ux*u - uz*v, z:c.z + uz*u + ux*v});
        const estreito = setor.abertura < 2.45;
        const largura = c.id==="sp" ? 4 : CIDADES_COMPACTAS.has(c.id) ? (c.porte>=2?2:1) : estreito ? 2 : c.porte + 2;
        const n = c.id==="sp" ? 17 : c.id==="ca" ? 12+bairro : CIDADES_COMPACTAS.has(c.id) ? (c.porte>=2?9:7) : c.porte===2 ? 13 : 8;
        const local = 3.1, avenida = 2*LW;
        const inicio = estreito ? 145 : 116;
        const linhas = [];
        for (let i=0,u=inicio;i<n;i++) {
          // As ruas laterais começam e terminam em transversais diferentes.
          const esq = Math.min(largura,1+i,2+n-1-i);
          const dir = Math.min(largura,1+Math.floor(i*0.85),1+n-1-i);
          // Pequena variação angular abre as quadras em leque.
          const k = (estreito ? 0.08 : 0.18)*Math.cos(0.55*i+bairro+c.porte);
          linhas.push({u,esq,dir,k});
          u += [64,73,58,68,62][(i+bairro+c.porte)%5];
        }
        const vDe = j => j*62 + (j%2)*5;
        const laterais = Array.from({length:2*largura+1},(_,i)=>i-largura);
        const larguraVia = j => j===0 ? avenida : local;

        function via(a,b,acesso,cortes) {
          if(c.id==="sp"){
            const L0=Math.hypot(b.x-a.x,b.z-a.z),esq=setor.ang-setor.abertura/2,dir=setor.ang+setor.abertura/2;
            let t0=0,t1=1;
            const f1=p=>Math.cos(esq)*(p.z-c.z)-Math.sin(esq)*(p.x-c.x);
            const f2=p=>Math.sin(dir)*(p.x-c.x)-Math.cos(dir)*(p.z-c.z);
            for(const fn of [f1,f2]){
              const va=fn(a),vb=fn(b);
              if(va<0&&vb<0)return;
              if(va<0)t0=Math.max(t0,va/(va-vb));
              if(vb<0)t1=Math.min(t1,va/(va-vb));
            }
            if(t1-t0<.015)return;
            const aa=a,bb=b;
            a={x:aa.x+(bb.x-aa.x)*t0,z:aa.z+(bb.z-aa.z)*t0};
            b={x:aa.x+(bb.x-aa.x)*t1,z:aa.z+(bb.z-aa.z)*t1};
            cortes=cortes.filter(k=>k.s>=t0*L0&&k.s<=t1*L0).map(k=>({s:(k.s-t0*L0)/(t1-t0),hw:k.hw}));
          }
          const L = Math.hypot(b.x-a.x,b.z-a.z);
          const tx = (b.x-a.x)/L, tz = (b.z-a.z)/L;
          const faixas = acesso ? 2 : 1, hw = acesso ? avenida : local;
          const pts = [], n = Math.ceil(L/2);
          for (let i=0; i<=n; i++) {
            const s = i*L/n;
            pts.push({s,x:a.x+tx*s,z:a.z+tz*s,tx,tz,nx:-tz,nz:tx});
          }
          const nome = acesso ? "Av. de Acesso " + c.nome + (bairro ? " II" : "")
            : NOMES_RUA[nRua % NOMES_RUA.length];
          const r = {id:"r"+nRua++, nome, cidade:c, A:c, B:c, tipo:"rua", avenida:acesso,
            acessoRodovia:acesso, x0:a.x,z0:a.z,tx,tz,nx:-tz,nz:tx,pts,L,faixas,
            hw,hwPista:hw,med:0,vel:acesso?50:40,curva:0, cortes,
            balao:{...b,r:hw+3.4}};
          M.ruas.push(r); M.porId[r.id]=r;M.indexarRua(r);
          if (acesso) {
            adicionarSemaforo(r, 42, c);
          }
          for (let s=20; s<L-10; s+=40) {
            if (cortes.some(k=>Math.abs(k.s-s)<k.hw+5)) continue;
            const p = M.pontoEm(r,s);
            M.postes.push({ruaFio:M.ruas.length,x:p.x+p.nx*(hw+1.5),z:p.z+p.nz*(hw+1.5),ang:Math.atan2(-p.nz,-p.nx)});
          }
          const p = M.pontoEm(r,acesso?22:15);
          M.plaquinhas.push({nome,x:p.x+p.nx*(hw+1),z:p.z+p.nz*(hw+1),ang:Math.atan2(tz,tx)});
        }
        for (const j of [0,...laterais.filter(j=>j!==0)]) {
          const pontos = linhas.filter(l=>j>=-l.esq && j<=l.dir);
          if (pontos.length<2) continue;
          const v=vDe(j), eixo=l=>l.u+l.k*v;
          const u0 = j===0 ? R_ROT : eixo(pontos[0])-local;
          via(pos(u0,v),pos(eixo(pontos.at(-1))+local,v),j===0,
            pontos.map(l=>({s:eixo(l)-u0,hw:local*Math.hypot(1,l.k)+Math.abs(l.k)*larguraVia(j)})));
        }
        for (const {u,esq,dir,k} of linhas) {
          const escala = Math.hypot(1,k);
          const v0 = vDe(-esq)-local, v1 = vDe(dir)+local;
          const cortes = laterais.filter(j=>j>=-esq && j<=dir).map(j=>({s:(vDe(j)-v0)*escala,hw:larguraVia(j)*escala+local*Math.abs(k)}));
          via(pos(u+k*v0,v0),pos(u+k*v1,v1),false,cortes);
          const rua = M.ruas.at(-1);
          // As transversais dão preferência às vias longitudinais do bairro.
          for (const corte of cortes) for (const sentido of [-1,1]) {
            const s = corte.s-sentido*(corte.hw+2.5);
            if(s<5 || s>rua.L-5) continue;
            (rua.paradas ||= {1:[], "-1":[]})[sentido].push(s);
            const q = M.pontoEm(rua,s), off = (local+1.4)*sentido;
            M.pares.push({x:q.x+off*q.nx,z:q.z+off*q.nz,ang:Math.atan2(q.tz*sentido,q.tx*sentido),rua,s,sentido});
          }
        }
        for (let i=1;i<n-1;i+=5) {
          const lado = i%2 ? -1 : 1;
          const centro = pos((linhas[i].u+linhas[i+1].u+(linhas[i].k+linhas[i+1].k)*lado*35)/2,lado*35);
          M.pracas.push({...centro,cidade:c,ang:setor.ang});
          reservar(centro.x,centro.z,24);
          M.circulos.push({...centro,r:3.6,tipo:"fonte"});
          for (const a of [-12,12]) for (const b of [-12,12]) {
            M.arvores.push({tipo:"comum",s:1.6,x:centro.x+a*ux-b*uz,z:centro.z+a*uz+b*ux});
          }
        }
      }
    }
    M.pares.forEach(p=>M.circulos.push({x:p.x,z:p.z,r:0.1,tipo:"placa"}));
    // Posiciona o córrego atravessando a malha de Artur Nogueira para criar travessias urbanas reais.
    const rioAN=M.rios.find(r=>r.id==="corrego-nogueira"),ruaAN=M.ruas.find(r=>r.id==="r8");
    if(rioAN&&ruaAN){const centro=M.pontoEm(ruaAN,ruaAN.L/2);rioAN.pts=[-260,-130,0,130,260].map(d=>({x:centro.x+centro.nx*d,z:centro.z+centro.nz*d}));}
    // Pontes urbanas sobre o córrego de Artur Nogueira: cada travessia recebe tabuleiro e guarda-corpo.
    for(const rio of M.rios.filter(r=>r.id==="corrego-nogueira"))for(const e of M.ruas){
      let added=false;
      for(let i=1;i<e.pts.length&&!added;i++)for(let j=1;j<rio.pts.length&&!added;j++){
        const hit=cruzamento(e.pts[i-1],e.pts[i],rio.pts[j-1],rio.pts[j]);if(!hit)continue;
        const a=e.pts[i-1],b=e.pts[i],ang=Math.atan2(b.z-a.z,b.x-a.x),ss=a.s+(b.s-a.s)*hit.t;
        const lr=Math.hypot(b.x-a.x,b.z-a.z),c=rio.pts[j-1],d=rio.pts[j],ls=Math.hypot(d.x-c.x,d.z-c.z);
        const seno=Math.max(.25,Math.abs((b.x-a.x)*(d.z-c.z)-(b.z-a.z)*(d.x-c.x))/(lr*ls));
        const comprimento=Math.min(70,Math.max(22,rio.largura/seno+10));
        if(!M.pontes.some(p=>p.estrada===e.id&&p.rio===rio.id))M.pontes.push({id:"ponte-"+rio.id+"-"+e.id,rio:rio.id,estrada:e.id,x:hit.x,z:hit.z,ang,s:ss,largura:e.hwPista*2+2,comprimento,altura:.16});
        added=true;
      }
    }

    // Viaduto da saída de Artur Nogueira: a SP-332 passa elevada sobre a avenida de acesso.
    {
      const e=M.porId.zv1,p=M.pontoEm(e,70);
      M.pontes.push({id:"viaduto-artur-cosmopolis",rio:null,estrada:e.id,x:p.x,z:p.z,ang:Math.atan2(p.tz,p.tx),s:70,largura:e.hwPista*2+2,comprimento:24,altura:.18});
    }
    // Algumas pracas viram centros esportivos de bairro.
    const TIPOS_QUADRA=[{tipo:"basquete",comp:28,larg:16},{tipo:"volei",comp:24,larg:15},{tipo:"futebol",comp:38,larg:23}];
    for(const [ci,c] of M.cidades.entries()){
      const pr=M.pracas.filter(p=>p.cidade===c).filter((p,i)=>i%2===0);
      for(const [i,p] of pr.entries()){
        const def=TIPOS_QUADRA[(ci+i)%TIPOS_QUADRA.length];
        M.quadrasEsportivas.push({...def,cidade:c.id,x:p.x,z:p.z,ang:p.ang||0});
        M.arvores=M.arvores.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)>22);
        M.circulos=M.circulos.filter(o=>!(o.tipo==="fonte"&&Math.hypot(o.x-p.x,o.z-p.z)<3));
      }
    }
    M.plaquinhas.forEach(p => M.circulos.push({x:p.x,z:p.z,r:0.12,tipo:"placa"}));

    // ---------- delegacia, empresas e o marco de cada cidade (na beira das ruas) ----------
    // nomes próprios do jogo, inspirados nos tipos de empresa que todo mundo conhece
    const EMPRESAS = [
      { cat: "mercado", nome: "Supermercado Bom Preço", comp: 34, larg: 20, alt: 7, cor: 0xe9e4d8, letra: "#ffe600", fundo: "#0f7a3a" },
      { cat: "lanche", nome: "Mega Burguer", comp: 16, larg: 12, alt: 5, cor: 0xf2e2c4, letra: "#ffd200", fundo: "#c8161d" },
      { cat: "banco", nome: "Banco Paulistano", comp: 16, larg: 12, alt: 8, cor: 0xd9dde3, letra: "#ffffff", fundo: "#0d3c8c" },
      { cat: "farmacia", nome: "Drogaria Saúde+", comp: 14, larg: 11, alt: 5, cor: 0xf4f4f4, letra: "#ffffff", fundo: "#0a8f4c" },
      { cat: "loja", nome: "Magazine Popular", comp: 24, larg: 15, alt: 8, cor: 0xe8e8ec, letra: "#ffffff", fundo: "#1b4fbf" },
      { cat: "loja", nome: "Mundo dos Brinquedos", comp: 20, larg: 13, alt: 7, cor: 0xffdf68, letra: "#ffffff", fundo: "#e52f83" },
      { cat: "padaria", nome: "Padaria Pão Quente", comp: 13, larg: 10, alt: 5, cor: 0xf3dfb5, letra: "#5a2d0c", fundo: "#f6c453" },
      { cat: "pecas", nome: "Auto Peças Nacional", comp: 18, larg: 12, alt: 6, cor: 0xcfcfcf, letra: "#ffffff", fundo: "#e0601b" },
      { cat: "academia", nome: "Academia Força Total", comp: 18, larg: 12, alt: 7, cor: 0x3a3a3f, letra: "#111111", fundo: "#ffcc00" },
    ];
    ["Bazar Primavera","Café da Praça","Oficina Dois Irmãos","Casa das Tintas","Pizzaria da Vila","Ótica Central","Livraria Horizonte","Mercado do Bairro","Loja de Motos","Pet Shop Amigo","Sorveteria Tropical","Materiais Paulista","Açougue do Bairro","Dona Farinha Padaria","Pastelaria Central","Lava Rápido Brilho","Mundo dos Calçados","Papelaria Escolar","Casa das Rações","Rei do Açaí","Espetinho do Zé","Floricultura Primavera","Conveniência Avenida","Depósito São José","Vidraçaria Nogueira","Studio Fitness","Chaveiro Avenida","Eletrônica do Centro","Moda & Cia","Hortifruti da Praça","Ponto do Celular"].forEach((nome,i)=>{
      EMPRESAS.push({cat:"loja",nome,comp:14+i%4*2,larg:11,alt:5+i%3,cor:0xf3e6cf,letra:"#ffffff",fundo:["#166350","#ac4025","#225183","#694380"][i%4]});
    });
    const MARCOS = {
      an: { cat: "ceramica", nome: "Cerâmica Nogueirense", comp: 40, larg: 22, alt: 9, cor: 0xb5653a, letra: "#ffffff", fundo: "#7a3418" },
      co: { cat: "usina", nome: "Usina de Açúcar e Etanol", comp: 46, larg: 24, alt: 12, cor: 0xc8c2b4, letra: "#ffffff", fundo: "#2f7d32" },
      pa: { cat: "refinaria", nome: "Refinaria de Petróleo", comp: 50, larg: 30, alt: 8, cor: 0xb9bec6, letra: "#ffffff", fundo: "#0e5c2f" },
      ca: { cat: "shopping", nome: "Shopping Campinas", comp: 52, larg: 30, alt: 14, cor: 0xe9e9ee, letra: "#ffffff", fundo: "#7a1fa2", interior: true },

      ho: { cat: "flores", nome: "Cooperativa de Flores", comp: 40, larg: 22, alt: 7, cor: 0xf4ecdc, letra: "#ffffff", fundo: "#c2185b" },
      ja: { cat: "fabrica", nome: "Fábrica de Bebidas", comp: 46, larg: 26, alt: 11, cor: 0xd5d8dc, letra: "#ffffff", fundo: "#b71c1c" },
      li: { cat: "industria", nome: "Polo Industrial de Limeira", comp: 44, larg: 28, alt: 13, cor: 0xc4cbd1, letra: "#ffffff", fundo: "#3b536d" },
      ar: { cat: "industria", nome: "Indústrias de Araras", comp: 40, larg: 24, alt: 11, cor: 0xc9c6bb, letra: "#ffffff", fundo: "#4c6945" },
      rc: { cat: "industria", nome: "Distrito Industrial de Rio Claro", comp: 42, larg: 26, alt: 12, cor: 0xbfc6ce, letra: "#ffffff", fundo: "#425b79" },
      sc: { cat: "universidade", nome: "Campus Universitário São Carlos", comp: 48, larg: 30, alt: 16, cor: 0xd8d5c9, letra: "#ffffff", fundo: "#285c45" },
      pi: { cat: "industria", nome: "Parque Industrial de Piracicaba", comp: 46, larg: 28, alt: 13, cor: 0xc6cbd0, letra: "#ffffff", fundo: "#425a6e" },
      mi: { cat: "industria", nome: "Indústria de Mogi Mirim", comp: 38, larg: 24, alt: 10, cor: 0xc9c7bd, letra: "#ffffff", fundo: "#536b46" },
      sn: { cat: "turismo", nome: "Centro Turístico Serra Negra", comp: 34, larg: 22, alt: 9, cor: 0xf0e5d4, letra: "#ffffff", fundo: "#8b3d72" },
      br: { cat: "turismo", nome: "Portal Turístico de Brotas", comp: 34, larg: 22, alt: 9, cor: 0xe5dfce, letra: "#ffffff", fundo: "#267c89" },
      mg: { cat: "industria", nome: "Polo Industrial de Mogi Guaçu", comp: 42, larg: 26, alt: 12, cor: 0xc6cbd0, letra: "#ffffff", fundo: "#425a6e" },
      ip: { cat: "industria", nome: "Distrito Industrial de Itapira", comp: 38, larg: 24, alt: 10, cor: 0xc9c7bd, letra: "#ffffff", fundo: "#536b46" },
      mm: { cat: "industria", nome: "Distrito Industrial de Monte Mor", comp: 42, larg: 26, alt: 11, cor: 0xc9c6bb, letra: "#ffffff", fundo: "#4c6945" },
    };
    // lote na beira de uma rua: s ao longo dela, lado ±1
    function lote(rua, s, lado, def, recuo) {
      // Deixe as esquinas livres ao encaixar fachadas em quadras menores.
      if (rua.cortes.some(k => Math.abs(k.s-s) < def.comp/2 + k.hw + 1)) return null;
      const off = rua.hw + CALCADA + 1.5 + (recuo || 0) + def.larg / 2;
      const x = rua.x0 + rua.tx * s + rua.nx * off * lado, z = rua.z0 + rua.tz * s + rua.nz * off * lado;
      const raio = Math.hypot(def.comp, def.larg) / 2;
      if (!livre(x, z, raio * 0.75)) return null;
      const ql = M.localizar(x, z, 2);
      if (ql && ql.dist < ql.e.hw + raio * 0.6 + 4) return null;
      const qr = M.localizarRua(x, z);
      if (qr && qr.e !== rua && qr.dist < qr.e.hw + raio * 0.6 + 3) return null;
      const terreno = Fisica.cantos(x,z,Math.atan2(rua.tz,rua.tx),def.comp,def.larg);
      for (const r of M.ruas) {
        if (r.cidade !== rua.cidade || r === rua) continue;
        const pista = Fisica.cantos(r.x0+r.tx*r.L/2,r.z0+r.tz*r.L/2,Math.atan2(r.tz,r.tx),r.L+2*r.hw,2*(r.hw+CALCADA));
        if (Fisica.sat(terreno,pista)) return null;
      }
      // frente virada para a rua (-r aponta para a calçada)
      const rx = rua.nx * lado, rz = rua.nz * lado;
      return { x, z, ang: Math.atan2(rua.tz, rua.tx), rx, rz, raio };
    }
    for (const c of M.cidades) {
      const ruas = M.ruas.filter((r) => r.cidade === c).sort((a, b) => b.L - a.L);
      if (!ruas.length) continue;
      const lista = [{ cat: "delegacia", nome: "Delegacia de Polícia", comp: 22, larg: 13, alt: 7, cor: 0xeef1f6, letra: "#ffffff", fundo: "#14306b" }];
      if (MARCOS[c.id]) lista.push(MARCOS[c.id]);
      lista.push({cat:"prefeitura",nome:"Prefeitura Municipal de "+c.nome,prefeito:c.prefeito,comp:34,larg:22,alt:11,cor:0xe5e9ed,letra:"#ffffff",fundo:"#155840"});
      const sorteio = EMPRESAS.slice().sort(() => rand() - 0.5).slice(0, 5 + 6*c.porte);
      lista.push(...sorteio);
      if (!lista.some(e=>e.nome==="Mundo dos Brinquedos")) lista.push(EMPRESAS.find(e=>e.nome==="Mundo dos Brinquedos"));
      let iRua = 0;
      for (const def of lista) {
        let colocado = null;
        for (let t = 0; t < (def.cat==="shopping"?300:80) && !colocado; t++) {
          const rua = ruas[(iRua + t) % ruas.length];
          const s = Math.min(rua.L - def.comp / 2 - 4, 22 + def.comp / 2 + rand() * Math.max(1, rua.L - def.comp - 30));
          if (s < def.comp / 2 + 10) continue;
          const lado = rand() < 0.5 ? 1 : -1;
          const q = lote(rua, s, lado, def, def.cat === "delegacia" ? 6 : def.comp > 30 ? 6 : 2);
          if (q) colocado = { rua, s, lado, q };
        }
        iRua++;
        if (!colocado) continue;
        const { rua, s, lado, q } = colocado;
        const emp = Object.assign({}, def, { cidade: c, rua, s, lado, x: q.x, z: q.z, ang: q.ang, rx: q.rx, rz: q.rz });
        emp.predio = caixa({ tipo: "empresa", x: q.x, z: q.z, ang: q.ang, comp: def.comp, larg: def.larg, alt: def.alt });
        const nRes = M.reservas.length;
        reservar(q.x, q.z, q.raio * 0.8);
        // delegacia: duas viaturas paradas na frente (no recuo)
        if (def.cat === "delegacia") for (const a of [-4, 3]) {
          const vx = q.x - q.rx * (def.larg / 2 + 3) + rua.tx * a, vz = q.z - q.rz * (def.larg / 2 + 3) + rua.tz * a;
          M.estacionados.push({ x: vx, z: vz, ang: q.ang, modelo: "sedan", cor: "#f4f4f4", giroflex: "policia" });
          caixa({ tipo: "carro", x: vx, z: vz, ang: q.ang, comp: 4.5, larg: 1.85, alt: 1.4, invisivel: true });
        }
        // marcos: tanques, chaminés e o moinho ficam atrás do prédio (e também batem)
        const atras = (d, lat) => ({ x: q.x + q.rx * (def.larg / 2 + d) + rua.tx * lat, z: q.z + q.rz * (def.larg / 2 + d) + rua.tz * lat });
        const ex = [];
        if (def.cat === "refinaria") { for (const l of [-16, -5, 6]) ex.push(Object.assign(atras(8, l), { tipo: "tanque", r: 4.6, h: 9 })); ex.push(Object.assign(atras(7, 17), { tipo: "tocha", r: 0.8, h: 30 })); }
        if (def.cat === "usina") { ex.push(Object.assign(atras(5, -12), { tipo: "chamine", r: 1.3, h: 30 }), Object.assign(atras(5, -6), { tipo: "chamine", r: 1.3, h: 26 }), Object.assign(atras(8, 10), { tipo: "tanque", r: 4, h: 10 })); }
        if (def.cat === "ceramica") ex.push(Object.assign(atras(4, 12), { tipo: "chamine", r: 1.5, h: 22, tijolo: true }));
        if (def.cat === "fabrica") for (const l of [-12, -5, 2]) ex.push(Object.assign(atras(6, l), { tipo: "silo", r: 2.8, h: 14 }));
        if (def.cat === "flores") ex.push(Object.assign(atras(8, 13), { tipo: "moinho", r: 3, h: 15 }));
        for (const o of ex) {
          const via = M.localizarRua(o.x, o.z);
          if (via && via.dist < via.e.hw + CALCADA + o.r) continue;
          if (!M.reservas.slice(0, nRes).every((r) => Math.hypot(r.x - o.x, r.z - o.z) > r.r + o.r * 0.5)) continue;   // ignora o próprio prédio
          if (M.localizar(o.x, o.z, 2) && M.localizar(o.x, o.z, 2).dist < M.localizar(o.x, o.z, 2).e.hw + o.r + 2) continue;
          reservar(o.x, o.z, o.r + 3);
          M.circulos.push({ x: o.x, z: o.z, r: o.r, tipo: "predio" });
          (emp.extras = emp.extras || []).push(o);
        }
        M.empresas.push(emp);
      }
    }

    // Marcos reconheciveis da capital, distribuidos pela malha urbana.
    const ruasSP=M.ruas.filter(r=>r.cidade.id==="sp").sort((a,b)=>b.L-a.L);
    const marcosSP=[
      {cat:"estadio",nome:"Estádio do Morumbi · São Paulo FC",clube:"São Paulo FC",corEstadio:0xd02b35,comp:58,larg:40,alt:18,cor:0xc9cbd0,letra:"#ffffff",fundo:"#173f75"},
      {cat:"masp",nome:"MASP · Museu de Arte de São Paulo",comp:48,larg:22,alt:18,cor:0xd9d9d9,letra:"#ffffff",fundo:"#b51f2a"},
      {cat:"copan",nome:"Edifício Copan",comp:34,larg:22,alt:62,cor:0xc8c5bd,letra:"#ffffff",fundo:"#424b57"},
      {cat:"ponte",nome:"Ponte Estaiada Octávio Frias",comp:42,larg:20,alt:78,cor:0xb8c0c8,letra:"#ffffff",fundo:"#173f75"},
      {cat:"parque",nome:"Parque Ibirapuera",comp:54,larg:36,alt:8,cor:0x9aab82,letra:"#ffffff",fundo:"#246b3d"},
      {cat:"mercadoSP",nome:"Mercado Municipal de São Paulo",comp:44,larg:28,alt:15,cor:0xd6c3a2,letra:"#ffffff",fundo:"#8d3e2c"},
      {cat:"avenidaSP",nome:"Avenida Paulista",comp:52,larg:20,alt:24,cor:0x9da8b4,letra:"#ffffff",fundo:"#1c477a"},
      {cat:"universidade",nome:"Universidade de São Paulo · USP",comp:66,larg:42,alt:22,cor:0xd9d4c5,letra:"#ffffff",fundo:"#285b3b"},
      {cat:"universidade",nome:"PUC-SP · Campus Perdizes",comp:42,larg:30,alt:18,cor:0xd7d2c8,letra:"#ffffff",fundo:"#9c252d"},
      {cat:"universidade",nome:"Universidade Presbiteriana Mackenzie",comp:44,larg:32,alt:22,cor:0xd2c7b5,letra:"#ffffff",fundo:"#7b1f28"},
      {cat:"universidade",nome:"FGV · Fundação Getulio Vargas",comp:38,larg:28,alt:24,cor:0xbec7d0,letra:"#ffffff",fundo:"#173e68"},
      {cat:"universidade",nome:"UNIFESP · Universidade Federal de São Paulo",comp:40,larg:28,alt:18,cor:0xd9d9d2,letra:"#ffffff",fundo:"#28734c"}
    ];
    for(const [mi,def] of marcosSP.entries()){
      let colocado=null;
      for(let ri=0;ri<ruasSP.length&&!colocado;ri++){
        const rua=ruasSP[(mi*7+ri)%ruasSP.length];
        for(const lado of [-1,1])for(let s=70;s<rua.L-40&&!colocado;s+=37){
          const q=lote(rua,s,lado,def,8);
          if(q)colocado={rua,s,lado,q};
        }
      }
      if(!colocado)continue;
      const {rua,s,lado,q}=colocado;
      const em={...def,cidade:M.porId.sp,rua,s,lado,x:q.x,z:q.z,ang:q.ang,rx:q.rx,rz:q.rz};
      em.predio=caixa({tipo:"empresa",x:q.x,z:q.z,ang:q.ang,comp:def.comp,larg:def.larg,alt:def.alt});
      reservar(q.x,q.z,q.raio*.85);M.empresas.push(em);
    }
    // Escolas estaduais reais, identificadas nas ruas dos municípios correspondentes.
    const escolas=[
      {cidade:M.porId.an,nome:"E.E. Profº José Apparecido Munhoz",comp:42,larg:30,alt:9,cor:0xd9d8ce,letra:"#ffffff",fundo:"#245b86"},
      {cidade:M.porId.co,nome:"E.E. Profª Lídia Onélia Kalil Aun Crepaldi",comp:42,larg:30,alt:9,cor:0xd9d8ce,letra:"#ffffff",fundo:"#245b86"}
    ];
    for(const escola of escolas){
      const ruas=M.ruas.filter(r=>r.cidade===escola.cidade).sort((a,b)=>b.L-a.L);let alvo=null;
      for(const rua of ruas){for(let s=55;s<rua.L-45&&!alvo;s+=31)for(const lado of [-1,1]){const q=lote(rua,s,lado,escola,7);if(q){alvo={rua,s,lado,q};break;}}if(alvo)break;}
      if(!alvo)continue;
      const {rua,s,lado,q}=alvo,em={...escola,cat:"escola",cidade:escola.cidade,rua,s,lado,x:q.x,z:q.z,ang:q.ang,rx:q.rx,rz:q.rz};
      em.predio=caixa({tipo:"empresa",x:q.x,z:q.z,ang:q.ang,comp:escola.comp,larg:escola.larg,alt:escola.alt});
      reservar(q.x,q.z,q.raio*.9);M.empresas.push(em);
    }
    // Estádios dos clubes paulistas, posicionados em terrenos livres nas cidades corretas.
    const estadios=[
      {cidade:"sp",nome:"Allianz Parque · Palmeiras",clube:"Palmeiras",corEstadio:0x176b43},
      {cidade:"sp",nome:"Neo Química Arena · Corinthians",clube:"Corinthians",corEstadio:0xe9e9e9},
      {cidade:"sp",nome:"Vila Belmiro · Santos FC",clube:"Santos FC",corEstadio:0x252525},
      {cidade:"ca",nome:"Estádio Moisés Lucarelli · Ponte Preta",clube:"Ponte Preta",corEstadio:0x242424},
      {cidade:"ca",nome:"Brinco de Ouro da Princesa · Guarani FC",clube:"Guarani",corEstadio:0x168447}
    ];
    for(const def of estadios){
      const cidade=M.porId[def.cidade],ruas=M.ruas.filter(r=>r.cidade===cidade).sort((a,b)=>b.L-a.L);let alvo=null;
      const edif={cat:"estadio",comp:48,larg:36,alt:17,cor:0xc8cbd0,letra:"#ffffff",fundo:"#24415d",...def};
      for(const rua of ruas){for(let s=65;s<rua.L-55&&!alvo;s+=34)for(const lado of [-1,1]){const q=lote(rua,s,lado,edif,10);if(q){alvo={rua,s,lado,q};break;}}if(alvo)break;}
      if(!alvo)continue;
      const {rua,s,lado,q}=alvo,em={...edif,cidade,rua,s,lado,x:q.x,z:q.z,ang:q.ang,rx:q.rx,rz:q.rz};
      em.predio=caixa({tipo:"empresa",x:q.x,z:q.z,ang:q.ang,comp:edif.comp,larg:edif.larg,alt:edif.alt});
      reservar(q.x,q.z,q.raio*.9);M.empresas.push(em);
    }
    // Atos públicos em três pontos distintos da capital, sem preferência partidária.
    function pontoEvento(lat,lon,tipo,titulo,partido,cor){
      const alvo=xy(lat,lon);let melhor=null,dist=Infinity;
      for(const rua of ruasSP){const dx=alvo.x-rua.x0,dz=alvo.z-rua.z0,s=Math.max(18,Math.min(rua.L-18,dx*rua.tx+dz*rua.tz)),p=M.pontoEm(rua,s),d=Math.hypot(p.x-alvo.x,p.z-alvo.z);
        if(d<dist){dist=d;const lado=Math.sign((alvo.x-p.x)*p.nx+(alvo.z-p.z)*p.nz)||1;melhor={rua,p,lado,s};}}
      if(!melhor)return null;const {rua,p,lado,s}=melhor,off=rua.hw+18;
      return {tipo,titulo,partido,cor,x:p.x+p.nx*off*lado,z:p.z+p.nz*off*lado,ang:Math.atan2(p.tz,p.tx),rx:p.nx*lado,rz:p.nz*lado,cidade:"São Paulo",rua,s};
    }
    M.manifestacoes=[
      pontoEvento(-23.5613,-46.6565,"pl","Ato público · PL / Jair Bolsonaro","PL",0x263d78),
      pontoEvento(-23.5489,-46.6388,"pt","Ato público · PT / Luiz Inácio Lula da Silva","PT",0xc62835),
      pontoEvento(-23.5650,-46.6510,"lgbtqia","Parada do Orgulho LGBTQIA+","Orgulho",0x8e44ad)
    ].filter(Boolean);
    M.manifestacao=M.manifestacoes[0]||null;
    // ---------- postes de luz (zonas urbanas) ----------
    for (const e of M.estradas) {
      for (let s = 15; s < e.L; s += 40) {
        if (!M.urbano(e, s)) continue;
        const p = M.pontoEm(e, s), lado = Math.floor(s / 40) % 2 ? 1 : -1, off = (e.hw + 1.2) * lado;
        if (M.hoteis.some((h) => h.e === e && h.lado === lado && Math.abs(h.s - s) < h.comp / 2 + 3)) continue;   // entrada do hotel livre
        M.postes.push({ x: p.x + p.nx * off, z: p.z + p.nz * off, ang: Math.atan2(-p.nz * lado, -p.nx * lado) });
      }
    }
    // rotatórias também iluminadas
    for (const c of M.cidades) for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 2 * PI + 0.3;
      if (c.estradas.some((r) => Math.abs(Math.atan2(Math.sin(a - r.ang), Math.cos(a - r.ang))) < 0.45)) continue;
      if (M.localizarRua(c.x + Math.cos(a)*28, c.z + Math.sin(a)*28)?.dist < 11) continue;
      M.postes.push({ x: c.x + Math.cos(a) * (R_ROT + 2), z: c.z + Math.sin(a) * (R_ROT + 2), ang: a + PI });
    }

    // ---------- prédios das cidades ----------
    for (const c of M.cidades) {
      if (c.id === "an") continue; // Artur Nogueira nao recebe torres.
      const alturaMax = c.id === "sp" ? 260 : c.porte === 3 ? 125 : c.porte === 2 ? 56 : 28;
      const passo = c.id === "sp" ? 22 : c.id === "ca" ? 19 : c.porte === 2 ? 22 : 25;
      for (let r = R_ROT + 22; r < c.urbano * 0.9; r += passo) {
        const n = Math.floor((2 * PI * r) / passo);
        for (let k = 0; k < n; k++) {
          if (rand() > (c.id === "sp" ? 0.45 : c.porte >= 2 ? 0.62 : 0.72)) continue;
          const a = (k / n) * 2 * PI + r * 0.01;
          const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
          const comp = 10 + rand() * 9, larg = 9 + rand() * 7;
          const raio = Math.hypot(comp, larg) / 2;
          if (M.folgaEstrada(x, z) < raio + 6 || !livre(x, z, raio + 2)) continue;
          const perto = 1 - r / c.urbano;
          const chanceTorre = c.id === "sp" ? perto * 0.98 : c.id === "ca" ? perto * 0.95 : c.porte === 2 ? perto * 0.78 : perto * 0.38;
          const alt = 5 + rand() * 4 + (rand() < chanceTorre ? rand() * alturaMax * perto : 0);
          // vira de frente para a estrada mais próxima
          const l = M.localizar(x, z, 2);
          const ang = l ? Math.atan2(l.p.tz, l.p.tx) : a;
          M.predios.push(caixa({ tipo: "predio", x, z, ang, comp, larg, alt, variante: alt > 32 ? 5 : Math.floor(rand() * 5), cidade: c.id }));
          reservar(x, z, raio * 0.6);
        }
      }
    }

    // Casas nos lotes livres das quadras, com a fachada voltada para a calçada.
    M.casas = [];
    for (const r of M.ruas) {
      for (let s=12; s<r.L-10; s+=(r.cidade.id === "sp" ? 40 : 14)) {
        if (r.cortes.some(k=>Math.abs(s-k.s)<k.hw+10)) continue;
        for (const lado of [-1,1]) {
          const off = (r.hw+CALCADA+8.5)*lado;
          const x=r.x0+r.tx*s+r.nx*off, z=r.z0+r.tz*s+r.nz*off;
          if (M.folgaEstrada(x,z)<7.3 || !livre(x,z,9)) continue;
          if (M.caixas.some(b=>Math.abs(b.x-x)<45 && Math.abs(b.z-z)<45 &&
            Math.hypot(b.x-x,b.z-z)<Math.hypot(b.comp,b.larg)/2+7.5)) continue;
          const ang = Math.atan2(r.tz,r.tx)+(lado>0?PI:0);
          const indiceCasa=M.casas.length;
          M.casas.push(caixa({tipo:"predio",cidade:r.cidade.id,x,z,ang,comp:10,larg:9,alt:3.3,
            cor:indiceCasa%4,andares:indiceCasa%4===0?2:1}));
          reservar(x,z,7.5);
        }
      }
    }

    // ---------- limites do mapa ----------
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    M.cidades.forEach((c) => { x0 = Math.min(x0, c.x); z0 = Math.min(z0, c.z); x1 = Math.max(x1, c.x); z1 = Math.max(z1, c.z); });
    for (const r of M.ruas) for (const p of [r.pts[0],r.pts.at(-1)]) {
      x0=Math.min(x0,p.x); x1=Math.max(x1,p.x); z0=Math.min(z0,p.z); z1=Math.max(z1,p.z);
    }
    M.limites = { x0: x0 - 700, z0: z0 - 700, x1: x1 + 700, z1: z1 + 700 };

    // ---------- zona rural: canaviais, laranjais, eucaliptais, pastos ----------
    const L = M.limites, CAMPO = 220;
    for (let gx = L.x0; gx < L.x1; gx += CAMPO) {
      for (let gz = L.z0; gz < L.z1; gz += CAMPO) {
        const x = gx + CAMPO / 2 + (rand() - 0.5) * 20, z = gz + CAMPO / 2 + (rand() - 0.5) * 20;
        if (M.cidades.some((c) => Math.hypot(c.x - x, c.z - z) < c.urbano + 60)) continue;
        if (M.ruasProximas(x,z,2).some(r=>{const dx=x-r.x0,dz=z-r.z0;return Math.abs(dx*r.nx+dz*r.nz)<115 && Math.abs(dx*r.tx+dz*r.tz-r.L/2)<r.L/2+115;})) continue;
        const folga = M.folgaEstrada(x, z);
        if (folga < 30 || folga > 520) continue;      // longe das estradas ninguém vê (neblina)
        const w = Math.min(CAMPO - 14, (folga - 8) * 2), d = CAMPO - 14 - rand() * 20;
        if (w < 40) continue;
        const sorteio = rand();
        let tipo = sorteio < 0.55 ? "cana" : sorteio < 0.67 ? "laranja" : sorteio < 0.78 ? "eucalipto" : "pasto";
        if ((tipo === "laranja" || tipo === "eucalipto") && folga > 260) tipo = "pasto";
        const campo = { tipo, x, z, comp: w, larg: Math.min(d, (folga - 8) * 2), ang: 0 };
        M.campos.push(campo);
        if (tipo === "eucalipto" || tipo === "laranja") {
          const esp = tipo === "eucalipto" ? 8 : 9;
          for (let a = -campo.comp / 2 + 3; a < campo.comp / 2 - 3; a += esp) for (let b = -campo.larg / 2 + 3; b < campo.larg / 2 - 3; b += esp) {
            M.arvores.push({ tipo, x: x + a + (rand() - 0.5) * 1.2, z: z + b + (rand() - 0.5) * 1.2, s: 0.8 + rand() * 0.45 });
          }
        }
      }
    }
    // árvores soltas na beira das estradas (zona rural)
    for (const e of M.estradas) for (let s = 30; s < e.L - 30; s += 23 + rand() * 40) {
      if (M.urbano(e, s) || rand() < 0.45) continue;
      const p = M.pontoEm(e, s), lado = rand() < 0.5 ? 1 : -1, off = (e.hw + 7 + rand() * 12) * lado;
      const x = p.x + p.nx * off, z = p.z + p.nz * off;
      if (M.folgaEstrada(x, z) < 5 || !livre(x, z, 3)) continue;
      M.arvores.push({ tipo: "comum", x, z, s: 0.9 + rand() * 0.6 });
    }
    // árvores de tronco grosso são obstáculos (as dos pomares/eucaliptais também)
    M.arvores=M.arvores.filter(a=>{const via=M.localizarRua(a.x,a.z);return !via||via.dist>=via.e.hw+(a.tipo==="laranja"?.9:.45)+.35;});
    M.arvores.forEach((a) => M.circulos.push({ x: a.x, z: a.z, r: a.tipo === "laranja" ? 0.9 : 0.45, tipo: "arvore" }));
    // canteiro das rotatórias
    M.cidades.filter(c=>c.id!=="sp").forEach((c) => M.circulos.push({ x: c.x, z: c.z, r: ILHA, tipo: "rotatoria" }));
    // postes também batem
    // Remove postes, placas e PARE que ficariam dentro de outra rua nas quadras densas.
    const foraDasRuas=(o,raio=0.1)=>{const l=M.localizarRua(o.x,o.z);return !l||l.dist>=l.e.hw+raio-0.1;};
    M.postes=M.postes.filter(p=>foraDasRuas(p,.18));
    M.plaquinhas=M.plaquinhas.filter(p=>foraDasRuas(p,.12));
    M.pares=M.pares.filter(p=>{const l=M.localizarRua(p.x,p.z);return !l||l.e===p.rua||l.dist>=l.e.hw+.1;});
    M.circulos=M.circulos.filter(o=>!(["placa","poste"].includes(o.tipo))||foraDasRuas(o,o.r||.1));
    M.postes.forEach((p) => M.circulos.push({ x: p.x, z: p.z, r: 0.18, tipo: "poste" }));
    M.placas.forEach((p) => M.circulos.push({ x: p.x, z: p.z, r: 0.15, tipo: "placa" }));

    // Lote vazio na avenida do bairro. Não altera o sorteio dos imóveis.
    const avenida=M.ruas.find(r=>r.cidade.id==="an" && r.acessoRodovia);
    const local=(u,v)=>({x:avenida.x0+avenida.tx*(194+u)+avenida.nx*(v-12),
      z:avenida.z0+avenida.tz*(194+u)+avenida.nz*(v-12),
      ang:Math.atan2(avenida.tz,avenida.tx)});
    const loja=M.dismarlub={...local(0,0),nome:"Dismarlub · Troca de óleo",cidade:avenida.cidade,
      rua:avenida,s:200.4,box:{...local(6.4,-5),comp:5.9,larg:15.6},patio:{...local(0,-4.2),comp:20,larg:17.8}};
    for(const [u,v,comp,larg] of [[-3.35,-6.5,13.3,13],[9.85,-6.5,.3,13],[6.5,-12.85,6.5,.3],[5.83,-11.85,4,.86],[-.45,.52,2.6,.46],
      [-7.9,1.5,3.2,.75],[-2.5,1.5,2.8,.75],[1.55,1.5,1.8,.75],[-9.8,3.6,.25,.25]]){
      caixa({...local(u,v),comp,larg,tipo:"empresa",invisivel:true});
    }

    // Vitrines e estacionamentos nos lotes livres da avenida, sem mudar a semente.
    M.comercios={dismarlub:loja};
    for(const [id,nome,cat,s,lado,comp,alt,fundo] of [
      ["farmalar","Farmalar · Unidade 2","farmacia",321,-1,13,6.4,"#243977"],
      ["bras","Atacadão do Brás","loja",520,1,16,7.6,"#b12526"]
    ]){
      const ang=loja.ang+(lado>0?Math.PI:0);
      const rx=avenida.nx*lado,rz=avenida.nz*lado;
      const ponto=d=>({x:avenida.x0+avenida.tx*s+rx*d,z:avenida.z0+avenida.tz*s+rz*d,ang});
      const predio=caixa({...ponto(20.5),tipo:"empresa",comp,larg:9,alt});
      const em={...predio,id,nome,cat,rua:avenida,cidade:avenida.cidade,s,lado,rx,rz,fundo,predio,
        vitrine:true,box:{...ponto(11.6),comp,larg:8.8}};
      M.empresas.push(em);
      M.comercios[id]=em;
    }

    // Distâncias ao início da avenida. A fachada olha para o passeio.
    function filial(cidade,marca,nome,cat,s,lado,fundo,ruaPreferida){
      if(cidade.id==="sp"){
        const id=(cat==="banco"||["construtor","paguemenos","variedade","crocase","prefeitura","giro"].includes(marca))?marca+"_"+cidade.id:marca;
        const def={comp:cat==="banco"?12:14,larg:9,alt:cat==="banco"?8.2:6.8};
        const demais=M.ruas.filter(r=>r.cidade===cidade&&r!==ruaPreferida).sort((a,b)=>b.L-a.L);
        const ruas=ruaPreferida?[ruaPreferida,...demais]:demais;
        let escolhido=null;
        for(const rua of ruas){
          for(const delta of Array.from({length:41},(_,i)=>(i-20)*20)){
            const ss=Math.max(35,Math.min(rua.L-35,s+delta));
            for(const side of [lado,-lado]){
              const q=lote(rua,ss,side,def,2);
              if(q){escolhido={rua,s:ss,lado:side,q};break;}
            }
            if(escolhido)break;
          }
          if(escolhido)break;
        }
        if(!escolhido)return;
        const {rua,s:ss,lado:side,q}=escolhido;
        const em={...q,id,marca,nome,cat,rua,cidade,s:ss,lado:side,fundo,vitrine:true,
          box:{x:rua.x0+rua.tx*ss+rua.nx*(rua.hw+CALCADA+1)*side,
            z:rua.z0+rua.tz*ss+rua.nz*(rua.hw+CALCADA+1)*side,ang:q.ang,comp:12,larg:6.1}};
        em.predio=caixa({...q,tipo:"empresa",comp:def.comp,larg:def.larg,alt:def.alt});
        reservar(q.x,q.z,q.raio*.8);M.empresas.push(em);M.comercios[id]=em;return;
      }
      let rua=ruaPreferida||M.ruas.find(r=>r.cidade===cidade && r.acessoRodovia);
      // Em novos pontos locais, busca outra via quando o primeiro lote estiver ocupado.
      if(ruaPreferida){
        let escolhido=null;
        const vias=[rua,...M.ruas.filter(r=>r.cidade===cidade&&r!==rua).sort((a,b)=>b.L-a.L)];
        for(const via of vias){
          for(const delta of [0,35,-35,70,-70,105,-105,140,-140,175,-175,210,-210,245,-245]){
            const ss=Math.max(30,Math.min(via.L-30,s+delta));
            for(const side of [lado,-lado]){
              const x=via.x0+via.tx*ss+via.nx*side*18,z=via.z0+via.tz*ss+via.nz*side*18;
              const boxX=via.x0+via.tx*ss+via.nx*side*8,boxZ=via.z0+via.tz*ss+via.nz*side*8;
              const testePredio={x,z,ang:Math.atan2(via.tz,via.tx)+(side>0?Math.PI:0),comp:12,larg:9};
              const pertoEmpresa=M.empresas.some(e=>Math.hypot(e.x-x,e.z-z)<Math.hypot(e.comp||12,e.larg||9)/2+13);
              const pertoCasa=(M.casas||[]).some(c=>Math.hypot(c.x-x,c.z-z)<17);
              const cruzaRua=M.ruas.some(r=>r!==via&&r.cidade===cidade&&r.pts.some(p=>global.Fisica.pontoNaCaixa(p.x,p.z,testePredio,r.hw)));
              const pertoCaixa=M.caixas.some(o=>Math.hypot(o.x-x,o.z-z)<Math.hypot(o.comp||12,o.larg||9)/2+13);
              const estacionamentoOcupado=M.caixas.some(o=>Math.hypot(o.x-boxX,o.z-boxZ)<Math.hypot(o.comp||12,o.larg||9)/2+8);
              if(!pertoEmpresa&&!pertoCasa&&!pertoCaixa&&!estacionamentoOcupado&&!cruzaRua){escolhido={rua:via,s:ss,lado:side};break;}
            }
            if(escolhido)break;
          }
          if(escolhido)break;
        }
        if(escolhido){rua=escolhido.rua;s=escolhido.s;lado=escolhido.lado;}
      }
      const id=(cat==="banco" || ["construtor","paguemenos","variedade","crocase","prefeitura","giro"].includes(marca))?marca+"_"+cidade.id:marca;
      const ang=Math.atan2(rua.tz,rua.tx)+(lado>0?Math.PI:0);
      const rx=rua.nx*lado, rz=rua.nz*lado;
      const ponto=(d,u=0)=>({x:rua.x0+rua.tx*s+rx*d+Math.cos(ang)*u,
        z:rua.z0+rua.tz*s+rz*d+Math.sin(ang)*u,ang});
      const ws=marca==="ws"||marca==="giro",alt=ws?6.2:cat==="banco"?8.2:6.8;
      const predio={...ponto(18),tipo:"empresa",comp:12,larg:9,alt};
      const em={...predio,id,marca,nome,cat,rua,cidade,s,lado,rx,rz,fundo,predio,vitrine:true,
        box:{...ponto(8),comp:12,larg:6.1}};
      if(ws){
        for(const u of [-5.8,5.8])caixa({...ponto(18,u),tipo:"empresa",comp:.4,larg:9});
        caixa({...ponto(22.25),tipo:"empresa",comp:12,larg:.5});
        caixa({...ponto(13.8),tipo:"empresa",comp:.56,larg:.6});
        caixa({...ponto(18,-5.25),tipo:"empresa",comp:.8,larg:6});
        em.baias=[-8,8].map(u=>({...ponto(10.5,u),comp:4.55,larg:8.4}));
      }else caixa(predio);
      M.empresas.push(em);
      M.comercios[id]=em;
    }
    filial(avenida.cidade,"montreal","Montreal","loja",151,-1,"#c41022");
    filial(avenida.cidade,"magalu","Magazine Luiza","loja",308,1,"#0173d8");
    filial(avenida.cidade,"ws","WS · Troca de óleo","oleo",431,1,"#b81e32");
    for(const cidade of M.cidades){
      const coords={an:[234,476],co:[194,431],pa:[188,430],ca:[107,431],ho:[151,431],ja:[106,430],sp:[180,850],in:[180,430],it:[180,430],at:[180,430]}[cidade.id]; if(!coords)continue; const [i,n]=coords;
      filial(cidade,"itau","Itaú","banco",i,-1,"#ed6408");
      filial(cidade,"nubank","Nubank","banco",n,1,"#7408b7");
    }
    for(const cidade of M.cidades){
      const coords={an:[332,-503],co:[34,-306],pa:[163,-358],ca:[150,-234],ho:[73,-307],ja:[163,-358],sp:[620,850],in:[163,-358],it:[163,-358],at:[163,-358]}[cidade.id]; if(!coords)continue; const [c,p]=coords;
      filial(cidade,"construtor","Casa do Construtor","loja",c,1,"#f4bb25");
      filial(cidade,"paguemenos","Supermercados Pague Menos","mercado",Math.abs(p),-1,"#ee710f");
    }
    filial(avenida.cidade,"buena","Buena Gente","mercado",108,1,"#e9cfaf");
    for(const cidade of M.cidades){
      const coords={an:[305,363],co:[234,307],pa:[106,232],ca:[220,280],ho:[234,307],ja:[188,232],sp:[300,650],in:[188,232],it:[188,232],at:[188,232]}[cidade.id]; if(!coords)continue; const [v,k]=coords;
      filial(cidade,"variedade","Shopping da Variedade","loja",v,-1,"#29345b");
      const distGiro={an:401,co:502,pa:485,ca:173,ho:431,ja:485,sp:950,in:485,it:485,at:485}[cidade.id]; if(distGiro!==undefined)filial(cidade,"giro","Giro Baixo Customs · "+cidade.nome,"custom",distGiro,-1,"#10242c");
      // Prefeitura própria é gerada para todas as cidades no cadastro urbano.
      filial(cidade,"crocase","Crocase · Cases e Acessórios","loja",k,1,"#13161b");
    }
    filial(M.porId.co,"marson_co","Marson · Casa & Construção","loja",151,-1,"#eddfba");
    filial(M.porId.an,"marson_an","Marson · Casa & Construção","loja",475,-1,"#782632");
    filial(M.porId.co,"cinemania","Cine Mania","loja",208,1,"#f58a32");
    filial(M.porId.ho,"veiling","Veiling Holambra","loja",194,-1,"#c6b599");
    // Lojas adicionais em corredores comerciais de São Paulo.
    for(const [marca,nome,cat,ss,lado,fundo] of [
      ["carrefour","Carrefour","mercado",245,1,"#164b91"],["assai","Assaí Atacadista","mercado",365,-1,"#d62828"],
      ["renner","Lojas Renner","loja",485,1,"#b51e2b"],["cea","C&A","loja",605,-1,"#171717"],
      ["decathlon","Decathlon","loja",725,1,"#1472b8"],["leroy","Leroy Merlin","loja",845,-1,"#16733a"],
      ["drogasil","Drogasil","farmacia",965,1,"#d32f2f"],["fastshop","Fast Shop","loja",1085,-1,"#202020"],["mcdonalds-sp","McDonald's","lanche",1205,1,"#d32f2f"],["drogaria-sp","Drogaria São Paulo","farmacia",1325,-1,"#b52a32"],["kalunga-sp","Kalunga","loja",1445,1,"#d52b2b"]
    ])filial(M.porId.sp,marca,nome,cat,ss,lado,fundo);



    const viasComerciaisSP=M.ruas.filter(r=>r.cidade===M.porId.sp&&r.acessoRodovia).sort((a,b)=>b.L-a.L);
    for(const [i,item] of [["oboticario-sp","O Boticário","loja","#6d3b26"],["cacau-show-sp","Cacau Show","loja","#572b20"],["casas-bahia-sp","Casas Bahia","loja","#2854a1"],["petz-sp","Petz","loja","#e24c32"],["subway-sp","Subway","lanche","#25834c"],["pao-acucar-sp","Pão de Açúcar","mercado","#8e2e36"]].entries()){
      const via=viasComerciaisSP[i%Math.max(1,viasComerciaisSP.length)];
      if(via)filial(M.porId.sp,item[0],item[1],item[2],Math.max(90,Math.min(via.L-60,130+i*35)),i%2?1:-1,item[3],via);
    }
    // Bairros e pontos comerciais pedidos para Artur Nogueira e Cosmópolis.
    const ruaLocalAN=id=>M.porId[id], ruaLocalCO=id=>M.porId[id];
    const an=M.porId.an, co=M.porId.co;
    const avenidaSaoPedro=M.ruas.filter(r=>r.cidade===M.porId.spp&&r.acessoRodovia).sort((a,b)=>b.L-a.L)[0];
    if(avenidaSaoPedro){avenidaSaoPedro.nome="Avenida dos Imigrantes";for(const pl of M.plaquinhas)if(pl.nome==="Av. de Acesso São Pedro")pl.nome="Avenida dos Imigrantes";}
    for(const [nome,id,s,lado] of [["Residencial Bom Jardim","r3",300,-1],["Jardim Bela Vista","r11",250,1],["Parque dos Trabalhadores","r4",350,1],["Jardim Egydio Tagliari","r7",95,-1]]){
      const r=ruaLocalAN(id),q=M.pontoEm(r,s),off=r.hw+CALCADA+2;
      M.plaquinhas.push({nome,x:q.x+q.nx*off*lado,z:q.z+q.nz*off*lado,ang:Math.atan2(r.tz,r.tx)});
    }
    filial(an,"padaria-primor","Padaria Primor","padaria",170,-1,"#a52a22",ruaLocalAN("r3"));
    filial(an,"padaria-paraiso","Padaria Paraíso","padaria",235,1,"#d8a33c",ruaLocalAN("r4"));
    filial(an,"padaria-alquimia","Padaria Alquimia","padaria",330,-1,"#7d3c98",ruaLocalAN("r3"));
    filial(an,"autopecas-bela-vista","Autopeças Bela Vista","pecas",350,1,"#28628a",ruaLocalAN("r4"));
    filial(an,"mecanica-bela-vista","Mecânica do Bela Vista","oleo",125,-1,"#343a40",ruaLocalAN("r1"));
    filial(an,"drogal-artur","Farmácia Drogal","farmacia",95,-1,"#d32f2f",ruaLocalAN("r0"));
    filial(an,"infocenter-artur","Infocenter · Manutenção de Celular","loja",160,1,"#176b87",ruaLocalAN("r13"));
    filial(an,"espetinho-alemao","Espetinho do Alemão","lanche",105,-1,"#8b4513",ruaLocalAN("r8"));
    filial(an,"padaria-esquina","Padaria Esquina","padaria",65,1,"#d49b3e",ruaLocalAN("r0"));
    filial(an,"creche-municipal","Creche Municipal","escola",80,-1,"#3f7c58",ruaLocalAN("r14"));
    {const r=ruaLocalAN("r14"),q=M.pontoEm(r,110),off=r.hw+CALCADA+2;M.plaquinhas.push({nome:"Bairro Coração Criança",x:q.x+q.nx*off,z:q.z+q.nz*off,ang:Math.atan2(r.tz,r.tx)});}
    filial(an,"mini-mercado-an","Mini Mercado","mercado",105,1,"#257342",ruaLocalAN("r5"));
    filial(an,"escola-leonor","Escola Leonor","escola",190,1,"#d0a52e",ruaLocalAN("r2"));
    const saudade=ruaLocalCO("r15"), avenidaCO=ruaLocalCO("r30");
    ruaLocalAN("r0").nome="Avenida Bela Vista";
    for(const pl of M.plaquinhas)if(pl.nome==="Av. de Acesso Artur Nogueira")pl.nome="Avenida Bela Vista";
    if(saudade)saudade.nome="Avenida da Saudade";
    if(avenidaCO)avenidaCO.nome="Avenida Centenário Dr. Paulo de Almeida Nogueira";
    filial(co,"papittos-cosmopolis","Papitos","lanche",105,-1,"#b52b2b",saudade);
    filial(co,"plaza-cosmopolis","Shopping Cosmópolis Plaza","shopping",48,1,"#3e5688",saudade);
    filial(co,"berton-cosmopolis","Supermercado Berton","mercado",350,-1,"#1b713d",saudade);
    filial(co,"chuto-supermercados","Chuto Supermercados","mercado",175,1,"#c13a2d",avenidaCO);
    filial(co,"unicesumar-cosmopolis","UniCesumar · Polo EAD Cosmópolis","universidade",225,1,"#155b9b",ruaLocalCO("r33"));
    filial(co,"fratelli-cosmopolis","Padaria e Pizzaria Fratelli","lanche",205,-1,"#a42e34",ruaLocalCO("r32"));
    filial(co,"casa-decors-cosmopolis","Casa Decors · Piso e Acabamento","loja",330,-1,"#9b784e",ruaLocalCO("r33"));
    filial(co,"quintal77-cosmopolis","Quintal 77 · Food Bikes","lanche",160,1,"#5a6c36",ruaLocalCO("r34"));
    filial(co,"madruga-lanches","Madruga Lanches","lanche",155,-1,"#333333",ruaLocalCO("r31"));
    filial(co,"shopping-carnes","Shopping das Carnes","mercado",345,1,"#8d2828",ruaLocalCO("r32"));
    filial(co,"espaco-promessa","Espaço Promessa","loja",230,-1,"#6d4c8b",ruaLocalCO("r34"));
    filial(co,"fora-hora-vilas","Fora da Hora · Vilas Bar","lanche",465,1,"#263c55",avenidaCO);
    filial(co,"cosmopolitano-fc","Cosmopolitano Futebol Clube","academia",230,-1,"#174a78",ruaLocalCO("r18"));
    filial(co,"padaria-rainha","Padaria da Rainha","padaria",265,1,"#d9a33d",ruaLocalCO("r19"));
    filial(co,"churrascaria-gaucha","Churrascaria Gaúcha","lanche",235,-1,"#7d2525",ruaLocalCO("r20"));
    for(const [nome,id,s,lado] of [["Jardim Campos Salles","r18",120,1],["Jardim Eldorado","r19",185,-1],["Parque Jardim das Paineiras","r26",180,1],["Parque Donster","r27",175,-1]]){
      const r=ruaLocalCO(id),q=M.pontoEm(r,s),off=r.hw+CALCADA+2;
      M.plaquinhas.push({nome,x:q.x+q.nx*off*lado,z:q.z+q.nz*off*lado,ang:Math.atan2(r.tz,r.tx)});
    }
    {
      const r=ruaLocalCO("r33"),q=M.pontoEm(r,60);
      M.pracas.push({x:q.x+q.nx*85,z:q.z+q.nz*85,cidade:co,ang:Math.atan2(r.tz,r.tx),nome:"Praça do Rodrigo"});
    }
    for(const [id,nome,ruaId,s,lado,comp,larg,off] of [["parque-paineiras","Parque Jardim das Paineiras","r22",25,1,50,35,85],["parque-donster","Parque Donster","r22",115,1,50,35,85]]){
      const r=ruaLocalCO(ruaId),q=M.pontoEm(r,s),x=q.x+q.nx*off*lado,z=q.z+q.nz*off*lado;
      M.empresas.push({id,nome,cat:"parque",cidade:co,x,z,ang:Math.atan2(r.tz,r.tx),rx:r.nx*lado,rz:r.nz*lado,comp,larg,cor:0x4d8c4c,fundo:"#286b3d",letra:"#ffffff",predio:{x,z,ang:Math.atan2(r.tz,r.tx),comp,larg,alt:1}});
    }
    if(M.comercios["berton-cosmopolis"])M.comercios["berton-cosmopolis"].interior=true;
    // Grandes destinos comerciais e turísticos, com acesso e estacionamento próprios.
    function complexo(cidadeId,id,nome,cat,lat,lon,comp,larg,alt,cor,fundo,capacidade){
      const cidade=M.porId[cidadeId],alvo=xy(lat,lon),ruas=M.ruas.filter(r=>r.cidade===cidade).map(r=>{
        const dx=alvo.x-r.x0,dz=alvo.z-r.z0;
        return {r,s:Math.max(35,Math.min(r.L-35,dx*r.tx+dz*r.tz)),d:Math.hypot(dx*r.nx+dz*r.nz,Math.max(0,-dx*r.tx-dz*r.tz,r.s||0))};
      }).sort((a,b)=>a.d-b.d);
      const def={comp,larg,alt,cor,letra:"#ffffff",fundo};
      let alvoLote=null;
      for(const item of ruas){
        for(const delta of [0,45,-45,90,-90,140,-140,200,-200,270,-270]){
          const ss=Math.max(35,Math.min(item.r.L-35,item.s+delta));
          for(const lado of [-1,1]){
            const q=lote(item.r,ss,lado,def,12);
            if(q){alvoLote={rua:item.r,s:ss,lado,q};break;}
          }
          if(alvoLote)break;
        }
        if(alvoLote)break;
      }
      if(!alvoLote){
        const ruasOrdenadas=ruas.map(v=>v.r).sort((a,b)=>b.L-a.L);
        for(const ruaTeste of ruasOrdenadas){
          for(let ss=70;ss<ruaTeste.L-70&&!alvoLote;ss+=24)for(const ladoTeste of [-1,1]){
            const angTeste=Math.atan2(ruaTeste.tz,ruaTeste.tx),off=ruaTeste.hw+CALCADA+larg/2+12;
            const x=ruaTeste.x0+ruaTeste.tx*ss+ruaTeste.nx*off*ladoTeste,z=ruaTeste.z0+ruaTeste.tz*ss+ruaTeste.nz*off*ladoTeste;
            const terreno=Fisica.cantos(x,z,angTeste,comp,larg);
            const cruzaVia=M.ruas.some(r=>r.cidade===cidade&&r!==ruaTeste&&Fisica.sat(terreno,Fisica.cantos(r.x0+r.tx*r.L/2,r.z0+r.tz*r.L/2,Math.atan2(r.tz,r.tx),r.L+2*r.hw,2*(r.hw+CALCADA))));
            const pertoEmpresa=M.empresas.some(e=>e.cidade===cidade&&Math.hypot(e.x-x,e.z-z)<Math.hypot(comp,larg)/2+Math.hypot(e.comp||14,e.larg||10)/2+8);
            const pertoCasa=M.casas.some(b=>b.cidade===cidade.id&&Math.hypot(b.x-x,b.z-z)<Math.hypot(comp,larg)/2+9);
            if(!cruzaVia&&!pertoEmpresa&&!pertoCasa){alvoLote={rua:ruaTeste,s:ss,lado:ladoTeste,q:{x,z,ang:angTeste,rx:ruaTeste.nx*ladoTeste,rz:ruaTeste.nz*ladoTeste}};break;}
          }
          if(alvoLote)break;
        }
      }
      if(!alvoLote)return null;
      const {rua,s,lado,q}=alvoLote;
      const em={id,nome,cat,cidade,rua,s,lado,x:q.x,z:q.z,ang:q.ang,rx:q.rx,rz:q.rz,comp,larg,alt,cor,letra:"#ffffff",fundo,interior:true,capacidade};
      em.predio=caixa({tipo:"empresa",x:q.x,z:q.z,ang:q.ang,comp,larg,alt});
      em.box={x:q.x-q.rx*(larg/2+1.2),z:q.z-q.rz*(larg/2+1.2),ang:q.ang,comp:Math.min(comp*.65,34),larg:5.8};
      M.empresas.push(em);M.comercios[id]=em;
      if(cat==="shopping"){
        const fx=Math.cos(q.ang),fz=Math.sin(q.ang),px=q.x+q.rx*(larg/2+54),pz=q.z+q.rz*(larg/2+54),pc={x:px,z:pz,ang:q.ang,comp:170,larg:90,cidade,id,nome};
        const corners=Fisica.cantos(px,pz,q.ang,pc.comp,pc.larg);
        const cruza=M.ruas.some(r=>r.cidade===cidade&&corners.some(v=>Math.abs((v.x-r.x0)*r.nx+(v.z-r.z0)*r.nz)<r.hw+3&&Math.abs((v.x-r.x0)*r.tx+(v.z-r.z0)*r.tz)<r.L/2+3));
        if(!cruza){
          M.estacionamentosGrandes.push(pc);
          const rx=-fz,rz=fx,rows=8,cols=28,dx=5.8,dz=5.8;
          for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
            const u=(col-(cols-1)/2)*dx,v=(row-(rows-1)/2)*dz;
            M.vagasEstacionamento.push({x:px+fx*u+rx*v,z:pz+fz*u+rz*v,ang:Math.atan2(rz,rx),comp:5.2,larg:2.7,n:row*cols+col+1,shopping:id});
            if((row*cols+col)%7===0){
              const x=px+fx*u+rx*v,z=pz+fz*u+rz*v;
              M.estacionados.push({x,z,ang:Math.atan2(rz,rx),modelo:["sedan","hatch","suv"][((row+col)%3)],cor:["#e8e8e8","#252b35","#b51e2b","#526d87"][((row*3+col)%4)]});
              caixa({tipo:"carro",x,z,ang:Math.atan2(rz,rx),comp:4.4,larg:1.85,alt:1.4,invisivel:true});
            }
          }
        }
      }
      if(cat==="shopping"&&!M.estacionamentosGrandes.some(p=>p.id===id)){
        const px=q.x+q.rx*(larg/2+58),pz=q.z+q.rz*(larg/2+58),pc={x:px,z:pz,ang:q.ang,comp:160,larg:82,cidade,id,nome};
        M.estacionamentosGrandes.push(pc);
        const fx=Math.cos(q.ang),fz=Math.sin(q.ang),rx=-fz,rz=fx;
        for(let row=0;row<8;row++)for(let col=0;col<24;col++){const u=(col-11.5)*5.7,v=(row-3.5)*5.8;M.vagasEstacionamento.push({x:px+fx*u+rx*v,z:pz+fz*u+rz*v,ang:Math.atan2(rz,rx),comp:5.1,larg:2.6,shopping:id});}
      }
      return em;
    }
    function complexoRodovia(cidadeId,id,nome,cat,roadId,s,lado,comp,larg,alt,cor,fundo,capacidade){
      const e=M.porId[roadId],cidade=M.porId[cidadeId];if(!e||!cidade)return null;
      const p=M.pontoEm(e,Math.max(80,Math.min(e.L-80,s))),ang=Math.atan2(p.tz,p.tx),rx=p.nx*lado,rz=p.nz*lado;
      const off=e.hw+larg/2+22,x=p.x+p.nx*off*lado,z=p.z+p.nz*off*lado;
      const em={id,nome,cat,cidade,rua:e,s,lado,x,z,ang,rx,rz,comp,larg,alt,cor,letra:"#ffffff",fundo,interior:true,capacidade};
      em.predio=caixa({tipo:"empresa",x,z,ang,comp,larg,alt});
      em.box={x:x-rx*(larg/2+1.2),z:z-rz*(larg/2+1.2),ang,comp:Math.min(comp*.65,34),larg:5.8};
      M.empresas.push(em);M.comercios[id]=em;
      if(capacidade>0){
        const px=x+rx*(larg/2+55),pz=z+rz*(larg/2+55),pc={x:px,z:pz,ang,comp:160,larg:90,cidade,id,nome};
        M.estacionamentosGrandes.push(pc);
        const fx=Math.cos(ang),fz=Math.sin(ang),prx=-fz,prz=fx;
        for(let row=0;row<8;row++)for(let col=0;col<24;col++){
          const u=(col-11.5)*6,v=(row-3.5)*6.2,vx=px+fx*u+prx*v,vz=pz+fz*u+prz*v;
          M.vagasEstacionamento.push({x:vx,z:vz,ang:Math.atan2(prz,prx),comp:5.2,larg:2.7,shopping:id});
          if((row*24+col)%12===0){M.estacionados.push({x:vx,z:vz,ang:Math.atan2(prz,prx),modelo:"sedan",cor:["#eeeeee","#343a40","#a52b32"][row%3]});caixa({tipo:"carro",x:vx,z:vz,ang:Math.atan2(prz,prx),comp:4.4,larg:1.85,alt:1.4,invisivel:true});}
        }
      }
      return em;
    }
    function projecaoNaRodovia(roadId,lat,lon){
      const e=M.porId[roadId],alvo=xy(lat,lon);let melhor={d:Infinity,s:0,lado:1};
      for(const p of e.pts){const d=Math.hypot(p.x-alvo.x,p.z-alvo.z);if(d<melhor.d)melhor={d,s:p.s,lado:((alvo.x-p.x)*p.nx+(alvo.z-p.z)*p.nz)>=0?1:-1};}
      return melhor;
    }
    const posThermasSP=projecaoNaRodovia("pispp",-22.64125,-47.85844);
    const posThermasOlimpia=projecaoNaRodovia("cnol",-20.720173,-48.918365);
    const posRodeio=projecaoNaRodovia("olba",-20.5081,-48.59512);
    complexoRodovia("spp","thermas-sao-pedro","Thermas de São Pedro · Parque Aquático","parque-aquatico","pispp",posThermasSP.s,posThermasSP.lado,82,58,13,0xe2e8e8,"#137eae",1700);
    complexoRodovia("ol","thermas-laranjais","Thermas dos Laranjais · Olímpia","parque-aquatico","cnol",posThermasOlimpia.s,posThermasOlimpia.lado,88,64,14,0xe2e8e8,"#1479ad",2500);
    complexoRodovia("ba","parque-do-peao-barretos","Parque do Peão · Rodeio de Barretos","rodeio","olba",posRodeio.s,posRodeio.lado,96,72,15,0xc7b69a,"#8a4b28",12000);
    const posDomPedro=projecaoNaRodovia("ad",-22.84817,-47.06313);
    const posPinheirinho=projecaoNaRodovia("craq",-21.762876,-48.128129);
    complexoRodovia("ca","shopping-parque-dom-pedro","Shopping Parque Dom Pedro","shopping","ad",posDomPedro.s,posDomPedro.lado,110,76,18,0xd8c6a6,"#b56a35",8000);
    complexo("ca","shopping-iguatemi-campinas","Iguatemi Campinas","shopping",-22.89248,-47.02717,72,50,16,0xd6d8dc,"#536a8d",4509);
    complexoRodovia("aq","parque-pinheirinho","Parque Pinheirinho · Araraquara","parque","craq",posPinheirinho.s,posPinheirinho.lado,118,92,2,0x4d8c4c,"#286b3d",350);
    const mercadaoPos=complexo("sp","mercadao-sp","Mercadão Municipal de São Paulo","mercado",-23.5417,-46.6290,58,42,15,0xb58b5a,"#76502f",0);if(mercadaoPos){mercadaoPos.marca=null;mercadaoPos.vitrine=true;M.comercios["mercadao-sp"]=mercadaoPos;}
    // Mercadão e Rua 25 de Março no centro histórico da capital.
    const rua25=M.ruas.filter(r=>r.cidade.id==="sp").sort((a,b)=>Math.abs(a.x0+a.tx*a.L/2-xy(-23.5432,-46.6333).x)+Math.abs(a.z0+a.tz*a.L/2-xy(-23.5432,-46.6333).z)-(Math.abs(b.x0+b.tx*b.L/2-xy(-23.5432,-46.6333).x)+Math.abs(b.z0+b.tz*b.L/2-xy(-23.5432,-46.6333).z)))[0];
    if(rua25){rua25.nome="Rua 25 de Março";for(let i=0;i<24;i++){const ss=Math.min(rua25.L-20,35+i*13),p=M.pontoEm(rua25,ss);for(const lado of [-1,1])M.camelôs.push({x:p.x+p.nx*(rua25.hw+7)*lado,z:p.z+p.nz*(rua25.hw+7)*lado,ang:Math.atan2(rua25.tz,rua25.tx),lado,nome:"Banca "+(i+1)});}}
    // Faixa de areia e mar no extremo urbano de Guarujá.
    {const g=M.porId.gu;M.praias.push({cidade:g,x:g.x+210,z:g.z+250,ang:-.62,areiaComp:680,areiaLarg:150,marComp:850,marLarg:310,nome:"Praia do Guarujá"});}
    for(const id of ["padaria-primor","padaria-paraiso","padaria-alquimia","autopecas-bela-vista","mecanica-bela-vista","drogal-artur","infocenter-artur","espetinho-alemao","padaria-esquina","mini-mercado-an","papittos-cosmopolis","plaza-cosmopolis","berton-cosmopolis","chuto-supermercados","unicesumar-cosmopolis","fratelli-cosmopolis","casa-decors-cosmopolis","quintal77-cosmopolis","madruga-lanches","shopping-carnes","espaco-promessa","fora-hora-vilas","cosmopolitano-fc","padaria-rainha","churrascaria-gaucha","mcdonalds-sp","drogaria-sp","kalunga-sp","mercadao-loja-sp","oboticario-sp","cacau-show-sp","casas-bahia-sp","petz-sp","subway-sp","pao-acucar-sp"]){const e=M.comercios[id];if(e)e.marca=null;}
    for(const id of ["escola-leonor","creche-municipal"]){const e=M.comercios[id];if(e){e.marca=null;e.vitrine=false;}}
    // A frente das casas é o eixo +Z local. Mesmos lotes vazios de Interiores.
    M.muros=[];
    const vazios=new Set(M.cidades.map(c=>M.casas.filter(b=>b.cidade===c.id)
      .sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[1]));
    const basesMorro=["r43","r15","r65"].map(id=>M.ruas.find(r=>r.id===id)?.balao).filter(Boolean);
    for(const b of M.casas){
      if(M.empresas.some(e=>e.cidade?.id===b.cidade && Math.hypot(e.x-b.x,e.z-b.z)<Math.hypot(e.comp||18,e.larg||12)/2+18) || basesMorro.some(p=>Math.hypot(p.x-b.x,p.z-b.z)<220))vazios.add(b);
    }
    for(const [i,b] of M.casas.entries()){
      if(vazios.has(b)||(b.cidade==="sp"&&M.folgaEstrada(b.x,b.z)<10)||i%3!==0)continue;
      const lado=(i*17%7<3?-1:1),h=[1.75,2.05,2.25,1.9,2.35][i*7%5];
      const lote={b,i,lado,h,partes:[]};
      const p=(u,v,comp,larg)=>{
        const o={tipo:"muro",x:b.x+u*Math.cos(b.ang)-v*Math.sin(b.ang),
          z:b.z+u*Math.sin(b.ang)+v*Math.cos(b.ang),ang:b.ang,comp,larg,alt:h};
        lote.partes.push(caixa(o));
      };
      // Entrada central de 1,6 m e vão de 3,8 m, dentro do recuo de 4 m.
      p(-lado*2.89,7.94,4.18,.16);
      p(lado*.94,7.94,.28,.16);
      p(lado*4.93,7.94,.1,.16);
      for(const k of [-1,1])p(k*4.9,1.68,.16,12.36);
      M.muros.push(lote);
    }

    // Coordenadas u (subida), v (transversal). Patamares planos a cada 36 m.
    M.morros=[]; M.viasMorro=[];
    for(const [id,nome,subida] of [["r43","Morro do Ipê",4.7],["r15","Vila do Sol",4.9],["r65","Alto das Andorinhas",5.1]]){
      const rua=M.ruas.find(r=>r.id===id);
      const {tx,tz,nx,nz,cidade,balao}=rua,ang=Math.atan2(tz,tx);
      const ponto=(u,v)=>({x:balao.x+u*tx+v*nx,z:balao.z+u*tz+v*nz});
      const local=(x,z)=>[(x-balao.x)*tx+(z-balao.z)*tz,(x-balao.x)*nx+(z-balao.z)*nz];
      const nivel=u=>{
        const s=Math.max(0,Math.min(144,u-32));
        return subida*(Math.floor(s/36)+Math.min(1,s%36/24))*Math.max(0,Math.min(1,(232-u)/48));
      };
      const altura=(u,v)=>nivel(u)*Math.max(0,Math.min(1,(66-Math.abs(v))/20));
      const m={nome,rua,cidade,ang,ponto,local,nivel,altura,subida,casas:[],vias:[],id:"morro_"+cidade.id,s:rua.L,box:ponto(0,0)};
      M.morros.push(m);
      function trecho(u,v,a,b,hw,terra=false){
        const inicio=ponto(u,v),fim=ponto(a,b),L=Math.hypot(a-u,b-v);
        const r={nome,cidade,vel:30,x0:inicio.x,z0:inicio.z,balao:fim,L,tx:(fim.x-inicio.x)/L,tz:(fim.z-inicio.z)/L,hw,terra,u,v,a,b};
        m.vias.push(r);M.viasMorro.push(r);
      }
      for(const k of [-1,1]){
        M.circulos.push({...ponto(18,4.7*k),r:.1,tipo:"poste"});
        for(let u=32;u<=176;u+=36)M.circulos.push({...ponto(u,k*5.35),r:.12,tipo:"poste"});
      }
      trecho(0,0,180,0,4.4);
      for(const k of [-1,1])trecho(26,k*32,170,k*32,2.9,k<0);
      for(let i=0;i<=4;i++)trecho(26+36*i,-36,26+36*i,36,3.5,i===2);
      for(let j=0;j<4;j++)for(const k of [-1,1])for(const faixa of [10.5,23,41])for(let n=0;n<3;n++){
        const u=36+j*36+n*8,v=faixa*k,frente=faixa===23?k:-k;
        const seed=(m.casas.length*137+({r43:360,r15:420,r65:480})[id])|0;
        const comp=6.25+seed%11*.1,larg=7.4+seed%9*.12;
        const loja=faixa===10.5 && n===1 && (j===0&&k===1 || j===2&&k===-1);
        const b=caixa({...ponto(u,v),ang,comp,larg,alt:loja?3.5:3+seed%5*.12+(seed%3===0?2.9:0),tipo:"predio",
          u,v,frente,seed,loja:loja?(j?"BAR DA LAJE":"MERCADINHO"):null});
        m.casas.push(b);
      }
    }
    M.morroEm=(x,z)=>M.morros.find(m=>Math.abs(x-m.box.x)<250&&Math.abs(z-m.box.z)<250);
    const cidadesComRelevoNovo=new Set(["sb","sg","le","pr","pf","ir","cb","al","spp","aq","ba","ja2","bu","lp","so","mc","sa","gu","bp","sj","cj2","ub","cg","ss","pa2","mo","cr","rp","bt","fr","ol","and","sf","ps","cn"]);
    // Colinas largas nas avenidas antigas; as novas cidades recebem ondulações suaves contínuas.
    M.colinas=M.ruas.filter(r=>r.avenida&&r.cidade.id!=="sp"&&!["in","it","at","mg","ip","mm"].includes(r.cidade.id)&&!cidadesComRelevoNovo.has(r.cidade.id)).map(r=>{
      const pico=({an:19,co:21,pa:30,ca:34,ho:17,ja:27,sp:8}[r.cidade.id]||(CIDADES_COMPACTAS.has(r.cidade.id)?13:8))*(r.nome.endsWith(" II") ? .82:1);
      const largura=({an:385,co:380,pa:475,ca:550,ho:375,ja:460,sp:1100}[r.cidade.id]||(CIDADES_COMPACTAS.has(r.cidade.id)?950:500));
      const x=r.x0+r.tx*r.L/2,z=r.z0+r.tz*r.L/2;
      return {r,pico,largura,x,z,dx:Math.abs(r.tx)*r.L/2+Math.abs(r.nx)*largura,
        dz:Math.abs(r.tz)*r.L/2+Math.abs(r.nz)*largura};
    });
    M.alturaUrbana=(x,z)=>{
      let h=0;
      for(const c of M.colinas){
        const r=c.r,a=x-r.x0,b=z-r.z0,t=(a*r.tx+b*r.tz)/r.L;
        if(t<=0||t>=1)continue;
        const v=(a*r.nx+b*r.nz)/c.largura;
        if(Math.abs(v)>=1)continue;
        const f=4*t*(1-t);
        h=Math.max(h,c.pico*f*f*(1-v*v)**2);
      }
      return h;
    };
    M.alturaMorro=(x,z)=>{
      const m=M.morroEm(x,z);
      if(!m)return 0;
      const [u,v]=m.local(x,z);
      if(Math.abs(Math.abs(v)-16.7)<1.2&&u>=32&&u<176&&(u-32)%36<24)
        return m.nivel(32+(Math.floor((u-32)*2)+1)/2);
      return m.altura(u,v);
    };
    M.alturaPonte=(x,z)=>{
      let h=0;
      for(const p of M.pontes){
        const e=M.porId[p.estrada];if(!e)continue;
        const q=M.pontoEm(e,p.s),dx=x-q.x,dz=z-q.z,along=Math.abs(dx*q.tx+dz*q.tz),normal=Math.abs(dx*q.nx+dz*q.nz),meio=p.comprimento*.5,rampa=Math.max(40,p.altura*12);
        if(along>meio+rampa||normal>e.hwPista+1)continue;
        let f=1;if(along>meio){const t=Math.max(0,Math.min(1,(meio+rampa-along)/rampa));f=t*t*(3-2*t);}
        h=Math.max(h,p.altura*f);
      }
      return h;
    };
    M.altura=(x,z)=>M.alturaUrbana(x,z)+M.alturaMorro(x,z)+M.alturaPonte(x,z);
    M.alturaRuasNovas=(x,z)=>{
      let altura=0;
      for(const c of M.cidades){
        if(!cidadesComRelevoNovo.has(c.id))continue;
        const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz);
        const f=Math.max(0,Math.min(1,(c.urbano+600-d)/200)),suave=f*f*(3-2*f);
        if(suave<=0)continue;
        const ondulado=7+2.6*Math.sin(dx*.018)+2.6*Math.sin(dz*.018)+1.4*Math.sin((dx-dz)*.014);
        altura=Math.max(altura,ondulado*suave);
      }
      return altura;
    };

    // Comunidade em encosta na entrada de Brotas: casas pequenas, vielas e escadarias.
    {
      const c=M.porId.br,cores=[0xb98b68,0xc5b49a,0x8f9c9e,0xc6b78e,0x9b7563,0xd0c3a4];
      for(let linha=0;linha<6;linha++)for(let coluna=0;coluna<7;coluna++){
        const x=c.x+450+coluna*13+(linha%2)*4+Math.sin(coluna*1.7+linha)*2.2;
        const z=c.z+380+linha*12+Math.cos(coluna+linha*.8)*2.4;
        const ang=(linha%2?-.12:.1)+(coluna%3-1)*.035;
        const comp=8.2+(coluna%3)*1.1,larg=6.2+(linha%2)*.8,alt=3.5+(coluna%4)*.38;
        const casa={id:"favela-brotas-"+linha+"-"+coluna,x,z,ang,comp,larg,alt,cor:cores[(linha*3+coluna)%cores.length],telha:coluna%4===0?0x8e9696:0x737b7e};
        M.favelas.push(casa);
        M.caixas.push({tipo:"casa-favela",x,z,ang,comp,larg,alt});
      }
    }
    // Encosta suave da comunidade de Brotas, com casas distribuídas em diferentes cotas.
    {
      const c=M.porId.br,base=M.altura;
      M.alturaFavela=(x,z)=>{
        const dx=(x-(c.x+500))/220,dz=(z-(c.z+410))/190,r=Math.hypot(dx,dz);
        if(r>=1)return 0;
        const t=1-r;
        return 19*t*t*(3-2*t);
      };
      M.altura=(x,z)=>base(x,z)+M.alturaFavela(x,z)+M.alturaRuasNovas(x,z);
    }    // Quebra-molas fora das esquinas. Não entram no colisor de obstáculos.
    M.lombadas=[];
    const setores=new Map(),chave=(x,z)=>Math.floor(x/32)*10000+Math.floor(z/32);
    const acessos=M.muros.map(({b,lado})=>({
      x:b.x+2.98*lado*Math.cos(b.ang)-7.94*Math.sin(b.ang),
      z:b.z+2.98*lado*Math.sin(b.ang)+7.94*Math.cos(b.ang),folga:3.7
    })).concat(Object.values(M.comercios).map(o=>({...o.box,folga:10})));
    for(const r of M.ruas.concat(M.viasMorro)){
      const {tx,tz,x0,z0,L,hw}=r;
      const restricoes=[];
      for(const p of acessos){
        const x=p.x-x0,z=p.z-z0;
        if(Math.abs(z*tx-x*tz)<hw+6)restricoes.push([x*tx+z*tz,p.folga]);
      }
      if(r.cortes){
        for(const k of r.cortes)restricoes.push([k.s,k.hw+10]);
      }else if(r.u===r.a)restricoes.push([36,10]);
      else for(let i=26;i<=170;i+=36)restricoes.push([i-r.u,9]);
      const n=Math.max(1,Math.round(L/135));
      let anterior=-100;
      for(let i=0;i<n;i++){
        const alvo=L*(i+.5)/n;
        let melhor=Infinity,s;
        for(let d=12;d<=L-12;d+=1.5){
          if(d-anterior<65||Math.abs(d-alvo)>=melhor||restricoes.some(([a,b])=>Math.abs(d-a)<b))continue;
          s=d;melhor=Math.abs(d-alvo);
        }
        if(s===undefined)continue;
        anterior=s;
        const x=x0+s*tx,z=z0+s*tz;
        const proximaRodovia=M.localizar(x,z,1); if(proximaRodovia && proximaRodovia.dist<=proximaRodovia.e.hw+2)continue;
        const ruaProxima=M.localizarRua(x,z); if(ruaProxima && ruaProxima.e!==r && ruaProxima.dist<ruaProxima.e.hw+4)continue;
        if(M.ruasProximas(x,z,2).some(v=>v!==r && Math.abs((x-v.x0)*v.nx+(z-v.z0)*v.nz)<v.hw+4 && Math.abs((x-v.x0)*v.tx+(z-v.z0)*v.tz-v.L/2)<v.L/2+3))continue;
        const l={x,z,tx,tz,s,via:r,meia:hw-.15};
        M.lombadas.push(l);
        for(const a of [-12,12])for(const b of [-12,12]){
          const k=chave(x+a,z+b);
          if(!setores.has(k))setores.set(k,new Set());
          setores.get(k).add(l);
        }
      }
    }
    const lojaOleo=M.dismarlub;
    const distanciaOleo=l=>Math.hypot(l.x-lojaOleo.x,l.z-lojaOleo.z);
    const altaOleo=M.lombadas.filter(l=>l.via===lojaOleo.rua).sort((a,b)=>distanciaOleo(a)-distanciaOleo(b))[0];
    altaOleo.escala=.21/.115;
    M.lombadaAlta=altaOleo;
    // Diferença entre a crista e a linha que liga os dois eixos.
    M.raspaLombada=(c,baixo)=>{
      if(!baixo||Fisica.ehMoto(c.modeloId)||Math.abs(c.x-altaOleo.x)>altaOleo.meia+2||Math.abs(c.z-altaOleo.z)>altaOleo.meia+2)return false;
      const h=M.relevoLombada(c.x,c.z);
      if(h<=.12)return false;
      const e=Fisica.ficha(c).entreEixos/2,x=e*Math.cos(c.ang),z=e*Math.sin(c.ang);
      return h-(M.relevoLombada(c.x+x,c.z+z)+M.relevoLombada(c.x-x,c.z-z))/2>.12;
    };
    M.perfilLombada=d=>Math.abs(d)<1.85 ? .115*(1+Math.cos(PI*d/1.85))/2 : 0;
    M.relevoLombada=(x,z)=>{
      const lista=setores.get(chave(x,z));
      if(lista)for(const l of lista){
        const a=x-l.x,b=z-l.z,d=Math.abs(a*l.tx+b*l.tz);
        if(d<1.85&&Math.abs(b*l.tx-a*l.tz)<=l.meia)return M.perfilLombada(d)*(l.escala||1);
      }
      return 0;
    };
    // Distribuição estável entre clientes, sem consumir a sequência do mapa.
    M.buracos=[];M.remendos=[];
    const falhas=new Map();
    for(const [i,r] of M.ruas.entries()){
      const desgaste=r.cidade.id==="an";
      if(!desgaste)continue; // Buracos e remendos concentrados somente em Artur Nogueira.
      for(let s=26+i%17;s<r.L-16;s+=((desgaste?24:r.acessoRodovia?46:149)+(i+s)%27)){
        if(r.cortes.some(k=>Math.abs(s-k.s)<k.hw+7)||M.lombadas.some(l=>l.via===r&&Math.abs(s-l.s)<8))continue;
        const n=(s*37+i*23)|0,lado=n%2?1:-1;
        const lat=lado*(r.hw*.5+(n%3-1)*.72),x=r.x0+s*r.tx+lat*r.nx,z=r.z0+s*r.tz+lat*r.nz;
        const p={x,z,ang:Math.atan2(r.tz,r.tx),r:.36+n%8*.065,profundidade:.028+n%7*.011,cidade:r.cidade.id};
        if(n%4===1){M.remendos.push(p);continue;}
        M.buracos.push(p);
        for(const a of [-3,3])for(const b of [-3,3]){
          const k=chave(x+a,z+b);
          if(!falhas.has(k))falhas.set(k,new Set());
          falhas.get(k).add(p);
        }
      }
    }
    M.buracoEm=(x,z)=>{
      const lista=falhas.get(chave(x,z));
      if(lista)for(const p of lista)if((p.x-x)**2+(p.z-z)**2<p.r*p.r)return p;
    };
    const estacionamentos=Object.values(M.comercios).filter(l=>l.vitrine);
    // ---------- pontos para saber onde o carro está ----------
    M.ondeEsta = function (x, z) {
      const morro=M.morroEm(x,z);
      if(morro){
        const [u,v]=morro.local(x,z);
        if(u>morro.rua.hw+3.4 && u<=185 && Math.abs(v)<46){
          for(const r of morro.vias)if(u>=r.u-r.hw&&u<=r.a+r.hw&&v>=r.v-r.hw&&v<=r.b+r.hw)
            return {tipo:"rua",rua:r,cidade:r.cidade,asfalto:!r.terra};
          return {tipo:"terra",cidade:morro.cidade,asfalto:false};
        }
      }
      for(const lago of M.lagos||[]){const dx=x-lago.x,dz=z-lago.z,c=Math.cos(lago.ang),s=Math.sin(lago.ang),u=dx*c+dz*s,v=-dx*s+dz*c;if((u/(lago.comprimento/2))**2+(v/(lago.largura/2))**2<1)return {tipo:"agua",nome:lago.nome,cidade:M.porId[lago.cidade],asfalto:false};}
      for(const em of estacionamentos){
        if(em.baias?.some(b=>Fisica.pontoNaCaixa(x,z,b)))return {tipo:"loja",nome:em.nome,cidade:em.cidade,asfalto:true};
        if(Fisica.pontoNaCaixa(x,z,em.box))return {tipo:"loja",nome:em.nome,cidade:em.cidade,asfalto:true};
      }
      if(Fisica.pontoNaCaixa(x,z,loja.patio))return {tipo:"dismarlub",cidade:loja.cidade,asfalto:true};
      for(const id of ["shopping-parque-dom-pedro","shopping-iguatemi-campinas","mercadao-sp"]){const em=M.comercios[id];if(em?.box&&Fisica.pontoNaCaixa(x,z,em.box))return {tipo:"loja",nome:em.nome,cidade:em.cidade,asfalto:true};}
      for(const area of M.estacionamentosGrandes||[])if(Fisica.pontoNaCaixa(x,z,area,1))return {tipo:"loja",nome:area.nome,cidade:area.cidade,asfalto:true};
      const c = M.cidadeEm(x, z, R_ROT + 2);
      if (c) return { tipo: "rotatoria", cidade: c, asfalto: true };
      for (const p of M.postos) if (Fisica.pontoNaCaixa(x, z, p, 2)) return { tipo: "posto", posto: p, asfalto: true, cidade: p.cidade };
      for (const l of M.lotes) if (Fisica.pontoNaCaixa(x, z, l, 2)) return { tipo: "lote", lote: l, asfalto: true, cidade: l.cidade };
      for (const h of M.hoteis) if (Fisica.pontoNaCaixa(x, z, h, 2)) return { tipo: "hotel", hotel: h, asfalto: true, cidade: h.cidade };
      const l = M.localizar(x, z, 1);
      if (l && l.dist <= l.e.hw + 0.6) {
        const cid = M.cidades.find((cc) => Math.hypot(cc.x - x, cc.z - z) < cc.urbano);
        return { tipo: "estrada", loc: l, e: l.e, s: l.s, asfalto: true, acostamento: l.dist > l.e.hwPista, contramao: l.e.faixas === 1 ? null : null, cidade: cid };
      }
      const lr = M.localizarRua(x, z);
      if (lr && lr.dist <= lr.e.hw + 0.4) return { tipo: "rua", rua: lr.e, loc: lr, s: lr.s, asfalto: true, cidade: lr.e.cidade };
      if (lr && lr.dist <= lr.e.hw + CALCADA) return { tipo: "calcada", rua: lr.e, asfalto: true, cidade: lr.e.cidade };
      for(const praia of M.praias||[]){const dx=x-praia.x,dz=z-praia.z,c=Math.cos(praia.ang),sn=Math.sin(praia.ang),u=dx*c+dz*sn,v=-dx*sn+dz*c;if(Math.abs(u)<praia.areiaComp/2&&Math.abs(v)<praia.areiaLarg/2)return {tipo:"areia",nome:praia.nome,cidade:praia.cidade,asfalto:false};if(Math.abs(u)<praia.marComp/2&&v>praia.areiaLarg/2&&v<praia.areiaLarg/2+praia.marLarg)return {tipo:"agua",nome:"Mar do Guarujá",cidade:praia.cidade,asfalto:false};}
      for(const agua of M.aguas)if(Math.hypot(x-agua.x,z-agua.z)<agua.r)return {tipo:"agua",nome:"Córrego Nogueira",cidade:M.porId.an,asfalto:false};
      const cid = M.cidades.find((cc) => Math.hypot(cc.x - x, cc.z - z) < cc.urbano);
      return { tipo: "terra", asfalto: false, cidade: cid, loc: l };
    };

    // Guard-rails de pontes e defensas centrais são obstáculos físicos, não apenas decoração.
    for(const p of M.pontes){const nx=-Math.sin(p.ang),nz=Math.cos(p.ang);for(const lado of [-1,1])M.caixas.push({tipo:"guarda-ponte",x:p.x+nx*lado*(p.largura/2-.12),z:p.z+nz*lado*(p.largura/2-.12),ang:p.ang,comp:p.comprimento,larg:.28,alt:1.15});}
    for(const e of M.estradas)if(e.med>0)for(let s=2;s<e.L-1;s+=10){const p=M.pontoEm(e,s);M.caixas.push({tipo:"defensa-central",x:p.x,z:p.z,ang:Math.atan2(p.tz,p.tx),comp:10.25,larg:.48,alt:.9});}
    for(const lago of M.lagos){const n=20;for(let i=0;i<n;i++){const a=i*2*Math.PI/n,c=Math.cos(lago.ang),s=Math.sin(lago.ang),u=Math.cos(a)*lago.comprimento*.51,v=Math.sin(a)*lago.largura*.51;M.circulos.push({x:lago.x+u*c-v*s,z:lago.z+u*s+v*c,r:13,tipo:"margem-lago"});}}
    // A água do córrego é obstáculo físico fora dos tabuleiros; os vãos das pontes ficam livres.
    const rioLocal=M.rios.find(r=>r.id==="corrego-nogueira");
    if(rioLocal)for(let i=1;i<rioLocal.pts.length;i++){const a=rioLocal.pts[i-1],b=rioLocal.pts[i],L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(L/8);
      for(let k=0;k<=n;k++){const t=k/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
        const pertoPonte=M.pontes.some(p=>p.rio===rioLocal.id&&Math.hypot(x-p.x,z-p.z)<p.largura/2+5);
        const pertoRua=M.ruasProximas(x,z,2).some(v=>{const dx=x-v.x0,dz=z-v.z0;return Math.abs(dx*v.nx+dz*v.nz)<v.hw+6&&Math.abs(dx*v.tx+dz*v.tz-v.L/2)<v.L/2+3;});
        const pertoEstrada=M.localizar(x,z,2);
        if(pertoPonte||pertoRua||(pertoEstrada&&pertoEstrada.dist<=pertoEstrada.e.hw+rioLocal.largura*.62+2))continue;
        const agua={x,z,r:rioLocal.largura*.62,tipo:"agua"};M.aguas.push(agua);M.circulos.push(agua);
      }
    }
    M.inicioCidade=id=>{const c=M.porId[id];if(!c)return M.inicio;const ruas=M.ruas.filter(r=>r.cidade===c&&r.acessoRodovia).sort((a,b)=>b.L-a.L);const r=ruas[0]||M.ruas.find(v=>v.cidade===c);if(!r)return M.inicio;const p=M.pontoEm(r,Math.min(70,r.L*.45));return {x:p.x+p.nx*r.hwPista*.34,z:p.z+p.nz*r.hwPista*.34,ang:Math.atan2(p.tz,p.tx)};};
    // ponto de partida: na rotatória de saída de Artur Nogueira, no acostamento da SP-332 sentido Cosmópolis
    const e0 = M.porId.zv1, p0 = M.pontoFaixa(e0, 70, 1, 0), q0 = M.pontoEm(e0, 70);
    M.inicio = { x: q0.x + q0.nx * (e0.hwPista + 1.2), z: q0.z + q0.nz * (e0.hwPista + 1.2), ang: p0.ang };
    return M;
  }

  // estado do semáforo: ciclo de 40 s (26 verde, 4 amarelo, 10 vermelho para os carros)
  function estadoSemaforo(sm, t) {
    const tt = (((t + sm.atraso) % 40) + 40) % 40;
    return tt < 26 ? "verde" : tt < 30 ? "amarelo" : "vermelho";
  }

  global.Mapa = { criar, estadoSemaforo, CIDADES, ESTRADAS, xy, CALCADA };
})(typeof window !== "undefined" ? window : globalThis);
