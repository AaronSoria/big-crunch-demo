// El juego del lado del navegador: arranca el runtime, arma la partida, corre el bucle y atiende al
// jugador. La simulación es la misma de siempre (src/Sim, compilada a WebAssembly); acá no hay ni una
// regla de juego, solo cámara, ratón, teclado y el pedido de dibujar.

import { Vista } from "./vista.js";
import { precargar, cargarManifiesto, BASE } from "./arte.js";
import { FACCIONES, NOMBRE, COLOR, JUGABLES, LEMA } from "./datos.js";

const $ = (s) => document.querySelector(s);

let P = null;                 // el puente de C#
let vista = null;
let corriendo = false;
let pausa = false;
let velocidad = 1;
let faccion = "vampiros";
const teclas = new Set();

const CLASES = { b: 0, l: 1, e: 2, c: 3 };   // las teclas de construcción
let poniendo = null;                         // la clase de edificio que se está por colocar

// ---------------- arranque del runtime ----------------

async function arrancarRuntime() {
  const paso = $("#paso");
  paso.textContent = "arrancando el motor…";
  const { dotnet } = await import("./_framework/dotnet.js");
  const { getAssemblyExports, getConfig } = await dotnet.create();
  const ex = await getAssemblyExports(getConfig().mainAssemblyName);
  P = ex.BigCrunch.Web.Puente;
  // Gancho para mirar desde la consola del navegador: bc.P son los metodos del puente y bc.vista la camara.
  globalThis.bc = { get P() { return P; }, get vista() { return vista; } };

  paso.textContent = "cargando la matriz de afinidad…";
  const matriz = await (await fetch("affinity_matrix.txt")).text();
  P.CargarMatriz(matriz);

  paso.textContent = "cargando el arte…";
  await cargarManifiesto();
  precargar();
}

// ---------------- la partida ----------------

function nueva(quien, cuantas, semilla) {
  faccion = quien;
  P.Nueva(semilla, quien.charAt(0).toUpperCase() + quien.slice(1), cuantas);

  const r = P.Relieve();
  vista.relieve = { ancho: r[0] | 0, alto: r[1] | 0, celdas: r.slice(2) };

  // La cámara arranca sobre la base propia: lo primero que querés ver es lo tuyo.
  const e = P.Estructuras();
  const mio = FACCIONES.indexOf(quien);
  for (let i = 0; i < e.length; i += 7) {
    if ((e[i + 2] | 0) === mio) { vista.camara.x = e[i]; vista.camara.y = e[i + 1]; break; }
  }
  vista.camara.zoom = 0.75;

  botonesDeProduccion();
  corriendo = true;
  pausa = false;
  $("#menu").hidden = true;
  $("#juego").hidden = false;
  vista.redimensionar();
}

function botonesDeProduccion() {
  const cont = $("#producir");
  cont.innerHTML = "";
  const lista = P.Botones();
  if (!lista) return;
  lista.split(",").forEach((par, i) => {
    const [nombre, costo] = par.split(":");
    const b = document.createElement("button");
    b.className = "prod";
    b.innerHTML = `<kbd>${i + 1}</kbd><span>${nombre}</span><b>${costo}</b>`;
    b.addEventListener("click", () => P.Producir(i));
    cont.appendChild(b);
  });
}

// ---------------- el bucle ----------------

let anterior = 0;
function cuadro(t) {
  requestAnimationFrame(cuadro);
  if (!corriendo) return;
  const dt = Math.min(0.1, (t - anterior) / 1000) || 0;
  anterior = t;

  if (!pausa) {
    // La simulación va en pasos fijos de 0.1 s, que es el paso con el que está medida y testeada.
    acumulado += dt * velocidad;
    let pasos = 0;
    while (acumulado >= 0.1 && pasos < 40) { P.Avanzar(0.1); acumulado -= 0.1; pasos++; }
  }

  camara(dt);
  const u = P.Unidades();
  const e = P.Estructuras();
  const est = P.Estado().split("|");
  vista.dibujar(u, e, est[6] === "NOCHE");
  hud(est, u.length / 8);
}
let acumulado = 0;

