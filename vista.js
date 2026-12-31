// El dibujante. Es el equivalente web de src/Game/WorldView.cs: toma el estado plano que le pasa el
// puente y lo pinta en un canvas, con la misma vista oblicua (Projection: y se aplasta a la mitad).
//
// Todo lo que se apoya en el suelo —relieve, estructuras y unidades— se dibuja en UNA sola lista
// ordenada por su Y. Si no, una unidad que pasa por detrás de un edificio se ve por delante, que con
// sprites altos se nota enseguida.

import { COLOR, FACCIONES, YESCALA, CELDA } from "./datos.js";
import { spriteUnidad, spriteEstructura, spinaldosa, spritePieza } from "./arte.js";

export class Vista {
  constructor(canvas) {
    this.cv = canvas;
    this.cx = canvas.getContext("2d", { alpha: false });
    this.camara = { x: 3200, y: 3200, zoom: 0.6 };
    this.relieve = null;          // { ancho, alto, celdas }
    this.caja = null;             // la caja de selección mientras se arrastra
    this.fantasma = null;         // { clase, x, y } del edificio que se está por poner
    this.orden = [];              // se reutiliza entre cuadros: con cientos de unidades, importa
    this.redimensionar();
  }

  redimensionar() {
    const d = Math.min(devicePixelRatio || 1, 2);
    const r = this.cv.getBoundingClientRect();
    this.cv.width = Math.round(r.width * d);
    this.cv.height = Math.round(r.height * d);
    this.ancho = r.width;
    this.alto = r.height;
    this.dpr = d;
  }

  /** De coordenadas de simulación a píxeles de pantalla. */
  aPantalla(x, y) {
    const z = this.camara.zoom;
    return [
      (x - this.camara.x) * z + this.ancho / 2,
      (y * YESCALA - this.camara.y * YESCALA) * z + this.alto / 2,
    ];
  }

  /** De píxeles de pantalla a coordenadas de simulación. Lo usan el ratón y la caja. */
  aSim(px, py) {
    const z = this.camara.zoom;
    return [
      (px - this.ancho / 2) / z + this.camara.x,
      ((py - this.alto / 2) / z) / YESCALA + this.camara.y,
    ];
  }

  dibujar(unidades, estructuras, esNoche) {
    const g = this.cx;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.imageSmoothingEnabled = false;

    // El suelo. De noche el mapa se oscurece en azul, como en el juego (ciclo Vampiro).
    g.fillStyle = esNoche ? "#0a0d1a" : "#14141c";
    g.fillRect(0, 0, this.ancho, this.alto);

    this.#relieveBaldosas(g);

    // Una sola lista por profundidad: el que está más abajo en el mapa se dibuja último.
    this.orden.length = 0;
    for (let i = 0; i < estructuras.length; i += 7)
      this.orden.push({ y: estructuras[i + 1], tipo: 1, i });
    for (let i = 0; i < unidades.length; i += 8)
      this.orden.push({ y: unidades[i + 1], tipo: 2, i });
    this.#relievePiezas(this.orden);
    this.orden.sort((a, b) => a.y - b.y);

    for (const it of this.orden) {
      if (it.tipo === 0) this.#pieza(g, it);
      else if (it.tipo === 1) this.#estructura(g, estructuras, it.i);
      else this.#unidad(g, unidades, it.i);
    }

    if (this.fantasma) this.#fantasma(g);
    if (this.caja) this.#caja(g);
    if (esNoche) { g.fillStyle = "rgba(20,30,90,.18)"; g.fillRect(0, 0, this.ancho, this.alto); }
  }

  // ---------- relieve ----------

