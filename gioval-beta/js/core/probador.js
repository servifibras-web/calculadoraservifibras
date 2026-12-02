"use strict";
/* ============ PROBADOR DEL MICRÓFONO (probador.html) ============
   Página aparte, de un toque, para probar la detección de notas con un piano de verdad (ver docs/ENTRADAS_Y_SONIDO.md, "Probador del micrófono").
   Usa el MISMO proveedor que el juego (js/core/entrada/microfono.js): lo que se ve acá es lo que recibiría la isla Música.
   No guarda nada ni manda nada a ningún lado, con una sola excepción: la AFINACIÓN del piano ("Tocá un La", "Volver a cero" y el ajuste
   automático) queda guardada en este aparato, exactamente igual que en el panel de adultos (es la misma clave).
   Muestra: la última nota detectada (grande), su frecuencia y su desvío en cents, lo que mide el micrófono ahora mismo, el volumen contra el
   mínimo, el motivo cuando se ignora un sonido, y un registro de las últimas 12 detecciones (y de los últimos 12 sonidos ignorados).
   "Copiar resultado" arma un texto simple con todo eso para pegarlo en un chat. */
(function () {
  const mic = Gioval.entrada.proveedores.microfono;
  const MAX = 12;
  const P = { det: [], ign: [], nivel: [], visto: 0, error: null, pidiendo: false, wake: null, ultimaVista: null };

  /* ---------- ayudas de formato ---------- */
  const midiName = m => Gioval.i18n.nombreNota(m);
  const oct = m => Math.floor(m / 12) - 1;
  const nombre = m => midiName(m) + " " + oct(m);                       /* Do 4 = Do central (MIDI 60) */
  const num = (x, d) => x == null ? "–" : x.toLocaleString(Gioval.i18n.meta().locale, { maximumFractionDigits: d, minimumFractionDigits: d });
  const plano = (x, d) => x == null ? "–" : (+x).toFixed(d);             /* con punto decimal: para el informe (se pega en un chat) */
  const signo = c => (c > 0 ? "+" : c < 0 ? "-" : "") + Math.abs(c);
  const hora = ts => new Date(ts).toTimeString().slice(0, 8);
  const textoDesvio = c => Math.abs(c) < 5 ? t("musica.vivo.afinada") : t(c > 0 ? "musica.vivo.aguda" : "musica.vivo.grave", { c: Math.abs(c) });
  const flecha = c => Math.abs(c) < 5 ? "✓ " : (c > 0 ? "⬆ " : "⬇ ");
  const umbral = () => (+$("pbSens").value) / 1000;
  const nivelMax = (now, ms) => P.nivel.reduce((a, x) => now - x.t <= ms ? Math.max(a, x.rms) : a, 0);
  const vol = rms => Math.round(rms * 1000);
  const motivoTxt = (m, hz) => t("probador.motivo_corto." + m, { hz: num(hz, 0) });

  /* ---------- lectura ---------- */
  function pintar() {
    const V = mic.vivo, ahora = performance.now(), u = P.det[P.det.length - 1];
    if (u) {
      $("pbNota").textContent = nombre(u.midi);
      $("pbHz").textContent = t("probador.hz", { hz: num(u.hz, 1) });
      $("pbDesvio").textContent = flecha(u.cents) + textoDesvio(u.cents);
      $("pbNota").classList.add("hay");
    } else {
      $("pbNota").textContent = "–"; $("pbNota").classList.remove("hay");
      $("pbHz").textContent = ""; $("pbDesvio").textContent = t("probador.nada");
    }
    $("pbUltima").style.visibility = u ? "visible" : "hidden";
    /* lo que mide el micrófono ahora mismo (sin esperar a que haya "una nota"): ayuda a entender por qué no se detecta */
    $("pbVivo").textContent = mic.activo && V.midi != null
      ? t("probador.vivo", { nota: nombre(V.midi), hz: num(V.hz, 1), desvio: textoDesvio(V.cents) })
      : t("probador.vivo_nada");
    $("pbEstado").textContent = mic.activo ? t("musica.vivo.estado.escuchando") : (P.pidiendo ? t("probador.estado.pidiendo") : t("probador.estado.apagado"));
    const thr = (mic.activo && V.umbral) || umbral();
    $("pbNivel").style.width = Math.min(100, (mic.activo ? V.rms : 0) * 600) + "%";
    $("pbUmbral").style.left = Math.min(100, thr * 600) + "%";
    $("pbNivelTxt").textContent = t("musica.vivo.volumen", { v: num((mic.activo ? V.rms : 0) * 1000, 0), m: num(thr * 1000, 0) });
    const mo = $("pbMotivo"); let txt = "";
    if (mic.activo && V.motivo && ahora - V.motivoT < 5000) txt = t("musica.motivo." + V.motivo, { hz: num(V.fueraHz, 0) });
    mo.textContent = txt; mo.classList.toggle("oculto", !txt);
    const b = $("pbStart"); b.textContent = t(mic.activo ? "probador.detener" : "probador.empezar"); b.classList.toggle("on", !!mic.activo);
  }

  function pintarLog() {
    const filas = P.det.map(d => Object.assign({ tipo: "nota" }, d)).concat(P.ign.map(d => Object.assign({ tipo: "ign" }, d))).sort((a, b) => b.ts - a.ts);
    const ol = $("pbLog"); ol.innerHTML = "";
    if (!filas.length) { const li = document.createElement("li"); li.className = "vacio"; li.textContent = t("probador.log.vacio"); ol.appendChild(li); return; }
    filas.forEach(f => {
      const li = document.createElement("li"); li.className = f.tipo;
      const h = document.createElement("span"); h.className = "hora"; h.textContent = hora(f.ts);
      const x = document.createElement("span"); x.className = "fila";
      x.textContent = f.tipo === "nota"
        ? t("probador.log.fila", { nota: nombre(f.midi), hz: num(f.hz, 1), desvio: textoDesvio(f.cents), v: vol(f.v) })
        : t("probador.log.fila_ign", { motivo: motivoTxt(f.motivo, f.hz), v: vol(f.v) });
      li.appendChild(h); li.appendChild(x); ol.appendChild(li);
    });
  }

  /* cada cuadro (~30 ms) el proveedor avisa qué ve: se anota el volumen reciente y los sonidos que ignoró */
  function diagnostico(V) {
    const now = performance.now();
    P.nivel.push({ t: now, rms: V.rms }); while (P.nivel.length && now - P.nivel[0].t > 800) P.nivel.shift();
    if (V.motivo && V.motivoT !== P.visto) {
      P.visto = V.motivoT;
      P.ign.push({ ts: Date.now(), motivo: V.motivo, hz: V.fueraHz || null, v: nivelMax(now, 500) }); if (P.ign.length > MAX) P.ign.shift();
      pintarLog();
    }
    pintar();
  }
  /* cada nota que el proveedor le entregaría al juego */
  Gioval.entrada.suscribir("nota", ev => {
    const now = performance.now(), crudo = Math.round(ev.midiFloat);
    P.det.push({ ts: Date.now(), midi: ev.midi, hz: ev.hz, cents: ev.cents, crudo: { midi: crudo, cents: Math.round((ev.midiFloat - crudo) * 100) }, afin: ev.afinacion || 0, v: nivelMax(now, 500) });
    if (P.det.length > MAX) P.det.shift();
    const n = $("pbNota"); n.classList.remove("nuevo"); void n.offsetWidth; n.classList.add("nuevo");
    pintarLog(); pintar();
  });

  /* ---------- encender / apagar ---------- */
  function mostrarError(clave, p) {
    const e = $("pbError"); e.textContent = clave ? t(clave, p) : ""; e.classList.toggle("oculto", !clave);
  }
  async function pedirPantalla() { try { if (navigator.wakeLock && !P.wake) { P.wake = await navigator.wakeLock.request("screen"); P.wake.addEventListener("release", () => { P.wake = null; }); } } catch (e) {} }
  function soltarPantalla() { try { if (P.wake) P.wake.release(); } catch (e) {} P.wake = null; }
  const OPTS = {
    umbral,
    diagnostico,
    envivo: () => true,
    alEncender: () => { P.error = null; P.pidiendo = false; mostrarError(null); pedirPantalla(); pintar(); },
    alApagar: () => { P.pidiendo = false; soltarPantalla(); pintar(); },
    alAfinar: () => pintarAfinacion(),
    alError: e => {
      P.pidiendo = false; const n = (e && e.name) || "error"; P.error = n;
      mostrarError(/NotAllowed|Security|Permission/i.test(n) ? "probador.error.permiso" : (/NotFound|Overconstrained|DevicesNotFound/i.test(n) ? "probador.error.sin_mic" : "probador.error.otro"), { error: n });
      pintar();
    },
  };
  async function encender() {
    mostrarError(null); P.error = null;
    if (!mic.disponible()) { P.error = "sin_getUserMedia"; mostrarError("probador.error.sin_mic"); pintar(); return; }
    P.pidiendo = true; pintar();
    try { ensureCtx(); } catch (e) { OPTS.alError(e); return; }
    await mic.iniciar(OPTS);
  }
  function apagar() { mic.detener(); }
  $("pbStart").onclick = () => { if (mic.activo) apagar(); else encender(); };
  window.addEventListener("pagehide", () => { if (mic.activo) apagar(); });

  /* ---------- sensibilidad ---------- */
  $("pbSens").oninput = e => { $("pbSensVal").textContent = e.target.value; pintar(); };
  $("pbSensVal").textContent = $("pbSens").value;

  /* ---------- afinación del piano (mismas funciones y textos que el panel de adultos de Música) ---------- */
  const textoAfinacion = () => {
    const c = mic.afinacion(); let h = Math.abs(c) < 1 ? t("musica.afin.valor0") : t("musica.afin.valor", { c: num(Math.abs(c), 0), dir: t(c < 0 ? "musica.afin.grave" : "musica.afin.aguda") });
    return h + " " + t(mic.afinacionManual() ? "musica.afin.manual" : (mic.afinacionAuto() ? "musica.afin.auto_si" : "musica.afin.auto_no"));
  };
  function pintarAfinacion() { $("pbAfinInfo").textContent = textoAfinacion(); $("pbAfinAuto").checked = mic.afinacionAuto(); }
  function msgAfin(txt) { const m = $("pbAfinMsg"); m.textContent = txt; m.classList.toggle("oculto", !txt); }
  async function calibrarLa() {
    msgAfin(t("musica.afin.esperando")); ensureCtx();
    if (!mic.activo) await encender();
    if (!mic.activo) { msgAfin(""); return; }
    const r = await mic.calibrarLa();
    if (r.ok) msgAfin(t(Math.abs(r.afinacion) < 1 ? "musica.afin.listo_cero" : "musica.afin.listo", { c: num(Math.abs(r.afinacion), 0), dir: t(r.afinacion < 0 ? "musica.afin.grave" : "musica.afin.aguda") }) + (r.limitada ? " " + t("musica.afin.limitada") : ""));
    else if (r.motivo === "no_es_la") msgAfin(t("musica.afin.no_es_la", { nota: nombre(r.escuche) }));
    else if (r.motivo === "tiempo") msgAfin(t("musica.afin.tiempo"));
    else if (r.motivo === "sin_nota") msgAfin(t("musica.afin.sin_nota"));
    else msgAfin("");
    pintarAfinacion();
  }
  $("pbAfinLa").onclick = () => calibrarLa();
  $("pbAfinCero").onclick = () => { mic.reiniciarAfinacion(); msgAfin(t("musica.afin.reiniciada")); pintarAfinacion(); };
  $("pbAfinAuto").onchange = e => { mic.afinacionAuto(e.target.checked); pintarAfinacion(); };

  /* ---------- el informe para pegar en un chat ---------- */
  function informe() {
    const hz0 = typeof ctx !== "undefined" && ctx ? ctx.sampleRate : "?", c = mic.afinacion();
    const modo = mic.afinacionManual() ? "manual" : (mic.afinacionAuto() ? "auto" : "apagada");
    const L = [];
    L.push(t("probador.rep.titulo"));
    L.push(t("probador.rep.version", { version: self.GIOVAL_VERSION, fecha: new Date().toLocaleString("sv-SE") }));
    L.push(t("probador.rep.aparato", { ua: navigator.userAgent }));
    L.push(t("probador.rep.pantalla", { ancho: innerWidth, alto: innerHeight, idioma: Gioval.i18n.actual }));
    L.push(t("probador.rep.muestreo", { sr: hz0 }));
    L.push(t("probador.rep.sensibilidad", { m: +$("pbSens").value }));
    L.push(t("probador.rep.afinacion", { c: signo(Math.round(c * 10) / 10), modo: t("probador.rep.modo." + modo) }));
    L.push(mic.activo ? t("probador.rep.mic.encendido") : (P.error ? t("probador.rep.mic.error", { error: P.error }) : t("probador.rep.mic.apagado")));
    L.push("");
    L.push(t("probador.rep.det_titulo", { n: P.det.length }));
    if (!P.det.length) L.push(t("probador.rep.nada"));
    P.det.forEach((d, i) => L.push(t("probador.rep.det", { i: i + 1, hora: hora(d.ts), nota: nombre(d.midi), midi: d.midi, hz: plano(d.hz, 1), c: signo(d.cents), crudo: nombre(d.crudo.midi) + " " + signo(d.crudo.cents), afin: signo(Math.round(d.afin)), v: vol(d.v) })));
    L.push("");
    L.push(t("probador.rep.ign_titulo", { n: P.ign.length }));
    if (!P.ign.length) L.push(t("probador.rep.nada"));
    P.ign.forEach((d, i) => L.push(t("probador.rep.ign", { i: i + 1, hora: hora(d.ts), motivo: d.motivo + (d.hz ? " " + plano(d.hz, 0) + " Hz" : ""), v: vol(d.v) })));
    L.push("");
    L.push(t("probador.rep.nota_pie"));
    return L.join("\n");
  }

  /* ---------- copiar / compartir ---------- */
  let avisoT = 0;
  function aviso(txt) { const a = $("pbAviso"); a.textContent = txt; a.classList.add("show"); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove("show"), 3500); }
  function copiarViejo(txt) {
    let ok = false;
    try {
      const ta = document.createElement("textarea"); ta.value = txt; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0"; document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, txt.length); ok = !!document.execCommand("copy"); ta.remove();
    } catch (e) {}
    return ok;
  }
  function abrirManual(txt) {
    const ta = $("pbCopiaTxt"); ta.value = txt; $("pbCopiaBox").classList.add("show");
    setTimeout(() => { ta.focus(); ta.select(); try { ta.setSelectionRange(0, txt.length); } catch (e) {} }, 60);
  }
  async function copiar() {
    const txt = informe(); let ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(txt); ok = true; } } catch (e) {}
    if (!ok) ok = copiarViejo(txt);
    if (ok) aviso(t("probador.copiado")); else abrirManual(txt);
  }
  async function compartir() {
    try { await navigator.share({ title: t("probador.titulo"), text: informe() }); } catch (e) { /* cerró el menú de compartir: no es un error */ }
  }
  $("pbCopiar").onclick = copiar;
  if (typeof navigator.share === "function") { $("pbCompartir").classList.remove("oculto"); $("pbCompartir").onclick = compartir; }
  $("pbLimpiar").onclick = () => { P.det = []; P.ign = []; pintarLog(); pintar(); };
  $("pbCopiaCerrar").onclick = () => $("pbCopiaBox").classList.remove("show");
  $("pbCopiaSel").onclick = () => { const ta = $("pbCopiaTxt"); ta.focus(); ta.select(); try { ta.setSelectionRange(0, ta.value.length); } catch (e) {} };

  /* ---------- volver ---------- */
  $("pbVolver").onclick = () => { if (mic.activo) apagar(); location.href = "index.html"; };

  /* ---------- arranque ---------- */
  Gioval.i18n.usar(Gioval.i18n.delAparato());
  document.title = t("probador.titulo");
  pintarAfinacion(); pintarLog(); pintar();
  Gioval.probador = { informe, estado: P };
  Gioval.listo = true;
})();
