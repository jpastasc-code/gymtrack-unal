import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export interface PuntoGrafica {
  /** Fecha ISO 8601 del punto (una sesión, una evaluación…). */
  fecha: string
  valor: number
}

interface Props {
  datos: PuntoGrafica[]
  /** Qué se grafica, con mayúscula inicial: "Carga máxima", "Peso"… */
  nombre: string
  /** Unidad de los valores: "kg", "cm", "%". */
  unidad: string
  /** Cómo se llama cada punto, en singular y minúscula: "sesión", "evaluación". */
  punto: string
}

const fechaLarga = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
const fechaEje = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
const formatoFecha = (iso: string) => fechaLarga.format(new Date(iso))

/**
 * Gráfica de línea de un valor en el tiempo (GYMM-34, GYMM-35), según las pautas de gráficas
 * del sistema de diseño: resumen visible, dibujo oculto al lector de pantalla y tabla `sr-only`.
 * Usa Recharts: cárgala con `lazy` desde la pantalla.
 */
export function GraficaEvolucion({ datos, nombre, unidad, punto }: Props) {
  const conUnidad = (valor: number) => `${valor.toLocaleString('es-CO', { maximumFractionDigits: 2 })} ${unidad}`
  const primero = datos[0]
  const ultimo = datos.at(-1)!
  const columna = punto.charAt(0).toUpperCase() + punto.slice(1)

  return (
    <figure className="mt-6">
      <figcaption className="mb-3 text-grafito" aria-live="polite">
        {datos.length === 1
          ? `${nombre}: ${conUnidad(primero.valor)} el ${formatoFecha(primero.fecha)}. Con una ${punto} más verás la tendencia.`
          : `${nombre}: de ${conUnidad(primero.valor)} el ${formatoFecha(primero.fecha)} a ${conUnidad(ultimo.valor)} el ${formatoFecha(ultimo.fecha)}.`}
      </figcaption>

      <p aria-hidden="true" className="mb-1 text-sm text-grafito">
        {unidad}
      </p>
      <div aria-hidden="true" className="h-64 md:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={datos} margin={{ top: 12, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--color-linea)" vertical={false} />
            <XAxis
              dataKey="fecha"
              tickFormatter={(iso: string) => fechaEje.format(new Date(iso))}
              stroke="var(--color-grafito)"
              tickMargin={8}
            />
            <YAxis
              tickFormatter={(v: number) => v.toLocaleString('es-CO')}
              stroke="var(--color-grafito)"
              width={48}
              domain={['auto', 'auto']}
            />
            <Tooltip
              labelFormatter={(iso) => formatoFecha(String(iso))}
              formatter={(v) => [conUnidad(Number(v)), nombre]}
              separator=": "
              contentStyle={{ borderRadius: 12, borderColor: 'var(--color-linea)' }}
            />
            <Line
              type="linear"
              dataKey="valor"
              stroke="var(--color-negro)"
              strokeWidth={3}
              dot={{ r: 4, fill: 'var(--color-negro)' }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>
          {nombre} por {punto}
        </caption>
        <thead>
          <tr>
            <th scope="col">{columna}</th>
            <th scope="col">{nombre}</th>
          </tr>
        </thead>
        <tbody>
          {datos.map((d) => (
            <tr key={d.fecha}>
              <td>{formatoFecha(d.fecha)}</td>
              <td>{conUnidad(d.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
