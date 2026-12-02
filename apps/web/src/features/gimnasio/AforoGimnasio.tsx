import { Boton } from '../../components/Boton'
import { AVISO } from '../../components/estilos'
import { useAforoGimnasio } from './aforo'

const niveles = {
  BAJO: { texto: 'Ocupación baja', segmentos: 1 },
  MEDIO: { texto: 'Ocupación media', segmentos: 2 },
  ALTO: { texto: 'Ocupación alta', segmentos: 3 },
}

export function AforoGimnasio({ className = '' }: { className?: string }) {
  const { data, enVivo, error, isPending, refetch } = useAforoGimnasio()
  const nivel = data?.nivel ? niveles[data.nivel] : null

  return (
    <section aria-labelledby="titulo-aforo" className={`rounded-xl border border-linea p-4 ${className}`}>
      <h2 id="titulo-aforo" className="titular text-3xl">Aforo del gimnasio</h2>
      {isPending && !data && <p role="status" className="mt-2 text-grafito">Consultando el aforo…</p>}
      {error && !enVivo && (
        <div role="alert" className={`mt-2 ${AVISO}`}>
          <p className="font-medium text-alerta">{data ? 'No pudimos actualizar el aforo.' : error.message}</p>
          <Boton variante="texto" onClick={() => void refetch()}>Reintentar consulta de aforo</Boton>
        </div>
      )}
      {data && (
        <>
          <div role="status" className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="text-xl font-semibold tabular-nums">
              {data.presentes === 1 ? '1 persona dentro' : `${data.presentes} personas dentro`}
            </p>
            <p className="text-sm text-grafito">{enVivo ? 'En vivo' : error ? 'Última lectura' : 'Actualización periódica'}</p>
          </div>
          {nivel && data.capacidad !== null ? (
            <>
              <div className="mt-3 flex flex-wrap justify-between gap-x-3 text-sm">
                <p className="font-semibold">{nivel.texto}</p>
                <p className="text-grafito">Cupo de la franja {data.capacidad}</p>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
                {[1, 2, 3].map((segmento) => (
                  <span key={segmento} className={`h-2 rounded-full ${segmento <= nivel.segmentos ? 'bg-negro' : 'bg-linea'}`} />
                ))}
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-grafito">Sin franja activa en este momento.</p>
          )}
        </>
      )}
    </section>
  )
}
