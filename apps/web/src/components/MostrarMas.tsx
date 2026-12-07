import { useId, useState, type ReactNode } from 'react'
import { Boton } from './Boton'

/**
 * Detalle que en la vista sencilla queda escondido detrás de un botón. En la vista completa
 * (`abierto`) se muestra siempre, sin botón.
 */
export function MostrarMas({ abierto, etiqueta, children }: { abierto: boolean; etiqueta: string; children: ReactNode }) {
  const [visible, setVisible] = useState(false)
  const id = useId()
  if (abierto) return <>{children}</>
  return (
    <>
      <Boton variante="texto" className="mt-6 -ml-2" aria-expanded={visible} aria-controls={id} onClick={() => setVisible((v) => !v)}>
        {visible ? 'Ocultar detalle' : etiqueta}
      </Boton>
      <div id={id} hidden={!visible}>
        {visible && children}
      </div>
    </>
  )
}
