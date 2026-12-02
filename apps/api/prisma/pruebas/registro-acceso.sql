-- GYMM-32. Comprueba en PostgreSQL el índice parcial usado por el check-in.
BEGIN;

INSERT INTO "usuario" ("id", "documento", "correo", "nombres", "apellidos", "actualizado_en")
VALUES ('00000000-0000-4000-8000-000000000032', 'prueba-32', 'acceso@prueba.test', 'Ana', 'Prueba', now());

DO $$
DECLARE
  persona uuid := '00000000-0000-4000-8000-000000000032';
  acceso uuid := gen_random_uuid();
BEGIN
  INSERT INTO "registro_acceso" ("id", "usuario_id", "entrada")
  VALUES (acceso, persona, '2030-01-07 14:00-05');

  BEGIN
    INSERT INTO "registro_acceso" ("id", "usuario_id", "entrada")
    VALUES (gen_random_uuid(), persona, '2030-01-07 14:01-05');
    RAISE EXCEPTION 'Se aceptaron dos entradas abiertas para la misma persona';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  UPDATE "registro_acceso" SET "salida" = '2030-01-07 15:00-05' WHERE "id" = acceso;
  INSERT INTO "registro_acceso" ("id", "usuario_id", "entrada")
  VALUES (gen_random_uuid(), persona, '2030-01-07 15:00-05');
END $$;

ROLLBACK;
