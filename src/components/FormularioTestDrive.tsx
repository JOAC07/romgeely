import { useState, type SubmitEvent } from 'react';

interface Props {
  modelos: string[];
  /** Mientras no estén confirmados los destinatarios, el envío queda desactivado. */
  envioHabilitado: boolean;
}

interface Errores {
  nombre?: string;
  telefono?: string;
  consentimiento?: string;
}

/**
 * Formulario corto de prueba de manejo.
 *
 * Valida en el cliente. El envío real se implementa con la Pages Function
 * cuando estén confirmados los mails de destino: hasta entonces el botón
 * queda desactivado, para no simular algo que no funciona.
 */
export default function FormularioTestDrive({ modelos, envioHabilitado }: Props) {
  const [errores, setErrores] = useState<Errores>({});

  function validar(datos: FormData): Errores {
    const encontrados: Errores = {};
    const nombre = String(datos.get('nombre') ?? '').trim();
    const telefono = String(datos.get('telefono') ?? '').trim();

    if (nombre.length < 2) encontrados.nombre = 'Escribí tu nombre.';
    if (telefono.replace(/\D/g, '').length < 8)
      encontrados.telefono = 'Escribí un teléfono con característica.';
    if (!datos.get('consentimiento'))
      encontrados.consentimiento = 'Necesitamos tu consentimiento para responderte.';

    return encontrados;
  }

  function alEnviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrores(validar(new FormData(evento.currentTarget)));
  }

  const claseCampo =
    'mt-2 w-full rounded-xl border border-primary/15 bg-white px-4 py-3 text-body text-primary transition-colors placeholder:text-primary/40 focus:border-accent-ink';

  return (
    <form noValidate onSubmit={alEnviar} className="vidrio p-6 shadow-xl shadow-primary/5 sm:p-8">
      <div>
        <label htmlFor="td-nombre" className="text-body font-medium text-primary">
          Nombre
        </label>
        <input
          id="td-nombre"
          name="nombre"
          type="text"
          autoComplete="name"
          aria-invalid={errores.nombre ? true : undefined}
          aria-describedby={errores.nombre ? 'td-nombre-error' : undefined}
          className={claseCampo}
        />
        {errores.nombre && (
          <p id="td-nombre-error" className="mt-2 text-body text-[#9B2C2C]">
            {errores.nombre}
          </p>
        )}
      </div>

      <div className="mt-5">
        <label htmlFor="td-telefono" className="text-body font-medium text-primary">
          Teléfono
        </label>
        <input
          id="td-telefono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-invalid={errores.telefono ? true : undefined}
          aria-describedby={errores.telefono ? 'td-telefono-error' : undefined}
          className={claseCampo}
        />
        {errores.telefono && (
          <p id="td-telefono-error" className="mt-2 text-body text-[#9B2C2C]">
            {errores.telefono}
          </p>
        )}
      </div>

      <div className="mt-5">
        <label htmlFor="td-modelo" className="text-body font-medium text-primary">
          Modelo de interés
        </label>
        <select id="td-modelo" name="modelo" defaultValue={modelos[0]} className={claseCampo}>
          {modelos.map((modelo) => (
            <option key={modelo} value={modelo}>
              {modelo}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 flex gap-3">
        <input
          id="td-consentimiento"
          name="consentimiento"
          type="checkbox"
          aria-invalid={errores.consentimiento ? true : undefined}
          aria-describedby={errores.consentimiento ? 'td-consentimiento-error' : undefined}
          className="mt-1 h-4 w-4 shrink-0 accent-[#3F5688]"
        />
        <div>
          <label htmlFor="td-consentimiento" className="text-body text-primary/75">
            Acepto que Geely ROM use mis datos para responder esta consulta, según la{' '}
            <a href="/privacidad" className="text-accent-ink underline underline-offset-4">
              Política de privacidad
            </a>
            .
          </label>
          {errores.consentimiento && (
            <p id="td-consentimiento-error" className="mt-2 text-body text-[#9B2C2C]">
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
        Agendar test drive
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
