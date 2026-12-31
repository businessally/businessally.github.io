# Product Requirements — Cassowary Agencia Digital

## Experiencia
- Sitio web interactivo con parallax 3D multicapa (`z-scene`, `z-mid`, `z-near`) generado con Nano Banana 3, inspirado en el estilo de ilustración gouache y papel recortado de la plantilla de referencia.
- Ambientación continua de selva tropical con aves llamativas animadas (incluyendo el casuario, tucanes, guacamayo, quetzal y colibrí) con movimiento vivo y profundidad constante.
- Mantener en todo momento la estética del trópico: sin secciones secundarias blancas/beige que rompan la inmersión, sin imágenes adicionales fuera de la experiencia parallax, y con texto mínimo y directo en español.
- La portada presenta el tucán con «Cassowary» como único titular y con gran protagonismo; la segunda escena presenta al casuario. El recorrido termina con un footer discreto integrado en la selva, sin imágenes independientes.

## Servicios presentados
1. **Páginas web para empresas y experiencias 3D** (expertos en webs 3D/parallax inmersivas).
2. **Automatización de flujos de trabajo** para empresas.
3. **Tiendas online y soluciones digitales** a medida.
4. **Agentes de IA y agentes telefónicos** conversacionales.

## Interacción y accesibilidad
- Navegación fluida por scroll entre 4 capítulos, parallax de puntero en escritorio, aves animadas en vuelo/movimiento sutil, y barra superior mínima transparente revelada tras la portada; en la escena del casuario, la píldora de navegación se ubica a la izquierda para no taparle la cabeza.
- Modal `<dialog>` accesible para solicitar contacto o proyecto desde la cabecera o el capítulo final.
- El formulario prepara un correo `mailto:` a `contact@cassowary.pro`, con asunto y plantilla que incluyen el servicio, el nombre, el correo y el mensaje escritos. El visitante debe revisar y enviar el borrador desde su propia aplicación; la web no afirmará que el correo ya se envió.
- En la portada, kicker, descripción y llamada a la acción deben leerse por delante de las capas en escritorio amplio, mientras «Cassowary» conserva un solape visual controlado. Añadir overscan suficiente para ocultar bordes de capas al mover el puntero sin borrar la separación de profundidad.
- La misma secuencia de cuatro escenas, capas y transiciones impulsadas por scroll debe funcionar en móvil, tablet y escritorio; adaptar encuadres, tipografía y controles al viewport sin reemplazarla por capítulos estáticos ni desactivar el parallax.
- Soporte completo de `prefers-reduced-motion: reduce`, diseño responsive en todas las orientaciones y tamaños, y parámetros de verificación `?p=`, `?screenshot=1` y `?reducedMotion=1`.
