import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

/**
 * Un archivo por modelo. Las tarjetas, el carrusel del Inicio y las fichas
 * se generan desde acá: no se duplican datos entre páginas.
 *
 * Los bloques de la ficha son opcionales a propósito: lo que todavía no está
 * en los datos aparece como marcador en la página, en lugar de inventarse.
 * Para completarlos alcanza con editar el JSON del modelo.
 */
const cifra = z.object({ valor: z.string(), etiqueta: z.string() });

/** Foto ya optimizada, dentro de `public/modelos/<modelo>/`. */
const foto = z.object({ src: z.string(), alt: z.string() });

const modelos = defineCollection({
  loader: glob({ base: './src/content/modelos', pattern: '**/*.json' }),
  schema: z.object({
    /** Nombre comercial, como se muestra. */
    nombre: z.string(),
    /** Etiqueta corta del tipo de vehículo y motorización. */
    etiqueta: z.string(),
    /** Versiones comercializadas, en texto. */
    versiones: z.string(),
    /** Para el filtro del listado de modelos. */
    motorizacion: z.enum(['nafta', 'electrico', 'hibrido']),
    /** Tres cifras clave, en el orden en que se muestran. */
    destacados: z.array(cifra).length(3),
    /** Orden en el listado y en el carrusel del Inicio. */
    orden: z.number().int(),

    // ---- Bloques de la ficha. Todo lo de acá abajo sale de la ficha técnica.

    /** Frase corta en el hero de la ficha. */
    eslogan: z.string().optional(),
    /** Foto de fondo del slide de este modelo en el carrusel del Inicio. */
    fotoHero: z
      .object({
        ancho: z.string(),
        /** Recorte para celular y tablet. Sin esto se usa la apaisada. */
        movil: z.string().optional(),
        alt: z.string(),
        /** Encuadre al recortar, por ejemplo "72% center". */
        posicion: z.string().optional(),
      })
      .optional(),
    /** Cuarta cifra de "Lo mejor del modelo", si la ficha técnica la aporta. */
    cifraExtra: cifra.optional(),
    exterior: z
      .object({
        titulo: z.string(),
        parrafos: z.array(z.string()).min(1),
      })
      .optional(),
    interior: z
      .object({
        titulo: z.string(),
        parrafos: z.array(z.string()).min(1),
        indicadores: z.array(cifra).max(4).optional(),
      })
      .optional(),
    /** Cuatro tarjetas de tecnología y conectividad. */
    tecnologia: z.array(z.object({ titulo: z.string(), descripcion: z.string() })).optional(),
    /** Tres tarjetas que agrupan el equipamiento de seguridad. */
    seguridad: z
      .array(z.object({ titulo: z.string(), items: z.array(z.string()).min(1) }))
      .optional(),
    /** Ficha técnica en bloques: motor, transmisión, chasis, dimensiones. */
    performance: z
      .array(
        z.object({
          titulo: z.string(),
          filas: z.array(z.object({ etiqueta: z.string(), valor: z.string() })).min(1),
        }),
      )
      .optional(),
    /** Ruta del PDF de la ficha técnica dentro de `public`. */
    fichaPdf: z.string().optional(),
    /** Tabla comparativa de versiones. */
    tablaVersiones: z
      .object({
        nombres: z.array(z.string()).min(1),
        filas: z.array(z.object({ etiqueta: z.string(), valores: z.array(z.string()).min(1) })),
        /** Aclaración debajo de la tabla. */
        nota: z.string().optional(),
      })
      .optional(),
    /**
     * Colores de carrocería. `hex` solo cuando se conoce el color exacto;
     * sin él se muestra el nombre, para no inventar una muestra.
     */
    colores: z
      .array(
        z.object({
          nombre: z.string(),
          hex: z.string().optional(),
          /**
           * Foto del modelo en ese color. Si todos los colores la tienen, la
           * ficha suma la sección "Colores disponibles".
           */
          foto: foto.optional(),
        }),
      )
      .optional(),
    /** Cuántas fotos tiene la galería, una vez entregadas. */
    fotosGaleria: z.number().int().min(0).optional(),
    /**
     * Fotos de cada bloque. Lo que falta se muestra como marcador.
     * `hero` y `galeria` reemplazan a los marcadores en el orden dado;
     * `exterior` (dos) y `tecnologia` siguen el orden de sus bloques.
     */
    fotos: z
      .object({
        /** Tarjeta del modelo, 16:10. */
        tarjeta: foto.optional(),
        /** Carrusel del hero de la ficha, 16:9. */
        hero: z.array(foto).min(1).optional(),
        /** Las dos fotos del bloque Exterior, 4:5. */
        exterior: z.array(foto).max(2).optional(),
        /** Bloque Interior, 16:9. */
        interior: foto.optional(),
        /** Una por tarjeta de tecnología, en el mismo orden, 4:3. */
        tecnologia: z.array(foto).optional(),
        /** Fotos del vehículo en el local, 16:10. */
        galeria: z.array(foto).min(1).optional(),
        /**
         * Forma del marco de la galería. Por defecto 16:10. `4/3` cuando las
         * fotos se sacaron con el teléfono en vertical: con un marco más
         * ancho el vehículo queda cortado.
         */
        galeriaRelacion: z.enum(['16/10', '4/3']).optional(),
      })
      .optional(),
    /**
     * Visor 360°. Los cuadros van en `public/360/<base>-<clave>-01.webp`
     * hasta `-24.webp`, numerados desde el frente y en sentido horario.
     */
    visor360: z
      .object({
        base: z.string(),
        cuadros: z.number().int().min(8).default(24),
        colores: z
          .array(
            z.object({
              clave: z.string(),
              nombre: z.string(),
              hex: z.string(),
            }),
          )
          .min(1),
      })
      .optional(),
  }),
});

export const collections = { modelos };
