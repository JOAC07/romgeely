import { useEffect, useId, useRef, useState } from 'react';

export interface EnlaceModelo {
  nombre: string;
  href: string;
}

interface Props {
  modelos: EnlaceModelo[];
  rutaActual: string;
}

/**
 * Navegación del encabezado: desplegable de modelos en escritorio y menú
 * lateral en móvil. Ambos se cierran con Escape y al hacer clic afuera.
 */
export default function Navegacion({ modelos, rutaActual }: Props) {
  const [desplegado, setDesplegado] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const desplegableRef = useRef<HTMLDivElement>(null);
  const botonMenuRef = useRef<HTMLButtonElement>(null);
  const idDesplegable = useId();
  const idMenu = useId();

  useEffect(() => {
    function alPresionarTecla(evento: KeyboardEvent) {
      if (evento.key !== 'Escape') return;
      setDesplegado(false);
      if (menuAbierto) {
        setMenuAbierto(false);
        botonMenuRef.current?.focus();
      }
    }

    function alHacerClicAfuera(evento: MouseEvent) {
      if (!desplegableRef.current?.contains(evento.target as Node)) {
        setDesplegado(false);
      }
    }

    document.addEventListener('keydown', alPresionarTecla);
    document.addEventListener('mousedown', alHacerClicAfuera);
    return () => {
      document.removeEventListener('keydown', alPresionarTecla);
      document.removeEventListener('mousedown', alHacerClicAfuera);
    };
  }, [menuAbierto]);

  // Bloquea el scroll del fondo mientras el menú lateral está abierto.
  useEffect(() => {
    if (!menuAbierto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [menuAbierto]);

  const esActual = (href: string) => rutaActual === href || rutaActual === `${href}/`;

  return (
    <>
      {/* Escritorio */}
      <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
        <a
          href="/"
          aria-current={esActual('/') ? 'page' : undefined}
          className="rounded-full px-4 py-2 text-body text-white/75 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:text-white"
        >
          Inicio
        </a>

        <div className="relative" ref={desplegableRef}>
          <button
            type="button"
            aria-expanded={desplegado}
            aria-controls={idDesplegable}
            onClick={() => setDesplegado((abierto) => !abierto)}
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-body text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            Modelos
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className={`h-3.5 w-3.5 transition-transform duration-300 ease-[var(--ease-premium)] ${desplegado ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>

          {desplegado && (
            <div
              id={idDesplegable}
              className="desplegar absolute left-0 top-full z-50 mt-2 min-w-56 rounded-2xl border border-primary/10 bg-white p-2 shadow-xl shadow-primary/10"
            >
              <a
                href="/modelos"
                className="block rounded-xl px-3 py-2 text-body text-primary/80 transition-colors hover:bg-surface-variant hover:text-primary"
              >
                Todos los modelos
              </a>
              <hr className="my-1 border-primary/10" />
              {modelos.map((modelo) => (
                <a
                  key={modelo.href}
                  href={modelo.href}
                  className="block rounded-xl px-3 py-2 text-body text-primary/80 transition-colors hover:bg-surface-variant hover:text-primary"
                >
                  {modelo.nombre}
                </a>
              ))}
            </div>
          )}
        </div>

        <a
          href="/contacto"
          aria-current={esActual('/contacto') ? 'page' : undefined}
          className="rounded-full px-4 py-2 text-body text-white/75 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:text-white"
        >
          Contacto
        </a>
      </nav>

      {/* Móvil */}
      <button
        ref={botonMenuRef}
        type="button"
        aria-expanded={menuAbierto}
        aria-controls={idMenu}
        aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
        onClick={() => setMenuAbierto((abierto) => !abierto)}
        className="order-last flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 lg:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          {menuAbierto ? (
            <>
              <path d="m6 6 12 12" />
              <path d="M18 6 6 18" />
            </>
          ) : (
            <>
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </>
          )}
        </svg>
      </button>

      {menuAbierto && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setMenuAbierto(false)}
            className="velo-entra absolute inset-0 h-full w-full cursor-default bg-primary/40 backdrop-blur-sm"
          />
          <nav
            id={idMenu}
            aria-label="Principal"
            className="panel-entra absolute inset-x-3 top-16 rounded-glass bg-white p-3 shadow-2xl shadow-primary/20"
          >
            <a
              href="/"
              className="block rounded-xl px-4 py-3 text-title text-primary transition-colors hover:bg-surface-variant"
            >
              Inicio
            </a>
            <a
              href="/modelos"
              className="block rounded-xl px-4 py-3 text-title text-primary transition-colors hover:bg-surface-variant"
            >
              Modelos
            </a>
            <ul className="mb-1 ml-4 border-l border-primary/10 pl-2">
              {modelos.map((modelo) => (
                <li key={modelo.href}>
                  <a
                    href={modelo.href}
                    className="block rounded-xl px-4 py-2.5 text-body text-primary/75 transition-colors hover:bg-surface-variant hover:text-primary"
                  >
                    {modelo.nombre}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href="/contacto"
              className="block rounded-xl px-4 py-3 text-title text-primary transition-colors hover:bg-surface-variant"
            >
              Contacto
            </a>
          </nav>
        </div>
      )}
    </>
  );
}
