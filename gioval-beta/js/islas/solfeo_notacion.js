"use strict";
/* ============ LEEMOS MÚSICA: DIBUJO DE LA NOTACIÓN (SVG en línea, sin imágenes ni fuentes externas) ============
   Se carga ANTES de js/islas/solfeo.js. Acá no hay textos ni reglas de juego: solo
     · la regla PURA que dice dónde va cada nota en el pentagrama con clave de sol (posNota), y
     · funciones que devuelven texto SVG: pentagrama, ritmo en una línea, teclado de piano, figuras, silencios,
       sostenido/bemol, cifra de compás y algunos íconos.
   Cómo se mide: la distancia entre dos líneas del pentagrama es U = 10 unidades; la línea de ABAJO (Mi4) está en y = 40 y la de ARRIBA
   (Fa5) en y = 0. "Paso" = cuántos escalones (nota vecina) sobre el Mi4: Mi4 = 0, Fa4 = 1, Sol4 = 2 … Do5 = 5 … Fa5 = 8; Re4 = -1, Do4 = -2.
   Paso par = la nota está SOBRE una línea (o su rayita); paso impar = está en un ESPACIO. Cada paso son U/2 = 5 unidades hacia arriba.
   Las pruebas automáticas leen el atributo data-paso / cy de cada cabeza de nota y lo comparan con posNota(). */
