import { nivelDeAforo } from './aforo.service';

describe('nivel de aforo del gimnasio', () => {
  it.each([
    [0, null, null],
    [0, 10, 'BAJO'],
    [4, 10, 'BAJO'],
    [5, 10, 'MEDIO'],
    [7, 10, 'MEDIO'],
    [8, 10, 'ALTO'],
    [12, 10, 'ALTO'],
  ] as const)(
    'clasifica %s personas para un cupo de %s',
    (personas, cupo, nivel) => {
      expect(nivelDeAforo(personas, cupo)).toBe(nivel);
    },
  );
});
