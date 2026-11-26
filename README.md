# Geely ROM — sitio web

Sitio de la concesionaria **Geely ROM**, en Funes, Gran Rosario (Santa Fe, Argentina).
Catálogo de modelos, fichas técnicas y captación de consultas.

Astro + TypeScript + islas React + Tailwind. Salida estática, sin base de datos.

## Requisitos

Node.js 22.23.4 o superior.

## Comandos

Desde esta carpeta:

| Comando | Qué hace |
|---|---|
| `npm install` | Instala las dependencias. Solo la primera vez o al cambiarlas |
| `npm run dev` | Servidor de desarrollo en http://localhost:4321 |
| `npm run dev -- --host` | Igual, pero accesible desde el celular en la misma red |
| `npm run build` | Verifica tipos y genera el sitio en `dist/` |
| `npm run preview` | Sirve `dist/` para revisar el resultado final |

Si cambiás `src/content.config.ts` o un JSON de modelos y no ves el cambio, la
colección quedó en caché: cortá el servidor, borrá `.astro` y `node_modules/.vite`,
y volvé a arrancar.

## Estructura

```
src/
  pages/            Una página por archivo; el nombre define la URL
    index.astro         Inicio
    modelos/            Listado y ficha de cada modelo
    contacto.astro      Formulario y datos del local
    privacidad.astro    Política de privacidad (Ley 25.326)
  layouts/Base.astro   <head>, encabezado, pie y scripts de animación
  components/          Componentes compartidos
  content/modelos/     Un JSON por modelo, con toda la ficha
  content.config.ts    Esquema tipado de la colección (zod)
  data/sitio.ts        Datos de la concesionaria
  styles/global.css    Tailwind y fundamentos del diseño
public/
  hero/                Fotos del carrusel del Inicio
  modelos/<modelo>/    Fotos de cada ficha
  360/                 Cuadros del visor giratorio del EX5
  fichas/              Fichas técnicas en PDF
```

## Dónde se cambian los datos

| Qué | Dónde |
|---|---|
| Dirección, horarios, WhatsApp, email, redes | `src/data/sitio.ts` |
| Todo lo de un modelo: specs, fotos, colores | `src/content/modelos/<modelo>.json` |
| Razón social y plazos de la política | `src/pages/privacidad.astro` |

Los datos que todavía no están confirmados se dejan en `null` y la página
muestra un marcador entre corchetes. **No se inventan.**

## Diseño de las fichas

Las fichas del ICON y del EX5 usan un diseño con barra de secciones, títulos
centrados y tecnología en filas alternadas. La Riddara sigue con el diseño
anterior porque le faltan fotos. El interruptor es la constante
`CON_DISENO_NUEVO` en `src/pages/modelos/[modelo].astro`.

## Variables de entorno

| Variable | Para qué |
|---|---|
| `SITE_URL` | Dominio definitivo. Habilita el sitemap y las URLs canónicas |

## Publicación

Cloudflare Pages, conectado a este repositorio.

- Comando de build: `npm run build`
- Carpeta de salida: `dist`
- Variable de entorno: `SITE_URL`

El envío del formulario necesita una Pages Function con Resend y las
direcciones de destino, que todavía no están definidas.

## Imágenes

Las fotos de los modelos son material oficial de la marca y fotos propias del
local. **No se usan imágenes generadas con IA**: en un sitio de una
concesionaria real, muestran un vehículo que no es el que se vende.

Queda una excepción por reemplazar: `public/hero/geely-rom-ancho.webp` y
`public/hero/geely-rom-movil.webp`, la primera placa del Inicio. Están
generadas con IA; las patentes dicen "GEELY EXS" y "RIOOARA", y el tercer
vehículo es una SUV cuando la Riddara es una pick-up. Hay que cambiarlas por
una foto real de las tres unidades antes de publicar.

## Pendientes antes de publicar

- Reemplazar la primera placa del Inicio (ver arriba).
- Fotos del ICON en la agencia: la sección "En la agencia" de su ficha muestra
  un marcador hasta que estén. Las del EX5 ya están cargadas.
- Logo de Geely ROM con fondo transparente, para encabezado, pie y favicon.
- Dominio definitivo, para `SITE_URL`.
- Direcciones de destino de las consultas del formulario.
- La ficha de la Riddara sigue con el diseño anterior; le faltan fotos de
  tecnología y del local.
