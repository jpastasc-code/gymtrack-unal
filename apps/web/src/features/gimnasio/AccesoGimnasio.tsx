import { Boton } from '../../components/Boton'
import { AVISO, AVISO_EXITO } from '../../components/estilos'
import { useAccesoActual, useRegistrarAcceso } from './api'

export function AccesoGimnasio() {
  const { data, error, isPending, refetch } = useAccesoActual()
  const registrar = useRegistrarAcceso()
  const acceso = data?.acceso
  const abierto = Boolean(acceso && !acceso.salida)
  const id = abierto ? acceso?.id : data?.reservaDisponibleId

  return (
    <section aria-labelledby="titulo-acceso-gimnasio" className="mb-8">
      <h2 id="titulo-acceso-gimnasio" className="titular text-3xl">Acceso al gimnasio</h2>
      {isPending && <p className="mt-3 text-grafito" role="status">Consultando tu acceso…</p>}
      {error && (
        <div role="alert" className={`mt-3 ${AVISO}`}>
          <p className="font-medium text-alerta">{error.message}</p>
          <Boton variante="texto" onClick={() => void refetch()}>Reintentar consulta de acceso</Boton>
        </div>
      )}
      {data && !error && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-linea p-4">
          <div className="min-w-44 flex-1">
            <p className="font-semibold" role="status">
              {abierto ? 'Estás dentro del gimnasio' : acceso?.salidaAutomatica ? 'Salida registrada automáticamente' : acceso ? 'Salida registrada' : 'Sin entrada registrada'}
            </p>
            <p className="mt-1 text-sm text-grafito">
              {data.aforo === 1 ? '1 persona dentro' : `${data.aforo} personas dentro`}
            </p>
            {!id && <p className="mt-1 text-sm text-grafito">Puedes registrar tu entrada al comenzar tu próxima franja reservada.</p>}
          </div>
          {id && (
            <Boton className="w-full sm:w-auto" disabled={registrar.isPending} onClick={() => registrar.mutate({ entrada: !abierto, id })}>
              {registrar.isPending ? 'Registrando…' : abierto ? 'Registrar salida' : 'Registrar entrada'}
            </Boton>
          )}
        </div>
      )}
      {registrar.isSuccess && (
        <p role="status" className={`mt-3 ${AVISO_EXITO}`}>
          {registrar.variables.entrada ? 'Entrada registrada.' : 'Liberaste tu cupo.'}
        </p>
      )}
      {registrar.isError && <p role="alert" className={`mt-3 ${AVISO} font-medium text-alerta`}>{registrar.error.message}</p>}
    </section>
  )
}
