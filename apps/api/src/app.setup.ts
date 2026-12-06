import { INestApplication, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Express } from 'express';
import helmet, { type HelmetOptions } from 'helmet';
import { crearValidationPipe } from './validacion';

export const API_PREFIX = 'api';
export const DOCS_PATH = `${API_PREFIX}/docs`;

/**
 * Lee la lista de orígenes permitidos para CORS desde CORS_ORIGINS
 * (separados por coma). Si no está definida, se permite cualquier origen,
 * lo cual solo es aceptable en desarrollo.
 */
export function parseCorsOrigins(value: string | undefined): string[] | true {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
  return origins.length > 0 ? origins : true;
}

/**
 * En producción, CORS_ORIGINS vacía deja el API y el WebSocket del aforo abiertos a
 * cualquier origen. No se detiene el arranque para no tumbar el despliegue: solo se avisa.
 */
export function advertenciaCors(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  if (env.NODE_ENV !== 'production') return undefined;
  if (parseCorsOrigins(env.CORS_ORIGINS) !== true) return undefined;
  return (
    'CORS_ORIGINS está vacía en producción: el API acepta peticiones de cualquier origen. ' +
    'Defínela en Render con la URL de la web, p. ej. https://gymtrack-unal.vercel.app'
  );
}

/**
 * Cuántos proxies hay entre el cliente y el API (TRUST_PROXY, por defecto 1: el de Render).
 * Express toma la IP del cliente de X-Forwarded-For saltando esa cantidad de proxies, y el
 * límite de peticiones cuenta por esa IP. Sin esto, todas las peticiones parecerían venir
 * del proxy y compartirían un solo contador.
 */
export function leerSaltosProxy(valor: string | undefined): number {
  const saltos = Number(valor);
  return valor?.trim() && Number.isInteger(saltos) && saltos >= 0 ? saltos : 1;
}

/**
 * Configuración común de la aplicación: proxy, prefijo global, CORS y Swagger.
 * Se usa tanto en main.ts como en las pruebas e2e para que se comporten igual.
 */
export function configureApp(app: INestApplication): void {
  const express: Express = app.getHttpAdapter().getInstance();
  express.set('trust proxy', leerSaltosProxy(process.env.TRUST_PROXY));
  app.use(helmet(opcionesHelmet()));
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(crearValidationPipe());
  app.enableCors({ origin: parseCorsOrigins(process.env.CORS_ORIGINS) });
  const avisoCors = advertenciaCors();
  if (avisoCors) new Logger('CORS').warn(avisoCors);

  if (publicaDocs()) configurarSwagger(app);
}

/**
 * Cabeceras de seguridad (helmet). El API solo responde JSON, así que en producción su CSP
 * no permite cargar nada. Donde se publica Swagger se omite la CSP: su página carga scripts
 * y estilos propios. El WebSocket del aforo no pasa por aquí (evento `upgrade`).
 */
export function opcionesHelmet(
  env: NodeJS.ProcessEnv = process.env,
): HelmetOptions {
  return {
    contentSecurityPolicy: publicaDocs(env)
      ? false
      : {
          useDefaults: false,
          directives: {
            defaultSrc: ["'none'"],
            frameAncestors: ["'none'"],
          },
        },
  };
}

/**
 * Swagger (/api/docs y /api/docs-json) solo se publica fuera de producción: en desarrollo,
 * en el modo demo y en las pruebas. En producción mostraría a cualquiera el mapa del API.
 */
export function publicaDocs(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== 'production';
}

function configurarSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('GymTrack UNAL API')
    .setDescription('API del gimnasio de la Universidad Nacional')
    .setVersion(process.env.npm_package_version ?? '0.0.1')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Token de acceso de Supabase Auth (session.access_token).',
    })
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(DOCS_PATH, app, document);
}
