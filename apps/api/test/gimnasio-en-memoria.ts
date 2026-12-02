interface UsuarioFila {
  id: string;
  rol: string;
  activo: boolean;
}

export interface FranjaFila {
  id: string;
  diaSemana: number;
  /** "06:00", como lo guarda una columna `time`. */
  horaInicio: string;
  horaFin: string;
  cupoMaximo: number;
  activa: boolean;
}

export interface ReservaFila {
  id: string;
  usuarioId: string;
  franjaId: string;
  /** AAAA-MM-DD. */
  fecha: string;
  estado: 'CONFIRMADA' | 'CANCELADA';
  canceladaEn: Date | null;
}

const errorPrisma = (code: string) =>
  Object.assign(new Error(`Prisma ${code}`), { code });

const time = (hora: string) => new Date(`1970-01-01T${hora}:00.000Z`);
const date = (fecha: string) => new Date(`${fecha}T00:00:00.000Z`);
const texto = (d: Date) => d.toISOString().slice(0, 10);

interface AccesoFila {
  id: string;
  usuarioId: string;
  reservaId: string;
  entrada: Date;
  salida: Date | null;
  salidaAutomatica: boolean;
}

type FiltroReserva = {
  estado?: string;
  fecha?: Date | { lt: Date };
  franja?: { horaInicio?: { lte: Date }; horaFin?: { gt?: Date; lte?: Date } };
  OR?: FiltroReserva[];
};

type FiltroFecha = { gte?: Date; lte?: Date } | Date | undefined;
const cumpleFecha = (fecha: string, filtro: FiltroFecha) => {
  if (!filtro) return true;
  if (filtro instanceof Date) return fecha === texto(filtro);
  return (
    (!filtro.gte || fecha >= texto(filtro.gte)) &&
    (!filtro.lte || fecha <= texto(filtro.lte))
  );
};

/**
 * Tablas `usuario`, `franja_gimnasio` y `reserva_gimnasio` en memoria, con la
 * parte de la API de Prisma que usa GimnasioService. Respeta el índice único
 * parcial real: una reserva confirmada por persona, franja y fecha (P2002).
 */
