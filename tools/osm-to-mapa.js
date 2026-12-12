// =====================================================================
//  OSM → mapa.js  —  Baixa estradas principais do OpenStreetMap
//  e converte para o formato do Brasil Road Simulator.
//  Uso: node tools/osm-to-mapa.js
// =====================================================================
"use strict";

const https = require("https");
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..");
const SAIDA = path.join(RAIZ, "js", "mapa-osm.js");

// Bounding box: região Campinas + cidades próximas (reduzido para evitar timeout)
// [minLon, minLat, maxLon, maxLat]
const BBOX = [-47.3, -23.0, -46.8, -22.6];  // Campinas, Paulínia, Cosmópolis, Artur Nogueira, Holambra, Jaguariúna (área central)

// Escala do jogo: 1 metro real = 1/6 unidade do jogo (escala 1:6)
const ESCALA = 1 / 6;

// Hierarquia de vias que nos interessam
const HIERARQUIA = {
  motorway:      { faixas: 3, limite: 110, tipo: "estrada", cor: "#ffd27a", minSurface: true },
  trunk:         { faixas: 2, limite: 100, tipo: "estrada", cor: "#ffd27a", minSurface: true },
  primary:       { faixas: 2, limite: 60,  tipo: "rua",    cor: "#e8e8e8", minSurface: true },
  secondary:     { faixas: 1, limite: 50,  tipo: "rua",    cor: "#e8e8e8", minSurface: false },
  tertiary:      { faixas: 1, limite: 40,  tipo: "rua",    cor: "#d8d8d8", minSurface: false },
};

// Query Overpass API - filtra só vias pavimentadas e exclui service/track/driveway
const QUERY = `
[out:json][timeout:120];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]
    ["surface"~"^(asphalt|concrete|paved|paving_stones|sett|cobblestone)$"]
    ["highway"!~"^(service|track|driveway|path|footway|cycleway|bridleway|steps)$"]
    (${BBOX[1]},${BBOX[0]},${BBOX[3]},${BBOX[2]});
  // Também pega motorway/trunk/primary sem surface tag (assume pavimentado no Brasil)
  way["highway"~"^(motorway|trunk|primary)$"]
    ["surface"!~"."]
    ["highway"!~"^(service|track|driveway|path|footway|cycleway|bridleway|steps)$"]
    (${BBOX[1]},${BBOX[0]},${BBOX[3]},${BBOX[2]});
);
out body;
>;
out skel qt;
`;

function httpGet(url) {
  return new Promise((resolve, reject) => {
    const req = https.get({
      hostname: "overpass-api.de",
      path: "/api/interpreter?data=" + encodeURIComponent(QUERY),
      headers: { "User-Agent": "BrazilRoadSimulator/1.0" },
      timeout: 120000,
    }, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
          return;
        }
        resolve(data);
      });
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("Timeout")); });
  });
}

// Converte lat/lon → coordenadas do jogo (x = leste, z = sul)
function latLonParaJogo(lat, lon) {
  // Origem aproximada: centro da região (Campinas)
  const lat0 = -22.9, lon0 = -47.06;
  // 1 grau lat ≈ 111 km, 1 grau lon ≈ 111km * cos(lat)
  const mPorGrauLat = 111000;
  const mPorGrauLon = 111000 * Math.cos(lat0 * Math.PI / 180);
  const x = (lon - lon0) * mPorGrauLon * ESCALA;
  const z = (lat0 - lat) * mPorGrauLat * ESCALA;  // invertido: sul = +z
  return { x, z };
}

// Simplifica polyline (Douglas-Peucker)
function simplificar(pontos, tolerancia = 2) {
  if (pontos.length <= 2) return pontos;
  function dist2(p, a, b) {
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
    const proj = { x: a.x + t * dx, z: a.z + t * dz };
    return (p.x - proj.x) ** 2 + (p.z - proj.z) ** 2;
  }
  function recursiva(i, j) {
    if (j - i <= 1) return [pontos[i]];
    let maxD = 0, idx = -1;
    for (let k = i + 1; k < j; k++) {
      const d = dist2(pontos[k], pontos[i], pontos[j]);
      if (d > maxD) { maxD = d; idx = k; }
    }
    if (maxD > tolerancia ** 2) {
      return [...recursiva(i, idx), ...recursiva(idx, j).slice(1)];
    }
    return [pontos[i], pontos[j]];
  }
  return recursiva(0, pontos.length - 1);
}

