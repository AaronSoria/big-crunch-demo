// Los nombres de los enums de la simulación, en su orden exacto. Si alguna vez se agrega una facción o
// un tipo de unidad en src/Sim, hay que tocarlos acá también: son la traducción de número a archivo.

export const FACCIONES = [
  "demonios", "gigantes", "aliens", "karmas", "robots", "vampiros",
  "kaiju", "parasitos", "bestias", "dios", "granarbol", "maldicion", "humanos",
];

export const UNIDADES = [
  "soldado", "captor", "civil", "rescatador", "hombrelobo", "esclavo",
  "senordemonio", "granrey", "kaiju", "minikaiju", "robocomun", "robotactico",
  "robotanque", "roboespia", "mechaejecutor", "reygigante", "cazador",
  "infestado", "planta", "angel", "bestiadivina", "siervo",
];

export const ESTRUCTURAS = ["cuartel", "investigacion", "economia", "corral", "refugio"];

export const ACCIDENTES = ["nada", "acantilado", "montania", "lago"];

// Los mismos colores que el juego de escritorio (WorldView.Colors).
export const COLOR = {
  demonios: "#c0392b", gigantes: "#d35400", aliens: "#27ae60", karmas: "#2980b9",
  robots: "#7f8c8d", vampiros: "#8e44ad", kaiju: "#16a085", parasitos: "#b5a642",
  bestias: "#6ab04c", dios: "#f9ca24", granarbol: "#1e8449", maldicion: "#4b0082",
  humanos: "#ecf0f1",
};

// Cómo se llama cada facción en pantalla (con tildes y la ū del Kaijū).
export const NOMBRE = {
  demonios: "Demonios", gigantes: "Gigantes", aliens: "Aliens", karmas: "Karmas",
  robots: "Robots", vampiros: "Vampiros", kaiju: "Kaijū", parasitos: "Parásitos",
  bestias: "Bestias", dios: "Dios", granarbol: "Gran Árbol", maldicion: "Maldición",
  humanos: "Humanos",
};

// Las cinco con arte y con identidad mecánica propia: las que se ofrecen para jugar.
export const JUGABLES = ["vampiros", "demonios", "aliens", "robots", "kaiju"];

export const LEMA = {
  vampiros: "Pocos pero fuertes. De noche, otra cosa.",
  demonios: "Jerarquía y maná. La fuerza está arriba.",
  aliens: "Explotan al morir. Matarlos cuesta caro.",
  robots: "Cuatro tipos y un mecha. No sacrifican: enchufan.",
  kaiju: "Uno solo, y colosal. No cría, come.",
};

// La proyección oblicua: la única puerta entre la simulación y la pantalla (src/Core/Projection.cs).
export const YESCALA = 0.5;
export const aPantalla = (x, y) => [x, y * YESCALA];
export const aSim = (x, y) => [x, y / YESCALA];

// Un lado de celda del relieve (Terreno.Celda).
export const CELDA = 64;
