# Isla "Leemos música" (lectura musical): qué hace, cómo está armada y qué falta revisar

Es una isla nueva del mapa, con el ícono 🎼 y el nombre "Leemos música". Enseña a **leer música**: oír y comparar sonidos, ubicar notas en el pentagrama y en el piano, leer ritmos escritos, compases, sostenidos y bemoles, la escala de Do mayor e intervalos. **Todo se contesta tocando la pantalla** (no usa el micrófono ni escucha al chico tocar). Cómo toca el piano lo siguen viendo las islas Música y Ritmo y, sobre todo, su profe.

Usa el mismo motor que Números y Letras, así que se comporta igual: ayudas que se van retirando, repaso espaciado, chequeo semanal sin ayuda, tope diario, "Ya sabe hasta…", preguntas para adultos con juego de ubicación corto, salto por dominio rápido e informe para adultos.

> **Importante, para no engañarnos:** las **edades** de cada escalón, el **orden** de las habilidades y los **tiempos** que se consideran "respuesta rápida" son **estimaciones mías de diseño**. **No** fueron validados con chicos ni con una persona docente de música. Hay que mirarlos con el uso real y ajustarlos (se cambian en un solo archivo, ver "Cómo se cambia algo"). Tampoco se probó con chicos ni en celulares o tablets de verdad: solo en pantallas simuladas de computadora.

## Cómo es la escalera (28 habilidades en 10 bandas)

Una "banda" es más o menos un paso de edad. La edad es **orientativa y nunca limita**: cada chico avanza a su ritmo. Cada habilidad se abre cuando se domina la anterior que la necesita.

| Banda | Edad típica (estimada) | Habilidades | Cómo se contesta |
|---|---|---|---|
| 1 | 4 | Sonidos **altos y bajos** (pajarito / elefante), sonidos **fuertes y suaves** | oír y tocar la respuesta |
| 2 | 4 | **Alto, medio y bajo**; **lento y rápido** | oír y tocar |
| 3 | 4 | Sonidos **iguales o distintos**; notas **arriba y abajo** del pentagrama (posición); **pulso parejito** o desparejo | oír / mirar y tocar |
| 4 | 5 | **Do, Re y Mi** y luego **Fa y Sol** en el piano (se pinta una tecla y se elige el nombre) | mirar y tocar |
| 5 | 5 | **Do, Mi y Sol en el pentagrama** (clave de sol); del pentagrama a la **tecla del piano** | mirar y tocar |
| 6 | 6 | **Do-Re-Mi**, **Fa-Sol**; saber si la nota está en una **línea o en un espacio** | mirar y tocar |
| 7 | 6 | **La, Si y Do alto**; **todas las notas del Do al Do alto** | mirar y tocar |
| 8 | 6 | **Negra, dos corcheas y silencio** (ta, ti-ti, shh); **leer ritmos de 4 pulsos**; **oír un ritmo y encontrar cuál está escrito** | mirar / oír y tocar |
| 9 | 7 | **Blanca y redonda**; cuántos pulsos dura cada figura; **compás 2/4, 3/4 y 4/4** (leer y oír) | mirar / oír y tocar |
| 10 | 7 a 8 | **Sostenidos y bemoles** (nombre, símbolo y tecla del piano); **escala de Do mayor** (¿qué nota falta?); intervalos **"sube o baja"** y **"cuánto"** (segunda a quinta) | mirar / oír y tocar |

Cosas de diseño que conviene saber:

- **Leer ritmo no obliga a leer notas** y viceversa. El ritmo (banda 8) se abre cuando se dominó el pulso y Do-Re-Mi-Fa-Sol; pero lo de **7 años o más** con notas (sostenidos, escala, intervalos) pide **las dos cosas**: todas las notas y los ritmos.
- Las notas se nombran **Do-Re-Mi** en español y **C-D-E** en inglés (igual que en la isla Música). Las sílabas de ritmo (ta, ti-ti, shh, ta-a, ta-a-a-a) son las del método Kodály, de dominio público, las mismas que usa la isla Ritmo.
- Las notas del pentagrama están **dibujadas en la pantalla** (no son imágenes): la clave de sol, las 5 líneas, la rayita corta del Do central y los sostenidos y bemoles. Las respuestas de color (Do rojo, Re naranja, Mi amarillo…) son las mismas de la isla Música y se **sacan** a medida que el chico aprende (ayuda 0 → 2).
- **Alto y bajo** (y no "agudo y grave"): para los más chicos usamos las palabras que ya conocen. En el código la clave interna sigue siendo `agudo/grave`, solo cambia lo que se lee. Si la profe prefiere "agudo/grave", se cambia en `solfeo.tono.*` del archivo de datos.
- No hay audios grabados: los sonidos salen del mismo módulo de sonido que ya usa la app (notas sueltas). Se oyen **después** de que la app termina de hablar y se repiten con el botón ▶.

