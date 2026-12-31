# Requisitos — Cassowary Estudio Digital

## Experiencia
- Sitio web interactivo con parallax 3D multicapa (`z-scene`, `z-mid`, `z-near`) generado con Nano Banana 3 e inspirado en ilustración gouache y papel recortado.
- Ambientación continua de selva tropical con aves llamativas animadas, incluyendo el casuario, tucanes, guacamayo, quetzal y colibrí.
- Mantener siempre la estética tropical: sin secciones secundarias blancas/beige, sin imágenes adicionales fuera de la experiencia parallax y con texto mínimo y directo en español.
- La portada presenta al tucán y «Cassowary» como único titular protagonista; la segunda escena presenta al casuario. El recorrido termina con un footer selvático discreto y sin imágenes independientes.

## Servicios presentados
1. **Páginas web para empresas y experiencias 3D**, incluyendo webs 3D/parallax inmersivas.
2. **Automatización de flujos de trabajo** para empresas.
3. **Tiendas online y soluciones digitales** a medida.
4. **Agentes de IA y agentes telefónicos** conversacionales.

## Interacción y accesibilidad
- Navegación fluida por scroll entre cuatro capítulos, parallax del puntero en escritorio, aves animadas y una cabecera mínima que aparece tras la portada; en la escena del casuario, la navegación se coloca a la izquierda para no tapar su cabeza.
- Modal `<dialog>` accesible para iniciar el contacto desde la cabecera o el capítulo final.
- El formulario prepara un correo `mailto:` a `contact@cassowary.pro`, con asunto y plantilla rellenados con servicio, nombre, correo y mensaje. El visitante debe revisar y enviar el borrador desde su app; la web no afirma que el mensaje ya se envió.
- En la portada, kicker, descripción y llamada a la acción deben permanecer legibles por delante de las capas en escritorio amplio, mientras «Cassowary» conserva un solape visual controlado. El overscan oculta bordes de planos al mover el puntero sin borrar la separación de profundidad.
- Las cuatro escenas y transiciones por scroll deben funcionar en móvil, tablet y escritorio; adaptar encuadres, tipografía y controles al viewport sin sustituir la experiencia por capítulos estáticos ni desactivar el parallax.
- Soporte de `prefers-reduced-motion`, orientaciones y tamaños responsive, y parámetros de verificación `?p=`, `?screenshot=1` y `?reducedMotion=1`.

## Migración y alojamiento estático
- El repositorio contiene los recursos necesarios para reproducir la experiencia actual: las ocho capas WebP, las fuentes locales y sus licencias OFL, favicon/iconos, código, estilos y configuración.
- El cliente no debe depender de imágenes en Manus Storage ni de Google Fonts remotas. Las rutas de imágenes, fuentes e iconos deben funcionar en la raíz local y bajo el prefijo de un repositorio de GitHub Pages.
- Vite genera `dist/`; en GitHub Actions la base del build se deriva del nombre del repositorio. El workflow de Pages se activa manualmente y no se ejecutará como parte de la preparación.
- La migración no debe habilitar Pages, publicar el sitio ni cambiar la visibilidad del repositorio.
- GitHub Pages sirve solo el cliente estático: no ejecuta Express, MySQL ni las rutas del backend. El formulario continúa siendo `mailto:` y no depende del servidor.