function camara(dt) {
  const v = 900 / vista.camara.zoom * dt;
  if (teclas.has("w") || teclas.has("arrowup")) vista.camara.y -= v;
  if (teclas.has("s") || teclas.has("arrowdown")) vista.camara.y += v;
  if (teclas.has("a") || teclas.has("arrowleft")) vista.camara.x -= v;
  if (teclas.has("d") || teclas.has("arrowright")) vista.camara.x += v;
  vista.camara.x = Math.max(0, Math.min(6400, vista.camara.x));
  vista.camara.y = Math.max(0, Math.min(6400, vista.camara.y));
}

function hud(e, cuantas) {
  const [seg, quien, moneda, plata, tropa, cautivos, ciclo, campal, enPie, cola, elegidas, log] = e;
  const m = Math.floor(seg / 60), s = Math.floor(seg % 60);
  $("#reloj").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  $("#ciclo").textContent = ciclo;
  $("#ciclo").className = ciclo === "NOCHE" ? "noche" : "";
  $("#moneda").textContent = `${moneda} ${plata}`;
  $("#tropa").textContent = tropa;
  $("#cautivos").textContent = cautivos;
  $("#cola").textContent = cola;
  $("#elegidas").textContent = elegidas;
  $("#vel").textContent = pausa ? "PAUSA" : `×${velocidad}`;

  const vivas = (enPie || "").split(",").filter(Boolean);
  $("#enpie").innerHTML = vivas.map((f) => {
    const k = f.toLowerCase();
    return `<span style="color:${COLOR[k] ?? "#999"}">${NOMBRE[k] ?? f}</span>`;
  }).join(" · ");

  const aviso = $("#campal");
  aviso.hidden = campal !== "1";

  $("#log").textContent = (log || "").split(";").slice(-4).join("\n");

  // Fin de partida: queda uno, o ninguno.
  if (vivas.length <= 1) {
    corriendo = false;
    const yo = NOMBRE[faccion];
    const gano = vivas.length === 1 && vivas[0].toLowerCase() === faccion;
    $("#fin").hidden = false;
    $("#fin h2").textContent = gano ? "GANASTE" : vivas.length === 0 ? "NO QUEDA NADIE" : "PERDISTE";
    $("#fin p").textContent = gano
      ? `${yo} queda en pie después de ${m} minutos.`
      : vivas.length === 1 ? `Gana ${NOMBRE[vivas[0].toLowerCase()] ?? vivas[0]}.` : "Se mataron todos.";
  }
}

// ---------------- el jugador ----------------

function conectarEntrada() {
  const cv = $("#lienzo");

  addEventListener("resize", () => vista.redimensionar());

  cv.addEventListener("contextmenu", (ev) => ev.preventDefault());

  cv.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    const z = vista.camara.zoom * (ev.deltaY < 0 ? 1.12 : 1 / 1.12);
    vista.camara.zoom = Math.max(0.12, Math.min(2.5, z));
  }, { passive: false });

  let arrastre = null;
  cv.addEventListener("pointerdown", (ev) => {
    if (!corriendo) return;
    const r = cv.getBoundingClientRect();
    const px = ev.clientX - r.left, py = ev.clientY - r.top;

    if (ev.button === 2) {                               // derecho: mover la selección
      const [sx, sy] = vista.aSim(px, py);
      P.Mover(sx, sy, teclas.has("shift"));
      return;
    }
    if (ev.button !== 0) return;

    if (poniendo !== null) {                             // izquierdo con un edificio en la mano
      const [sx, sy] = vista.aSim(px, py);
      P.Construir(poniendo, sx, sy);
      poniendo = null; vista.fantasma = null;
      marcarConstruccion();
      return;
    }
    arrastre = { x0: px, y0: py };
    vista.caja = { x0: px, y0: py, x1: px, y1: py };
    cv.setPointerCapture(ev.pointerId);
  });

  cv.addEventListener("pointermove", (ev) => {
    const r = cv.getBoundingClientRect();
    const px = ev.clientX - r.left, py = ev.clientY - r.top;
    if (arrastre) { vista.caja.x1 = px; vista.caja.y1 = py; }
    else if (poniendo !== null) {
      const [sx, sy] = vista.aSim(px, py);
      vista.fantasma = { clase: poniendo, x: sx, y: sy };
    }
  });

  cv.addEventListener("pointerup", (ev) => {
    if (!arrastre) return;
    const r = cv.getBoundingClientRect();
    const px = ev.clientX - r.left, py = ev.clientY - r.top;
    // Un clic simple es una caja chiquita: alcanza para agarrar una unidad.
    const chico = Math.abs(px - arrastre.x0) < 4 && Math.abs(py - arrastre.y0) < 4;
    const [ax, ay] = vista.aSim(chico ? arrastre.x0 - 14 : arrastre.x0, chico ? arrastre.y0 - 14 : arrastre.y0);
    const [bx, by] = vista.aSim(chico ? px + 14 : px, chico ? py + 14 : py);
    P.Elegir(ax, ay, bx, by);
    arrastre = null; vista.caja = null;
  });

  addEventListener("keydown", (ev) => {
    const k = ev.key.toLowerCase();
    teclas.add(k);
    if (!corriendo) return;

    if (k === " ") { ev.preventDefault(); pausa = !pausa; }
    else if (k === "]") velocidad = Math.min(16, velocidad * 2);
    else if (k === "[") velocidad = Math.max(1, velocidad / 2);
    else if (k === "escape") { poniendo = null; vista.fantasma = null; marcarConstruccion(); }
    else if (k in CLASES) { poniendo = CLASES[k]; marcarConstruccion(); }
    else if (k === "f") P.Sacrificar();
    else if (k === "g") P.Guardia();
    else if (k >= "1" && k <= "9") P.Producir(Number(k) - 1);
  });
  addEventListener("keyup", (ev) => teclas.delete(ev.key.toLowerCase()));

  document.querySelectorAll("[data-construir]").forEach((b) => {
    b.addEventListener("click", () => {
      poniendo = Number(b.dataset.construir);
      marcarConstruccion();
    });
  });
  $("#btn-sacrificar").addEventListener("click", () => P.Sacrificar());
  $("#btn-guardia").addEventListener("click", () => P.Guardia());
  $("#btn-pausa").addEventListener("click", () => { pausa = !pausa; });
  $("#btn-vel").addEventListener("click", () => { velocidad = velocidad >= 16 ? 1 : velocidad * 2; });
}

