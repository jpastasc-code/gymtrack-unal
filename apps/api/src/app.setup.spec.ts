import { advertenciaCors, publicaDocs } from './app.setup';

describe('advertenciaCors', () => {
  it('avisa en producción si CORS_ORIGINS está vacía o no existe', () => {
    expect(advertenciaCors({ NODE_ENV: 'production' })).toMatch(
      /CORS_ORIGINS está vacía en producción/,
    );
    expect(
      advertenciaCors({ NODE_ENV: 'production', CORS_ORIGINS: ' , ' }),
    ).toBeDefined();
  });

  it('no avisa en producción con orígenes definidos', () => {
    expect(
      advertenciaCors({
        NODE_ENV: 'production',
        CORS_ORIGINS: 'https://gymtrack-unal.vercel.app',
      }),
    ).toBeUndefined();
  });

  it('no avisa fuera de producción (desarrollo y pnpm demo usan CORS abierto)', () => {
    expect(advertenciaCors({ CORS_ORIGINS: '' })).toBeUndefined();
    expect(advertenciaCors({ NODE_ENV: 'development' })).toBeUndefined();
  });
});

describe('publicaDocs', () => {
  it('solo oculta Swagger con NODE_ENV=production', () => {
    expect(publicaDocs({ NODE_ENV: 'production' })).toBe(false);
    expect(publicaDocs({ NODE_ENV: 'development' })).toBe(true);
    expect(publicaDocs({ NODE_ENV: 'test' })).toBe(true);
    expect(publicaDocs({})).toBe(true);
  });
});
