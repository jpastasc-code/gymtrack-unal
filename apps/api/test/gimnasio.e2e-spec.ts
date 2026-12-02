import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { VerificadorToken } from './../src/auth/verificador-token.service';
import {
  diaSemanaIso,
  instanteEnColombia,
  sumarDias,
} from './../src/cancha/cancha.horario';
import { PrismaService } from './../src/prisma/prisma.service';
import { crearGimnasioEnMemoria } from './gimnasio-en-memoria';

const FRANJA = 'aaaaaaaa-0000-4000-8000-000000000001';
const HOY = '2026-11-10';
const MANANA = sumarDias(HOY, 1);
const HOY_FRANJA = 'aaaaaaaa-0000-4000-8000-000000000002';
const AFORO = '/gimnasio/aforo';
const ACCESO = '/gimnasio/accesos/actual';
const checkIn = (id: string) => `/gimnasio/reservas/${id}/check-in`;
const checkOut = (id: string) => `/gimnasio/accesos/${id}/check-out`;

describe('Reserva de cupo en el gimnasio (e2e)', () => {
  let app: INestApplication<App>;
  let db: ReturnType<typeof crearGimnasioEnMemoria>;

  beforeEach(async () => {
    jest.useFakeTimers({
      now: instanteEnColombia(HOY, '09:59'),
      doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'queueMicrotask'],
    });
    db = crearGimnasioEnMemoria(
      [
        { id: 'u-deportista', rol: 'DEPORTISTA', activo: true },
        { id: 'u-otra', rol: 'DEPORTISTA', activo: true },
        { id: 'u-personal', rol: 'PERSONAL_DEPORTES', activo: true },
        { id: 'u-instructor', rol: 'INSTRUCTOR', activo: true },
      ],
      [
        {
          id: HOY_FRANJA,
          diaSemana: diaSemanaIso(HOY),
          horaInicio: '10:00',
          horaFin: '11:00',
          cupoMaximo: 1,
          activa: true,
        },
        {
          id: FRANJA,
          diaSemana: diaSemanaIso(MANANA),
          horaInicio: '10:00',
          horaFin: '11:00',
          cupoMaximo: 1,
          activa: true,
        },
      ],
    );
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        estaDisponible: () => Promise.resolve(true),
        $disconnect: jest.fn(),
        ...db.prisma,
      })
      .overrideProvider(VerificadorToken)
      .useValue({
        verificar: (token: string) => Promise.resolve({ sub: `u-${token}`, exp: Math.floor(Date.now() / 1_000) + 7_200 }),
      })
      .compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.useRealTimers();
  });

  const como = (quien: string) => {
    const auth = `Bearer ${quien}`;
    const servidor = () => request(app.getHttpServer());
    return {
      get: (ruta: string) =>
        servidor().get(`/api${ruta}`).set('Authorization', auth),
      post: (ruta: string, cuerpo?: object) =>
        servidor().post(`/api${ruta}`).set('Authorization', auth).send(cuerpo),
      patch: (ruta: string, cuerpo: object) =>
        servidor().patch(`/api${ruta}`).set('Authorization', auth).send(cuerpo),
    };
  };
  const franjaDeManana = async (quien: string) => {
    const { body } = await como(quien)
      .get('/gimnasio/disponibilidad')
      .expect(200);
    return body.dias[1].franjas[0];
  };

  it('exige iniciar sesión', async () => {
    await request(app.getHttpServer())
      .get('/api/gimnasio/disponibilidad')
      .expect(401);
  });

  it('reserva el último cupo, la franja queda llena para los demás y al cancelar se libera', async () => {
    expect(await franjaDeManana('deportista')).toMatchObject({
      horaInicio: '10:00',
      cupoMaximo: 1,
      libres: 1,
      estado: 'DISPONIBLE',
    });

    const { body: reserva } = await como('deportista')
      .post('/gimnasio/reservas', { franjaId: FRANJA, fecha: MANANA })
      .expect(201);
    expect(reserva).toMatchObject({ fecha: MANANA, horaInicio: '10:00' });

    expect(await franjaDeManana('deportista')).toMatchObject({
      libres: 0,
      estado: 'TUYA',
      reservaId: reserva.id,
    });
    expect(await franjaDeManana('otra')).toMatchObject({ estado: 'LLENA' });
    await como('deportista')
      .get('/gimnasio/reservas/mias')
      .expect(200)
      .expect(({ body }) => expect(body).toEqual([reserva]));

    await como('otra')
      .post('/gimnasio/reservas', { franjaId: FRANJA, fecha: MANANA })
      .expect(409)
      .expect(({ body }) =>
        expect(body.message).toBe('Esa franja se llenó. Elige otra hora.'),
      );
    await como('deportista')
      .post('/gimnasio/reservas', { franjaId: FRANJA, fecha: MANANA })
      .expect(409);

    // Otra persona no puede cancelarla.
    await como('otra')
      .post(`/gimnasio/reservas/${reserva.id}/cancelar`)
      .expect(403);
    await como('deportista')
      .post(`/gimnasio/reservas/${reserva.id}/cancelar`)
      .expect(204);
    expect(await franjaDeManana('otra')).toMatchObject({
      libres: 1,
      estado: 'DISPONIBLE',
    });
    await como('deportista').get('/gimnasio/reservas/mias').expect(200, []);
  });

  it('rechaza datos no válidos y reservas que no existen', async () => {
    await como('deportista')
      .post('/gimnasio/reservas', { franjaId: 'nada', fecha: 'mañana' })
      .expect(400)
      .expect(({ body }) =>
        expect(body.errores).toEqual({
          franjaId: 'Elige una franja.',
          fecha: 'La fecha debe tener el formato AAAA-MM-DD.',
        }),
      );
    await como('deportista')
      .post('/gimnasio/reservas', {
        franjaId: 'aaaaaaaa-0000-4000-8000-000000000999',
        fecha: MANANA,
      })
      .expect(404);
    await como('deportista')
      .post('/gimnasio/reservas/no-es-un-id/cancelar')
      .expect(404);
  });

  it('el personal de deportes configura el cupo; un deportista no', async () => {
    await como('deportista').get('/gimnasio/franjas').expect(403);
    await como('deportista')
      .patch(`/gimnasio/franjas/${FRANJA}`, { cupoMaximo: 40 })
      .expect(403);

    await como('personal')
      .patch(`/gimnasio/franjas/${FRANJA}`, { cupoMaximo: 0 })
      .expect(400)
      .expect(({ body }) =>
        expect(body.errores).toEqual({
          cupoMaximo: 'El cupo debe estar entre 1 y 200 personas.',
        }),
      );
    await como('personal')
      .patch(`/gimnasio/franjas/${FRANJA}`, { cupoMaximo: 40 })
      .expect(200)
      .expect(({ body }) => expect(body.cupoMaximo).toBe(40));
    await como('personal')
      .get('/gimnasio/franjas')
      .expect(200)
      .expect(({ body }) =>
        expect(body).toEqual([
          {
            id: HOY_FRANJA,
            diaSemana: diaSemanaIso(HOY),
            horaInicio: '10:00',
            horaFin: '11:00',
            cupoMaximo: 1,
            activa: true,
          },
          {
            id: FRANJA,
            diaSemana: diaSemanaIso(MANANA),
            horaInicio: '10:00',
            horaFin: '11:00',
            cupoMaximo: 40,
            activa: true,
          },
        ]),
      );
    expect(await franjaDeManana('deportista')).toMatchObject({ libres: 40 });
  });

  it('el instructor, con GESTIONAR_CUPOS_GIMNASIO, configura el cupo y cancela reservas ajenas (GYMM-47)', async () => {
    await como('instructor').get('/gimnasio/franjas').expect(200);
    await como('instructor')
      .patch(`/gimnasio/franjas/${FRANJA}`, { cupoMaximo: 25 })
      .expect(200)
      .expect(({ body }) => expect(body.cupoMaximo).toBe(25));

    const { body: reserva } = await como('deportista')
      .post('/gimnasio/reservas', { franjaId: FRANJA, fecha: MANANA })
      .expect(201);
    await como('instructor')
      .post(`/gimnasio/reservas/${reserva.id}/cancelar`)
      .expect(204);
    await como('deportista').get('/gimnasio/reservas/mias').expect(200, []);
  });

  const reservarHoy = async (quien = 'deportista') => {
    const { body } = await como(quien)
      .post('/gimnasio/reservas', { franjaId: HOY_FRANJA, fecha: HOY })
      .expect(201);
    return body.id as string;
  };

  it('exige sesión para consultar, entrar y salir', async () => {
    const servidor = request(app.getHttpServer());
    await servidor.get(`/api${ACCESO}`).expect(401);
    await servidor.post(`/api${checkIn(HOY_FRANJA)}`).expect(401);
    await servidor.post(`/api${checkOut(HOY_FRANJA)}`).expect(401);
    await como('sin-perfil').get(ACCESO).expect(403);
  });

  it('exige una reserva propia, confirmada y vigente', async () => {
    await como('deportista').get(ACCESO).expect(200, {
      acceso: null,
      reservaDisponibleId: null,
      aforo: 0,
    });
    await como('deportista').post(checkIn(HOY_FRANJA)).expect(404);
    const id = await reservarHoy();
    await como('otra').post(checkIn(id)).expect(403);
    await como('deportista').post(checkIn(id)).expect(409);
    await como('deportista')
      .post(`/gimnasio/reservas/${id}/cancelar`)
      .expect(204);
    jest.setSystemTime(instanteEnColombia(HOY, '10:00'));
    await como('deportista').post(checkIn(id)).expect(409);
    const vigente = await reservarHoy();
    jest.setSystemTime(instanteEnColombia(HOY, '11:00'));
    await como('deportista').post(checkIn(vigente)).expect(409);
  });

  it('registra una sola entrada y una sola salida, actualiza el aforo y libera el cupo', async () => {
    const id = await reservarHoy();
    const ahora = instanteEnColombia(HOY, '10:00');
    jest.setSystemTime(ahora);
    await como('deportista').get(ACCESO).expect(200, {
      acceso: null,
      reservaDisponibleId: id,
      aforo: 0,
    });
    const entradas = await Promise.all([
      como('deportista').post(checkIn(id)),
      como('deportista').post(checkIn(id)),
    ]);
    expect(entradas.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
    const accesoId = db.accesos()[0].id;
    expect(db.accesos()).toHaveLength(1);
    await como('deportista')
      .get(ACCESO)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          acceso: {
            id: accesoId,
            reservaId: id,
            entrada: ahora.toISOString(),
            salida: null,
          },
          reservaDisponibleId: null,
          aforo: 1,
        });
      });
    await como('otra').get(ACCESO).expect(200, {
      acceso: null,
      reservaDisponibleId: null,
      aforo: 1,
    });
    await como('otra').post(checkOut(accesoId)).expect(403);
    await como('deportista').post(checkOut(HOY_FRANJA)).expect(404);

    const salida = instanteEnColombia(HOY, '10:15');
    jest.setSystemTime(salida);
    const salidas = await Promise.all([
      como('deportista').post(checkOut(accesoId)),
      como('deportista').post(checkOut(accesoId)),
    ]);
    expect(salidas.map((r) => r.status).sort((a, b) => a - b)).toEqual([204, 409]);
    await como('deportista')
      .get(ACCESO)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          acceso: { salida: salida.toISOString(), salidaAutomatica: false },
          aforo: 0,
        });
      });
    await como('deportista').get('/gimnasio/reservas/mias').expect(200, []);
    await como('deportista').post(checkIn(id)).expect(409);
    await como('otra')
      .get('/gimnasio/disponibilidad')
      .expect(200)
      .expect(({ body }) => {
        expect(body.dias[0].franjas[0]).toMatchObject({
          libres: 1,
          estado: 'DISPONIBLE',
        });
      });
    await reservarHoy('otra');
  });

  it('excluye el acceso vencido desde el fin y lo persiste con el temporizador del servidor', async () => {
    const reservaId = await reservarHoy();
    jest.setSystemTime(instanteEnColombia(HOY, '10:59'));
    await como('deportista').post(checkIn(reservaId)).expect(201);
    const fin = instanteEnColombia(HOY, '11:00');
    jest.setSystemTime(fin);
    await como('deportista')
      .get(ACCESO)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          acceso: { salida: fin.toISOString(), salidaAutomatica: true },
          aforo: 0,
        });
      });
    expect(db.accesos()[0].salida).toBeNull();
    await jest.advanceTimersByTimeAsync(30_000);
    expect(db.accesos()[0]).toMatchObject({
      salida: fin,
      salidaAutomatica: true,
    });
    await como('deportista').post(checkOut(db.accesos()[0].id)).expect(409);
  });

  it('protege la consulta de aforo y no cuenta una reserva sin entrada', async () => {
    await request(app.getHttpServer()).get('/api/gimnasio/aforo').expect(401);
    await como('sin-perfil').get(AFORO).expect(403);
    await como('deportista').get(AFORO).expect(200, { presentes: 0, capacidad: null, nivel: null });
    const reserva = await reservarHoy();
    jest.setSystemTime(instanteEnColombia(HOY, '10:00'));
    await como('otra').get(AFORO).expect(200, { presentes: 0, capacidad: 1, nivel: 'BAJO' });
    const { body } = await como('deportista').post(checkIn(reserva)).expect(201);
    await como('otra').get(AFORO).expect(200, { presentes: 1, capacidad: 1, nivel: 'ALTO' });
    await como('deportista').post(checkOut(body.id as string)).expect(204);
    await como('otra').get(AFORO).expect(200, { presentes: 0, capacidad: 1, nivel: 'BAJO' });
  });

  it('excluye el acceso vencido antes de que el servidor registre la salida', async () => {
    const reserva = await reservarHoy();
    jest.setSystemTime(instanteEnColombia(HOY, '10:00'));
    await como('deportista').post(checkIn(reserva)).expect(201);
    await como('personal').patch(`/gimnasio/franjas/${HOY_FRANJA}`, { activa: false }).expect(200);
    await como('otra').get(AFORO).expect(200, { presentes: 1, capacidad: 1, nivel: 'ALTO' });

    jest.setSystemTime(instanteEnColombia(HOY, '11:00'));
    expect(db.accesos()[0].salida).toBeNull();
    await como('otra').get(AFORO).expect(200, { presentes: 0, capacidad: null, nivel: null });
  });

  async function conectarAforo() {
    await app.listen(0, '127.0.0.1');
    const url = (await app.getUrl()).replace(/^http/, 'ws');
    return new WebSocket(`${url}/api/gimnasio/aforo/ws`);
  }

  it('emite el aforo sin recargar cuando otra persona entra y al terminar su franja', async () => {
    const reserva = await reservarHoy();
    jest.setSystemTime(instanteEnColombia(HOY, '10:00'));
    const cliente = await conectarAforo();
    const leer = () => once(cliente, 'message').then(([datos]) => JSON.parse(String(datos)) as unknown);
    try {
      cliente.once('open', () => cliente.send('otra'));
      expect(await leer()).toEqual({ presentes: 0, capacidad: 1, nivel: 'BAJO' });
      await como('deportista').post(checkIn(reserva)).expect(201);
      const entrada = leer();
      await jest.advanceTimersByTimeAsync(5_000);
      expect(await entrada).toEqual({ presentes: 1, capacidad: 1, nivel: 'ALTO' });
      jest.setSystemTime(instanteEnColombia(HOY, '11:00'));
      const fin = leer();
      await jest.advanceTimersByTimeAsync(5_000);
      expect(await fin).toEqual({ presentes: 0, capacidad: null, nivel: null });
    } finally {
      cliente.terminate();
    }
  });

  it('cierra el WebSocket para una cuenta sin perfil activo', async () => {
    const cliente = await conectarAforo();
    try {
      const mensaje = jest.fn();
      cliente.on('message', mensaje);
      cliente.once('open', () => cliente.send('sin-perfil'));
      const [codigo] = await once(cliente, 'close');
      expect(codigo).toBe(1008);
      expect(mensaje).not.toHaveBeenCalled();
    } finally {
      cliente.terminate();
    }
  });
});
