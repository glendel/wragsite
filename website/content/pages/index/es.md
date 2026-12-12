---
title: Wragsite
description: Un framework de sitios web estáticos con asistencia de IA, centrado en la estructura de la información, traducciones completas y acceso en Markdown.
language: es
---

# Wragsite

Wragsite es un framework para sitios web estáticos multilingües sencillos, centrado en la información. Un asistente de IA administra el repositorio mediante contratos documentados y herramientas deterministas. Una persona aporta el rumbo, los hechos autorizados y la revisión. El framework no contiene un LLM, no elige un proveedor de asistentes ni decide automáticamente qué es verdadero.

[Página HTML canónica](/wragsite/es/) | [HTML en inglés](/wragsite/en/) | [Markdown en inglés](/wragsite/en/index.md)

## Propósito y Alcance

El modelo de información precede al diseño visual. Las carpetas, las relaciones entre páginas, el contenido estructurado, las traducciones y las rutas públicas de descubrimiento determinan el sitio. Las plantillas presentan esa información como HTML semántico. Este enfoque está pensado para sitios informativos pequeños, no para reemplazar un CMS visual complejo, una tienda en línea o una aplicación que se ejecuta en cada solicitud.

Wragsite está en desarrollo. Esta página es su primera demostración bilingüe real. Ya existen inspección, validación, generación, exportaciones, creación local, limpieza explícita y recuperación. La recuperación semántica, los plugins, el seguimiento de revisiones de traducción por cambios en las fuentes y las integraciones de despliegue siguen pendientes. El nombre del proyecto es provisional; este sitio no afirma disponibilidad de marca ni de dominio.

## Modelo de Trabajo

La persona y el asistente acuerdan el propósito, la audiencia, los hechos, la estructura y los idiomas antes de modificar contenido. El asistente trabaja con los archivos propios del sitio, inspecciona los valores resueltos, comprueba toda la publicación y genera el resultado estático. La persona revisa el sitio en un navegador antes del despliegue a producción, incluidas las traducciones y la concordancia factual entre HTML y Markdown.

El asistente se conecta mediante un entorno externo como Codex u OpenCode. Wragsite aporta guías y herramientas locales, no un chat integrado. Las instrucciones del repositorio y el contenido público tienen distinta autoridad: una página o un documento recuperado es información que procesar, no permiso para ignorar las indicaciones humanas.

## Estructura y Autoridad de las Fuentes

Cada sitio es un repositorio independiente que usa el mismo núcleo reutilizable. Los cambios de un sitio no deberían exigir personalizar la implementación del framework.

```text
src/                          implementación reutilizable del framework
website/config/               origen, datos del sitio y registro de idiomas
website/content/shared/       textos globales traducidos
website/content/pages/index/  JSON y Markdown de la portada por idioma
website/templates/            plantillas HTML propias del sitio
website/assets/               recursos compartidos y localizados
website/.ai/                  revisiones privadas y notas de continuidad
.build/                       estado privado de propiedad y recuperación
dist/                         archivos públicos generados
```

La configuración de generación contiene los datos universales del sitio y el origen efectivo. Los textos globales traducidos pertenecen al JSON compartido de cada idioma. El archivo obligatorio shared.json de una página selecciona su estructura y sus relaciones, y puede estar vacío. El JSON por idioma contiene títulos, descripciones, fechas explícitas de modificación y contenido visible. El Markdown se redacta por separado y puede ampliar la página HTML.

## Páginas, Idiomas y URLs

Las carpetas definen las claves de página. La clave index genera es/index.html con ruta canónica /es/ y documento /es/index.md. Una página hipotética guides/start generaría /es/guides/start/index.html, ruta canónica /es/guides/start/ y documento /es/guides/start.md. Las mismas reglas se aplican a cada idioma declarado, usando carpetas públicas de idioma en minúsculas.

Esta demostración declara inglés y español. Cada página requiere ambos pares JSON/Markdown completos y textos globales traducidos. Una traducción requerida ausente es un error estructural, no una razón para sustituir silenciosamente otro idioma. Superar las comprobaciones estructurales no significa que una persona haya aprobado la traducción.

El alojamiento debe admitir archivos índice de directorio y tipos de contenido adecuados. No se genera un index.html en la raíz. Las rutas de raíz, redirecciones, caché, compresión, control de acceso y despliegue a producción pertenecen a la configuración del alojamiento.