## Qué ve el chico

Las pantallas usan lo mismo que Números y Letras: la pregunta se dice en voz alta y aparece en el globito, el dibujo grande arriba y las respuestas abajo en botones grandes (de al menos 48 px). Si se equivoca: primero un gesto amable, luego una **pista que saca una opción**, y a la tercera **se le muestra la respuesta** y se explica. Nunca hay castigo, rachas ni puntos. Los mensajes de acierto elogian lo que hizo ("¡Escuchaste con atención!"), no a la persona.

## Preguntas para adultos y juego de ubicación

La primera vez que se entra, un adulto (con la cuenta rápida) responde **edad + 4 preguntas** (qué distingue de oído, qué teclas conoce, qué lee del pentagrama, qué ritmos lee). Con eso se propone un punto de partida. Se puede **usarlo**, **hacer el juego de ubicación** (unos 5 minutos, con botón "No sé", sin ayudas, hasta 16 preguntas) o decidir más tarde. El resultado del juego **no se aplica solo**: el adulto lo ve por banda y puede "Empezar antes" o "Empezar después" antes de aceptar.

Reglas importantes:

- El juego corta a las **16 preguntas** o a los 5,5 minutos. Si un chico lo sabe todo, la propuesta puede quedar un poco antes del final (por ejemplo, banda 9 en lugar de 10): el adulto la corre con "Empezar después", y lo que se saltó se comprueba igual en el chequeo semanal.
- Lo que se marca como sabido **no se da por probado**: queda "saltado, a comprobar" y se vuelve a preguntar **sin ayuda en el chequeo semanal**. Si no sale, vuelve a práctica (y el informe lo dice).
- "No sé" a los 4 años no marca nada; de 5 en adelante solo marca lo típico de **oído** (nunca lectura de notas ni de ritmo).
- Las respuestas se guardan en `store.intake["solfeo|<jugador>"]`: **no hay migración del almacén** (sigue en la versión 4).
- El botón para volver a ver o cambiar todo esto está en el **panel de adultos** (engranaje): "Leemos música: punto de partida", y el informe de la isla en el menú de la isla.

## Salto por dominio rápido

Si un chico responde con la primera sin errores y **más rápido que el umbral** de esa habilidad, la que sigue queda "saltada, a comprobar" (el mismo mecanismo de Números y Letras, que vive en `js/core/dominio.js`). Los umbrales (`rt`, en milisegundos) son una **estimación**: en las actividades de oído incluyen lo que dura el sonido (1 a 4 segundos), por eso son más altos. Van de 4000 a 8500 ms según la habilidad. Son lo primero que hay que revisar con chicos reales: si salta de más, se bajan; si no salta nunca, se suben.

## Informe para adultos

Texto copiable (y por WhatsApp) con el punto de partida, cada habilidad con **aciertos al primer intento (primeros vs. últimos 5)**, **retención** (acierto después de ≥1 día), lo que se saltó y por qué, y los chequeos semanales. Incluye la aclaración de que las edades y el orden son estimaciones y que la isla mide lectura y reconocimiento, no cómo toca.

## Qué se probó y qué NO

**Se probó con pruebas automáticas** (en `gioval-dev/tests/correr.py`, pruebas "Leemos música: …"): que la lista de 28 habilidades sea consistente; que cada pregunta tenga su respuesta entre las opciones y no repita opciones; que **cada nota del Do al Do alto caiga en su línea o espacio** (contra una tabla escrita a mano, y el dibujo real); el orden en que se destraban las habilidades; acierto, error, pista, revelado y retiro de ayudas; sesión completa, dominio, salto por dominio rápido y chequeo semanal; preguntas para adultos y juego de ubicación (con respuestas simuladas); informe y tope diario; que ninguna pantalla se desborde ni se corte en teléfono, teléfono en horizontal y tablets, ni con los idiomas de prueba que agrandan el texto o van de derecha a izquierda; y el inglés sin una palabra en español.

