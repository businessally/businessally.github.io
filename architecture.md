# Architecture & Design — Cassowary Agencia Digital

## Product architecture
Aplicación web Vite + React + TypeScript servida por Express en el puerto 3000 (`dist/` en producción, middleware Vite en desarrollo). Express mantiene `/api/health`; el contacto se resuelve en el cliente con un enlace `mailto:` que abre un borrador dirigido a `contact@cassowary.pro`, sin servicio externo ni falsa confirmación de envío.

Las ilustraciones de los 4 capítulos (12 capas: `z-scene` opaco + `z-mid` y `z-near` con transparencia alfa nativa) se generan con Nano Banana 3 (`16:9` 2K), se limpian en sus dimensiones nativas 2K (eliminación de motas alfa y bleed RGB de bordes), se codifican en WebP y se alojan en `/manus-storage/public/`.

El mismo escenario fijo de cuatro capítulos y scroll parallax se conserva en móvil, tablet y escritorio. El lienzo cubre el viewport y reencuadra las placas de fondo y aves por capítulo; los textos y controles se redistribuyen de forma responsive, sin sustituir la experiencia por escenas estáticas en móvil. En portada, los copys pequeños se apilan delante de las capas y el titular conserva un solape moderado; el overscan aumenta en dispositivos de puntero fino para proteger los bordes durante el movimiento. El recorrido concluye en un footer compacto con la misma paleta y ambientación, sin imágenes independientes.

## Design direction
- **Design Movement:** Diorama tropical en gouache y papel recortado traducido a cine web interactivo 2.5D/3D.
- **Core Principles:** (1) profundidad constante en 3 planos con dolly-zoom y parallax de puntero; (2) aves tropicales vivas con movimiento sutil y fluido; (3) estética selvática ininterrumpida de principio a fin; (4) texto mínimo y de alto contraste sobre bolsillos de sombra natural.
- **Color Philosophy:** Esmeralda nocturno (`#081816`) y azul selva profundo (`#0c2120`) como base; azul cobalto casuario (`#1d63dc`), coral guacamayo (`#f05a42`) y oro sol (`#f2b949`) como acentos vibrantes; crema cálido (`#fbf3e4`) para tipografía legible.
- **Layout Paradigm:** Escenario fijo `position: fixed; inset: 0` que cubre el viewport con capas reencuadradas, sobre un rail de scroll de `400svh` compartido por todos los tamaños; termina en un footer selvático compacto, no en una sección de estilo ajeno.
- **Signature Elements:** Cresta de casuario geométrica en la marca, aves tropicales SVG animadas en vuelo entre capas y línea de progreso selvática.
- **Interaction Philosophy:** El scroll impulsa el viaje por la selva; el puntero separa los planos en estéreo; las aves animadas aportan vida continua.
- **Animation:** Dolly-zoom por capítulo (puntero fino: `far: 1.12→1.14`, `mid: 1.13→1.28`, `near: 1.28→1.53`; puntero grueso: `far: 1.06→1.14`, `mid: 1.0→1.24`, `near: 1.0→1.52`), parallax opuesto al puntero, vuelo suave de aves en SVG/CSS, y respeto estricto a `prefers-reduced-motion` y `?screenshot=1`.
- **Typography System:** `Cormorant Garamond` para titulares expresivos y `DM Sans` para microcopy e interfaz.
- **Brand Essence:** Agencia digital que transforma negocios con webs 3D, automatización e IA desde una estética tropical inolvidable.
- **Brand Voice:** Directa, evocadora y concisa. Ejemplos: "Profundidad que cautiva." "Inteligencia que responde."
- **Wordmark & Logo:** Logotipo tipográfico `CASSOWARY` acompañado de un emblema SVG minimalista de cresta de casuario en cobalto y oro.
- **Signature Brand Color:** Azul Casuario (`#1d63dc`) y Coral Trópico (`#f05a42`).

## Scroll Scenes & Files
- `src/App.tsx`: Escenario parallax de 4 capítulos (portada de tucán con el titular Cassowary, seguida del casuario, automatización y agentes IA), capa de aves tropicales animadas (`TropicalBirdsOverlay`), cabecera adaptativa, footer selvático y `<dialog>` de contacto.
- `src/contact-mailto.ts`: Compone el destinatario, asunto y cuerpo del borrador para abrir el cliente de correo del visitante con sus datos ya rellenados.
- `src/styles.css`: Sistema tipográfico, tokens tropicales, animaciones de aves y follaje, lienzo parallax continuo y encuadres responsive para móvil, tablet y escritorio, con soporte `prefers-reduced-motion`.
- `server/index.mjs`: Servidor Express con la ruta `/api/health`; el formulario no depende de un endpoint de envío.
