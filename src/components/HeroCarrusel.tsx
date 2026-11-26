import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent,
} from 'react';

export interface Accion {
  texto: string;
  href: string;
  estilo: 'relleno' | 'contorno';
}

export interface FotoHero {
  /** Foto apaisada, para tablet y escritorio. */
  ancho: string;
  /**
   * Foto vertical (9:16) para celular. Sin esto se usa la apaisada, que en una
   * pantalla angosta deja ver solo un 30 % de su ancho y recorta el vehículo.
   */
  movil?: string;
  alt: string;
  /**
   * Qué parte de la foto se conserva al recortar. Útil cuando no hay foto
   * vertical: corre el encuadre para que el auto no quede afuera.
   * Por ejemplo "72% center".
   */
  posicion?: string;
}

export interface Slide {
  id: string;
  /** Nombre corto para el indicador. */
  indicador: string;
  rotulo: string;
  titulo: string;
  bajada: string;
  /** Mientras no haya foto, se muestra este texto y el fondo queda oscuro. */
  marcadorFoto: string;
  foto?: FotoHero;
  acciones: Accion[];
}

interface Props {
  slides: Slide[];
  /** Milisegundos entre slides. */
  intervalo?: number;
}

const CLASES_ACCION: Record<Accion['estilo'], string> = {
  relleno: 'bg-accent text-white hover:bg-accent/90',
  /*
   * Relleno oscuro translúcido: con la foto a pantalla completa detrás, sin
   * esto el texto depende de qué parte de la foto quede abajo del botón, y
   * sobre un auto claro no se lee.
   */
  contorno:
    'border border-white/40 bg-primary/60 text-white backdrop-blur-sm hover:bg-primary/75',
};

/**
 * Velo oscuro sobre la foto, solo en escritorio: sin esto el texto depende de
 * cómo salió la foto. Un degradado de izquierda a derecha, donde va el texto,
 * más otro de abajo hacia arriba, donde van los indicadores.
 */
const VELO =
  'linear-gradient(to right, rgba(17,21,31,0.92) 0%, rgba(17,21,31,0.78) 40%, rgba(17,21,31,0.35) 72%, rgba(17,21,31,0.15) 100%), linear-gradient(to top, rgba(17,21,31,0.85) 0%, rgba(17,21,31,0.15) 45%, rgba(17,21,31,0.3) 100%)';

/**
 * En celular, un solo sombreado desde la esquina de arriba a la izquierda:
 * oscurece la zona del texto y deja el resto de la foto limpio.
 */
const SOMBRA_ESQUINA =
  'radial-gradient(125% 75% at 0% 0%, rgba(17,21,31,0.92) 0%, rgba(17,21,31,0.72) 32%, rgba(17,21,31,0.28) 58%, transparent 78%)';

/** Degradado crepuscular de la paleta, para los slides que todavía no tienen foto. */
const LUZ =
  'radial-gradient(120% 85% at 82% 118%, rgba(216,184,190,0.5), transparent 62%), radial-gradient(105% 75% at 22% 112%, rgba(91,118,168,0.45), transparent 62%)';

/**
 * Barra que se llena durante el slide, solo en escritorio. Es decorativa: el
 * avance lo lleva el temporizador de abajo, porque en celular ya no hay
 * indicadores que puedan dispararlo. Los dos se congelan juntos con la pausa
 * —el temporizador por estado y la barra por CSS (`[data-pausado]`)—, así que
 * no se desincronizan.
 */
function BarraProgreso({ clave, duracion }: { clave: number; duracion: number }) {
  return (
    <span
      key={clave}
      aria-hidden="true"
      className="progreso-llenar absolute inset-0 rounded-full bg-white"
      style={{ '--duracion': `${duracion}ms` } as CSSProperties}
    />
  );
}

