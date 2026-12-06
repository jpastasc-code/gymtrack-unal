import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { once } from 'node:events';
import request from 'supertest';
import { App } from 'supertest/types';
import { WebSocket } from 'ws';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import {
  MENSAJE_LIMITE_GENERAL,
  MENSAJE_LIMITE_RESERVAS,
} from './../src/limite-peticiones/limite-peticiones.module';
import { PrismaService } from './../src/prisma/prisma.service';

const RESERVA = 'bbbbbbbb-0000-4000-8000-000000000001';

describe('Límite de peticiones (e2e)', () => {
  let app: INestApplication<App>;
  const envOriginal = { ...process.env };

  beforeEach(async () => {
    // Límites chicos para no tener que hacer cientos de peticiones.
    process.env.LIMITE_PETICIONES_POR_MINUTO = '5';
    process.env.LIMITE_RESERVAS_POR_MINUTO = '2';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        estaDisponible: () => Promise.resolve(true),
        $disconnect: jest.fn(),
      })
      .compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    process.env = { ...envOriginal };
  });

  const servidor = () => request(app.getHttpServer());

  async function agotarLimiteGeneral(ip?: string) {
    for (let i = 0; i < 5; i++) {
      const peticion = servidor().get('/api');
      if (ip) void peticion.set('X-Forwarded-For', ip);
      await peticion.expect(200);
    }
  }

  it('responde 429 con un mensaje en español al pasar el límite general', async () => {
    await agotarLimiteGeneral();
    const res = await servidor().get('/api').expect(429);
    expect(res.body).toMatchObject({
      statusCode: 429,
      message: MENSAJE_LIMITE_GENERAL,
    });
    expect(res.headers['retry-after-general']).toBeDefined();
  });

  it('el límite es uno solo para todas las rutas', async () => {
    await agotarLimiteGeneral();
    await servidor().get('/api/gimnasio/aforo').expect(429);
  });

  it('cuenta por la IP del cliente que llega en X-Forwarded-For (proxy de Render)', async () => {
    await agotarLimiteGeneral('203.0.113.10');
    await servidor()
      .get('/api')
      .set('X-Forwarded-For', '203.0.113.10')
      .expect(429);
    await servidor()
      .get('/api')
      .set('X-Forwarded-For', '203.0.113.20')
      .expect(200);
  });

  it('también frena las peticiones sin sesión', async () => {
    for (let i = 0; i < 5; i++) {
      await servidor().get('/api/perfil').expect(401);
    }
    await servidor().get('/api/perfil').expect(429);
  });

  it('crear y cancelar reservas tiene un límite más estricto', async () => {
    await servidor().post('/api/gimnasio/reservas').send({}).expect(401);
    await servidor()
      .post(`/api/cancha/reservas/${RESERVA}/cancelar`)
      .expect(401);
    const res = await servidor()
      .post('/api/cancha/reservas')
      .send({})
      .expect(429);
    expect(res.body).toMatchObject({ message: MENSAJE_LIMITE_RESERVAS });
    // El resto del API sigue disponible para esa IP.
    await servidor().get('/api').expect(200);
  });

  it('GET /api/health no tiene límite: Render lo usa para verificar el despliegue', async () => {
    await agotarLimiteGeneral();
    for (let i = 0; i < 10; i++) {
      await servidor().get('/api/health').expect(200);
    }
  });

  it('el WebSocket del aforo no cuenta en el límite', async () => {
    await app.listen(0, '127.0.0.1');
    await agotarLimiteGeneral();
    await servidor().get('/api').expect(429);
    const url = (await app.getUrl()).replace(/^http/, 'ws');
    const cliente = new WebSocket(`${url}/api/gimnasio/aforo/ws`);
    try {
      await once(cliente, 'open');
    } finally {
      cliente.terminate();
    }
  });
});
