/**
 * Datos de la concesionaria.
 *
 * Los valores en `null` están PENDIENTES de confirmación: no se inventan.
 * Mientras tanto, los componentes muestran un marcador entre corchetes.
 * Al confirmarse un dato, se completa acá y aparece en todo el sitio.
 */

export const sitio = {
  nombre: 'Geely ROM',
  descripcion: 'Concesionaria Geely en Funes, Gran Rosario, Santa Fe.',
  ciudad: 'Funes',
  /** Zona a la que pertenece la ciudad: se nombra en textos y SEO. */
  zona: 'Gran Rosario',
  provincia: 'Santa Fe',

  /** Dirección completa del local (confirmada el 18/11, placa del local). */
  direccion: 'Av. Arturo Illia 1593, Funes, Santa Fe' as string | null,
  /** Horarios de atención, en texto (confirmados el 20/11). */
  horarios: 'Lunes a viernes de 9 a 19 h · Sábados de 9 a 13 h' as string | null,
  /**
   * No hay teléfono fijo: la concesionaria atiende por la línea de WhatsApp
   * (confirmado el 20/11). Si más adelante hay un fijo, se carga acá y las
   * páginas vuelven a mostrar la fila.
   */
  telefono: null as string | null,
  /**
   * WhatsApp en formato internacional sin signos (confirmado el 20/11).
   * Es un celular de Junín, Buenos Aires: 54 + 9 + 236 (característica) + 4711683.
   */
  whatsapp: '5492364711683' as string | null,
  /** El mismo número, con separadores, para mostrar en pantalla. */
  whatsappTexto: '+54 9 236 471-1683' as string | null,
  /** Email de contacto público (confirmado el 20/11). */
  email: 'Romgeely@gmail.com' as string | null,
  /** Enlaces a redes sociales. */
  redes: [
    { nombre: 'Instagram', href: 'https://www.instagram.com/geely.rom' },
  ] as { nombre: string; href: string }[],
  /**
   * URL del mapa embebido de Google Maps. Queda en `null` a propósito: el mapa
   * embebido carga cookies de Google y la política de privacidad dice que el
   * sitio no usa cookies. En su lugar se muestra la foto del local con un
   * enlace "Cómo llegar" (ver `TarjetaUbicacion.astro`).
   */
  mapa: null as string | null,
  /** Enlace a Google Maps para "Cómo llegar". Abre en otra pestaña: no carga nada en el sitio. */
  comoLlegar:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Av. Arturo Illia 1593, Funes, Santa Fe, Argentina'),
  /** Foto del frente del local. */
  fotoLocal: {
    src: '/local/frente.webp',
    alt: 'Frente del local de Geely ROM en Funes, con autos en exhibición',
  },
} as const;

/** Mensaje precargado en los enlaces de WhatsApp. */
export function enlaceWhatsApp(mensaje: string): string | null {
  if (!sitio.whatsapp) return null;
  return `https://wa.me/${sitio.whatsapp}?text=${encodeURIComponent(mensaje)}`;
}
