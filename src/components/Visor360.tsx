import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

export interface ColorVisor {
  /** Parte del nombre de archivo: /360/<base>-<clave>-01.webp */
  clave: string;
  nombre: string;
  /** Muestra del selector. */
  hex: string;
}

interface Props {
  /** Nombre del modelo, para los textos accesibles. */
  modelo: string;
  /** Prefijo de los archivos, por ejemplo "ex5". */
  base: string;
  colores: ColorVisor[];
  /** Cuadros por vuelta. */
  cuadros?: number;
}

const MS_POR_CUADRO = 110;

function rutaCuadro(base: string, clave: string, indice: number, chica = false) {
  const numero = String(indice + 1).padStart(2, '0');
  return `/360/${base}-${clave}-${numero}${chica ? '-sm' : ''}.webp`;
}

/** En celulares se bajan los cuadros de 800 px: un tercio del peso. */
const TAMANOS = '(min-width: 1024px) 768px, 100vw';

function juegoCuadro(base: string, clave: string, indice: number) {
  return `${rutaCuadro(base, clave, indice, true)} 800w, ${rutaCuadro(base, clave, indice)} 1500w`;
}

/**
 * Visor 360°: una vuelta completa en 24 fotos, con selector de color.
 *
 * Se arrastra con el mouse o el dedo, y en escritorio además tiene flechas.
 * Gira solo al entrar en pantalla y se detiene apenas el usuario interactúa.
 * Respeta `prefers-reduced-motion`. Al cambiar de color mantiene el ángulo.
 */
