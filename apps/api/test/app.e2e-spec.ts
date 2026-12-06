import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { PrismaService } from './../src/prisma/prisma.service';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  // Las pruebas e2e no dependen de una base de datos real.
  const prisma = {
    estaDisponible: jest.fn<Promise<boolean>, []>(),
    $disconnect: jest.fn(),
  };

  beforeEach(async () => {
    prisma.estaDisponible.mockResolvedValue(true);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api responde el hola mundo', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect({ message: '¡Hola desde GymTrack UNAL API!' });
  });

  it('GET /api/health responde ok con la base de datos disponible', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'gymtrack-api',
      database: 'ok',
    });
  });

  it('GET /api/health responde 503 si la base de datos no responde', async () => {
    prisma.estaDisponible.mockResolvedValue(false);
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(503);
    expect(res.body).toMatchObject({ status: 'error', database: 'error' });
  });

  it('GET /api/docs-json expone la especificación OpenAPI', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);
    const spec = res.body as { info: { title: string }; paths: object };
    expect(spec.info.title).toBe('GymTrack UNAL API');
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining(['/api', '/api/health']),
    );
  });
});

describe('Configuración según el entorno (e2e)', () => {
  const nodeEnvOriginal = process.env.NODE_ENV;
  const corsOriginal = process.env.CORS_ORIGINS;

  async function crearApp(nodeEnv: string | undefined) {
    if (nodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = nodeEnv;
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ estaDisponible: () => Promise.resolve(true) })
      .compile();
    const app = moduleFixture.createNestApplication<INestApplication<App>>();
    configureApp(app);
    await app.init();
    return app;
  }

  afterEach(() => {
    process.env.NODE_ENV = nodeEnvOriginal;
    if (corsOriginal === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = corsOriginal;
    jest.restoreAllMocks();
  });

  it('en producción sin CORS_ORIGINS arranca y escribe una advertencia en el log', async () => {
    const advertencia = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    process.env.CORS_ORIGINS = '';
    const app = await crearApp('production');
    try {
      expect(advertencia).toHaveBeenCalledWith(
        expect.stringContaining('CORS_ORIGINS está vacía en producción'),
      );
      await request(app.getHttpServer()).get('/api/health').expect(200);
    } finally {
      await app.close();
    }
  });

  it('no publica /api/docs ni /api/docs-json con NODE_ENV=production', async () => {
    const app = await crearApp('production');
    try {
      await request(app.getHttpServer()).get('/api/docs').expect(404);
      await request(app.getHttpServer()).get('/api/docs-json').expect(404);
      // El resto del API sigue respondiendo.
      await request(app.getHttpServer()).get('/api').expect(200);
    } finally {
      await app.close();
    }
  });

  it('en producción responde con cabeceras de seguridad y una CSP que no carga nada', async () => {
    const app = await crearApp('production');
    try {
      const res = await request(app.getHttpServer()).get('/api').expect(200);
      expect(res.headers).toMatchObject({
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
        'content-security-policy': "default-src 'none';frame-ancestors 'none'",
      });
      expect(res.headers['strict-transport-security']).toContain('max-age=');
      expect(res.headers['x-powered-by']).toBeUndefined();
    } finally {
      await app.close();
    }
  });

  it('fuera de producción no envía CSP para que Swagger cargue, pero sí el resto de cabeceras', async () => {
    const app = await crearApp('development');
    try {
      const res = await request(app.getHttpServer())
        .get('/api/docs/')
        .expect(200);
      expect(res.headers['content-security-policy']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    } finally {
      await app.close();
    }
  });

  it.each([undefined, 'development'])(
    'publica Swagger con NODE_ENV=%p (desarrollo y pnpm demo)',
    async (nodeEnv) => {
      const app = await crearApp(nodeEnv);
      try {
        await request(app.getHttpServer()).get('/api/docs').expect(200);
        await request(app.getHttpServer()).get('/api/docs-json').expect(200);
      } finally {
        await app.close();
      }
    },
  );
});