export function crearGimnasioEnMemoria(
  usuarios: UsuarioFila[],
  franjasIniciales: FranjaFila[],
  reservasIniciales: ReservaFila[] = [],
) {
  const franjas = franjasIniciales.map((f) => ({ ...f }));
  const reservas = reservasIniciales.map((r) => ({ ...r }));
  let siguiente = 0;
  const accesos: AccesoFila[] = [];
  const bloqueos: string[] = [];

  const franjaPrisma = (f: FranjaFila) => ({
    ...f,
    horaInicio: time(f.horaInicio),
    horaFin: time(f.horaFin),
  });
  const reservaPrisma = (r: ReservaFila) => ({
    ...r,
    fecha: date(r.fecha),
    creadoEn: new Date(),
    accesos: accesos.filter((a) => a.reservaId === r.id),
    franja: franjaPrisma(franjas.find((f) => f.id === r.franjaId)!),
  });
  const filtrar = (where: {
    usuarioId?: string;
    franjaId?: string;
    estado?: string;
    fecha?: FiltroFecha;
    accesos?: { none: { salida?: { not: null } } };
  }) =>
    reservas.filter(
      (r) =>
        (!where.usuarioId || r.usuarioId === where.usuarioId) &&
        (!where.franjaId || r.franjaId === where.franjaId) &&
        (!where.estado || r.estado === where.estado) &&
        cumpleFecha(r.fecha, where.fecha) &&
        (!where.accesos ||
          !accesos.some(
            (a) =>
              a.reservaId === r.id &&
              (!where.accesos?.none.salida || a.salida !== null),
          )),
    );

  const vincular = (a: AccesoFila) => ({
    ...a,
    reserva: reservaPrisma(reservas.find((r) => r.id === a.reservaId)!),
  });

  const coincide = (r: ReturnType<typeof reservaPrisma>, f: FiltroReserva): boolean => {
    const fecha = f.fecha;
    const inicio = f.franja?.horaInicio?.lte;
    const fin = f.franja?.horaFin;
    return (
      (!f.estado || r.estado === f.estado) &&
      (!fecha || (fecha instanceof Date ? +r.fecha === +fecha : r.fecha < fecha.lt)) &&
      (!inicio || r.franja.horaInicio <= inicio) &&
      (!fin?.gt || r.franja.horaFin > fin.gt) &&
      (!fin?.lte || r.franja.horaFin <= fin.lte) &&
      (!f.OR || f.OR.some((alternativa) => coincide(r, alternativa)))
    );
  };

  const filtrarAccesos = (where: {
    usuarioId?: string;
    salida?: null;
    entrada?: { gte: Date };
    reserva?: FiltroReserva;
  }) =>
    accesos.map(vincular).filter(
      (a) =>
        (!where.usuarioId || a.usuarioId === where.usuarioId) &&
        (where.salida === undefined || a.salida === null) &&
        (!where.entrada || a.entrada >= where.entrada.gte) &&
        (!where.reserva || coincide(a.reserva, where.reserva)),
    );

  const prisma = {
    registroAcceso: {
      findMany: jest.fn(({ where }: { where: Parameters<typeof filtrarAccesos>[0] }) =>
        Promise.resolve(filtrarAccesos(where)),
      ),
      findFirst: jest.fn(({ where }: { where: Parameters<typeof filtrarAccesos>[0] }) =>
        Promise.resolve(filtrarAccesos(where).sort((a, b) => +b.entrada - +a.entrada)[0] ?? null),
      ),
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const acceso = accesos.find((a) => a.id === where.id);
        return Promise.resolve(acceso ? vincular(acceso) : null);
      }),
      count: jest.fn(({ where }: { where: Parameters<typeof filtrarAccesos>[0] }) =>
        Promise.resolve(filtrarAccesos(where).length),
      ),
      create: jest.fn(({ data }: { data: Pick<AccesoFila, 'usuarioId' | 'reservaId' | 'entrada'> }) => {
        if (accesos.some((a) => a.usuarioId === data.usuarioId && a.salida === null)) {
          return Promise.reject(errorPrisma('P2002'));
        }
        const acceso: AccesoFila = {
          ...data,
          id: `bbbbbbbb-0000-4000-8000-${String(accesos.length + 1).padStart(12, '0')}`,
          salida: null,
          salidaAutomatica: false,
        };
        accesos.push(acceso);
        return Promise.resolve(acceso);
      }),
      updateMany: jest.fn(({ where, data }: { where: { id: string }; data: Pick<AccesoFila, 'salida' | 'salidaAutomatica'> }) => {
        const acceso = accesos.find((a) => a.id === where.id && !a.salida);
        if (acceso) Object.assign(acceso, data);
        return Promise.resolve({ count: acceso ? 1 : 0 });
      }),
    },
    usuario: {
      findUnique: jest.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(usuarios.find((u) => u.id === where.id) ?? null),
      ),
    },
    franjaGimnasio: {
      findFirst: jest.fn(({ where }: {
        where: NonNullable<FiltroReserva['franja']> & {
          diaSemana: number;
          OR: [unknown, { reservas: { some: Parameters<typeof filtrar>[0] } }];
        };
      }) => {
        const candidatas = franjas.map(franjaPrisma).filter((f) =>
          f.diaSemana === where.diaSemana &&
          f.horaInicio <= where.horaInicio!.lte &&
          f.horaFin > where.horaFin!.gt! &&
          (f.activa || filtrar({ ...where.OR[1].reservas.some, franjaId: f.id }).length > 0),
        );
        return Promise.resolve(candidatas.sort((a, b) => b.cupoMaximo - a.cupoMaximo)[0] ?? null);
      }),
      findMany: jest.fn(({ where }: { where?: { activa?: boolean } } = {}) =>
        Promise.resolve(
          franjas
            .filter(
              (f) => where?.activa === undefined || f.activa === where.activa,
            )
            .sort(
              (a, b) =>
                a.diaSemana - b.diaSemana ||
                a.horaInicio.localeCompare(b.horaInicio),
            )
            .map(franjaPrisma),
        ),
      ),
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const f = franjas.find((x) => x.id === where.id);
        return Promise.resolve(f ? franjaPrisma(f) : null);
      }),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: { cupoMaximo?: number; activa?: boolean };
        }) => {
          const f = franjas.find((x) => x.id === where.id)!;
          if (data.cupoMaximo !== undefined) f.cupoMaximo = data.cupoMaximo;
          if (data.activa !== undefined) f.activa = data.activa;
          return Promise.resolve(franjaPrisma(f));
        },
      ),
    },
    reservaGimnasio: {
      findFirst: jest.fn(({ where }: { where: FiltroReserva & { usuarioId: string; accesos: { none: object } } }) =>
        Promise.resolve(filtrar({ usuarioId: where.usuarioId, accesos: where.accesos })
          .map(reservaPrisma).find((r) => coincide(r, where)) ?? null),
      ),
      findMany: jest.fn(({ where, select }: { where: Parameters<typeof filtrar>[0]; select?: object }) =>
        Promise.resolve(filtrar(where).map(reservaPrisma).map((r) => select
          ? { ...r, accesos: r.accesos.filter((a) => a.salida !== null) }
          : r)),
      ),
      count: jest.fn(({ where }: { where: Parameters<typeof filtrar>[0] }) =>
        Promise.resolve(filtrar(where).length),
      ),
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const r = reservas.find((x) => x.id === where.id);
        return Promise.resolve(r ? reservaPrisma(r) : null);
      }),
      create: jest.fn(
        ({
          data,
        }: {
          data: { usuarioId: string; franjaId: string; fecha: Date };
        }) => {
          const fecha = texto(data.fecha);
          const repetida = filtrar({
            usuarioId: data.usuarioId,
            franjaId: data.franjaId,
            estado: 'CONFIRMADA',
            fecha: data.fecha,
          });
          if (repetida.length > 0) return Promise.reject(errorPrisma('P2002'));
          siguiente += 1;
          const fila: ReservaFila = {
            id: `00000000-0000-4000-8000-${String(siguiente).padStart(12, '0')}`,
            usuarioId: data.usuarioId,
            franjaId: data.franjaId,
            fecha,
            estado: 'CONFIRMADA',
            canceladaEn: null,
          };
          reservas.push(fila);
          return Promise.resolve(reservaPrisma(fila));
        },
      ),
      updateMany: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string; estado: string };
          data: { estado: 'CANCELADA'; canceladaEn: Date };
        }) => {
          const afectadas = reservas.filter(
            (r) => r.id === where.id && r.estado === where.estado,
          );
          afectadas.forEach((r) => Object.assign(r, data));
          return Promise.resolve({ count: afectadas.length });
        },
      ),
    },
    /** Registra qué franja se bloqueó con `SELECT … FOR UPDATE`. */
    $queryRaw: jest.fn(
      (partes: TemplateStringsArray, ...valores: unknown[]) => {
        if (partes.join('?').includes('FOR UPDATE')) {
          bloqueos.push(String(valores[0]));
        }
        return Promise.resolve([]);
      },
    ),
    /** Transacción interactiva: el callback recibe el mismo cliente. */
    $transaction: jest.fn(
      (operacion: ((tx: unknown) => Promise<unknown>) | Promise<unknown>[]): Promise<unknown> =>
        Array.isArray(operacion) ? Promise.all(operacion) : operacion(prisma),
    ),
  };

  return {
    prisma,
    franjas: () => franjas,
    reservas: () => reservas,
    bloqueos: () => bloqueos,
    accesos: () => accesos,
  };
}