export default function Visor360({ modelo, base, colores, cuadros = 24 }: Props) {
  const primero = colores[0];
  const [color, setColor] = useState(primero?.clave ?? '');
  const [cuadro, setCuadro] = useState(0);
  const [girando, setGirando] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [cargados, setCargados] = useState<string[]>(primero ? [primero.clave] : []);
  const [listo, setListo] = useState(false);
  const [falloCarga, setFalloCarga] = useState(false);

  const contenedor = useRef<HTMLDivElement>(null);
  const arrastre = useRef<{ x: number; cuadro: number } | null>(null);

  const avanzar = useCallback(
    (pasos: number) => setCuadro((actual) => (((actual + pasos) % cuadros) + cuadros) % cuadros),
    [cuadros],
  );

  /** Precarga la serie del color activo; sin eso el giro parpadea. */
  useEffect(() => {
    let vigente = true;
    setListo(false);
    let pendientes = cuadros;
    let fallos = 0;

    for (let i = 0; i < cuadros; i += 1) {
      const img = new Image();
      img.srcset = juegoCuadro(base, color, i);
      img.sizes = TAMANOS;
      img.onload = img.onerror = () => {
        if (!vigente) return;
        if (img.naturalWidth === 0) fallos += 1;
        pendientes -= 1;
        if (pendientes === 0) {
          setListo(true);
          setFalloCarga(fallos > 0);
        }
      };
      img.src = rutaCuadro(base, color, i);
    }

    return () => {
      vigente = false;
    };
  }, [base, color, cuadros]);

  /** Giro automático al entrar en pantalla, hasta que el usuario interactúe. */
  useEffect(() => {
    const nodo = contenedor.current;
    if (!nodo) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observador = new IntersectionObserver(
      ([entrada]) => setGirando(Boolean(entrada?.isIntersecting)),
      { threshold: 0.4 },
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    if (!girando || tocado || !listo || falloCarga) return;
    const reloj = window.setInterval(() => avanzar(1), MS_POR_CUADRO);
    return () => window.clearInterval(reloj);
  }, [girando, tocado, listo, falloCarga, avanzar]);

  function alBajarPuntero(evento: PointerEvent<HTMLDivElement>) {
    /*
      Las flechas y el selector de color están adentro del marco. Si acá se
      captura el puntero, el navegador le manda el `pointerup` al marco y el
      botón nunca llega a recibir el click: dejan de funcionar.
    */
    if ((evento.target as HTMLElement).closest('button')) return;
    setTocado(true);
    arrastre.current = { x: evento.clientX, cuadro };
    evento.currentTarget.setPointerCapture(evento.pointerId);
  }

  function alMoverPuntero(evento: PointerEvent<HTMLDivElement>) {
    const inicio = arrastre.current;
    if (!inicio) return;
    const ancho = contenedor.current?.clientWidth ?? 600;
    const paso = ancho / cuadros;
    const corridos = Math.round((evento.clientX - inicio.x) / paso);
    setCuadro((((inicio.cuadro - corridos) % cuadros) + cuadros) % cuadros);
  }

  function alSoltarPuntero(evento: PointerEvent<HTMLDivElement>) {
    arrastre.current = null;
    if (evento.currentTarget.hasPointerCapture(evento.pointerId)) {
      evento.currentTarget.releasePointerCapture(evento.pointerId);
    }
  }

  function alPresionarTecla(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    evento.preventDefault();
    setTocado(true);
    avanzar(evento.key === 'ArrowRight' ? 1 : -1);
  }

  function cambiarColor(clave: string) {
    setTocado(true);
    setColor(clave);
    setCargados((previos) => (previos.includes(clave) ? previos : [...previos, clave]));
  }

  if (!primero) return null;
  const colorActual = colores.find((item) => item.clave === color) ?? primero;

  return (
    <div>
      <div
        ref={contenedor}
        role="img"
        aria-label={`Vista 360° del ${modelo} en color ${colorActual.nombre}. Arrastrá para girarlo.`}
        tabIndex={0}
        onKeyDown={alPresionarTecla}
        onPointerDown={alBajarPuntero}
        onPointerMove={alMoverPuntero}
        onPointerUp={alSoltarPuntero}
        onPointerCancel={alSoltarPuntero}
        className="relative aspect-[3/2] touch-pan-y select-none overflow-hidden rounded-glass bg-surface-variant"
        style={{ cursor: arrastre.current ? 'grabbing' : 'grab' }}
      >
        {cargados.map((clave) =>
          Array.from({ length: cuadros }, (_, indice) => (
            <img
              key={`${clave}-${indice}`}
              src={rutaCuadro(base, clave, indice)}
              srcSet={juegoCuadro(base, clave, indice)}
              sizes={TAMANOS}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-contain"
              style={{
                opacity: clave === color && indice === cuadro ? 1 : 0,
                visibility: clave === color && indice === cuadro ? 'visible' : 'hidden',
              }}
            />
          )),
        )}

        {!listo && !falloCarga && (
          <p className="sr-only">
            Cargando las fotos del {modelo}.
          </p>
        )}

        {falloCarga && (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-body text-primary/75">
            No pudimos cargar la vista 360°.
          </p>
        )}

        {/* Flechas en todos los tamaños: en celular el arrastre compite con el
            scroll de la página y si el dedo baja un poco el gesto se lo queda
            el navegador, así que tiene que haber otra forma de girarlo. */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-3 sm:px-4">
          <button
            type="button"
            onClick={() => {
              setTocado(true);
              avanzar(-1);
            }}
            aria-label="Girar a la izquierda"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-primary/20 bg-white/80 text-primary transition-colors hover:bg-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M13 8H3m4-4-4 4 4 4" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              setTocado(true);
              avanzar(1);
            }}
            aria-label="Girar a la derecha"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-primary/20 bg-white/80 text-primary transition-colors hover:bg-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </div>

        {!tocado && listo && !falloCarga && (
          <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center font-mono text-[0.6875rem] text-primary/75">
            Arrastrá para girarlo
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <p className="rotulo text-primary/75">Color</p>
        <ul className="flex flex-wrap gap-2.5">
          {colores.map((item) => (
            <li key={item.clave}>
              <button
                type="button"
                onClick={() => cambiarColor(item.clave)}
                aria-pressed={item.clave === color}
                className={`flex items-center gap-2.5 rounded-full border py-2 pl-2 pr-4 text-body transition-colors ${
                  item.clave === color
                    ? 'border-primary bg-primary text-white'
                    : 'border-primary/20 text-primary/80 hover:bg-surface-variant'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-6 w-6 rounded-full border border-primary/15"
                  style={{ backgroundColor: item.hex }}
                />
                {item.nombre}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
