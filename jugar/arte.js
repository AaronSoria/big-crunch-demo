// Carga de sprites. El arte es el mismo del juego de escritorio (assets/), copiado a img/ por
// scripts/wasm.sh con el nombre <faccion>-<pieza>.png.
//
// Nada bloquea: si un sprite todavía no está cargado (o no existe), quien dibuja usa el bloque de
// color, igual que hace el juego de escritorio cuando falta el archivo.

import { FACCIONES, UNIDADES, ESTRUCTURAS, ACCIDENTES } from "./datos.js";

// La portada y el juego comparten una sola carpeta de imágenes, que vive en la raíz del sitio. El
// juego se sirve desde /jugar/, así que mira una carpeta más arriba; se lo dice el <html data-img>.
export const BASE = document.documentElement.dataset.img || "img";

const cache = new Map();
let existe = null;   // el manifiesto: qué imágenes hay de verdad

/**
 * Lee la lista de lo que existe. Sin esto el navegador pide las ~350 combinaciones posibles de
 * facción y tipo de unidad, y casi ninguna existe (los Robots no tienen soldado, el Kaijū no tiene
 * captor): eran unos 300 errores 404 en cada carga.
 */
export async function cargarManifiesto() {
  try {
    existe = new Set(await (await fetch(`${BASE}/manifiesto.json`)).json());
  } catch {
    existe = null;   // sin manifiesto se pide igual, como antes
  }
}

function pedir(nombre) {
  if (existe && !existe.has(nombre)) return null;
  if (cache.has(nombre)) return cache.get(nombre);
  const im = new Image();
  im.src = `${BASE}/${nombre}.png`;
  im.decoding = "async";
  cache.set(nombre, im);
  return im;
}

/** El sprite de una unidad, o null si todavía no cargó o esa facción no lo tiene. */
export function spriteUnidad(faccion, tipo) {
  const im = pedir(`${FACCIONES[faccion]}-${UNIDADES[tipo]}`);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}

/** El sprite de una estructura. El refugio humano tiene nombre propio. */
export function spriteEstructura(faccion, clase) {
  const f = FACCIONES[faccion];
  const nombre = clase === 4 ? "humanos-refugio" : `${f}-${ESTRUCTURAS[clase]}`;
  const im = pedir(nombre);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}

/** La baldosa de un accidente del relieve (se repite celda a celda). */
export function spinaldosa(accidente) {
  if (accidente === 0) return null;
  const im = pedir(`paisaje-${ACCIDENTES[accidente]}`);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}

/** La silueta que se levanta sobre la baldosa: pico, pared u orilla. */
export function spritePieza(accidente) {
  const cual = { 1: "pared", 2: "pico", 3: "orilla" }[accidente];
  if (!cual) return null;
  const im = pedir(`paisaje-${cual}`);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}

/** Arranca la descarga de todo lo que se va a necesitar, para que no aparezca de a pedazos. */
export function precargar() {
  for (const f of FACCIONES) {
    for (const u of UNIDADES) pedir(`${f}-${u}`);
    for (const e of ESTRUCTURAS) pedir(`${f}-${e}`);
  }
  for (const a of ACCIDENTES.slice(1)) pedir(`paisaje-${a}`);
  for (const p of ["pico", "pared", "orilla"]) pedir(`paisaje-${p}`);
}
