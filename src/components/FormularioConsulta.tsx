import { useEffect, useState, type SubmitEvent } from 'react';

interface Props {
  /** Opciones del selector de modelo. */
  modelos: string[];
  /** Mientras no estén confirmados los destinatarios, el envío queda desactivado. */
  envioHabilitado: boolean;
  /** En la ficha de un modelo el campo viene precargado y no se elige. */
  modeloFijo?: string;
  /** El formulario largo de contacto suma email, motivo y mensaje. */
  completo?: boolean;
  textoBoton?: string;
  /**
   * Mapa de identificador de modelo a nombre. Si está, el formulario lee
   * `?modelo=` de la dirección y deja ese modelo elegido: así el botón
   * "Consultar" de una tarjeta llega con el modelo puesto.
   */
  slugs?: Record<string, string>;
}

const MOTIVOS = ['Consulta general', 'Prueba de manejo', 'Cotización'];

interface Errores {
  nombre?: string;
  telefono?: string;
  email?: string;
  consentimiento?: string;
}

/**
 * Formulario de consulta. Se usa en el Inicio, en la ficha de cada modelo
 * (con el modelo precargado) y, más adelante, en Contacto.
 *
 * Valida en el cliente. El envío real se implementa con la Pages Function
 * cuando estén confirmados los mails de destino: hasta entonces el botón
 * queda desactivado, para no simular algo que no funciona.
 */
export default function FormularioConsulta({
  modelos,
  envioHabilitado,
  modeloFijo,
  completo = false,
  textoBoton = 'Agendar test drive',
  slugs,
}: Props) {
  const [errores, setErrores] = useState<Errores>({});
  const [modeloElegido, setModeloElegido] = useState(modeloFijo ?? modelos[0] ?? '');

  useEffect(() => {
    if (!slugs) return;
    const pedido = new URLSearchParams(window.location.search).get('modelo');
    const nombre = pedido ? slugs[pedido] : undefined;
    if (nombre) setModeloElegido(nombre);
  }, [slugs]);

  function validar(datos: FormData): Errores {
    const encontrados: Errores = {};
    const nombre = String(datos.get('nombre') ?? '').trim();
    const telefono = String(datos.get('telefono') ?? '').trim();
    const email = String(datos.get('email') ?? '').trim();

    if (nombre.length < 2) encontrados.nombre = 'Escribí tu nombre.';
    if (telefono.replace(/\D/g, '').length < 8)
      encontrados.telefono = 'Escribí un teléfono con característica.';
    if (completo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      encontrados.email = 'Escribí un email válido.';
    if (!datos.get('consentimiento'))
      encontrados.consentimiento = 'Necesitamos tu consentimiento para responderte.';

    return encontrados;
  }

  function alEnviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrores(validar(new FormData(evento.currentTarget)));
  }

  const claseCampo =
    'mt-2 w-full rounded-xl border border-primary/15 bg-white px-4 py-3 text-body text-primary transition-colors placeholder:text-primary/50 focus:border-accent-ink';
  const claseError = 'error-entra mt-2 text-body text-[#9B2C2C]';

  /*
    El formulario no lleva data-revelar: el script de animación le agregaba
    data-revelado antes de que React hidratara y el árbol dejaba de coincidir.
    La aparición la maneja el contenedor de la página, que está fuera de la isla.
  */
  return (
    <form noValidate onSubmit={alEnviar} className="vidrio p-6 shadow-xl shadow-primary/5 sm:p-8">
      <div>
        <label htmlFor="fc-nombre" className="text-body font-medium text-primary">
          Nombre
        </label>
        <input
          id="fc-nombre"
          name="nombre"
          type="text"
          autoComplete="name"
          aria-invalid={errores.nombre ? true : undefined}
          aria-describedby={errores.nombre ? 'fc-nombre-error' : undefined}
          className={claseCampo}
        />
        {errores.nombre && (
          <p id="fc-nombre-error" className={claseError}>
            {errores.nombre}
          </p>
        )}
      </div>

      <div className="mt-5">
        <label htmlFor="fc-telefono" className="text-body font-medium text-primary">
          Teléfono
        </label>
        <input
          id="fc-telefono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-invalid={errores.telefono ? true : undefined}
          aria-describedby={errores.telefono ? 'fc-telefono-error' : undefined}
          className={claseCampo}
        />
        {errores.telefono && (
          <p id="fc-telefono-error" className={claseError}>
            {errores.telefono}
          </p>
        )}
      </div>

      {completo && (
        <div className="mt-5">
          <label htmlFor="fc-email" className="text-body font-medium text-primary">
            Email
          </label>
          <input
            id="fc-email"
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={errores.email ? true : undefined}
            aria-describedby={errores.email ? 'fc-email-error' : undefined}
            className={claseCampo}
          />
          {errores.email && (
            <p id="fc-email-error" className={claseError}>
              {errores.email}
            </p>
          )}
        </div>
      )}

      <div className="mt-5">
        <label htmlFor="fc-modelo" className="text-body font-medium text-primary">
          Modelo de interés
        </label>
        {modeloFijo ? (
          <>
            <input type="hidden" name="modelo" value={modeloFijo} />
            <p
              id="fc-modelo"
              className="mt-2 rounded-xl border border-primary/15 bg-surface-variant px-4 py-3 text-body text-primary"
            >
              {modeloFijo}
            </p>
          </>
        ) : (
          <select
            id="fc-modelo"
            name="modelo"
            value={modeloElegido}
            onChange={(evento) => setModeloElegido(evento.target.value)}
            className={claseCampo}
          >
            {modelos.map((modelo) => (
              <option key={modelo} value={modelo}>
                {modelo}
              </option>
            ))}
          </select>
        )}
      </div>

      {completo && (
        <div className="mt-5">
          <label htmlFor="fc-motivo" className="text-body font-medium text-primary">
            Motivo
          </label>
          <select id="fc-motivo" name="motivo" defaultValue={MOTIVOS[0]} className={claseCampo}>
            {MOTIVOS.map((motivo) => (
              <option key={motivo} value={motivo}>
                {motivo}
              </option>
            ))}
          </select>
        </div>
      )}

      {completo && (
        <div className="mt-5">
          <label htmlFor="fc-mensaje" className="text-body font-medium text-primary">
            Mensaje <span className="text-primary/75">(opcional)</span>
          </label>
          <textarea id="fc-mensaje" name="mensaje" rows={4} className={`${claseCampo} resize-y`} />
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <input
          id="fc-consentimiento"
          name="consentimiento"
          type="checkbox"
          aria-invalid={errores.consentimiento ? true : undefined}
          aria-describedby={errores.consentimiento ? 'fc-consentimiento-error' : undefined}
          className="mt-1 h-4 w-4 shrink-0 accent-[#3F5688]"
        />
        <div>
          <label htmlFor="fc-consentimiento" className="text-body text-primary/80">
            Acepto que Geely ROM use mis datos para responder esta consulta, según la{' '}
            <a href="/privacidad" className="text-accent-ink underline underline-offset-4">
              Política de privacidad
            </a>
            .
          </label>
          {errores.consentimiento && (
            <p id="fc-consentimiento-error" className={claseError}>
              {errores.consentimiento}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={!envioHabilitado}
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-accent px-7 py-3.5 text-body font-medium text-white transition-colors hover:bg-accent-ink disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-accent"
      >
        {textoBoton}
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </button>

      {!envioHabilitado && (
        <p className="mt-3 text-center font-mono text-[0.6875rem] text-primary/75">
          [PENDIENTE · destino de las consultas sin confirmar]
        </p>
      )}
    </form>
  );
}