  /** Las baldosas, que son el cuerpo del accidente y se repiten celda a celda. */
  #relieveBaldosas(g) {
    const r = this.relieve;
    if (!r) return;
    // Solo las celdas que se ven: el mapa es de 100x100 y recorrerlo entero cada cuadro es al pedo.
    const [x0, y0] = this.aSim(0, 0);
    const [x1, y1] = this.aSim(this.ancho, this.alto);
    const cx0 = Math.max(0, Math.floor(x0 / CELDA) - 1), cx1 = Math.min(r.ancho - 1, Math.ceil(x1 / CELDA) + 1);
    const cy0 = Math.max(0, Math.floor(y0 / CELDA) - 1), cy1 = Math.min(r.alto - 1, Math.ceil(y1 / CELDA) + 2);

    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const a = r.celdas[cy * r.ancho + cx];
        if (a === 0) continue;
        const [px, py] = this.aPantalla(cx * CELDA, cy * CELDA);
        const w = CELDA * this.camara.zoom, h = CELDA * YESCALA * this.camara.zoom;
        const im = spinaldosa(a);
        if (im) g.drawImage(im, px, py, w + 1, h + 1);
        else {
          g.fillStyle = a === 3 ? "#16384f" : a === 2 ? "#4a4038" : "#3b4450";
          g.fillRect(px, py, w + 1, h + 1);
        }
      }
    }
  }

  /** Las siluetas que se levantan por encima del suelo. Entran en la lista por profundidad. */
  #relievePiezas(lista) {
    const r = this.relieve;
    if (!r) return;
    const [x0, y0] = this.aSim(0, 0);
    const [x1, y1] = this.aSim(this.ancho, this.alto);
    const cx0 = Math.max(0, Math.floor(x0 / CELDA) - 1), cx1 = Math.min(r.ancho - 1, Math.ceil(x1 / CELDA) + 1);
    const cy0 = Math.max(0, Math.floor(y0 / CELDA) - 1), cy1 = Math.min(r.alto - 1, Math.ceil(y1 / CELDA) + 2);

    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const a = r.celdas[cy * r.ancho + cx];
        if (a === 0) continue;
        // Solo en el borde de abajo del accidente: la silueta es la cara que se ve, no una por celda.
        const abajo = cy + 1 < r.alto ? r.celdas[(cy + 1) * r.ancho + cx] : 0;
        if (abajo === a) continue;
        lista.push({ y: (cy + 1) * CELDA, tipo: 0, cx, cy, a });
      }
    }
  }

  #pieza(g, it) {
    const im = spritePieza(it.a);
    if (!im) return;
    const [px, py] = this.aPantalla(it.cx * CELDA + CELDA / 2, (it.cy + 1) * CELDA);
    const alto = (it.a === 2 ? 86 : it.a === 1 ? 54 : 30) * this.camara.zoom;
    const ancho = alto * im.naturalWidth / im.naturalHeight;
    g.drawImage(im, px - ancho / 2, py - alto, ancho, alto);
  }

  // ---------- estructuras ----------

  #estructura(g, e, i) {
    const x = e[i], y = e[i + 1], fac = e[i + 2] | 0, clase = e[i + 3] | 0;
    const vida = e[i + 4], hecho = e[i + 5], dentro = e[i + 6] | 0;
    const [px, py] = this.aPantalla(x, y);
    const z = this.camara.zoom;
    const col = COLOR[FACCIONES[fac]] ?? "#999";
    const alto = (clase === 0 ? 104 : clase === 1 ? 96 : 88) * z;

    g.globalAlpha = hecho < 1 ? 0.45 + hecho * 0.55 : 1;
    const im = spriteEstructura(fac, clase);
    if (im) {
      const ancho = alto * im.naturalWidth / im.naturalHeight;
      g.drawImage(im, px - ancho / 2, py + 10 * z - alto, ancho, alto);
    } else {
      const w = 72 * z, h = 40 * z;
      g.fillStyle = col; g.globalAlpha *= 0.75;
      g.fillRect(px - w / 2, py - h, w, h);
      g.globalAlpha = 1;
      g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(px - w / 2, py - h, w, h);
    }
    g.globalAlpha = 1;

    const techo = py + 10 * z - alto;
    if (vida < 1) this.#barra(g, px, techo - 7 * z, 46 * z, vida, "#c0392b");
    if (clase === 3 || clase === 4) {
      g.fillStyle = "#e8e4f0";
      g.font = `${Math.max(9, 11 * z)}px ui-monospace, monospace`;
      g.textAlign = "center";
      g.fillText(String(dentro), px, techo - 12 * z);
    }
  }

  // ---------- unidades ----------

  #unidad(g, u, i) {
    const x = u[i], y = u[i + 1], fac = u[i + 2] | 0, tipo = u[i + 3] | 0;
    const vida = u[i + 4], elegida = u[i + 5] > 0.5;
    const [px, py] = this.aPantalla(x, y);
    const z = this.camara.zoom;
    // Con el zoom lejano las unidades se agrandan, para que se sigan viendo (igual que WorldView).
    const k = Math.min(3, Math.max(1, 0.55 / z));
    const w = u[i + 6] * k * z, h = u[i + 7] * k * z;

    // La sombra: una elipse, porque la vista está aplastada a la mitad.
    g.fillStyle = "rgba(0,0,0,.3)";
    g.beginPath();
    g.ellipse(px, py, w * 0.55, w * 0.55 * YESCALA, 0, 0, Math.PI * 2);
    g.fill();

    if (elegida) {
      g.strokeStyle = "#6cf0a8"; g.lineWidth = 1.5;
      g.beginPath();
      g.ellipse(px, py, w * 0.72, w * 0.72 * YESCALA, 0, 0, Math.PI * 2);
      g.stroke();
    }

    const im = spriteUnidad(fac, tipo);
    if (im) {
      const sw = h * im.naturalWidth / im.naturalHeight;
      g.drawImage(im, px - sw / 2, py - h, sw, h);
    } else {
      const col = COLOR[FACCIONES[fac]] ?? "#999";
      g.fillStyle = col;
      g.fillRect(px - w / 2, py - h, w, h);
      g.fillStyle = "rgba(255,255,255,.35)";
      g.fillRect(px - w / 2, py - h, w, Math.max(2, 4 * z * k));
    }

    if (vida < 1) this.#barra(g, px, py - h - 5 * k * z, Math.max(14, w * 1.1), vida, "#e05252");
  }

  #barra(g, px, py, ancho, frac, color) {
    const alto = Math.max(2, 3 * this.camara.zoom);
    g.fillStyle = "rgba(0,0,0,.55)";
    g.fillRect(px - ancho / 2, py, ancho, alto);
    g.fillStyle = color;
    g.fillRect(px - ancho / 2, py, ancho * frac, alto);
  }

  // ---------- encima de todo ----------

  #caja(g) {
    const { x0, y0, x1, y1 } = this.caja;
    g.strokeStyle = "#6cf0a8"; g.lineWidth = 1;
    g.fillStyle = "rgba(108,240,168,.10)";
    const x = Math.min(x0, x1), y = Math.min(y0, y1);
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
    g.fillRect(x, y, w, h);
    g.strokeRect(x + .5, y + .5, w, h);
  }

  #fantasma(g) {
    const [px, py] = this.aPantalla(this.fantasma.x, this.fantasma.y);
    const z = this.camara.zoom;
    const w = 72 * z, h = 40 * z;
    g.strokeStyle = "#6cf0a8"; g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.strokeRect(px - w / 2, py - h, w, h);
    g.setLineDash([]);
  }
}
