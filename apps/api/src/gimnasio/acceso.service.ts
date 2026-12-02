import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import {
  fechaEnColombia,
  horaDeTime,
  horaEnColombia,
  instanteEnColombia,
  timeDeHora,
} from '../cancha/cancha.horario';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AccesoActualDto, RegistroAccesoDto } from './acceso.dto';

const PERIODO_CIERRE_MS = 30_000;
const camposAcceso = {
  id: true,
  reservaId: true,
  entrada: true,
  salida: true,
  salidaAutomatica: true,
} as const;

const fechaReserva = (ahora: Date) =>
  new Date(`${fechaEnColombia(ahora)}T00:00:00Z`);

function limites(reserva: {
  fecha: Date;
  franja: { horaInicio: Date; horaFin: Date };
}) {
  const fecha = reserva.fecha.toISOString().slice(0, 10);
  return {
    inicio: instanteEnColombia(fecha, horaDeTime(reserva.franja.horaInicio)),
    fin: instanteEnColombia(fecha, horaDeTime(reserva.franja.horaFin)),
  };
}

@Injectable()
export class AccesoService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AccesoService.name);
  private temporizador?: ReturnType<typeof setInterval>;
  private cierre?: Promise<void>;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit(): void {
    this.temporizador = setInterval(() => {
      this.cierre ??= this.cerrarVencidos()
        .catch((error: unknown) =>
          this.logger.error('Error al cerrar accesos vencidos.', error),
        )
        .finally(() => {
          this.cierre = undefined;
        });
    }, PERIODO_CIERRE_MS);
    this.temporizador.unref();
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.temporizador);
    await this.cierre;
  }

  async actual(
    usuarioId: string,
    ahora = new Date(),
  ): Promise<AccesoActualDto> {
    const hoy = fechaEnColombia(ahora);
    const hora = timeDeHora(horaEnColombia(ahora));
    const vigente = {
      estado: 'CONFIRMADA',
      fecha: fechaReserva(ahora),
      franja: { horaInicio: { lte: hora }, horaFin: { gt: hora } },
    } as const;
    const [ultimo, reserva, aforo] = await this.prisma.$transaction(
      [
        this.prisma.registroAcceso.findFirst({
          where: {
            usuarioId,
            entrada: { gte: instanteEnColombia(hoy, '00:00') },
          },
          orderBy: { entrada: 'desc' },
          select: { ...camposAcceso, reserva: { include: { franja: true } } },
        }),
        this.prisma.reservaGimnasio.findFirst({
          where: { ...vigente, usuarioId, accesos: { none: {} } },
          orderBy: [{ franja: { horaInicio: 'asc' } }, { id: 'asc' }],
          select: { id: true },
        }),
        this.prisma.registroAcceso.count({
          where: { salida: null, reserva: vigente },
        }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    let acceso = null;
    if (ultimo) {
      const { reserva: vinculada, ...registro } = ultimo;
      const fin = vinculada && limites(vinculada).fin;
      acceso =
        !registro.salida && fin && fin <= ahora
          ? { ...registro, salida: fin, salidaAutomatica: true }
          : registro;
    }
    return {
      acceso,
      reservaDisponibleId:
        acceso && !acceso.salida ? null : (reserva?.id ?? null),
      aforo,
    };
  }

  async entrar(
    id: string,
    usuarioId: string,
    instante?: Date,
  ): Promise<RegistroAccesoDto> {
    // Permite entrar en la siguiente franja aunque el temporizador aún no haya corrido.
    await this.cerrarVencidos(instante ?? new Date(), usuarioId);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM reserva_gimnasio WHERE id = ${id}::uuid FOR UPDATE`;
        const reserva = await tx.reservaGimnasio.findUnique({
          where: { id },
          include: { franja: true, accesos: { select: { id: true }, take: 1 } },
        });
        if (!reserva) throw new NotFoundException('Esa reserva no existe.');
        if (reserva.usuarioId !== usuarioId) {
          throw new ForbiddenException(
            'Solo puedes registrar entrada con tu propia reserva.',
          );
        }
        const ahora = instante ?? new Date();
        const { inicio, fin } = limites(reserva);
        if (reserva.estado !== 'CONFIRMADA' || ahora < inicio || ahora >= fin) {
          throw new ConflictException(
            'Necesitas una reserva confirmada en la franja actual.',
          );
        }
        if (reserva.accesos.length > 0) {
          throw new ConflictException(
            'Ya registraste una entrada con esta reserva.',
          );
        }
        return tx.registroAcceso.create({
          data: { usuarioId, reservaId: id, entrada: ahora },
          select: camposAcceso,
        });
      });
    } catch (error) {
      // El índice parcial también protege dos entradas con reservas distintas.
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya tienes una entrada abierta.');
      }
      throw error;
    }
  }

  async salir(
    id: string,
    usuarioId: string,
    ahora = new Date(),
  ): Promise<void> {
    const acceso = await this.prisma.registroAcceso.findUnique({
      where: { id },
      include: { reserva: { include: { franja: true } } },
    });
    if (!acceso) throw new NotFoundException('Ese acceso no existe.');
    if (acceso.usuarioId !== usuarioId) {
      throw new ForbiddenException(
        'Solo puedes registrar la salida de tu propio acceso.',
      );
    }
    const fin = acceso.reserva && limites(acceso.reserva).fin;
    const automatica = fin !== null && fin <= ahora;
    const { count } = await this.prisma.registroAcceso.updateMany({
      where: { id, salida: null },
      data: { salida: automatica ? fin : ahora, salidaAutomatica: automatica },
    });
    if (count === 0)
      throw new ConflictException(
        'Ya registraste una salida para este acceso.',
      );
  }

  async cerrarVencidos(ahora = new Date(), usuarioId?: string): Promise<void> {
    const fecha = fechaReserva(ahora);
    const hora = timeDeHora(horaEnColombia(ahora));
    const vencidas: Prisma.ReservaGimnasioWhereInput = {
      OR: [
        { fecha: { lt: fecha } },
        { fecha, franja: { horaFin: { lte: hora } } },
      ],
    };
    const accesos = await this.prisma.registroAcceso.findMany({
      where: {
        salida: null,
        ...(usuarioId ? { usuarioId } : {}),
        reserva: vencidas,
      },
      include: { reserva: { include: { franja: true } } },
    });
    for (const acceso of accesos) {
      if (!acceso.reserva) continue;
      await this.prisma.registroAcceso.updateMany({
        where: { id: acceso.id, salida: null },
        data: { salida: limites(acceso.reserva).fin, salidaAutomatica: true },
      });
    }
  }
}