**No se pudo probar:**

- **Con chicos reales** (si entienden las consignas, si la dificultad y las edades están bien, si los tiempos "rápido" son razonables).
- **Con una persona docente de música** (si el orden, las palabras —"alto y bajo", "negra, corcheas y silencio"— y los intervalos son los que usaría).
- **En celulares y tablets de verdad**: solo en pantallas simuladas de la computadora. Los tamaños de los dibujos y de los botones pueden necesitar ajuste fino.
- **Si los sonidos se escuchan bien** en los parlantes reales (las pruebas solo comprueban que se pidan las notas correctas, no que se oigan). Lo de "fuerte y suave" depende del volumen del aparato.
- La clave de sol está dibujada a mano en el código (una curva): se ve bien en las pruebas, pero conviene que alguien de música la mire.

## Cómo se cambia algo (sin saber programar mucho)

Todo el contenido está en **`gioval/js/datos/solfeo.js`**:

- **Textos**: una tabla en español (es-AR) y otra completa en inglés, arriba del archivo. Cada frase tiene su "clave" (por ejemplo `solfeo.say.linesp`). Si cambiás una, cambiá también la otra y no toques lo que va entre llaves `{así}`.
- **Escalera**: la lista `HABILIDADES`. Cada línea tiene `edad`, `banda`, `req` (qué hay que dominar antes) y `rt` (umbral de "rápido"). El `id` (por ejemplo `slf_k_dre`) **no se renombra nunca**: es la clave del progreso guardado.
- **Preguntas para adultos**: `INTAKE`, que dice qué habilidades marca cada respuesta.

Los estilos están en `gioval/css/solfeo.css` (todas las clases empiezan con `slf`). Después de cambiar algo, correr `python3 gioval-dev/tests/correr.py "Leemos música"` y avisar para subir el número de versión (`gioval/js/version.js`), si no, los celulares siguen con la versión vieja.

---

## Parte técnica (para quien programe)

| Archivo | Qué tiene |
|---|---|
| `gioval/js/datos/solfeo.js` | Textos es-AR y en, `HABILIDADES`, `INTAKE`. |
| `gioval/js/islas/solfeo_notacion.js` | `Gioval.solfeo.nota`: la regla pura `posNota` (dónde va cada nota; Mi4 = línea de abajo = paso 0, cada paso U/2 = 5 unidades, par = línea, impar = espacio) y las funciones que devuelven SVG (pentagrama, ritmo, teclado, figuras, signos). Sin textos. |
| `gioval/js/islas/solfeo.js` | 16 tipos de actividad (`tono, fuerte, veloz, igual, pulso, posic, snom, stec, linesp, fig, ritver, ritoir, compas, alter, escala, interv`), preguntas para adultos, juego de ubicación, informe y el registro con `Gioval.islas.registrar` (`entradas:["toque"]`, `tap:true`). |
| `gioval/css/solfeo.css` | Estilos con prefijo `slf`; ajustes de tablet con `#app` delante (misma condición `min-width:700px and min-height:560px` de `app.css`) y de teléfono en horizontal. |

- **Sin migración**: no se agregaron campos al almacén (sigue en la versión 4); las respuestas de adultos van en `store.intake["solfeo|<jugador>"]`, igual que Letras guarda las suyas.
- **Ubicación**: igual que Letras pero por **bandas**, y las respuestas de adultos marcan habilidades con su **cierre de requisitos** (si sabe una, sabe sus bases), salvo los requisitos marcados `soloOrden` en los datos (que son de orden por edad y no de saber; por ejemplo, leer ritmo no supone leer notas).
- **Sonido**: `tone(midi, dur, vol)` del módulo de sonido; los eventos se programan con `setTimeout` y un contador que corta lo anterior al cambiar de ítem. Se arranca recién cuando termina de hablar la app (`tapItem` espera a `speak`).
- **Pruebas**: para que "Música" no coincida con "Leemos música", las pruebas abren las islas con `has-text(...) >> nth=0` (en `lib.py`, `abrir_isla`). Si otra rama busca la isla Música con un texto suelto, tiene que hacer lo mismo.
- Además de este documento, la isla sigue el procedimiento de `AGREGAR_ISLA.md`.
