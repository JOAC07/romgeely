/**
 * Parte de servidor del sitio. Solo atiende el envío del formulario de
 * consulta; todo lo demás lo sirven los archivos estáticos de /dist.
 *
 * El correo sale por Resend. La clave viaja como secreto de Cloudflare y
 * nunca está en el repositorio.
 */

interface Entorno {
  ASSETS: { fetch: (peticion: Request) => Promise<Response> };
  /** Secreto, cargado en Cloudflare: Settings → Variables and Secrets. */
  RESEND_API_KEY?: string;
  /** Dónde llegan las consultas. */
  CONSULTAS_DESTINO?: string;
  /** Remitente. Con dominio propio se cambia por uno del dominio. */
  CONSULTAS_REMITENTE?: string;
}

interface Consulta {
  nombre: string;
  telefono: string;
  email: string;
  modelo: string;
  motivo: string;
  mensaje: string;
  origen: string;
  /* Campo trampa: los robots lo completan, las personas no lo ven. */
  apellido2: string;
}

const LARGO_MAXIMO = 2000;

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().slice(0, LARGO_MAXIMO) : '';
}

function respuesta(cuerpo: Record<string, unknown>, estado: number): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

/** Evita que lo que escribe el visitante se interprete como HTML en el mail. */
function escapar(valor: string): string {
  return valor
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function armarMail(c: Consulta): { asunto: string; html: string; plano: string } {
  const filas: [string, string][] = [
    ['Nombre', c.nombre],
    ['Teléfono', c.telefono],
    ['Email', c.email],
    ['Modelo', c.modelo],
    ['Motivo', c.motivo],
    ['Mensaje', c.mensaje],
    ['Página', c.origen],
  ].filter(([, valor]) => valor !== '') as [string, string][];

  const asunto = c.modelo
    ? `Consulta web · ${c.modelo} · ${c.nombre}`
    : `Consulta web · ${c.nombre}`;

  const html = `<h2 style="font-family:system-ui,sans-serif">Nueva consulta desde el sitio</h2>
<table style="font-family:system-ui,sans-serif;border-collapse:collapse">
${filas
  .map(
    ([etiqueta, valor]) =>
      `<tr><td style="padding:4px 12px 4px 0;color:#555;vertical-align:top">${etiqueta}</td><td style="padding:4px 0"><strong>${escapar(
        valor,
      ).replace(/\n/g, '<br>')}</strong></td></tr>`,
  )
  .join('\n')}
</table>`;

  const plano = filas.map(([etiqueta, valor]) => `${etiqueta}: ${valor}`).join('\n');
  return { asunto, html, plano };
}

export default {
  async fetch(peticion: Request, entorno: Entorno): Promise<Response> {
    const url = new URL(peticion.url);

    if (url.pathname !== '/api/consulta') {
      return entorno.ASSETS.fetch(peticion);
    }
    if (peticion.method !== 'POST') {
      return respuesta({ ok: false, error: 'metodo' }, 405);
    }

    let datos: Partial<Record<keyof Consulta, unknown>>;
    try {
      datos = (await peticion.json()) as Partial<Record<keyof Consulta, unknown>>;
    } catch {
      return respuesta({ ok: false, error: 'json' }, 400);
    }

    const consulta: Consulta = {
      nombre: texto(datos.nombre),
      telefono: texto(datos.telefono),
      email: texto(datos.email),
      modelo: texto(datos.modelo),
      motivo: texto(datos.motivo),
      mensaje: texto(datos.mensaje),
      origen: texto(datos.origen),
      apellido2: texto(datos.apellido2),
    };

    /* Robot: se le contesta que sí y no se manda nada. */
    if (consulta.apellido2 !== '') return respuesta({ ok: true }, 200);

    if (consulta.nombre.length < 2 || consulta.telefono.replace(/\D/g, '').length < 8) {
      return respuesta({ ok: false, error: 'datos' }, 400);
    }

    if (!entorno.RESEND_API_KEY) {
      /* Sin clave no se puede enviar: se avisa, no se finge que salió. */
      return respuesta({ ok: false, error: 'sin-configurar' }, 503);
    }

    const { asunto, html, plano } = armarMail(consulta);
    const destino = entorno.CONSULTAS_DESTINO ?? 'Romgeely@gmail.com';
    const remitente = entorno.CONSULTAS_REMITENTE ?? 'Geely ROM <onboarding@resend.dev>';

    let envio: Response;
    try {
      envio = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${entorno.RESEND_API_KEY}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          from: remitente,
          to: [destino],
          subject: asunto,
          html,
          text: plano,
          /* Responder en el cliente de correo le contesta al interesado. */
          ...(consulta.email ? { reply_to: consulta.email } : {}),
        }),
      });
    } catch (fallo) {
      /* Si Resend no responde, el formulario ofrece WhatsApp. */
      console.error('No se pudo contactar a Resend', fallo);
      return respuesta({ ok: false, error: 'envio' }, 502);
    }

    if (!envio.ok) {
      console.error('Resend respondió', envio.status, await envio.text());
      return respuesta({ ok: false, error: 'envio' }, 502);
    }

    return respuesta({ ok: true }, 200);
  },
};