export default function HeroCarrusel({ slides, intervalo = 6000 }: Props) {
  const [activo, setActivo] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [animacionReducida, setAnimacionReducida] = useState(false);
  const inicioToque = useRef<number | null>(null);
  const [saliente, setSaliente] = useState<number | null>(null);
  const [vuelta, setVuelta] = useState(0);
  // Solo se montan las fotos ya vistas y la siguiente: el resto no se descarga.
  const [precargados, setPrecargados] = useState(() => new Set([0, 1]));
  // Cuántas veces se mostró cada slide: cambia la key de la foto y reinicia el acercamiento.
  const [apariciones, setApariciones] = useState(() => slides.map(() => 0));

  const total = slides.length;

  const ir = useCallback(
    (indice: number) => {
      const destino = ((indice % total) + total) % total;
      if (destino === activo) return;
      setSaliente(activo);
      setActivo(destino);
      setVuelta((n) => n + 1);
      setApariciones((previo) => previo.map((n, i) => (i === destino ? n + 1 : n)));
      setPrecargados((previo) => new Set([...previo, destino, (destino + 1) % total]));
    },
    [activo, total],
  );

  const siguiente = useCallback(() => ir(activo + 1), [activo, ir]);
  const anterior = useCallback(() => ir(activo - 1), [activo, ir]);

  useEffect(() => {
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
    const aplicar = () => setAnimacionReducida(consulta.matches);
    aplicar();
    consulta.addEventListener('change', aplicar);
    return () => consulta.removeEventListener('change', aplicar);
  }, []);

  /*
   * Avance automático. Guarda cuánto falta del slide en curso, así la pausa
   * (mouse encima o foco de teclado) lo congela y al soltar sigue desde donde
   * quedó, igual que el acercamiento de la foto y la barra de escritorio.
   */
  const restante = useRef(intervalo);
  useEffect(() => {
    restante.current = intervalo;
  }, [activo, intervalo]);

  useEffect(() => {
    if (animacionReducida || total < 2 || pausado) return;
    const arranque = Date.now();
    const id = window.setTimeout(siguiente, restante.current);
    return () => {
      window.clearTimeout(id);
      restante.current = Math.max(0, restante.current - (Date.now() - arranque));
    };
  }, [activo, pausado, animacionReducida, total, siguiente]);

  function alTerminarToque(evento: TouchEvent) {
    if (inicioToque.current === null) return;
    const recorrido = evento.changedTouches[0]!.clientX - inicioToque.current;
    inicioToque.current = null;
    if (Math.abs(recorrido) < 50) return;
    if (recorrido < 0) siguiente();
    else anterior();
  }

  const slide = slides[activo]!;
  const primeraVuelta = vuelta === 0;
  const base = primeraVuelta ? 350 : 250;
  const palabras = slide.titulo.split(' ');

  const flecha = (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );

  /*
   * Los botones aparecen en dos lugares según el tamaño de pantalla: en
   * celular abajo del todo, donde antes estaban los indicadores, y en
   * escritorio debajo de la bajada. Es la misma lista; cambian las clases.
   */
  const renderAcciones = (claseLista: string, claseBoton: string, flechaEnTodos: boolean) => (
    <div
      className={`bloque-entra ${claseLista}`}
      style={{ '--base': `${base + 400 + palabras.length * 45}ms` } as CSSProperties}
    >
      {slide.acciones.map((accion) => (
        <a
          key={accion.href + accion.texto}
          href={accion.href}
          className={`flex items-center justify-center gap-2 rounded-full py-3.5 font-medium transition-colors ${claseBoton} ${CLASES_ACCION[accion.estilo]}`}
        >
          {accion.texto}
          {(flechaEnTodos || accion.estilo === 'relleno') && flecha}
        </a>
      ))}
    </div>
  );

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Modelos destacados"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocusCapture={() => setPausado(true)}
      onBlurCapture={() => setPausado(false)}
      onTouchStart={(evento) => {
        inicioToque.current = evento.touches[0]!.clientX;
      }}
      onTouchEnd={alTerminarToque}
      data-pausado={pausado ? '' : undefined}
      className="relative isolate flex min-h-[46rem] flex-col overflow-hidden bg-primary"
    >
      {/* Sin foto, el degradado crepuscular ocupa todo el bloque. */}
      <div
        aria-hidden="true"
        className={`capa-foto absolute inset-0 -z-20 ${slide.foto ? 'opacity-0' : 'opacity-100'}`}
        style={{ backgroundImage: LUZ }}
      />

      {/*
        La foto ocupa todo el bloque, en celular y en escritorio. En celular se
        usa la vertical; si no hay, la apaisada con el encuadre corrido.
      */}
      <div className="absolute inset-0 -z-20">
        {slides.map((item, indice) => {
          if (!item.foto || !precargados.has(indice)) return null;
          const esActivo = indice === activo;
          const visible = esActivo || indice === saliente;
          return (
            <picture
              key={item.id}
              aria-hidden={!esActivo || undefined}
              className={`capa-foto absolute inset-0 ${esActivo ? 'opacity-100' : 'opacity-0'} ${
                primeraVuelta && indice === 0 ? 'foto-inicial' : ''
              }`}
            >
              {item.foto.movil && (
                <source media="(max-width: 1023px)" srcSet={item.foto.movil} />
              )}
              <img
                key={`${item.id}-${apariciones[indice]}`}
                src={item.foto.ancho}
                alt={esActivo ? item.foto.alt : ''}
                className={`h-full w-full object-cover [object-position:50%_52%] lg:[object-position:var(--encuadre,50%_50%)] ${
                  visible && !animacionReducida ? 'foto-acercar' : ''
                }`}
                style={
                  item.foto.posicion
                    ? ({ '--encuadre': item.foto.posicion } as CSSProperties)
                    : undefined
                }
                loading={indice === 0 ? 'eager' : 'lazy'}
              />
            </picture>
          );
        })}
      </div>

      {/* En escritorio, el velo de dos degradados. */}
      <div
        aria-hidden="true"
        className={`capa-foto absolute inset-0 -z-10 hidden lg:block ${
          slide.foto ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ backgroundImage: VELO }}
      />

      {/* En celular, solo el sombreado de la esquina de arriba a la izquierda. */}
      {slide.foto && (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 lg:hidden"
          style={{ backgroundImage: SOMBRA_ESQUINA }}
        />
      )}

      {!slide.foto && (
        <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-8 text-center font-mono text-[0.6875rem] leading-relaxed text-white/70 lg:left-auto lg:right-12 lg:w-80 lg:translate-y-0 lg:text-right">
          [{slide.marcadorFoto}]
        </p>
      )}

      <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-10 px-6 pb-8 pt-28 sm:px-8 lg:justify-end lg:gap-14 lg:pb-12 lg:pt-40">
        <div key={slide.id} aria-live="polite" aria-atomic="true" className="max-w-xl">
          <p className="bloque-entra rotulo text-silver" style={{ '--base': `${base}ms` } as CSSProperties}>
            {slide.rotulo}
          </p>

          {/* El titular entra palabra por palabra; el lector de pantalla lee el aria-label. */}
          <h1
            aria-label={slide.titulo}
            className="mt-4 text-display-sm font-bold tracking-tight text-white lg:text-display"
          >
            {palabras.map((palabra, indice) => (
              <span key={indice} aria-hidden="true">
                <span className="palabra">
                  <span
                    className="palabra-entra"
                    style={{ '--base': `${base + 100}ms`, '--i': indice } as CSSProperties}
                  >
                    {palabra}
                  </span>
                </span>
                {indice < palabras.length - 1 ? ' ' : ''}
              </span>
            ))}
          </h1>

          <p
            className="bloque-entra mt-5 max-w-md text-body-lg text-white/80"
            style={{ '--base': `${base + 250 + palabras.length * 45}ms` } as CSSProperties}
          >
            {slide.bajada}
          </p>

          {renderAcciones(
            'mt-8 hidden gap-4 lg:flex lg:flex-row-reverse lg:justify-end',
            'w-auto px-7 text-body',
            false,
          )}
        </div>

        {/* En celular los botones ocupan el lugar donde estaban los indicadores. */}
        {renderAcciones(
          'grid grid-cols-2 gap-3 lg:hidden',
          'w-full whitespace-nowrap px-3 text-sm',
          true,
        )}

        {total > 1 && (
          <div className="vidrio hidden items-center gap-4 border border-white/10 !bg-white/10 px-5 py-3 lg:flex">
            {/* Indicadores: segmentos con nombre en escritorio */}
            <ul className="hidden flex-1 gap-6 lg:flex">
              {slides.map((item, indice) => (
                <li key={item.id} className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => ir(indice)}
                    aria-current={indice === activo ? 'true' : undefined}
                    className="group block w-full text-left"
                  >
                    <span className="relative block h-0.5 w-full overflow-hidden rounded-full bg-white/25 transition-colors group-hover:bg-white/50">
                      {indice === activo && (
                        <BarraProgreso clave={vuelta} duracion={intervalo} />
                      )}
                    </span>
                    <span
                      className={`mt-2.5 block truncate font-mono text-[0.6875rem] transition-colors ${
                        indice === activo ? 'text-white' : 'text-white/70 group-hover:text-white'
                      }`}
                    >
                      {String(indice + 1).padStart(2, '0')} {item.indicador}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={anterior}
                aria-label="Slide anterior"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/10"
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
                onClick={siguiente}
                aria-label="Slide siguiente"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white/10"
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
          </div>
        )}
      </div>
    </section>
  );
}
