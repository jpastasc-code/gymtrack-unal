import { leerSaltosProxy } from '../app.setup';
import {
  LIMITE_GENERAL_POR_DEFECTO,
  LIMITE_RESERVAS_POR_DEFECTO,
  leerLimite,
  opcionesLimite,
} from './limite-peticiones.module';

describe('leerLimite', () => {
  it('acepta enteros positivos', () => {
    expect(leerLimite('120', 300)).toBe(120);
  });

  it.each([undefined, '', '  ', '0', '-5', '2.5', 'muchas'])(
    'usa el valor por defecto con %p',
    (valor) => {
      expect(leerLimite(valor, 300)).toBe(300);
    },
  );
});

describe('opcionesLimite', () => {
  const limites = (env: NodeJS.ProcessEnv) => {
    const opciones = opcionesLimite(env);
    if (Array.isArray(opciones))
      throw new Error('Se esperaban opciones con nombre');
    return Object.fromEntries(
      opciones.throttlers.map((t) => [t.name, { limit: t.limit, ttl: t.ttl }]),
    );
  };

  it('por defecto: 300 peticiones y 20 reservas por minuto', () => {
    expect(limites({})).toEqual({
      general: { limit: LIMITE_GENERAL_POR_DEFECTO, ttl: 60_000 },
      reservas: { limit: LIMITE_RESERVAS_POR_DEFECTO, ttl: 60_000 },
    });
    expect(LIMITE_GENERAL_POR_DEFECTO).toBe(300);
    expect(LIMITE_RESERVAS_POR_DEFECTO).toBe(20);
  });

  it('se ajusta con variables de entorno', () => {
    expect(
      limites({
        LIMITE_PETICIONES_POR_MINUTO: '100',
        LIMITE_RESERVAS_POR_MINUTO: '5',
      }),
    ).toEqual({
      general: { limit: 100, ttl: 60_000 },
      reservas: { limit: 5, ttl: 60_000 },
    });
  });
});

describe('leerSaltosProxy', () => {
  it('por defecto confía en un proxy (Render)', () => {
    expect(leerSaltosProxy(undefined)).toBe(1);
    expect(leerSaltosProxy('')).toBe(1);
    expect(leerSaltosProxy('no')).toBe(1);
  });

  it('acepta otro número de saltos, incluido 0 (sin proxy)', () => {
    expect(leerSaltosProxy('2')).toBe(2);
    expect(leerSaltosProxy('0')).toBe(0);
  });
});
