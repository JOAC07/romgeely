import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';

export interface Foto {
  /** Ruta de la imagen. Mientras no esté, se muestra el marcador. */
  src?: string;
  /** Texto alternativo de la foto. */
  alt: string;
  /** Qué toma va en este lugar, mientras no haya foto. */
  marcador: string;
}

interface Props {
  fotos: Foto[];
  /** Nombre del conjunto, para los lectores de pantalla. */
  etiqueta: string;
  /**
   * `galeria`: marco 16:10. `hero`: marco 16:9. `completo`: sin marco, ocupa
   * todo el contenedor y los controles quedan encima de la foto, para el hero
   * a pantalla completa de la ficha.
   */
  alto?: 'hero' | 'galeria' | 'completo';
  /**
   * Forma del marco cuando `alto` es `galeria`. `16/10` para fotos apaisadas;
   * `4/3` cuando las fotos vienen de cámara de teléfono, en vertical, y con
   * un marco más ancho el vehículo quedaría cortado.
   */
  relacion?: '16/10' | '4/3';
  /** Sobre fondo oscuro se invierten los colores de los controles. */
  tono?: 'claro' | 'oscuro';
  /**
   * `view-transition-name` del marco: la foto de la tarjeta del modelo viaja
   * hasta acá al abrir la ficha. Sin esto, el marco se descubre al hacer scroll.
   */
  nombreTransicion?: string;
}

export default function GaleriaFotos({
  fotos,
  etiqueta,
  alto = 'galeria',
  relacion = '16/10',
  tono = 'claro',
  nombreTransicion,
}: Props) {
  const [activa, setActiva] = useState(0);
  const inicioToque = useRef<number | null>(null);
  const total = fotos.length;
  // Fotos ya pedidas: la activa y la siguiente. Las demás se piden al llegar.
  const [cargadas, setCargadas] = useState<Set<number>>(() => new Set([0, 1]));

  useEffect(() => {
    setCargadas((previas) =>
      previas.has(activa) && previas.has((activa + 1) % total)
        ? previas
        : new Set([...previas, activa, (activa + 1) % total]),
    );
  }, [activa, total]);

  const ir = useCallback((indice: number) => setActiva(((indice % total) + total) % total), [total]);
  const siguiente = useCallback(() => ir(activa + 1), [activa, ir]);
  const anterior = useCallback(() => ir(activa - 1), [activa, ir]);

  useEffect(() => {
    if (activa < total) return;
    setActiva(0);
  }, [activa, total]);

  function alTerminarToque(evento: TouchEvent) {
    if (inicioToque.current === null) return;
    const recorrido = evento.changedTouches[0]!.clientX - inicioToque.current;
    inicioToque.current = null;
    if (Math.abs(recorrido) < 50) return;
    if (recorrido < 0) siguiente();
    else anterior();
  }

  const foto = fotos[activa];
  if (!foto) return null;

  const oscuro = tono === 'oscuro';
  const claseBoton = oscuro
    ? 'border-white/25 text-white hover:bg-white/10'
    : 'border-primary/20 text-primary hover:bg-surface-variant';
  // Con fotos, el marco no lleva el borde punteado de los marcadores.
  const conFotos = fotos.some((item) => item.src);
  const claseMarco = conFotos
    ? `border-transparent ${oscuro ? 'bg-white/5' : 'bg-surface-variant'}`
    : oscuro
      ? 'border-dashed border-white/25 bg-white/5 text-white/70'
      : 'border-dashed border-primary/15 bg-surface-variant text-primary/75';

  const completo = alto === 'completo';

  return (
    <div
      aria-roledescription="carrusel"
      aria-label={etiqueta}
      className={completo ? 'relative h-full' : undefined}
      onTouchStart={(evento) => {
        inicioToque.current = evento.touches[0]!.clientX;
      }}
      onTouchEnd={alTerminarToque}
    >
      <div
        data-revelar={nombreTransicion ? undefined : 'foto'}
        data-transicion={nombreTransicion ? '' : undefined}
        style={nombreTransicion ? { viewTransitionName: nombreTransicion } : undefined}
        className={
          completo
            ? 'relative flex h-full w-full items-center justify-center overflow-hidden text-center'
            : `relative flex items-center justify-center overflow-hidden rounded-glass border p-6 text-center ${claseMarco} ${
                alto === 'hero'
                  ? 'aspect-video'
                  : relacion === '4/3'
                    ? 'aspect-[4/3]'
                    : 'aspect-[16/10]'
              }`
        }
      >
        {/* Todas las fotos apiladas: el cambio es un fundido cruzado. */}
        {fotos.map((item, indice) =>
          item.src && cargadas.has(indice) ? (
            <img
              key={item.marcador}
              src={item.src}
              alt={indice === activa ? item.alt : ''}
              aria-hidden={indice === activa ? undefined : true}
              className={`capa-foto absolute inset-0 h-full w-full object-cover ${
                indice === activa ? 'opacity-100' : 'opacity-0'
              }`}
              loading={indice === 0 ? 'eager' : 'lazy'}
            />
          ) : null,
        )}
        {!foto.src && (
          <span key={foto.marcador} className="bloque-entra font-mono text-[0.6875rem] leading-relaxed">
            [{foto.marcador}]
          </span>
        )}
      </div>

      {total > 1 && (
        <div
          className={
            completo
              ? 'vidrio absolute bottom-6 right-6 z-10 flex w-64 items-center gap-4 border border-white/15 !bg-primary/55 px-4 py-2 backdrop-blur-sm sm:w-80 sm:px-5'
              : 'mt-4 flex items-center gap-4'
          }
        >
          <p
            className={`font-mono text-[0.6875rem] ${oscuro ? 'text-white/70' : 'text-primary/75'}`}
            aria-live="polite"
          >
            {String(activa + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </p>

          <ul className="flex flex-1 gap-1.5">
            {fotos.map((item, indice) => (
              <li key={item.marcador} className="flex-1">
                <button
                  type="button"
                  onClick={() => ir(indice)}
                  aria-current={indice === activa ? 'true' : undefined}
                  aria-label={`Ver foto ${indice + 1}: ${item.alt}`}
                  className="block w-full py-2"
                >
                  <span
                    className={`block h-0.5 w-full rounded-full transition-colors ${
                      indice === activa
                        ? oscuro
                          ? 'bg-white'
                          : 'bg-primary'
                        : oscuro
                          ? 'bg-white/25'
                          : 'bg-primary/20'
                    }`}
                  />
                </button>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={anterior}
              aria-label="Foto anterior"
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${claseBoton}`}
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
              aria-label="Foto siguiente"
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${claseBoton}`}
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
  );
}
