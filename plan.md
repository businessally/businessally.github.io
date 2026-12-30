# Plan de Escenas 3D Parallax — Cassowary

## Estilo Maestro (Craft Style Anchor)
Ilustración táctil en gouache y acuarela tropical con estética de diorama en papel recortado, grano de papel visible, profundidad botánica multicapa, plumaje vibrante en azul cobalto, escarlata, esmeralda y oro, luz cálida entre la copa de los árboles frente a sombras profundas de selva, contornos expresivos a pincel y tinta, cero fotorrealismo.

## Capítulos (4 escenas scroll + modal de contacto)

1. **Capítulo 1 (Portada, `p = 0`, `align: left`) — Identidad Cassowary**
   - **Escala y luz**: Plano general al amanecer tropical; niebla turquesa-esmeralda y luz dorada filtrándose por el dosel.
   - **`z-scene` (fondo)**: Valle selvático profundo y cascada lejana, con zona izquierda despejada en sombra esmeralda oscura para el título.
   - **`z-mid` (héroe separado)**: Casuario (*Southern Cassowary*) majestuoso en el suelo musgoso derecho (cuello azul cobalto, carúnculas rojas, casco oscuro), anclado abajo/derecha.
   - **`z-near` (primer plano + Z-sandwich)**: Hojas de monstera, lianas colgantes y un guacamayo escarlata en la esquina superior derecha + helechos inferiores izquierdos que se superponen 10–25% sobre los trazos inferiores del título `Cassowary`.
   - **Transición**: Dolly zoom continuo (`1.0 → 1.50`) + fundido suave cruzado hacia el Capítulo 2.

2. **Capítulo 2 (`align: right`) — Webs Corporativas & 3D**
   - **Escala y luz**: Plano medio a través de un arco natural de lianas y palmas; rayos de sol cálidos atravesando la bruma turquesa.
   - **`z-scene`**: Cañón selvático luminoso con río turquesa en el centro-izquierda y sombra esmeralda calma a la derecha para el texto.
   - **`z-mid` (héroe separado)**: Pareja de tucanes de pico naranja-oro posados sobre una rama retorcida con heliconias rojas, anclados abajo/izquierda.
   - **`z-near` (apertura zoom-through)**: Marco orgánico de palmas y lianas en los bordes izquierdo, superior izquierdo e inferior izquierdo que se abre hacia fuera al hacer scroll.
   - **Transición**: Apertura de follaje (`scale 1.0 → 1.55`) + disolvencia suave.

3. **Capítulo 3 (`align: left`) — Automatización & Tiendas Online**
   - **Escala y luz**: Luz diurna tropical nítida con reflejos dorados y ámbar sobre hojas gigantes de platanero y orquídeas.
   - **`z-scene`**: Terrazas de selva bañadas en luz ámbar dorada a la derecha y espacio calmo en sombra verde profunda a la izquierda para el texto.
   - **`z-mid` (héroe separado)**: Quetzal / ave del paraíso esmeralda y carmesí en pleno vuelo con largas plumas caudales a la derecha, sobre orquídeas luminosas.
   - **`z-near`**: Hojas de filodendro y flores ave del paraíso en los bordes derecho e inferior derecho.
   - **Transición**: Dolly zoom + disolvencia suave hacia el nocturno tropical.

4. **Capítulo 4 (`align: right`) — Agentes de IA & Agentes Telefónicos**
   - **Escala y luz**: Final nocturno bioluminiscente; cielo índigo profundo, luciérnagas doradas y flora luminosa en coral y turquesa.
   - **`z-scene`**: Claro nocturno de selva bajo cielo estrellado índigo, con zona derecha despejada en azul noche para el texto y CTA.
   - **`z-mid` (héroe separado)**: Casuario bajo luz bioluminiscente junto a un colibrí iridiscente y mariposas morpho azules sobre flores nocturnas a la izquierda.
   - **`z-near`**: Helechos nocturnos con motas de luz dorada en los bordes izquierdo e inferior izquierdo.
   - **Acción final**: Botón `Iniciar proyecto` que abre `<dialog>` de contacto con estética nocturna tropical (sin imágenes adicionales).
