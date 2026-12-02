import { ConflictException } from '@nestjs/common';
import { crearGimnasioEnMemoria } from '../../test/gimnasio-en-memoria';
import { instanteEnColombia } from '../cancha/cancha.horario';
import type { PrismaService } from '../prisma/prisma.service';
import { AccesoService } from './acceso.service';

const FECHA = '2026-11-10';
const hora = (valor: string) => instanteEnColombia(FECHA, valor);

function preparar() {
  const db = crearGimnasioEnMemoria(
    [],
    [
      {
        id: 'f1',
        diaSemana: 2,
        horaInicio: '10:00',
        horaFin: '11:00',
        cupoMaximo: 2,
        activa: true,
      },
      {
        id: 'f2',
        diaSemana: 2,
        horaInicio: '11:00',
        horaFin: '12:00',
        cupoMaximo: 2,
        activa: true,
      },
      {
        id: 'f3',
        diaSemana: 2,
        horaInicio: '10:30',
        horaFin: '11:30',
        cupoMaximo: 2,
        activa: true,
      },
    ],
    ['f1', 'f2', 'f3'].map((franjaId, i) => ({
      id: `r${i + 1}`,
      franjaId,
      fecha: FECHA,
      usuarioId: 'u1',
      estado: 'CONFIRMADA',
      canceladaEn: null,
    })),
  );
  return {
    db,
    servicio: new AccesoService(db.prisma as unknown as PrismaService),
  };
}

describe('AccesoService', () => {
  it('impide dos accesos abiertos incluso con reservas solapadas', async () => {
    const { servicio } = preparar();
    await servicio.entrar('r1', 'u1', hora('10:30'));
    await expect(
      servicio.entrar('r3', 'u1', hora('10:30')),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('conserva la hora de cierre al entrar en la siguiente franja antes del ciclo del servidor', async () => {
    const { db, servicio } = preparar();
    await servicio.entrar('r1', 'u1', hora('10:55'));
    await servicio.entrar('r2', 'u1', hora('11:05'));
    await servicio.cerrarVencidos(hora('11:10'));
    expect(db.accesos()).toMatchObject([
      { reservaId: 'r1', salida: hora('11:00'), salidaAutomatica: true },
      { reservaId: 'r2', salida: null, salidaAutomatica: false },
    ]);
  });
});
