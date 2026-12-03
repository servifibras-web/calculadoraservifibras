"use strict";
/* ============ ISLA "LEEMOS MÚSICA" (solfeo / lectura musical) ============
   Todo se contesta TOCANDO la pantalla (entrada "toque"): no usa el micrófono. Reconocer, leer y comparar; no evalúa cómo toca el chico
   (eso es de las islas Música y Ritmo).
   Archivos: js/datos/solfeo.js (textos es-AR + en, escalera de habilidades, preguntas para adultos), js/islas/solfeo_notacion.js (dibujo de la
   notación en SVG y la regla pura de dónde va cada nota), css/solfeo.css (estilos, todos con prefijo slf) y este archivo (actividades, ubicación,
   preguntas iniciales, informe). Explicado para personas en gioval-dev/docs/SOLFEO.md.
   Usa el motor genérico de toques (js/core/actividades.js): ayudas que se retiran (nivel 0 → 2), chequeo semanal sin ayuda, repaso espaciado,
   dominio, salto por dominio rápido y tope diario; el motor no conoce esta isla. */
(function () {
const D = Gioval.datos.solfeo, N = Gioval.solfeo.nota, I18 = Gioval.i18n;
/* un texto: si la clave es una lista de variantes se elige una al azar */
const tx = (k, v) => Array.isArray(I18.dato(k)) ? rnd(tl(k, v)) : t(k, v);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/* colores de las notas: los mismos de la isla Música (Do rojo, Re naranja, Mi amarillo…) */
const COL = { C: "#ff5a5f", D: "#ff9f1c", E: "#ffd23f", F: "#4cc86a", G: "#2ec4b6", A: "#4d96ff", B: "#9b5de5" };
const mk = (v, h, extra) => Object.assign({ val: v, html: h }, extra);
const box = s => `<div class="slfBox">${s}</div>`;
const sinTilde = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "");
/* nombre de la nota según el idioma (Do Re Mi / C D E) y con sostenido o bemol dicho con palabras */
const natNom = l => I18.nombreNota(N.SEMI[l]);
const nombre = n => n.a ? t(n.a > 0 ? "solfeo.alt.sos" : "solfeo.alt.bem", { nota: natNom(n.l) }) : natNom(n.l);
const deMidi = m => N.NAT(m);
/* nota a partir de su "paso" sobre el Mi4 (0 = línea de abajo) */
const dePaso = p => { const tot = p + 30; return { l: N.LETRAS[((tot % 7) + 7) % 7], o: Math.floor(tot / 7), a: 0 }; };
const lay = (n, wide) => wide ? { oc: 1, ocl: n, wide: true } : { oc: n === 3 ? 3 : 2, ocl: n };
const sinLejana = (ops, it, aid) => (aid === 0 && ops.length > 2 && it.far != null) ? ops.filter(o => o.val !== it.far) : ops;
const masLejana = (m, otros) => otros.slice().sort((a, b) => Math.abs(b - m) - Math.abs(a - m))[0];

/* ============ SONIDO (por el módulo sonido.js; nada de archivos de audio) ============ */
let TOK = 0;
function suena(lista) {
  const mi = ++TOK;
  lista.forEach(e => setTimeout(() => { if (mi !== TOK || !S.tap) return; try { tone(e.m, e.d || .5, e.v || .35); } catch (x) {} }, e.t));
}
const clic = (t0, v) => ({ t: t0, m: 81, d: .1, v: v || .4 });
const secuencia = (k, ms, v) => Array.from({ length: k }, (_, i) => clic(i * ms, v));
const botonPlay = () => `<button class="slfPlay" data-slf="play" aria-label="${esc(t("solfeo.ui.escuchar"))}">${N.botonPlay()}</button>`;
const capHtml = (aid, txt) => aid < 2 ? `<small class="cap">${esc(txt)}</small>` : "";

const ACT = {};   /* tipos de actividad por toque */

/* ---------- 1) tono: ¿suena alto, medio o bajo? (4 años) ---------- */
const REG = { grave: [48, 50, 52, 53], medio: [60, 62, 64, 65], agudo: [76, 79, 81, 84] };
const ANI = { agudo: "🐦", medio: "🐱", grave: "🐘" };
ACT.tono = {
  fam: "oido", noVoiceAid: 0,
  make(s) {
    const ks = s.modo === "2" ? ["agudo", "grave"] : ["agudo", "medio", "grave"], k = pick(ks, "tn" + s.id), m = pick(REG[k], "tnm" + s.id + k);
    return { skill: s, k, m, ks, seq: [k], far: ks.length > 2 ? rnd(ks.filter(x => x !== k)) : null };
  },
  view(it, aid) {
    let ks = it.ks; if (aid === 0 && ks.length > 2) ks = ks.filter(x => x !== it.far);
    const ops = ks.map(x => mk(x, `<span class="slfEm">${ANI[x]}</span>${capHtml(aid, t("solfeo.tono." + x))}`));
    return Object.assign({ say: t(aid === 0 ? "solfeo.say." + "tono" + it.ks.length : "solfeo.say." + "tono_corto" + it.ks.length), stage: botonPlay(), opts: ops, cls: "slfFila" }, lay(ops.length, true));
  },
  sonido: it => [{ t: 0, m: it.m, d: .9, v: .42 }, { t: 1300, m: it.m, d: .9, v: .42 }],
  tip: it => t("solfeo.tip.tono"), reveal: it => t("solfeo.reveal.tono", { x: t("solfeo.tono." + it.k) })
};

/* ---------- 2) fuerte: ¿cuál sonó más fuerte (o más suave)? ---------- */
ACT.fuerte = {
  fam: "oido", noVoiceAid: 0,
  make(s) {
    const q = pick(["fuerte", "suave"], "fq" + s.id), fuertePrimero = Math.random() < .5, m = pick([60, 64, 67], "fm" + s.id);
    const resp = (q === "fuerte") === fuertePrimero ? 1 : 2;
    return { skill: s, q, fuertePrimero, m, seq: [resp] };
  },
  view(it, aid) {
    const ops = [1, 2].map(x => mk(x, `<span class="slfNum">${x}</span>${capHtml(aid, t("solfeo.fuerte." + "ord" + x))}`));
    return Object.assign({ say: t("solfeo.say.fuerte_" + it.q), stage: botonPlay(), opts: ops, cls: "slfFila" }, lay(2, true));
  },
  sonido: it => [{ t: 0, m: it.m, d: .8, v: it.fuertePrimero ? .55 : .09 }, { t: 1300, m: it.m, d: .8, v: it.fuertePrimero ? .09 : .55 }],
  tip: it => t("solfeo.tip.fuerte"), reveal: it => t("solfeo.reveal.fuerte", { x: t("solfeo.fuerte." + "ord" + it.seq[0]), q: t("solfeo.fuerte." + it.q) })
};

/* ---------- 3) veloz: ¿va lento o rápido? ---------- */
ACT.veloz = {
  fam: "oido", noVoiceAid: 0,
  make(s) { const k = pick(["lento", "rapido"], "vz" + s.id); return { skill: s, k, seq: [k] }; },
  view(it, aid) {
    const ops = [["rapido", "🐇"], ["lento", "🐢"]].map(([k, e]) => mk(k, `<span class="slfEm">${e}</span>${capHtml(aid, t("solfeo.veloz." + k))}`));
    return Object.assign({ say: t("solfeo.say.veloz"), stage: botonPlay(), opts: ops, cls: "slfFila" }, lay(2, true));
  },
  sonido: it => secuencia(5, it.k === "lento" ? 780 : 240, .38),
  tip: it => t("solfeo.tip.veloz"), reveal: it => t("solfeo.reveal.veloz", { x: t("solfeo.veloz." + it.k) })
};

/* ---------- 4) igual: ¿los dos sonidos son iguales o distintos? ---------- */
ACT.igual = {
  fam: "oido", noVoiceAid: 0,
  make(s) {
    const igual = Math.random() < .5, m1 = pick([60, 62, 64, 65, 67, 69, 72], "ig1" + s.id), d = pick([5, 7, 9, 12], "igd" + s.id);
    const m2 = igual ? m1 : (Math.random() < .5 && m1 - d >= 48 ? m1 - d : m1 + d);
    return { skill: s, m1, m2, igual, seq: [igual ? "igual" : "distinto"] };
  },
  view(it, aid) {
    const ops = [["igual", true], ["distinto", false]].map(([k, v]) => mk(k, `<span class="slfIcoBox">${N.barras(v)}</span>${capHtml(aid, t("solfeo.igual." + k))}`));
    return Object.assign({ say: t("solfeo.say.igual"), stage: botonPlay(), opts: ops, cls: "slfFila" }, lay(2, true));
  },
  sonido: it => [{ t: 0, m: it.m1, d: .8, v: .42 }, { t: 1100, m: it.m2, d: .8, v: .42 }],
  tip: it => t("solfeo.tip.igual"), reveal: it => t("solfeo.reveal.igual_" + it.seq[0])
};

/* ---------- 5) pulso: ¿los golpes van parejitos o desparejos? ---------- */
const IRREG = [[300, 760, 420, 860], [820, 300, 340, 700], [420, 940, 330, 520]];
ACT.pulso = {
  fam: "oido", noVoiceAid: 0,
  make(s) { const k = pick(["parejo", "desparejo"], "pu" + s.id); return { skill: s, k, iv: k === "parejo" ? [520, 520, 520, 520] : pick(IRREG, "pi" + s.id), seq: [k] }; },
  view(it, aid) {
    const ops = [["parejo", true], ["desparejo", false]].map(([k, v]) => mk(k, `<span class="slfIcoBox wide">${N.puntos(v)}</span>${capHtml(aid, t("solfeo.pulso." + k))}`));
    return Object.assign({ say: t("solfeo.say.pulso"), stage: botonPlay(), opts: ops, cls: "slfFila" }, lay(2, true));
  },
  sonido: it => { let x = 0; return [clic(0, .38)].concat(it.iv.map(d => clic(x += d, .38))); },
  tip: it => t("solfeo.tip.pulso"), reveal: it => t("solfeo.reveal.pulso_" + it.k)
};

/* ---------- 6) posic: ¿cuál nota está más arriba / más abajo / en el medio? (posición en el pentagrama sin clave) ---------- */
const ZPOS = { alto: [6, 7, 8], medio: [2, 3, 4], bajo: [-1, 0, 1] };
ACT.posic = {
  fam: "lectura", noVoiceAid: 0,
  make(s) {
    const q = pick(["alto", "bajo", "medio"], "pq" + s.id), ps = { alto: pick(ZPOS.alto, "pa"), medio: pick(ZPOS.medio, "pm"), bajo: pick(ZPOS.bajo, "pb") };
    return { skill: s, q, ps, seq: [q], far: q === "medio" ? rnd(["alto", "bajo"]) : "medio", orden: shuffle(["alto", "medio", "bajo"]) };
  },
  view(it, aid) {
    const ops = it.orden.map(z => mk(z, N.pentagrama([{ n: dePaso(it.ps[z]), color: aid === 0 ? "#7c4dff" : null }], { mini: true, ancho: 150 }).svg, { cls: "slfSvgOpt" }));
    return Object.assign({ say: t("solfeo.say.posic_" + it.q), stage: "", opts: ops }, lay(3, true));
  },
  tip: it => t("solfeo.tip.posic"), reveal: it => t("solfeo.reveal.posic_" + it.q)
};

/* ---------- 7) snom: ¿qué nota es? (en el pentagrama o en el teclado) → su nombre ---------- */
const dondeEsta = n => { const P = N.posNota(n); return t("solfeo.pos." + "p" + P.paso); };
const nombreBtn = (n, aid) => `<span class="slfNm${aid === 0 ? " col" : ""}" style="--c:${COL[n.l]}">${esc(nombre(n))}</span>`;
ACT.snom = {
  fam: "lectura", noVoiceAid: 0,
  make(s) {
    const m = pick(s.nuevas && Math.random() < .6 ? s.nuevas : s.notas, "sn" + s.id), otros = shuffle(s.notas.filter(x => x !== m)), ds = otros.slice(0, (s.n || 3) - 1);
    return { skill: s, m, n: deMidi(m), seq: [m], far: masLejana(m, ds), opts: shuffle([m, ...ds]).map(x => mk(x, "")) };
  },
  view(it, aid, T) {
    const s = it.skill, col = aid <= 1 ? COL[it.n.l] : null, hecho = T.pos >= 1 || T.reveal;
    let stage;
    if (s.via === "teclado") { const hi = Math.max(...s.notas), bl = hi >= 72 ? 8 : 5; stage = box(N.teclado({ desde: 60, blancas: bl, resaltar: [it.m], colores: aid <= 1 ? { [it.m]: COL[it.n.l] } : {}, flecha: it.m })); }
    else stage = box(N.pentagrama([{ n: it.n, color: col }], { ancho: 150 }).svg);
    const ops = sinLejana(it.opts, it, aid).map(o => mk(o.val, nombreBtn(deMidi(o.val), aid)));
    return Object.assign({ say: t(s.via === "teclado" ? "solfeo.say.snom_tecla" : "solfeo.say.snom_pent"), stage, opts: ops }, lay(ops.length, false));
  },
  tip: it => t(it.skill.via === "teclado" ? "solfeo.tip.snom_tecla" : "solfeo.tip.snom_pent"),
  reveal: it => it.skill.via === "teclado" ? t("solfeo.reveal.snom_tecla", { nota: nombre(it.n) }) : t("solfeo.reveal.snom_pent", { nota: nombre(it.n), donde: dondeEsta(it.n) })
};

/* ---------- 8) stec: de la nota del pentagrama a la tecla del piano ---------- */
ACT.stec = {
  fam: "lectura", noVoiceAid: 0,
  make(s) {
    const m = pick(s.notas, "st" + s.id), ds = shuffle(s.notas.filter(x => x !== m)).slice(0, 2);
    return { skill: s, m, n: deMidi(m), seq: [m], far: masLejana(m, ds), opts: shuffle([m, ...ds]).map(x => mk(x, "")) };
  },
  view(it, aid) {
    const col = aid <= 1 ? COL[it.n.l] : null, s = it.skill;
    const ops = sinLejana(it.opts, it, aid).map(o => mk(o.val, N.teclado({ desde: 60, blancas: s.blancas || 5, resaltar: [o.val], colores: aid === 0 ? { [o.val]: COL[deMidi(o.val).l] } : {} }), { cls: "slfSvgOpt" }));
    return Object.assign({ say: t("solfeo.say.stec"), stage: box(N.pentagrama([{ n: it.n, color: col }], { ancho: 150 }).svg), opts: ops }, lay(ops.length, true));
  },
  tip: it => t("solfeo.tip.stec"), reveal: it => t("solfeo.reveal.stec", { nota: nombre(it.n), donde: dondeEsta(it.n) })
};

/* ---------- 9) linesp: ¿está en una línea o en un espacio? ---------- */
ACT.linesp = {
  fam: "lectura", noVoiceAid: 0,
  make(s) { const p = pick(s.pasos, "li" + s.id), n = dePaso(p); return { skill: s, p, n, seq: [N.posNota(n).tipo] }; },
  view(it, aid) {
    const ops = [["linea", N.icoLinea()], ["espacio", N.icoEspacio()]].map(([k, ico]) => mk(k, `<span class="slfIcoBox wide">${ico}</span>${capHtml(aid, t("solfeo.linesp." + k))}`));
    return Object.assign({ say: t("solfeo.say.linesp"), stage: box(N.pentagrama([{ n: it.n, color: aid <= 1 ? COL[it.n.l] : null }], { ancho: 150 }).svg), opts: ops, cls: "slfFila" }, lay(2, true));
  },
  tip: it => t("solfeo.tip.linesp"), reveal: it => t("solfeo.reveal.linesp", { nota: nombre(it.n), donde: dondeEsta(it.n) })
};

/* ---------- figuras y ritmos ---------- */
const sil = k => t("solfeo.sil." + k), nomFig = k => t("solfeo.fig." + k);
const DURF = N.DUR;
ACT.fig = {
  fam: "ritmo", noVoiceAid: 0,
  make(s) {
    const k = pick(s.figs, "fg" + s.id);
    if (s.modo === "pulsos") return { skill: s, k, seq: [DURF[k]], opts: [1, 2, 4].map(x => mk(x, "")) };
    return { skill: s, k, seq: [k], opts: shuffle(s.opciones || s.figs).map(x => mk(x, "")) };
  },
  view(it, aid) {
    const s = it.skill, k = it.k; let ops;
    if (s.modo === "silaba") ops = it.opts.map(o => mk(o.val, `<span class="slfT">${esc(sil(o.val))}</span>`, { cls: "syl" }));
    else if (s.modo === "nombre") ops = it.opts.map(o => mk(o.val, `<span class="slfT">${esc(nomFig(o.val))}</span>`, { cls: "slfTexto" }));
    else ops = it.opts.map(o => mk(o.val, `<span class="slfNum">${o.val}</span><small class="cap">${esc(t("solfeo.pulsos", { n: o.val }))}</small>`));
    const pista = aid === 0 ? `<div class="slfCap">${esc(s.modo === "nombre" ? sil(k) : nomFig(k))}</div>` : "";
    const wide = s.modo === "nombre", say = t("solfeo.say.fig_" + s.modo);
    return Object.assign({ say, stage: `<div class="slfBox fig">${N.figura(k, aid === 0 ? COL.G : null)}</div>${pista}`, opts: ops }, lay(ops.length, wide));
  },
  tip: it => t("solfeo.tip.fig_" + it.skill.modo),
  reveal: it => t("solfeo.reveal.fig_" + it.skill.modo, { fig: nomFig(it.k), sil: sil(it.k), n: DURF[it.k] })
};

const FICHAS = ["T", "TT", "S"];
const claveP = p => p.join(" ");
let ULTP = "";
function genPatron() {
  for (let g = 0; g < 80; g++) {
    const p = Array.from({ length: 4 }, () => { const r = Math.random(); return r < .3 ? "TT" : (r < .6 ? "S" : "T"); });
    if (p.filter(k => k !== "S").length >= 2 && (p.includes("TT") || p.includes("S")) && claveP(p) !== ULTP) { ULTP = claveP(p); return p; }
  }
  return ["T", "TT", "S", "T"];
}
function variantes(p, n) {
  const out = [], vistos = new Set([claveP(p)]);
  for (let g = 0; g < 200 && out.length < n; g++) {
    const q = p.slice(), cuantos = Math.random() < .5 ? 1 : 2;
    for (let c = 0; c < cuantos; c++) { const i = R(0, 3); q[i] = rnd(FICHAS.filter(x => x !== q[i])); }
    if (q.some(k => k !== "S") && !vistos.has(claveP(q))) { vistos.add(claveP(q)); out.push(q); }
  }
  return out;
}
const TEMPO = 560;
function sonidoPatron(p, conta) {
  const ev = []; let t0 = 0;
  if (conta) { ev.push({ t: 0, m: 96, d: .05, v: .16 }, { t: TEMPO, m: 96, d: .05, v: .16 }); t0 = 2 * TEMPO; }
  p.forEach((k, i) => { const b = t0 + i * TEMPO; if (k === "T") ev.push({ t: b, m: 79, d: .12, v: .42 }); else if (k === "TT") ev.push({ t: b, m: 79, d: .1, v: .42 }, { t: b + TEMPO / 2, m: 79, d: .1, v: .36 }); });
  return ev;
}
/* ---------- 11) ritver: leer un ritmo de 4 pulsos → decir sus sílabas ---------- */
ACT.ritver = {
  fam: "ritmo", noVoiceAid: 0,
  make(s) {
    const p = genPatron(), ds = variantes(p, 2);
    return { skill: s, p, seq: [claveP(p)], far: claveP(ds[0]), opts: shuffle([p, ...ds]).map(q => mk(claveP(q), "", { p: q })) };
  },
  view(it, aid) {
    const ops = sinLejana(it.opts, it, aid).map(o => mk(o.val, `<span class="slfT">${esc(o.p.map(sil).join("  "))}</span>`, { cls: "slfTexto" }));
    const stage = box(N.ritmo(it.p, { numeros: aid <= 1 }).svg) + (aid === 0 ? botonPlay() : "");
    return Object.assign({ say: t(aid === 0 ? "solfeo.say.ritver_ayuda" : "solfeo.say.ritver"), stage, opts: ops }, lay(ops.length, true));
  },
  sonido: it => (S.tap && S.tap.aid === 0) ? sonidoPatron(it.p, true) : [],   /* solo suena como ayuda (nivel 0) */
  tip: it => t("solfeo.tip.ritver"), reveal: it => t("solfeo.reveal.ritver", { sil: it.p.map(sil).join(" ") })
};
/* ---------- 12) ritoir: oír un ritmo → elegir cuál está escrito ---------- */
ACT.ritoir = {
  fam: "ritmo", noVoiceAid: 0,
  make(s) {
    const p = genPatron(), ds = variantes(p, 2);
    return { skill: s, p, seq: [claveP(p)], far: claveP(ds[0]), opts: shuffle([p, ...ds]).map(q => mk(claveP(q), "", { p: q })) };
  },
  view(it, aid, T) {
    const ops = sinLejana(it.opts, it, aid).map(o => mk(o.val, N.ritmo(o.p, { plano: false, numeros: aid === 0 }).svg, { cls: "slfSvgOpt" }));
    return Object.assign({ say: t("solfeo.say.ritoir"), stage: botonPlay(), opts: ops }, lay(ops.length, true));
  },
  sonido: it => sonidoPatron(it.p, true),
  tip: it => t("solfeo.tip.ritoir"), reveal: it => t("solfeo.reveal.ritoir", { sil: it.p.map(sil).join(" ") })
};

/* ---------- 13) compas: leer 2/4, 3/4, 4/4, o reconocerlo de oído ---------- */
function sonidoCompas(n) {
  const ev = [], P = 520;
  for (let c = 0; c < 2; c++) for (let b = 0; b < n; b++) ev.push({ t: (c * n + b) * P, m: b === 0 ? 84 : (n === 4 && b === 2 ? 79 : 74), d: .12, v: b === 0 ? .55 : (n === 4 && b === 2 ? .34 : .2) });
  return ev;
}
ACT.compas = {
  fam: "ritmo", noVoiceAid: 0,
  make(s) {
    const n = pick(s.compases, "cp" + s.id);
    return { skill: s, n, seq: [n], opts: s.compases.map(x => mk(x, "")), far: s.compases.length > 2 ? masLejana(n, s.compases.filter(x => x !== n)) : null };
  },
  view(it, aid, T) {
    const s = it.skill, n = it.n;
    if (s.modo === "oir") {
      const ops = it.opts.map(o => mk(o.val, `<span class="slfIcoBox cif">${N.cifraCompas(o.val, 4)}</span>`));
      return Object.assign({ say: t("solfeo.say.compas_oir"), stage: botonPlay(), opts: ops }, lay(ops.length, false));
    }
    const sin = aid >= 2 && T.pos < 1 && !T.reveal, f = [];
    if (!sin) for (let c = 0; c < 2; c++) { for (let i = 0; i < n; i++) f.push("T"); if (c === 0) f.push("|"); }
    const ops = sinLejana(it.opts, it, aid).map(o => mk(o.val, `<span class="slfNum">${o.val}</span>${capHtml(aid, t("solfeo.pulsos", { n: o.val }))}`));
    return Object.assign({ say: t(sin ? "solfeo.say.compas_leer_solo" : "solfeo.say.compas_leer"), stage: box(N.ritmo(f, { compas: [n, 4], numeros: aid === 0, ancho: 170 }).svg), opts: ops }, lay(ops.length, false));
  },
  sonido: it => it.skill.modo === "oir" ? sonidoCompas(it.n) : [],
  tip: it => t(it.skill.modo === "oir" ? "solfeo.tip.compas_oir" : "solfeo.tip.compas_leer"),
  reveal: it => t(it.skill.modo === "oir" ? "solfeo.reveal.compas_oir" : "solfeo.reveal.compas_leer", { n: it.n })
};

/* ---------- 14) alter: sostenidos y bemoles (nombre y símbolo; del símbolo al teclado) ---------- */
const PALT = [{ l: "F", o: 4, a: 1 }, { l: "G", o: 4, a: 1 }, { l: "D", o: 4, a: 1 }, { l: "E", o: 4, a: -1 }, { l: "A", o: 4, a: -1 }, { l: "B", o: 4, a: -1 }];
ACT.alter = {
  fam: "lectura", noVoiceAid: 0,
  make(s) {
    if (s.modo === "tec") {
      const n = pick(PALT, "al" + s.id), m = N.midi(n), nat = N.midi({ l: n.l, o: n.o, a: 0 }), opuesta = m - 2 * n.a;
      return { skill: s, n, m, seq: [m], far: nat, opts: shuffle([m, nat, opuesta]).map(x => mk(x, "")) };
    }
    const k = pick(["sos", "bem"], "as" + s.id), q = pick(["nombre", "simbolo"], "aq" + s.id);
    return { skill: s, k, q, seq: [k], opts: ["sos", "bem"].map(x => mk(x, "")) };
  },
  view(it, aid, T) {
    const s = it.skill;
    if (s.modo === "tec") {
      const ops = sinLejana(it.opts, it, aid).map(o => mk(o.val, N.teclado({ desde: 60, blancas: 8, resaltar: [o.val], colores: aid === 0 ? { [o.val]: "#ff9f1c" } : {} }), { cls: "slfSvgOpt" }));
      return Object.assign({ say: t("solfeo.say.alter_tec", { nota: nombre(it.n) }), stage: box(N.pentagrama([{ n: it.n, color: aid <= 1 ? "#7c4dff" : null }], { ancho: 150 }).svg), opts: ops }, lay(ops.length, true));
    }
    const nm = x => t("solfeo.alt.palabra." + x);
    if (it.q === "nombre") {
      const ops = it.opts.map(o => mk(o.val, `<span class="slfT">${esc(nm(o.val))}</span>${aid === 0 ? `<small class="cap">${esc(t("solfeo.alt.efecto." + o.val))}</small>` : ""}`, { cls: "slfTexto" }));
      return Object.assign({ say: t("solfeo.say.alter_nombre"), stage: box(N.simbolo(it.k)), opts: ops }, lay(2, true));
    }
    const ops = it.opts.map(o => mk(o.val, N.simbolo(o.val), { cls: "slfSvgOpt slfSim" }));
    return Object.assign({ say: t("solfeo.say.alter_simbolo", { alt: nm(it.k) }), stage: `<div class="slfBig">${esc(nm(it.k))}</div>` + (aid === 0 ? `<div class="slfCap">${esc(t("solfeo.alt.efecto." + it.k))}</div>` : ""), opts: ops }, lay(2, false));
  },
  tip: it => t("solfeo.tip.alter"),
  reveal: it => it.skill.modo === "tec" ? t("solfeo.reveal.alter_tec", { nota: nombre(it.n) }) : t("solfeo.reveal.alter_sim", { alt: t("solfeo.alt.palabra." + it.k), efecto: t("solfeo.alt.efecto." + it.k) })
};

/* ---------- 15) escala: la escala de Do mayor, ¿qué nota falta? ---------- */
const ESCALA = [60, 62, 64, 65, 67, 69, 71, 72];
ACT.escala = {
  fam: "lectura", noVoiceAid: 0,
  make(s) {
    const i = pick([1, 2, 3, 4, 5, 6], "es" + s.id), m = ESCALA[i];
    const ds = shuffle(ESCALA.filter(x => x !== m && x !== 72 && Math.abs(x - m) <= 5)).slice(0, 2);
    return { skill: s, i, m, seq: [m], far: masLejana(m, ds), opts: shuffle([m, ...ds]).map(x => mk(x, "")) };
  },
  view(it, aid, T) {
    const hecho = T.pos >= 1 || T.reveal;
    const items = ESCALA.map((m, k) => { const n = deMidi(m), o = { n, sp: 30 };
      if (k === it.i && !hecho) { o.hueco = true; } else if (aid === 0) { o.rot = esc(nombre(n)); o.rotTam = 11; o.color = COL[n.l]; }
      return o; });
    return Object.assign({ say: t("solfeo.say.escala"), stage: box(N.pentagrama(items, { yRot: 66, sp: 30 }).svg), opts: sinLejana(it.opts, it, aid).map(o => mk(o.val, nombreBtn(deMidi(o.val), aid))) }, lay(sinLejana(it.opts, it, aid).length, false));
  },
  tip: it => t("solfeo.tip.escala"), reveal: it => t("solfeo.reveal.escala", { nota: nombre(deMidi(it.m)) })
};

/* ---------- 16) interv: ¿sube o baja? ¿cuánto? ---------- */
const NATS = ESCALA;   /* Do4..Do5 */
ACT.interv = {
  fam: "lectura", noVoiceAid: 0,
  make(s) {
    const cu = s.modo === "cu", sube = Math.random() < .5, k = cu ? pick([1, 2, 3, 4], "ik" + s.id) : pick([1, 2, 3, 4], "ik" + s.id);
    const i1 = sube ? R(0, 7 - k) : R(k, 7), i2 = sube ? i1 + k : i1 - k;
    if (cu) { const ds = shuffle([2, 3, 4, 5].filter(x => x !== k + 1)).slice(0, 2); return { skill: s, i1, i2, k, sube, seq: [k + 1], far: masLejana(k + 1, ds), opts: [k + 1, ...ds].sort((a, b) => a - b).map(x => mk(x, "")) }; }
    return { skill: s, i1, i2, k, sube, seq: [sube ? "sube" : "baja"], opts: [mk("sube", ""), mk("baja", "")] };
  },
  view(it, aid) {
    const cu = it.skill.modo === "cu", n1 = deMidi(NATS[it.i1]), n2 = deMidi(NATS[it.i2]), items = [{ n: n1, sp: 52 }];
    if (cu && aid === 0) { const paso = it.sube ? 1 : -1; for (let j = it.i1 + paso; j !== it.i2; j += paso) items.push({ n: deMidi(NATS[j]), fantasma: true, sp: 26 }); }
    items.push({ n: n2 }); if (cu && aid === 0) items.forEach((x, j) => { x.rot = String(j + 1); });
    items.forEach(x => { if (aid <= 1 && !x.fantasma) x.color = "#7c4dff"; });
    const stage = box(N.pentagrama(items, { ancho: 170 }).svg) + (aid === 0 ? botonPlay() : "");
    let ops;
    if (cu) ops = sinLejana(it.opts, it, aid).map(o => mk(o.val, `<span class="slfNum">${o.val}</span>${capHtml(aid, t("solfeo.interv." + "n" + o.val))}`));
    else ops = it.opts.map(o => mk(o.val, `<span class="slfIcoBox">${N.flecha(o.val === "sube")}</span>${capHtml(aid, t("solfeo.interv." + o.val))}`));
    return Object.assign({ say: cu ? t("solfeo.say.interv_cu", { dir: t("solfeo.interv." + (it.sube ? "sube" : "baja")) }) : t("solfeo.say.interv_sb"), stage, opts: ops }, lay(ops.length, !cu));
  },
  sonido: it => (S.tap && S.tap.aid === 0) ? [{ t: 0, m: NATS[it.i1], d: .8, v: .4 }, { t: 900, m: NATS[it.i2], d: .8, v: .4 }] : [],   /* solo suena como ayuda (nivel 0) */
  tip: it => t(it.skill.modo === "cu" ? "solfeo.tip.interv_cu" : "solfeo.tip.interv_sb"),
  reveal: it => it.skill.modo === "cu" ? t("solfeo.reveal.interv_cu", { k: t("solfeo.interv." + "n" + (it.k + 1)), dir: t("solfeo.interv." + (it.sube ? "sube" : "baja")) }) : t("solfeo.reveal.interv_sb", { dir: t("solfeo.interv." + (it.sube ? "sube" : "baja")) })
};

/* las frases de proceso salen de la tabla del idioma (cambian con el idioma) */
Object.keys(ACT).forEach(k => {
  const a = ACT[k]; a.tip = a.tip || (() => "");
  Object.defineProperty(a, "okMsgs", { get: () => tl("solfeo.ok." + a.fam), enumerable: true, configurable: true });
});

/* ============ HABILIDADES ============ */
const SKILLS = D.HABILIDADES.map(h => Object.defineProperty(Object.assign({}, h), "name", { get: () => t("solfeo.hab." + h.id), enumerable: true }));
/* salto por dominio rápido (js/core/dominio.js): rt = umbral (ms) de la habilidad; salta = solo la primera que se destraba (conservador) */
SKILLS.forEach(s => { if (s.rt) { const sig = SKILLS.find(x => x.req.includes(s.id)); s.rapido = { rt: s.rt, salta: sig ? [sig.id] : [] }; } });
const POR = Object.fromEntries(SKILLS.map(s => [s.id, s]));
const bandaDe = b => SKILLS.filter(s => s.banda === b);
const NB = Math.max(...SKILLS.map(s => s.banda)) + 1;   /* cantidad de bandas (0..NB-1) */
/* requisitos de una habilidad, hacia atrás: si sabe una, sabe todas sus bases (menos las marcadas soloOrden: ahí el requisito es de orden, no de saber; p. ej. leer ritmos no supone leer notas) */
function cerrar(ids) { const out = new Set(), rec = x => { if (out.has(x) || !POR[x]) return; out.add(x); POR[x].req.filter(r => !(POR[x].soloOrden || []).includes(r)).forEach(rec); }; [...ids].forEach(rec); return out; }

/* ---------- versión de ubicación: cada tipo suma "No sé" y no da ayudas ---------- */
const ACTS_UBIC = {};
SKILLS.filter(s => s.sonda).forEach(s => {
  const k = s.type, A = ACT[k]; if (ACTS_UBIC["u_" + k]) return;
  ACTS_UBIC["u_" + k] = Object.assign({}, A, {
    make(sk) { const it = A.make(sk); it.skill = Object.assign({}, sk, { type: "u_" + k }); return it; },
    view(it, aid, T) {
      const v = A.view(it, 2, T), ops = v.opts.concat([mk("__nose", `🤷<small class="cap">${esc(t("solfeo.ubicacion.nose"))}</small>`, { cls: "nose" })]);
      return Object.assign({}, v, { opts: ops }, v.wide ? { oc: 1, ocl: ops.length } : { oc: ops.length >= 5 ? 3 : 2, ocl: ops.length >= 5 ? 3 : ops.length });
    }
  });
});

/* ============ PREGUNTAS PARA ADULTOS (store.intake["solfeo|<jugador>"]; sin tocar el esquema: no hace falta migración) ============ */
const claveIntake = k => "solfeo|" + k;
const intakeDe = k => { const i = store.intake && store.intake[claveIntake(k)]; return (i && i.edad != null) ? i : null; };
function guardarIntake(k, o) { store.intake = store.intake || {}; store.intake[claveIntake(k)] = o; save(); }
/* habilidades que las respuestas dicen que ya sabe (con sus bases); "No sé" (null) usa lo típico por edad, conservador */
function reclamos(resp, edad) {
  const ids = [];
  D.INTAKE.preguntas.forEach(p => {
    let v = resp ? resp[p.id] : null; if (v == null) v = (D.INTAKE.defecto[edad] || {})[p.id] || 0;
    const o = p.opciones.find(x => x.v === v); if (o) ids.push(...o.domina);
  });
  return cerrar(ids);
}
/* banda desde la que arranca el JUEGO de ubicación: la que sigue a lo más alto que dicen las respuestas; si no dicen nada, la edad */
function arranqueUbic(r) {
  const k = reclamos(r.resp, r.edad); let mx = -1; k.forEach(id => { mx = Math.max(mx, POR[id].banda); });
  return mx >= 0 ? Math.min(NB - 1, mx + 1) : (D.INTAKE.bandaDeEdad[r.edad] || 0);
}
const fechaCorta = ts => I18.fecha(new Date(ts));
const etiqueta = (clave, v) => v === 99 ? t("solfeo.intake.nose") : t("solfeo.intake." + clave + ".o" + v);
/* marca como sabidas (sin práctica propia, a comprobar en el chequeo semanal) las habilidades indicadas; las marcas anteriores de este tipo que ya no corresponden se anulan */
function aplicarSaber(ids, por, datos) {
  let n = 0;
  SKILLS.forEach(s => {
    const st = SK(s.id);
    if (ids.has(s.id)) { if (Gioval.dominio.saltar(s.id, por, { motivo: { k: "solfeo.dominio.motivo_" + por, p: { fecha: Gioval.dominio.fecha(datos.ts), n: datos.n || 0 } } })) n++; }
    else if (st.mast && st.skip && st.skip.estado === "pendiente" && (st.skip.por === "ubicacion" || st.skip.por === "preguntas")) { st.mast = false; st.att = 0; st.score = .5; st.box = 0; st.due = 0; st.lvl = 0; st.rec = []; delete st.skip; }
  });
  save(); return n;
}
const hastaBanda = ini => new Set(cerrar(SKILLS.filter(s => s.banda < ini).map(s => s.id)));

/* ============ JUEGO DE UBICACIÓN ============
   Escalera por bandas (0..9). En cada banda se hacen 2 o 3 preguntas de un solo toque SIN ayudas y con botón "No sé":
     3 de 3 → "ok" (sube una banda) · 2 de 3 → "dudoso" (frena) · 0 de 2 o 1 de 3 → "no" (baja una banda).
   Termina cuando el límite entre lo que sabe y lo que no está claro, a las 16 preguntas o a los ~5,5 minutos. Punto de partida propuesto =
   última banda "ok": lo anterior se marca como sabido (a comprobar en el chequeo semanal). El adulto lo ve y lo ajusta ANTES de aceptar. */
const UB = { MAX_ITEMS: 16, MAX_MS: 330000 };
function evaluarTramo(R) {
  if (R.n < 2) return null;
  if (R.n === 2) return R.a === 0 ? "no" : null;
  return R.a === 3 ? "ok" : (R.a === 2 ? "dudoso" : "no");
}
function resultadoUbic(E) {
  let lim = null; for (let b = 0; b < NB; b++) { const r = E.r[b]; if (r && r.estado !== "ok") { lim = b; break; } }
  let ini; if (lim === null) { const ts = Object.keys(E.r).map(Number); ini = ts.length ? Math.max(...ts) + 1 : 0; } else ini = lim;
  return Math.max(0, Math.min(NB - 1, ini));
}
function siguienteTramo(E) {
  const R = E.r[E.cur], est = R.estado;
  if (est === "ok" && E.cur < NB - 1 && !E.r[E.cur + 1]) return E.cur + 1;
  if (est === "no" && E.cur > 0 && !E.r[E.cur - 1]) return E.cur - 1;
  return null;
}
const R_start = b => Math.floor(Math.random() * 7) + b;
async function jugarUbicacion() {
  if (capLeft() <= 0) return showCap();
  const r = intakeDe(KID) || { edad: 5 };
  ensureCtx(); S.run++; const run = S.run; ocultarOv();
  S.check = true; S.session = null; S.finMode = "session"; S.capShown = false; S.hint = 2; S.mode = "demo";
  $("btnActSkip").style.display = "none"; entrarToques(t("solfeo.ubicacion.titulo")); renderProg();
  const E = { cur: Math.min(NB - 1, arranqueUbic(r)), r: {}, n: 0, t0: Date.now() };
  await speak(t("solfeo.ubicacion.intro", { nombre: KID })); if (run !== S.run) return;
  while (true) {
    const R = E.r[E.cur] || (E.r[E.cur] = { a: 0, n: 0, estado: null, k: R_start(E.cur) });
    const prob = bandaDe(E.cur).filter(s => s.sonda), s = prob[(R.k + R.n) % prob.length];
    const it = ACTS_UBIC["u_" + s.type].make(s);
    const res = await new Promise(ok => { S.onDone = ok; ACTS_UBIC["u_" + s.type].jugar(run, it, null); });
    if (run !== S.run) return;
    E.n++; R.n++; if (res.miss === 0) R.a++;
    R.estado = evaluarTramo(R);
    const pasaTiempo = E.n >= UB.MAX_ITEMS || Date.now() - E.t0 > UB.MAX_MS;
    setBubble(t("solfeo.ubicacion.gracias")); await sleep(450); if (run !== S.run) return;
    if (!R.estado) { if (!pasaTiempo) continue; R.estado = R.a / R.n >= .66 ? "dudoso" : "no"; }
    const sig = pasaTiempo ? null : siguienteTramo(E);
    if (sig === null) break; E.cur = sig;
  }
  if (run !== S.run) return;
  S.mode = "done"; S.tap = null; S.check = false; S.onDone = null; $("btnActSkip").style.display = "";
  const ini = resultadoUbic(E), pend = { fecha: Date.now(), n: E.n, seg: Math.round((Date.now() - E.t0) / 1000), r: E.r, iniPropuesto: ini };
  const i = intakeDe(KID) || {}; i.ubicacionPend = pend; guardarIntake(KID, i);
  await speak(t("solfeo.ubicacion.fin", { nombre: KID }));
  if (run !== S.run) return;
  resetFlow(); goMenuIsla();
  gate(() => vistaResumen());
}

/* ============ PANTALLAS PARA ADULTOS (una sola capa, #slfOv) ============ */
const LS = { form: {}, ini: 0 };
const ov = () => $("slfOv");
function mostrarOv(html) { ov().querySelector(".slfCard").innerHTML = html; ov().classList.add("show"); ov().querySelector(".slfCard").scrollTop = 0; }
function ocultarOv() { const o = ov(); if (o) o.classList.remove("show"); }
const btn = (a, txt, extra = "") => `<button class="btn${extra}" data-a="${a}">${txt}</button>`;
const nombreBanda = b => t("solfeo.banda." + "b" + b);
function vistaBienvenida() {
  mostrarOv(`<h2>${esc(t("solfeo.bienvenida.titulo"))}</h2><p>${esc(t("solfeo.bienvenida.texto", { nombre: KID }))}</p>
    <div class="slfRow">${btn("bienvenidaSi", esc(t("solfeo.bienvenida.adulto")))}${btn("cerrar", esc(t("solfeo.bienvenida.despues")), " alt")}</div>`);
}
function vistaIntake() {
  const prev = intakeDe(KID); LS.form = prev ? Object.assign({ edad: prev.edad }, prev.resp || {}) : {};
  const grupo = (k, ops) => `<div class="slfQ"><b>${esc(t("solfeo.intake." + k + ".p"))}</b><div class="slfOpts">${ops.map(o => `<button class="slfBtn${String(LS.form[k]) === String(o.v) ? " sel" : ""}" data-a="resp" data-k="${k}" data-v="${o.v}">${esc(etiqueta(k, o.v))}</button>`).join("")}</div></div>`;
  const edades = D.INTAKE.edades.map(v => ({ v }));
  mostrarOv(`<h2>${esc(t("solfeo.intake.titulo", { nombre: KID }))}</h2><p>${esc(t("solfeo.intake.intro"))}</p>
    ${grupo("edad", edades)}${D.INTAKE.preguntas.map(p => grupo(p.id, p.opciones.map(o => ({ v: o.v })))).join("")}
    <p class="slfAviso" id="slfFalta"></p><div class="slfRow">${btn("guardarIntake", esc(t("solfeo.intake.guardar")))}${btn("cerrar", esc(t("solfeo.intake.cancelar")), " alt")}</div>`);
}
function listaSabidas(ids) { const arr = SKILLS.filter(s => ids.has(s.id)); return arr.length; }
function vistaSugerido() {
  const r = intakeDe(KID), k = reclamos(r.resp, r.edad), n = listaSabidas(k), sig = SKILLS.find(s => !k.has(s.id));
  const frase = n === 0 ? t("solfeo.intake.sugeridoCero", { nombre: KID, habilidad: SKILLS[0].name }) : t("solfeo.intake.sugerido", { nombre: KID, n, habilidad: sig ? sig.name : "–" });
  mostrarOv(`<h2>${esc(t("solfeo.menu.preguntas.t"))}</h2><p>${esc(frase)}</p><p class="slfAviso">${esc(t("solfeo.intake.aviso"))}</p>
    <div class="slfRow col">${btn("jugarUbic", esc(t("solfeo.intake.jugar")))}${btn("usarPunto", esc(t("solfeo.intake.usar")), " alt")}${btn("cerrar", esc(t("solfeo.intake.masTarde")), " alt")}</div>`);
}
function vistaResumen() {
  const r = intakeDe(KID), p = r && r.ubicacionPend; if (!p) return;
  if (LS.pendId !== p.fecha) { LS.pendId = p.fecha; LS.ini = p.iniPropuesto; }
  const ini = LS.ini, nSab = hastaBanda(ini).size, sig = SKILLS.find(s => !hastaBanda(ini).has(s.id));
  const fila = b => { const x = p.r[b]; return `<li><b>${esc(t("solfeo.ubicacion.fila", { n: b + 1, nombre: nombreBanda(b) }))}</b><br>${esc(x ? t("solfeo.ubicacion." + x.estado, { a: x.a, b: x.n }) : t("solfeo.ubicacion.sinPreguntar"))}</li>`; };
  mostrarOv(`<h2>${esc(t("solfeo.ubicacion.titResumen"))}</h2><p>${esc(t("solfeo.ubicacion.resumenTiempo", { n: p.n, min: Math.max(1, Math.round(p.seg / 60)) }))}</p>
    <ul class="slfLista">${range(0, NB - 1).map(fila).join("")}</ul>
    <p class="slfProp">${esc(nSab === 0 ? t("solfeo.ubicacion.propuestaCero") : t("solfeo.ubicacion.propuesta", { n: nSab, habilidad: sig ? sig.name : "–" }))}</p>
    <div class="slfRow">${ini > 0 ? btn("antes", esc(t("solfeo.ubicacion.antes")), " alt") : ""}${ini < NB - 1 ? btn("despues", esc(t("solfeo.ubicacion.despues")), " alt") : ""}</div>
    <p class="slfAviso">${esc(t("solfeo.intake.aviso"))}</p>
    <div class="slfRow">${btn("aceptarUbic", esc(t("solfeo.ubicacion.aceptar")))}${btn("descartarUbic", esc(t("solfeo.ubicacion.descartar")), " alt")}</div>`);
}
/* informe del punto de partida (también va al principio del informe general) */
function lineasInicio(kid) {
  const L = [], r = store.intake && store.intake[claveIntake(kid)]; if (!r || r.edad == null) return L;
  L.push(t("solfeo.informe.titulo"));
  if (r.resp) L.push(t("solfeo.informe.datos", { fecha: fechaCorta(r.fecha || Date.now()), edad: etiqueta("edad", r.edad), oido: r.resp.oido == null ? t("solfeo.informe.nose") : etiqueta("oido", r.resp.oido), piano: r.resp.piano == null ? t("solfeo.informe.nose") : etiqueta("piano", r.resp.piano), penta: r.resp.penta == null ? t("solfeo.informe.nose") : etiqueta("penta", r.resp.penta), ritmo: r.resp.ritmo == null ? t("solfeo.informe.nose") : etiqueta("ritmo", r.resp.ritmo) }));
  if (r.inicio) L.push(t("solfeo.informe.inicio", { n: r.inicio.n, origen: t("solfeo.informe.origen_" + r.inicio.origen), fecha: fechaCorta(r.inicio.fecha) }));
  if (r.ubicacion) { L.push(t("solfeo.informe.ubic", { fecha: fechaCorta(r.ubicacion.fecha), n: r.ubicacion.n })); range(0, NB - 1).forEach(b => { const x = r.ubicacion.r[b]; if (x) L.push(t("solfeo.informe.ubicBanda", { n: b + 1, nombre: nombreBanda(b), estado: t("solfeo.ubicacion." + x.estado, { a: x.a, b: x.n }) })); }); }
  return L;
}
function informeTexto() {
  const L = [], log = store.log[KID] || [];
  L.push(t("solfeo.informe.cabecera", { nombre: String(KID).toLocaleUpperCase(I18.meta().locale) }), t("solfeo.informe.fecha", { fecha: fechaCorta(Date.now()) }), "");
  const ini = lineasInicio(KID); if (ini.length) L.push(...ini, ""); else L.push(t("solfeo.informe.sinDatos"), "");
  L.push(t("solfeo.informe.habilidades"));
  const pc = a => a.length ? Math.round(100 * a.filter(Boolean).length / a.length) + "% (n=" + a.length + ")" : "–";
  SKILLS.forEach(s => {
    const ev = log.filter(e => e.s === s.id && e.k !== "check"), st = SK(s.id); if (!ev.length && !st.mast && !st.skip) return;
    L.push(t("solfeo.informe.hab", { name: s.name, estado: Gioval.dominio.pendiente(st) && !ev.length ? "saltada" : (st.mast ? "dom" : "prac"), edad: s.edad, banda: s.banda + 1 }));
    if (ev.length) { const first = ev.map(e => e.f); L.push(t("solfeo.informe.acc", { a: pc(first.slice(0, 5)), b: pc(first.slice(-5)) }), t("solfeo.informe.ret", { r: pc(ev.filter(e => e.g >= 1).map(e => e.o)) })); } else L.push(t("solfeo.informe.sinDatosHab"));
    Gioval.dominio.lineasInforme(s, st, ev).forEach(l => L.push(l));
  });
  L.push("", t("solfeo.informe.chequeos")); const ck = (store.checks[KID] || []).filter(c => c.p === "solfeo");
  if (!ck.length) L.push(t("solfeo.informe.sinChequeos")); ck.slice(-12).forEach(c => L.push("   " + c.d + ": " + c.ok + "/" + c.n + " (" + Math.round(100 * c.ok / c.n) + "%)"));
  L.push("", t("solfeo.informe.comoLeerlo")); return L.join("\n");
}
function vistaInforme() {
  mostrarOv(`<pre class="slfPre" id="slfPre">${esc(informeTexto())}</pre><div class="slfRow">${btn("copiar", esc(t("solfeo.informe.copiar")))}${btn("wa", esc(t("solfeo.informe.whatsapp")))}${btn("cambiar", esc(t("solfeo.informe.cambiar")), " alt")}${btn("cerrar", esc(t("solfeo.informe.cerrar")), " alt")}</div>`);
}
const ACC = {
  cerrar() { ocultarOv(); },
  bienvenidaSi() { gate(() => vistaIntake()); },
  resp(b) { LS.form[b.dataset.k] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; b.parentElement.querySelectorAll(".slfBtn").forEach(x => x.classList.toggle("sel", x === b)); const f = $("slfFalta"); if (f) f.textContent = ""; },
  guardarIntake() {
    const F = LS.form; if (["edad", ...D.INTAKE.preguntas.map(p => p.id)].some(k => F[k] == null)) { $("slfFalta").textContent = t("solfeo.intake.falta"); return; }
    const prev = intakeDe(KID) || {}, resp = {}; D.INTAKE.preguntas.forEach(p => { resp[p.id] = F[p.id] === 99 ? null : F[p.id]; });
    guardarIntake(KID, Object.assign({}, prev, { v: 1, fecha: Date.now(), edad: F.edad, resp }));
    vistaSugerido(); renderMenuIsla();
  },
  jugarUbic() { jugarUbicacion(); },
  usarPunto() {
    const r = intakeDe(KID), k = reclamos(r.resp, r.edad);
    const n = aplicarSaber(k, "preguntas", { ts: Date.now() }); r.inicio = { n: k.size, origen: "preguntas", fecha: Date.now(), claims: [...k] }; guardarIntake(KID, r); ocultarOv(); renderMenuIsla(); setBubble(t("solfeo.intake.listo"));
  },
  antes() { LS.ini = Math.max(0, LS.ini - 1); vistaResumen(); },
  despues() { LS.ini = Math.min(NB - 1, LS.ini + 1); vistaResumen(); },
  aceptarUbic() {
    const r = intakeDe(KID), p = r.ubicacionPend, ajustado = LS.ini !== p.iniPropuesto, k = hastaBanda(LS.ini);
    aplicarSaber(k, "ubicacion", { ts: p.fecha, n: p.n });
    r.ubicacion = { fecha: p.fecha, n: p.n, seg: p.seg, r: p.r, iniPropuesto: p.iniPropuesto }; delete r.ubicacionPend;
    r.inicio = { n: k.size, origen: ajustado ? "ajustado" : "ubicacion", fecha: Date.now(), banda: LS.ini }; guardarIntake(KID, r);
    ocultarOv(); renderMenuIsla(); setBubble(t("solfeo.ubicacion.aceptada"));
  },
  descartarUbic() { const r = intakeDe(KID); if (r) { delete r.ubicacionPend; guardarIntake(KID, r); } ocultarOv(); renderMenuIsla(); },
  copiar() { try { navigator.clipboard.writeText(informeTexto()); } catch (e) {} },
  wa() { window.open("https://wa.me/?text=" + encodeURIComponent(informeTexto()), "_blank"); },
  cambiar() { vistaIntake(); }
};

const DOM = {
  pantallas: `<div class="big slfOv" id="slfOv"><div class="slfCard"></div></div>`,
  panelPie: `<div style="margin-top:8px"><button class="btn alt" id="btnSlfInicio" style="padding:6px 14px;font-size:16px" data-i18n="solfeo.panel.boton">🎼 Leemos música: punto de partida</button><div class="psum" id="slfPanelInfo"></div></div>`
};
const VISTO = {};
function actualizarPanel() {
  const e = $("slfPanelInfo"); if (!e) return;
  const r = KID ? intakeDe(KID) : null;
  e.textContent = !KID ? "" : (!r ? t("solfeo.panel.sin_datos") : (r.inicio ? t("solfeo.panel.con_inicio", { n: r.inicio.n }) : (r.ubicacionPend ? t("solfeo.panel.pendiente") : t("solfeo.panel.sin_inicio"))));
}
function iniciar() {
  ov().addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && ACC[b.dataset.a]) ACC[b.dataset.a](b); });
  /* botón ▶ del dibujo: vuelve a sonar el ítem actual */
  $("actStage").addEventListener("click", e => {
    if (!e.target.closest("[data-slf=play]")) return; const T = S.tap; if (!T || S.mode !== "play") return;
    const A = ACTIVITIES[T.it.skill.type]; if (A && A.sonido) suena(A.sonido(T.it));
  });
  $("btnSlfInicio").onclick = () => { if (!KID) return; $("panel").classList.remove("show"); const r = intakeDe(KID); if (!r) vistaIntake(); else if (r.ubicacionPend) vistaResumen(); else vistaSugerido(); };
  Gioval.on("panel", actualizarPanel);
  Gioval.on("menu", p => {
    $("btnActSkip").style.display = ""; ocultarOv();
    if (!p || p.id !== "solfeo") return;
    if (!intakeDe(KID) && !VISTO[KID]) { VISTO[KID] = true; vistaBienvenida(); }
  });
}
function tarjetas(done) {
  const r = intakeDe(KID), out = [];
  if (!r || r.edad == null) out.push({ em: "📝", t: t("solfeo.menu.preguntas.t"), s: t("solfeo.menu.preguntas.s"), on: true, go: () => gate(() => vistaIntake()) });
  else if (r.ubicacionPend) out.push({ em: "📋", t: t("solfeo.menu.resultado.t"), s: t("solfeo.menu.resultado.s"), on: true, go: () => gate(() => vistaResumen()) });
  else out.push({ em: "🎯", t: t("solfeo.menu.ubicacion.t"), s: done ? t("solfeo.menu.manana") : t("solfeo.menu.ubicacion.s"), on: !done, go: () => jugarUbicacion() });
  out.push({ em: "📄", t: t("solfeo.menu.informe.t"), s: t("solfeo.menu.informe.s"), on: true, go: () => gate(() => vistaInforme()) });
  return out;
}