// Gera Catmull-Rom spline suave
function catmullRom(pontos, tensao = 0.5, segmentosPorCurva = 8) {
  if (pontos.length < 2) return pontos;
  const res = [pontos[0]];
  for (let i = 0; i < pontos.length - 1; i++) {
    const p0 = pontos[Math.max(0, i - 1)];
    const p1 = pontos[i];
    const p2 = pontos[i + 1];
    const p3 = pontos[Math.min(pontos.length - 1, i + 2)];
    for (let s = 1; s <= segmentosPorCurva; s++) {
      const t = s / segmentosPorCurva;
      const t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1.x) +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const z = 0.5 * ((2 * p1.z) +
        (-p0.z + p2.z) * t +
        (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
        (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      res.push({ x, z });
    }
  }
  return res;
}

async function main() {
  console.log("📡 Baixando dados do OpenStreetMap...");
  const raw = await httpGet();
  const data = JSON.parse(raw);

  console.log(`📦 ${data.elements.length} elementos recebidos`);

  // Indexa nodes por ID
  const nodes = new Map();
  for (const el of data.elements) {
    if (el.type === "node" && el.lat && el.lon) {
      nodes.set(el.id, latLonParaJogo(el.lat, el.lon));
    }
  }

  // Processa ways (estradas)
  const estradas = [];
  const ruas = [];

  // Tags que indicam NÃO usar (mesmo que seja primary/secondary)
  const EXCLUIR = new Set(["service", "track", "driveway", "path", "footway", "cycleway", "bridleway", "steps", "pedestrian", "living_street", "bus_guideway", "raceway", "proposed", "construction"]);

  for (const el of data.elements) {
    if (el.type !== "way" || !el.nodes || !el.tags) continue;
    const highway = el.tags.highway;

    // Exclui tipos indesejados mesmo que passem no query
    if (EXCLUIR.has(highway)) continue;

    const hier = HIERARQUIA[highway];
    if (!hier) continue;

    // Filtro de superfície: secondary/tertiary só se pavimentado explícito
    const surface = el.tags.surface;
    const isPaved = surface && ["asphalt", "concrete", "paved", "paving_stones", "sett", "cobblestone", "compacted", "fine_gravel"].includes(surface);
    if (!hier.minSurface && !isPaved) continue; // secondary/tertiary sem surface pavimentada = ignora

    // Converte nodes → pontos
    const pts = [];
    for (const nid of el.nodes) {
      const pt = nodes.get(nid);
      if (pt) pts.push(pt);
    }
    if (pts.length < 2) continue;

    // Simplifica e suaviza
    const simples = simplificar(pts, 3);
    const suaves = catmullRom(simples, 0.5, 6);

    // Nome da via
    const nome = el.tags.name || el.tags.ref || (highway === "motorway" ? "Rodovia" : "Avenida");
    const sigla = el.tags.ref || null;

    const objeto = {
      nome,
      sigla,
      tipo: hier.tipo,
      highway,
      faixas: hier.faixas,
      limite: hier.limite,
      cor: hier.cor,
      pts: suaves,
      oneway: el.tags.oneway === "yes" || el.tags.oneway === "1" || el.tags.oneway === "true",
      ponte: el.tags.bridge === "yes",
      tunel: el.tags.tunnel === "yes",
      surface: surface || "unknown",
    };

    if (hier.tipo === "estrada") estradas.push(objeto);
    else ruas.push(objeto);
  }

  console.log(`🛣️  Estradas (motorway/trunk): ${estradas.length}`);
  console.log(`🏙️  Ruas/avenidas (primary/secondary/tertiary): ${ruas.length}`);

  // Gera arquivo JS compatível com mapa.js
  const saida = `// =====================================================================
//  MAPA OSM — Dados reais do OpenStreetMap (região Campinas + interior SP)
//  Gerado automaticamente por tools/osm-to-mapa.js
//  NÃO EDITE À MÃO — rode o script para atualizar.
// =====================================================================
(function (global) {
  "use strict";

  global.MapaOSM = {
    estradas: ${JSON.stringify(estradas, null, 2)},
    ruas: ${JSON.stringify(ruas, null, 2)},
  };
})(typeof window !== "undefined" ? window : globalThis);
`;

  fs.writeFileSync(SAIDA, saida, "utf-8");
  console.log(`✅ Salvo em: ${SAIDA}`);
  console.log("🔧 Agora inclua <script src='js/mapa-osm.js'></script> no index.html ANTES do mapa.js");
}

main().catch((e) => { console.error("❌ Erro:", e); process.exit(1); });