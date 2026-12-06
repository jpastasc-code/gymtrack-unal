import { Module, SetMetadata, type ExecutionContext } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import {
  SkipThrottle,
  ThrottlerGuard,
  ThrottlerModule,
  type ThrottlerModuleOptions,
} from '@nestjs/throttler';

/**
 * Límite de peticiones por IP (DT-21). Dos contadores de un minuto:
 * - `general`: todas las rutas HTTP juntas, por IP.
 * - `reservas`: además, crear y cancelar reservas (gimnasio y cancha), por IP.
 *
 * Los contadores viven en la memoria del proceso: alcanza para la única instancia de Render.
 * El WebSocket del aforo no pasa por aquí: se atiende en el evento `upgrade` del servidor
 * HTTP (ver gimnasio/aforo.socket.ts), fuera de los guards de Nest.
 */
export const LIMITE_GENERAL_POR_DEFECTO = 300;
export const LIMITE_RESERVAS_POR_DEFECTO = 20;
const UN_MINUTO_MS = 60_000;
const CLAVE_RESERVAS = 'gymtrack:limite-reservas';

export const MENSAJE_LIMITE_GENERAL =
  'Hiciste demasiadas solicitudes seguidas. Espera un minuto e intenta de nuevo.';
export const MENSAJE_LIMITE_RESERVAS =
  'Hiciste demasiadas reservas o cancelaciones seguidas. Espera un minuto e intenta de nuevo.';

/** Ruta que crea o cancela una reserva: cuenta también en el límite estricto de reservas. */
export const LimiteReservas = () => SetMetadata(CLAVE_RESERVAS, true);

/** Ruta que no cuenta en ningún límite, como el chequeo de salud que usa Render. */
export const SinLimite = () => SkipThrottle({ general: true, reservas: true });

/** Un entero positivo de una variable de entorno, o el valor por defecto. */
export function leerLimite(
  valor: string | undefined,
  porDefecto: number,
): number {
  const numero = Number(valor);
  return valor?.trim() && Number.isInteger(numero) && numero > 0
    ? numero
    : porDefecto;
}

const reflector = new Reflector();
const esRutaDeReservas = (contexto: ExecutionContext): boolean =>
  reflector.get<boolean | undefined>(CLAVE_RESERVAS, contexto.getHandler()) ===
  true;

/** Se leen al arrancar: LIMITE_PETICIONES_POR_MINUTO y LIMITE_RESERVAS_POR_MINUTO. */
export function opcionesLimite(
  env: NodeJS.ProcessEnv = process.env,
): ThrottlerModuleOptions {
  return {
    throttlers: [
      {
        name: 'general',
        ttl: UN_MINUTO_MS,
        limit: leerLimite(
          env.LIMITE_PETICIONES_POR_MINUTO,
          LIMITE_GENERAL_POR_DEFECTO,
        ),
      },
      {
        name: 'reservas',
        ttl: UN_MINUTO_MS,
        limit: leerLimite(
          env.LIMITE_RESERVAS_POR_MINUTO,
          LIMITE_RESERVAS_POR_DEFECTO,
        ),
        skipIf: (contexto) => !esRutaDeReservas(contexto),
      },
    ],
    // Un contador por IP y por límite, compartido por todas las rutas (por defecto
    // @nestjs/throttler lleva uno por ruta, y el límite general quedaría multiplicado).
    generateKey: (_contexto, ip, nombre) => `${nombre}:${ip}`,
    errorMessage: (_contexto, detalle) =>
      detalle.key.startsWith('reservas:')
        ? MENSAJE_LIMITE_RESERVAS
        : MENSAJE_LIMITE_GENERAL,
  };
}

@Module({
  imports: [
    ThrottlerModule.forRootAsync({ useFactory: () => opcionesLimite() }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class LimitePeticionesModule {}