const TODAS = Object.assign({}, ACT, ACTS_UBIC);
Gioval.islas.registrar({
  id: "solfeo", get name() { return t("solfeo.nombre"); }, emoji: "🎼", get sub() { return t("solfeo.sub"); }, skills: SKILLS, tap: true, plain: true,
  instrumento: null, entradas: ["toque"], actividades: TODAS,
  dom: DOM, iniciar, tarjetas, informeInicio: lineasInicio,
  get outro() { return t("solfeo.outro"); }, get capTail() { return t("solfeo.cola_tope"); }, get notaInforme() { return t("solfeo.nota_informe"); }
});
/* el sonido de cada ítem arranca cuando termina de hablar la app (el registro de arriba ya definió jugar para cada tipo) */
Object.values(TODAS).forEach(a => {
  if (!a.sonido) return; const orig = a.jugar;
  a.jugar = async (run, it, ss) => { const p = orig(run, it, ss), T = S.tap; await p; if (T && S.tap === T && T.it === it && run === S.run) suena(a.sonido(it)); };
});
/* para las pruebas y las herramientas de depuración */
Gioval.solfeo.isla = { SKILLS, ACT, COL, NB, cerrar, reclamos, arranqueUbic, hastaBanda, evaluarTramo, resultadoUbic, siguienteTramo, aplicarSaber, intakeDe, informeTexto, lineasInicio, dePaso, nombre, genPatron, variantes, sonidoPatron, sonidoCompas, suena };
})();