function marcarConstruccion() {
  document.querySelectorAll("[data-construir]").forEach((b) =>
    b.classList.toggle("activo", Number(b.dataset.construir) === poniendo));
}

// ---------------- el menú ----------------

function menuDeFacciones() {
  const cont = $("#facciones");
  JUGABLES.forEach((f) => {
    const b = document.createElement("button");
    b.className = "faccion";
    b.style.setProperty("--c", COLOR[f]);
    b.innerHTML = `<img src="${BASE}/${f}-${retrato(f)}.png" alt="">
                   <span class="n">${NOMBRE[f]}</span><span class="l">${LEMA[f]}</span>`;
    b.addEventListener("click", () => {
      document.querySelectorAll(".faccion").forEach((o) => o.classList.remove("elegida"));
      b.classList.add("elegida");
      faccion = f;
      $("#jugar").disabled = false;
      $("#jugar").textContent = `Jugar como ${NOMBRE[f]}`;
    });
    cont.appendChild(b);
  });
}

const retrato = (f) => ({ vampiros: "soldado", demonios: "granrey", aliens: "soldado",
                          robots: "mechaejecutor", kaiju: "kaiju" }[f]);

// ---------------- todo junto ----------------

(async function () {
  vista = new Vista($("#lienzo"));
  menuDeFacciones();
  conectarEntrada();
  try {
    await arrancarRuntime();
    $("#cargando").hidden = true;
    $("#menu").hidden = false;
  } catch (err) {
    $("#paso").textContent = "No arrancó: " + err;
    console.error(err);
    return;
  }
  $("#jugar").addEventListener("click", () => {
    nueva(faccion, Number($("#cuantas").value), (Math.random() * 100000) | 0);
  });

  // Si se llega desde la portada con la facción ya elegida (jugar/?faccion=kaiju&n=4), se arranca
  // directo: el que ya eligió allá no tiene que volver a elegir acá.
  const q = new URLSearchParams(location.search);
  const pedida = (q.get("faccion") || "").toLowerCase();
  if (JUGABLES.includes(pedida)) {
    const n = Math.min(5, Math.max(2, Number(q.get("n")) || 4));
    $("#cuantas").value = String(n);
    nueva(pedida, n, (Math.random() * 100000) | 0);
  }
  $("#otra").addEventListener("click", () => {
    $("#fin").hidden = true;
    $("#juego").hidden = true;
    $("#menu").hidden = false;
  });
  requestAnimationFrame(cuadro);
})();