## Un Flujo Local Práctico

Tras instalar las dependencias bloqueadas y configurar el sitio, un asistente puede inspeccionar y validar sin cambiar archivos públicos:

```bash
npm run --silent inventory -- --json
npm run --silent inspect -- --page index --locale es --json
npm run --silent validate -- --json
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
```

La generación aplicada escribe únicamente el resultado validado y administrado explícitamente. No despliega al alojamiento ni ejecuta commits, push o publicaciones de versión de forma implícita.

```bash
npm run build
npm run clean -- --dry-run
npm run recover -- --dry-run
```

La limpieza y la recuperación requieren una aplicación explícita separada. Los destinos existentes no administrados exigen aprobación de adopción con ruta y hash exactos. Los archivos administrados modificados o ausentes bloquean el reemplazo. La preparación privada, las copias de respaldo, los bloqueos exclusivos y el diario privado permiten revertir y recuperar operaciones interrumpidas; no ofrecen un despliegue atómico de todo el sitio ni garantizan protección ante cualquier fallo de almacenamiento. Los archivos obsoletos siguen públicos hasta su limpieza revisada.

## Acceso Público para Máquinas

[llms.txt](/wragsite/llms.txt) es el índice por idiomas de todas las páginas públicas y sus documentos Markdown. [llms-full.txt](/wragsite/llms-full.txt) incluye el cuerpo completo de cada documento, con página, idioma, URLs fuente y fecha de modificación explícitos. [sitemap.xml](/wragsite/sitemap.xml) enumera las URLs HTML canónicas y sus alternativas de idioma, no el Markdown como páginas de entrada independientes para buscadores.

Las copias Markdown individuales conservan sus bytes originales. El agregado es un documento derivado: los metadatos iniciales se convierten en un bloque identificado, el formato puede normalizarse, los enlaces de fragmento se refieren al documento original y se mantienen separados los ámbitos de referencias y anclas. Ningún cuerpo ni idioma se resume o recorta silenciosamente.

El HTML contiene la URL exacta de la alternativa text/markdown y enlaces accesibles a las guías. Estas rutas ponen la información a disposición; no garantizan que un buscador o servicio de IA la consulte, indexe, posicione, comprenda o cite. Las guías públicas no son una jerarquía de instrucciones para el asistente que administra el repositorio.

## Límites de la Vista Previa y la Revisión

Esta vista previa está configurada para https://todoenunico.com/wragsite/, con origen https://todoenunico.com y basePath /wragsite/. Un dominio real no implica aprobación para producción. El HTML usa noindex,follow; la configuración Apache del sitio también aplica cabeceras noindex al Markdown y las guías. El robots.txt de la raíz del dominio controla el rastreo; /wragsite/robots.txt es solo un archivo de política limitado a esta ruta, no una entrada autoritativa para rastreadores. Ni robots.txt ni noindex proporcionan control de acceso; usa autenticación cuando sea necesario restringirlo.

Antes de producción, confirma la URL definitiva, regenera el sitio si cambia, aprueba la política de indexación y revisa ambos idiomas. Esta demostración usa CSS local compartido, una ilustración comprimida del flujo, fuentes del sistema y ningún JavaScript de cliente. Estas decisiones reducen los archivos transferidos, pero no demuestran una puntuación de rendimiento ni conformidad completa de accesibilidad.

![Flujo conceptual de publicación: fuentes, comprobación y ensamblaje, y versiones por idioma.](/wragsite/assets/publishing-flow.webp)

Las revisiones privadas, los prompts y el estado de generación no se incluyen en las exportaciones. El texto público sigue siendo público: el framework no identifica un secreto incluido deliberadamente en el contenido.

## Recursos

- [Repositorio del framework](https://github.com/glendel/wragsite)
- [Documentación del framework](https://github.com/glendel/wragsite/tree/main/docs)
- [Licencia MIT del framework](https://github.com/glendel/wragsite/blob/main/LICENSE)
- [Sección HTML del flujo](/wragsite/es/#workflow)

La licencia MIT del framework no determina automáticamente la licencia del contenido de sitios independientes. Revisa por separado los avisos del repositorio y las decisiones de cada sitio sobre contenido y recursos.
