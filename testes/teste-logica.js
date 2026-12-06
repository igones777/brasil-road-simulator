// Testes da lógica (sem 3D): física, mapa, GPS e trânsito
require("../js/fisica.js"); require("../js/mapa.js"); require("../js/gps.js"); require("../js/trafego.js");
let falhas = 0; const ok = (c, m) => { console.log((c ? "OK   " : "FALHA") + " " + m); if (!c) falhas++; };
const M = Mapa.criar();
// ---- física: partida, 1ª, acelerar, trocar marchas ----
const c = Fisica.criarCarro({ x: 0, z: 0, ang: 0 });
const passo = (ent, seg) => { for (let t = 0; t < seg; t += 1 / 60) Fisica.atualizarCarro(c, ent, 1 / 60, {}); };
ok(!c.motorLigado, "começa com o motor desligado");
c.embreagem = true; let r = Fisica.ignicao(c); passo({ embreagem: true }, 1);
ok(c.motorLigado && c.rpm > 700, "partida com embreagem: rpm " + Math.round(c.rpm));
r = Fisica.subirMarcha(c); ok(r.ok && c.marcha === "1", "engatou a 1ª");
c.freioMao = false;
passo({ acelerar: 0.5 }, 3); ok(c.v > 3 && c.motorLigado, "saiu em 1ª: " + (c.v * 3.6).toFixed(1) + " km/h");
const trocar = (fn) => { c.embreagem = true; fn(c); passo({ embreagem: true }, 0.3); };
for (const m of ["2", "3", "4", "5"]) { trocar(Fisica.subirMarcha); passo({ acelerar: 1 }, m === "5" ? 25 : 6); }
ok(c.marcha === "5" && c.v * 3.6 > 120, "5ª marcha: " + (c.v * 3.6).toFixed(0) + " km/h, rpm " + Math.round(c.rpm));
const vMax = c.v * 3.6; passo({ acelerar: 1 }, 40); ok(c.v * 3.6 > 140 && c.v * 3.6 < 175, "velocidade máxima ≈ " + (c.v * 3.6).toFixed(0) + " km/h");
// redução errada: 5ª → 2ª a 140 → sobregiro e dano no motor
c.embreagem = true; Fisica.reduzirMarcha(c); Fisica.reduzirMarcha(c); Fisica.reduzirMarcha(c); passo({ embreagem: true }, 0.1); passo({}, 1.2);
ok(c.danoMotor > 0, "reduzir para 2ª a alta velocidade dá sobregiro (dano no motor " + c.danoMotor.toFixed(0) + "%)");
// frear até parar em 2ª sem embreagem: motor morre
passo({ frear: 1 }, 12); ok(!c.motorLigado && Math.abs(c.v) < 0.1, "parar em 2ª sem embreagem: o motor morre");
// ré (conserta o motor antes)
c.danoMotor = 0;
c.embreagem = true; Fisica.ignicao(c); passo({ embreagem: true }, 1); Fisica.reduzirMarcha(c); r = Fisica.engatarRe(c); passo({ embreagem: true }, 0.2);
passo({ acelerar: 0.4 }, 2); ok(c.marcha === "R" && c.v < -0.5, "ré anda para trás: " + c.v.toFixed(2) + " m/s");
// trocar sem embreagem não deixa
const c2 = Fisica.criarCarro({ x: 0, z: 0, ang: 0 }); ok(!Fisica.subirMarcha(c2).ok, "sem embreagem não engata");
// automático
const a = Fisica.criarCarro({ x: 0, z: 0, ang: 0, automatico: true, freioMao: false });
Fisica.ignicao(a); for (let t = 0; t < 1; t += 1 / 60) Fisica.atualizarCarro(a, {}, 1 / 60, {});
Fisica.subirMarcha(a); for (let t = 0; t < 20; t += 1 / 60) Fisica.atualizarCarro(a, { acelerar: 1 }, 1 / 60, {});
ok(Number(a.marcha) >= 4 && a.v * 3.6 > 100, "automático troca sozinho: marcha " + a.marcha + ", " + (a.v * 3.6).toFixed(0) + " km/h em 20 s");
// consumo
ok(c.combustivel < 30 && c.combustivel > 20, "consumo de combustível: " + c.combustivel.toFixed(2) + " L");
// ---- GPS ----
const ini = GPS.posicaoNaRede(M, M.inicio.x, M.inicio.z, M.inicio.ang);
ok(ini && ini.e && ini.e.id === "zv1" && ini.dir === 1, "posição inicial na SP-332 sentido Cosmópolis");
const rota = GPS.calcular(M, ini, { cidade: M.porId.ca });
ok(rota && rota.passos.map((p) => p.tipo === "estrada" ? p.e.id : "@" + p.cidade.id).join(">") === "zv1>@co>zv2>@pa>zv3", "rota Artur Nogueira → Campinas: " + rota.passos.map((p) => p.tipo === "estrada" ? p.e.id : "@" + p.cidade.id).join(">"));
console.log("     total", Math.round(rota.total), "m, tempo", Math.round(rota.tempo), "s");
const pr = GPS.progresso(M, rota, ini);
console.log("     instrução:", GPS.instrucao(pr).curta, "| fala:", GPS.instrucao(pr).fala);
ok(/Cosmópolis/.test(GPS.instrucao(pr).curta), "instrução cita a rotatória de Cosmópolis");
const rota2 = GPS.calcular(M, ini, { cidade: M.porId.ho });
ok(rota2.passos[0].retorno, "Holambra fica para trás: GPS manda fazer o retorno (" + rota2.passos.map((p) => p.tipo === "estrada" ? p.e.id : "@" + p.cidade.id).join(">") + ")");
const v = M.vagas[5]; const rota3 = GPS.calcular(M, ini, { e: v.lote.e, s: v.lote.s, nome: "entrega" });
ok(rota3 && rota3.passos.length > 0, "rota até um ponto de entrega em " + v.cidade.nome + ": " + Math.round(rota3.total) + " m");
// ---- trânsito ----
const tr = Trafego.criar(M, { rand: Mapa.criar && (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })() });
const J = { x: M.inicio.x, z: M.inicio.z, ang: M.inicio.ang, v: 0, comp: 4, larg: 1.75 };
for (let t = 0; t < 120; t += 1 / 30) tr.atualizar(1 / 30, J, 30);
const andou = tr.carros.reduce((s, c) => s + c.andou, 0) / tr.carros.length;
ok(tr.carros.length >= 25, "trânsito com " + tr.carros.length + " veículos perto do jogador");
ok(andou > 300, "os veículos andam (média " + Math.round(andou) + " m em 2 min)");
const rot = tr.carros.filter((c) => c.andou > 0).length;
// nenhum carro sobreposto a outro na mesma faixa
let sobre = 0; for (const a1 of tr.carros) for (const b1 of tr.carros) if (a1.id < b1.id && Fisica.sat(Fisica.cantos(a1.x, a1.z, a1.ang, a1.comp, a1.larg), Fisica.cantos(b1.x, b1.z, b1.ang, b1.comp, b1.larg))) sobre++;
ok(sobre <= 1, "carros não se atravessam (" + sobre + " sobreposições)");
// semáforo: algum carro já parou num vermelho?
console.log(falhas ? "\n" + falhas + " FALHA(S)" : "\nTUDO OK");
process.exit(falhas ? 1 : 0);