Gioval.solfeo = Gioval.solfeo || {};
Gioval.solfeo.nota = (function () {
  const U = 10, TINTA = "#2b2350", MORADO = "#7c4dff";
  const IDX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };                 /* grado de la letra dentro de la octava */
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const LETRAS = ["C", "D", "E", "F", "G", "A", "B"];
  /* una nota es { l:"C".."B", o:octava (Do central = 4), a:-1|0|1 (bemol, natural, sostenido) } */
  const midi = n => 12 * (n.o + 1) + SEMI[n.l] + (n.a || 0);
  const NAT = m => { const l = LETRAS.find(x => SEMI[x] === m % 12); return l ? { l, o: Math.floor(m / 12) - 1, a: 0 } : null; };   /* nota natural (tecla blanca) de un número MIDI */
  const paso = n => 7 * n.o + IDX[n.l] - (7 * 4 + IDX.E);                       /* escalones sobre el Mi4 (línea de abajo) */
  const yPaso = p => 4 * U - p * U / 2;                                         /* coordenada y de ese escalón */
  /* ---- REGLA PURA: dónde va una nota ---- */
  function posNota(n) {
    const p = paso(n), enLinea = p % 2 === 0, dentro = p >= 0 && p <= 8;
    const rayitas = [];
    if (p <= -2) for (let q = -2; q >= p; q -= 2) rayitas.push(q);                /* Do4 y más graves: rayitas debajo */
    if (p >= 10) for (let q = 10; q <= p; q += 2) rayitas.push(q);                /* Sol5 y más agudas: rayitas arriba */
    const num = dentro ? (enLinea ? p / 2 + 1 : (p - 1) / 2 + 1) : null;          /* 1.ª..5.ª línea o 1.º..4.º espacio, contando desde abajo */
    return { paso: p, y: yPaso(p), tipo: enLinea ? "linea" : "espacio", dentro, num, rayitas: rayitas.map(yPaso), rayita: p <= -2 || p >= 10 };
  }

  /* ---- piezas sueltas ---- */
  const f = x => +(+x).toFixed(2);
  const svg = (vb, cuerpo, extra) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true" ${extra || ""}>${cuerpo}</svg>`;
  const lineas = (x0, x1, n) => { let s = ""; for (let i = 0; i < (n || 5); i++) s += `<line x1="${x0}" x2="${x1}" y1="${i * U}" y2="${i * U}" stroke="${TINTA}" stroke-width="1.1"/>`; return s; };
  /* clave de sol (dibujada con trazo; el espiral rodea la línea de Sol, la 2.ª desde abajo) */
  const clave = x => `<g transform="translate(${x},0) scale(${U})" fill="none" stroke="${TINTA}" stroke-width=".21" stroke-linecap="round" stroke-linejoin="round"><path d="M0.55,4.7 C0.5,5.8 -0.8,5.6 -0.7,4.6 M0.55,4.7 L0.25,-0.9 C0.2,-1.8 1.4,-1.9 1.5,-0.7 C1.6,0.5 0.4,1.3 -0.4,2.0 C-1.4,2.9 -1.2,4.4 0.2,4.3 C1.3,4.2 1.6,2.7 0.8,2.1 C0.1,1.6 -0.8,2.4 -0.3,3.2 C0,3.5 0.6,3.3 0.5,2.9"/><circle cx="-0.7" cy="4.7" r=".17" fill="${TINTA}" stroke="none"/></g>`;
  /* cabeza de nota: ovalada e inclinada; llena (negra, corchea) o hueca (blanca, redonda) */
  const cabeza = (x, y, o) => {
    o = o || {}; const c = o.color || TINTA, hueca = !!o.hueca, rx = o.redonda ? 7.4 : 6.2, ry = o.redonda ? 4.9 : 4.6;
    return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${rx}" ry="${ry}" transform="rotate(-18 ${f(x)} ${f(y)})" fill="${hueca ? "#fff" : c}" stroke="${c}" stroke-width="${hueca ? 2.3 : 1}"${o.fantasma ? ' opacity=".35"' : ""}${o.data || ""}/>`;
  };
  const palito = (x, y, arriba, c, largo) => { const L = largo || 3.4 * U, xs = arriba ? x + 5.6 : x - 5.6; return `<line x1="${f(xs)}" x2="${f(xs)}" y1="${f(y)}" y2="${f(arriba ? y - L : y + L)}" stroke="${c || TINTA}" stroke-width="1.7" stroke-linecap="round"/>`; };
  const banderin = (x, y, arriba, c) => { const xs = arriba ? x + 5.6 : x - 5.6, ye = arriba ? y - 3.4 * U : y + 3.4 * U; const s = arriba ? 1 : -1; return `<path d="M${f(xs)},${f(ye)} C${f(xs + 1)},${f(ye + s * 6)} ${f(xs + 9)},${f(ye + s * 8)} ${f(xs + 7)},${f(ye + s * 17)}" fill="none" stroke="${c || TINTA}" stroke-width="2.3" stroke-linecap="round"/>`; };
  const rayita = (x, y, c) => `<line x1="${f(x - 9.5)}" x2="${f(x + 9.5)}" y1="${f(y)}" y2="${f(y)}" stroke="${c || TINTA}" stroke-width="1.3"/>`;
  /* sostenido y bemol, centrados en (x, y) = altura de la nota */
  const sostenido = (x, y, c, k) => { k = k || 1; return `<g transform="translate(${f(x)},${f(y)}) scale(${k})" stroke="${c || TINTA}" fill="none" stroke-linecap="round"><path d="M-2.2,-8 V8.5 M2.4,-9 V7.5" stroke-width="1.5"/><path d="M-5,-1.8 L5.2,-4.2 M-5,3.6 L5.2,1.2" stroke-width="2.7"/></g>`; };
  const bemol = (x, y, c, k) => { k = k || 1; return `<g transform="translate(${f(x)},${f(y)}) scale(${k})" stroke="${c || TINTA}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-3,-11 V6" stroke-width="1.7"/><path d="M-3,6 C3,3.5 6,-0.5 3.2,-3.2 C1,-5 -1.8,-3.6 -3,-1.4" stroke-width="2.2"/></g>`; };
  /* silencios (centrados en x, y) */
  const silNegra = (x, y, c) => `<path transform="translate(${f(x)},${f(y)})" d="M-3,-13 L3.5,-5.5 L-2.5,0 L3,6.5 C-1.5,5.5 -4.5,8.5 -1,12.5" fill="none" stroke="${c || TINTA}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  const silCorchea = (x, y, c) => `<g transform="translate(${f(x)},${f(y)})" stroke="${c || TINTA}" fill="${c || TINTA}"><circle cx="-3" cy="-5" r="2.8" stroke="none"/><path d="M-3,-5 C1,-6 3,-8 4,-9 L-2.5,11" fill="none" stroke-width="2.4" stroke-linecap="round"/></g>`;
  const compasNum = (x, a, b) => `<g font-family="'Trebuchet MS',Verdana,sans-serif" font-weight="900" font-size="23" fill="${TINTA}" text-anchor="middle"><text x="${x}" y="18.5">${a}</text><text x="${x}" y="38.5">${b}</text></g>`;

  /* ============ PENTAGRAMA ============
     items: [{ n:{l,o,a}, fig:"T"|"H"|"W" (negra, blanca, redonda; por defecto T), color, fantasma, rot:"texto bajo la nota", hueco:true ("?") , es:"clase" }]
     opc: { clave:true, compas:[a,b], ancho (mínimo), sp:espacio entre notas, mini:true (sin clave) }
     Devuelve { svg, ancho }.  Cada cabeza lleva data-paso, data-y y data-midi para las pruebas. */
  function pentagrama(items, opc) {
    opc = opc || {}; const sp = opc.sp || 34, mini = !!opc.mini, conClave = opc.clave !== false && !mini;
    let x = mini ? 22 : (conClave ? 58 : 26); if (opc.compas && !mini) x += 26;   /* deja lugar para la clave, el compás y un sostenido/bemol antes de la 1.ª nota */
    let cuerpo = "", marcas = "";
    const xs = [];
    items.forEach((it, i) => { xs.push(x + (it.dx || 0)); x += (it.sp || sp); });
    const W = Math.max(opc.ancho || 0, x + (mini ? 6 : 10));
    const desp = (W - x) / 2;   /* centrar lo que sobra */
    if (conClave) cuerpo += clave(18);
    if (opc.compas && !mini) cuerpo += compasNum(conClave ? 62 : 22, opc.compas[0], opc.compas[1]);
    items.forEach((it, i) => {
      const cx = xs[i] + (items.length ? desp : 0); const n = it.n; if (!n) return;
      const P = posNota(n), c = it.color || TINTA, y = P.y;
      if (it.hueco) { marcas += `<rect x="${f(cx - 13)}" y="${f(y - 11)}" width="26" height="22" rx="6" fill="#ffe88a" stroke="#ff9f1c" stroke-width="2" stroke-dasharray="4 3"/><text x="${f(cx)}" y="${f(y + 7)}" font-family="'Trebuchet MS',sans-serif" font-weight="900" font-size="19" fill="#ff9f1c" text-anchor="middle">?</text>`; return; }
      P.rayitas.forEach(ry => { cuerpo += rayita(cx, ry, it.fantasma ? "#b8aee0" : TINTA); });
      if (n.a) cuerpo += (n.a > 0 ? sostenido : bemol)(cx - 15, y, c);
      const fig = it.fig || "T", hueca = fig === "H" || fig === "W";
      const d = ` data-paso="${P.paso}" data-y="${f(y)}" data-midi="${midi(n)}" data-tipo="${P.tipo}"`;
      cuerpo += cabeza(cx, y, { color: c, hueca, redonda: fig === "W", fantasma: it.fantasma, data: d });
      if (fig !== "W" && !it.fantasma) cuerpo += palito(cx, y, P.paso < 4, c);
      if (it.rot) marcas += `<text x="${f(cx)}" y="${f(opc.yRot || 66)}" font-family="'Trebuchet MS',sans-serif" font-weight="800" font-size="${it.rotTam || 13}" fill="${it.rotColor || MORADO}" text-anchor="middle">${it.rot}</text>`;
    });
    return { svg: svg(`0 -24 ${f(W)} 92`, lineas(4, W - 4) + cuerpo + marcas, 'class="slfSvg"'), ancho: W };
  }

  /* ============ RITMO EN UNA LÍNEA (pulsos de 36 unidades) ============
     fichas: ["T","TT","S","H","W"] (negra, dos corcheas, silencio de negra, blanca, redonda); cada una ocupa su duración en pulsos (H = 2, W = 4).
     opc: { numeros:true (1 2 3 4 abajo), compas:[a,b], plano:true (sin compás ni barra final), color } */
  const DUR = { T: 1, TT: 1, S: 1, H: 2, W: 4 };
  const PULSO = 36;
  function ritmo(fichas, opc) {
    opc = opc || {}; const c = opc.color || TINTA, yl = 0;
    let x = 12; let cuerpo = "", num = "";
    if (opc.compas) { cuerpo += compasNum(18, opc.compas[0], opc.compas[1]).replace(/y="18.5"/, 'y="9"').replace(/y="38.5"/, 'y="29"'); x = 38; }
    let pulso = 0;
    fichas.forEach(k => {
      if (k === "|") { cuerpo += `<line x1="${f(x - 4)}" x2="${f(x - 4)}" y1="-14" y2="14" stroke="${TINTA}" stroke-width="2.4"/>`; x += 12; if (opc.numeros) pulso = 0; return; }
      const d = opc.corto ? 1 : DUR[k], cx = x + (d * PULSO) / 2 - 6;   /* centro de la ficha */
      const cxn = x + 14;
      if (k === "T") cuerpo += cabeza(cxn, yl, { color: c }) + palito(cxn, yl, true, c, 28);
      else if (k === "S") cuerpo += silNegra(cxn, yl - 1, c);
      else if (k === "H") cuerpo += cabeza(cxn, yl, { color: c, hueca: true }) + palito(cxn, yl, true, c, 28);
      else if (k === "W") cuerpo += cabeza(cxn, yl, { color: c, hueca: true, redonda: true });
      else if (k === "TT") { const x2 = cxn + 18; cuerpo += cabeza(cxn, yl, { color: c }) + cabeza(x2, yl, { color: c }) + palito(cxn, yl, true, c, 28) + palito(x2, yl, true, c, 28) + `<line x1="${f(cxn + 5.6)}" x2="${f(x2 + 5.6)}" y1="${yl - 28}" y2="${yl - 28}" stroke="${c}" stroke-width="5" stroke-linecap="butt"/>`; }
      if (opc.numeros) for (let i = 0; i < d; i++) num += `<text x="${f(x + i * PULSO + 14)}" y="30" font-family="'Trebuchet MS',sans-serif" font-weight="800" font-size="13" fill="${MORADO}" text-anchor="middle">${pulso + i + 1}</text>`;
      pulso += d; x += d * PULSO;
    });
    const W = Math.max(opc.ancho || 0, x + (opc.plano ? 4 : 16));
    const barras = opc.plano ? "" : `<line x1="${f(W - 6)}" x2="${f(W - 6)}" y1="-14" y2="14" stroke="${TINTA}" stroke-width="2.4"/>`;
    return { svg: svg(`0 -36 ${f(W)} 76`, `<line x1="2" x2="${f(W - 2)}" y1="0" y2="0" stroke="${TINTA}" stroke-width="1.3"/>${cuerpo}${num}${barras}`, 'class="slfSvg"'), ancho: W };
  }
  /* una sola figura grande (para "¿cómo se llama?" y "¿cuánto dura?") */
  function figura(k, color) {
    const r = ritmo([k], { plano: true, corto: true, color });
    return r.svg.replace(/viewBox="[^"]+"/, k === "TT" ? 'viewBox="2 -40 56 78"' : (k === "W" ? 'viewBox="2 -22 34 44"' : 'viewBox="2 -40 36 78"'));
  }

  /* ============ TECLADO ============
     opc: { desde: midi de la primera tecla blanca, blancas: cantidad, resaltar: [midi], colores: {midi:color}, etiquetas:{midi:"Do"} } */
  function teclado(opc) {
    const bl = []; let m = opc.desde; while (bl.length < opc.blancas) { if ([1, 3, 6, 8, 10].indexOf(m % 12) < 0) bl.push(m); m++; }
    const kw = 22, kh = 78, res = opc.resaltar || [], col = opc.colores || {}, H = res.length ? "#ffd23f" : "#fff";
    let s = "";
    bl.forEach((mm, i) => {
      const on = res.indexOf(mm) >= 0; s += `<rect x="${i * kw + 1}" y="1" width="${kw - 2}" height="${kh}" rx="3.5" fill="${on ? (col[mm] || "#ffd23f") : "#fff"}" stroke="${TINTA}" stroke-width="1.6" data-midi="${mm}"${on ? ' data-res="1"' : ""}/>`;
      if (opc.etiquetas && opc.etiquetas[mm]) s += `<text x="${i * kw + kw / 2}" y="${kh - 6}" font-family="'Trebuchet MS',sans-serif" font-weight="900" font-size="11" fill="${TINTA}" text-anchor="middle">${opc.etiquetas[mm]}</text>`;
    });
    bl.forEach((mm, i) => {
      const nx = mm + 1; if ([1, 3, 6, 8, 10].indexOf(nx % 12) < 0 || i === bl.length - 1) return;
      const on = res.indexOf(nx) >= 0; s += `<rect x="${(i + 1) * kw - 6.5}" y="1" width="13" height="${kh * 0.6}" rx="2.5" fill="${on ? (col[nx] || "#ffd23f") : TINTA}" stroke="${TINTA}" stroke-width="1.4" data-midi="${nx}"${on ? ' data-res="1"' : ""}/>`;
    });
    if (opc.flecha != null) { const i = bl.indexOf(opc.flecha); if (i >= 0) s += `<path d="M${i * kw + kw / 2},${kh + 14} l-6,9 h12 z" fill="${MORADO}"/>`; }
    return svg(`0 0 ${bl.length * kw} ${kh + (opc.flecha != null ? 26 : 4)}`, s, 'class="slfSvg slfKb"');
  }

  /* ============ íconos para los más chicos ============ */
  const barras = igual => svg("0 0 80 60", `<rect x="14" y="${igual ? 14 : 8}" width="20" height="${igual ? 38 : 44}" rx="6" fill="${MORADO}"/><rect x="46" y="${igual ? 14 : 30}" width="20" height="${igual ? 38 : 22}" rx="6" fill="${igual ? MORADO : "#ff9f1c"}"/>`, 'class="slfIco"');
  const puntos = parejo => { const xs = parejo ? [8, 24, 40, 56, 72] : [6, 18, 48, 56, 76]; return svg("0 0 84 40", `<line x1="2" x2="82" y1="20" y2="20" stroke="#cfc6f5" stroke-width="3" stroke-linecap="round"/>` + xs.map(x => `<circle cx="${x}" cy="20" r="6.5" fill="${parejo ? "#4cc86a" : "#ff5a5f"}"/>`).join(""), 'class="slfIco"'); };
  const simbolo = (k, color) => svg("-12 -16 24 32", (k === "sos" ? sostenido : bemol)(0, 0, color || TINTA, 1.15), 'class="slfSvg slfSim"');
  const flecha = sube => svg("0 0 60 70", `<path d="M30,${sube ? 10 : 60} V${sube ? 56 : 14}" stroke="${sube ? "#4cc86a" : "#ff5a5f"}" stroke-width="9" stroke-linecap="round"/><path d="M${sube ? "12,30 L30,8 L48,30" : "12,40 L30,62 L48,40"}" fill="none" stroke="${sube ? "#4cc86a" : "#ff5a5f"}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`, 'class="slfIco"');
  /* línea o espacio (para los botones) */
  const icoLinea = () => svg("0 0 80 40", `<rect x="4" y="4" width="72" height="3" fill="${TINTA}"/><rect x="4" y="33" width="72" height="3" fill="${TINTA}"/><rect x="4" y="17" width="72" height="7" rx="2" fill="${MORADO}"/>`, 'class="slfIco"');
  const icoEspacio = () => svg("0 0 80 40", `<rect x="4" y="2" width="72" height="3" fill="${TINTA}"/><rect x="4" y="35" width="72" height="3" fill="${TINTA}"/><rect x="4" y="7" width="72" height="26" rx="3" fill="#ffd23f" opacity=".85"/>`, 'class="slfIco"');
  const cifraCompas = (a, b) => svg("0 -4 40 48", compasNum(20, a, b), 'class="slfSvg slfCif"');
  const botonPlay = () => svg("0 0 80 80", `<circle cx="40" cy="40" r="36" fill="${MORADO}"/><path d="M31,24 L58,40 L31,56 z" fill="#fff"/>`, 'class="slfIco"');

  return { U, TINTA, MORADO, LETRAS, SEMI, DUR, PULSO, midi, NAT, paso, yPaso, posNota, pentagrama, ritmo, figura, teclado, cabeza, palito, clave, sostenido, bemol, silNegra, silCorchea,
    barras, puntos, simbolo, flecha, icoLinea, icoEspacio, cifraCompas, botonPlay, svg };
})();
