# Interfaz de IceGloo

La portada presenta Ice Code, Store y el trabajo en equipo. El acceso se abre en un diálogo y el espacio interno utiliza una barra lateral en escritorio y navegación inferior en móvil.

## Archivos

- `index.html` contiene la portada, el diálogo de acceso y la estructura del espacio.
- `design.css` contiene los estilos de la nueva interfaz.
- `design.js` añade la búsqueda de secciones, la vista previa, el carrusel y la lectura de ejemplos.
- `assets/icegloo-mark.svg` y los archivos `icegloo-wordmark-*.svg` contienen el nuevo logo.
- `www/` contiene la copia para Capacitor.

## Componentes de Vengeance UI

Se incluyen las fuentes de [Vengeance UI](https://github.com/Ashutoshx11/VengeanceUI) bajo su licencia MIT en `src/vengeance/components/`. La barra de navegación adapta los enlaces y el selector de tema al funcionamiento de IceGloo. Los textos y datos de ejemplo se personalizaron para el proyecto.

La portada utiliza Liquid Button, Gooey Text Reveal, Agent Bento Grid, Voice Testimonials, Pricing Section, Pricing Tiers, Logo Slider, Notch Navbar y Search Modal. Para el carrusel se usa Perspective Carousel, disponible en el registro consultado. Los nombres `cylinder-carousel`, `solar-system` y `why-us-bento` devolvieron 404 en los enlaces proporcionados.

Para modificar los componentes, instala las dependencias con `npm install` y ejecuta `npm run build:vengeance`. Después ejecuta `npm run sync:www` para actualizar la copia de Capacitor. Los archivos compilados están incluidos en `vendor/`.

## Vista local

Desde la raíz del proyecto, ejecuta `python -m http.server 4173` y abre `http://localhost:4173`.

Para actualizar la copia de Capacitor después de editar los archivos, ejecuta `npm run sync:www`.

## Detalles de la propuesta

Los precios y las historias son ejemplos ilustrativos. No se habilitan cobros ni suscripciones. Las tarjetas de voz reproducen clips sintéticos incluidos en `assets/voices/`.
