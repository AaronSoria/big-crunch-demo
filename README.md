# Big Crunch — demo jugable

Un juego de estrategia en tiempo real donde **doce realidades colapsan en una**. Cada una trae a su
depredador absoluto, y todas comparten un mismo alimento: los humanos.

**▶ Jugar: https://aaronsoria.github.io/big-crunch-demo/**

No hay que instalar nada. Anda en cualquier navegador de escritorio.

## Cómo se juega

Tus captores traen humanos al corral. Del corral sale tu moneda: la sacrificás o dejás que se
reproduzcan. Con la moneda producís tropa y levantás estructuras. Sin cautivos no hay moneda, y sin
moneda no hay nada.

Gana el último en pie. A los 40 minutos, si todavía quedan varios, los humanos invocan la **batalla
campal**: a todos al centro del mapa, no se produce nada más, y se pelea hasta que quede uno.

| Control | |
|---|---|
| `WASD` | Mover la cámara |
| Rueda | Zoom |
| Clic y arrastrar | Elegir unidades |
| Clic derecho | Mandarlas ahí (con `Shift`, avanzando atacando) |
| `B` `C` `L` `E` | Cuartel · Corral · Investigación · Economía |
| `1`…`9` | Producir |
| `F` / `G` | Sacrificar 10 cautivos · Sumar un guardia |
| `Espacio` | Pausa |
| `[` `]` | Velocidad |

## Las cinco facciones de la demo

- **Vampiros** — Pocos pero fuertes. De noche pegan más fuerte y corren más.
- **Demonios** — Señores y un Gran Rey que dan aura de daño. El maná es su fuerza.
- **Aliens** — Explotan al morir. Aprenden la tecnología ajena con 3 muestras en vez de 5.
- **Robots** — Cuatro tipos y un Mecha Ejecutor. No sacrifican: enchufan a los humanos como baterías.
- **Kaijū** — Uno solo y colosal. No cría ni almacena: se los come, y de eso salen más esbirros.

En el juego completo hay doce.

## Qué es esto

Es el build web de un proyecto en desarrollo. El juego corre en Godot 4.4 con C#, pero Godot no
exporta C# a web, así que lo que ves acá es la **misma simulación** compilada a WebAssembly con un
dibujante propio en canvas. Son 100 KB de lógica de juego y unos 7 MB con todo el arte.

Es un prototipo: faltan el minimapa, los pactos y varios efectos, y los números de balance son
provisionales. Si encontrás algo roto, contámelo.
