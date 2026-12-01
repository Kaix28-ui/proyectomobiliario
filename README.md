INMOTECH CHIRIQUÍ — PROYECTO WEB CORREGIDO

ARCHIVOS WEB:
- index.html: estructura de las cuatro pantallas
- styles.css: CSS adaptable para móvil, tableta y escritorio
- app.js: navegación, marcadores, paneles informativos y formulario
- assets/casa-exterior.glb: maqueta exterior
- assets/casa-interior.glb: maqueta interior
- assets/*.webp: imágenes que se muestran mientras carga el modelo 3D

EJECUCIÓN:
1. Abre esta carpeta web/ en VS Code.
2. Ejecuta: py -m http.server 8000
3. Visita: http://localhost:8000

Enlaces publicados (HTTPS):
- GitHub Pages: https://kaix28-ui.github.io/proyectomobiliario/
- Netlify: https://inmotechchiriqui.netlify.app/
- Los visores se incluyen en vendor/. Usa HTTPS para probar el giro desde un celular.
- No abras el archivo con doble clic (file://).

CORRECCIONES:
- Sin ancho artificial de 560px en monitor de escritorio.
- Panel de detalles visible dentro del visor al seleccionar puntos 1–6.
- Coordenadas corregidas para sala, cocina, terraza, dos habitaciones y baño.
- Los botones de espacios también abren las fichas.
- Mostrar/ocultar puntos y restaurar vista.

DEMOSTRACIÓN:
- El formulario no envía datos a ningún servidor o agente.
- El enlace del QR histórico es privado y no se actualiza desde este ZIP.

🌸🐸
