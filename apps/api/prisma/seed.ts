/**
 * Seed de GymTrack UNAL: usuarios de prueba de cada rol, catálogo de ejercicios del
 * gimnasio, franjas del gimnasio y de la cancha, y el historial de cuatro deportistas
 * (evaluaciones, rutina vigente y sesiones terminadas) para que Progreso tenga qué mostrar.
 *
 * Uso:  pnpm --filter api db:seed
 *
 * Es idempotente: se puede correr varias veces sin duplicar datos.
 * Si SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY están definidas, también crea los usuarios
 * en Supabase Auth (con la contraseña de SEED_PASSWORD, obligatoria en ese caso) para poder
 * iniciar sesión con ellos.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import {
  CANCHA,
  CUPO_GIMNASIO,
  EJERCICIOS,
  EJERCICIOS_RETIRADOS,
  FRANJAS_CANCHA,
  FRANJAS_GIMNASIO,
  HISTORIALES,
  INSTRUCTOR_ID,
  USUARIOS,
  type HistorialSeed,
  SOCIOS_EJEMPLO,
  reservasEjemplo,
} from './seed-data';

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('Define DIRECT_URL o DATABASE_URL para correr el seed.');
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

/** Las columnas TIME se manejan en Prisma como Date sobre 1970-01-01 (UTC). */
const hora = (hhmmss: string) => new Date(`1970-01-01T${hhmmss}Z`);

async function crearUsuariosAuth(): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.warn(
      '⚠️  SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY no definidas: se crean los perfiles, ' +
        'pero no los usuarios de Supabase Auth.',
    );
    return;
  }
  // Sin valor por defecto: el repositorio es público y hay un usuario ADMIN de prueba.
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 10) {
    throw new Error(
      'Define SEED_PASSWORD (mínimo 10 caracteres) para crear los usuarios de Supabase Auth.',
    );
  }
  for (const u of USUARIOS) {
    const res = await fetch(`${url}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: u.id,
        email: u.correo,
        password,
        email_confirm: true,
        app_metadata: { rol: u.rol },
      }),
    });
    if (res.ok) {
      console.log(`  auth: creado ${u.correo}`);
    } else if (res.status === 422) {
      console.log(`  auth: ya existía ${u.correo}`);
    } else {
      throw new Error(
        `No se pudo crear ${u.correo} en Supabase Auth: ${res.status} ${await res.text()}`,
      );
    }
  }
}

/** Evaluaciones, rutina vigente y sesiones terminadas de un deportista (ids fijos: idempotente). */
async function sembrarHistorial(
  {
    usuarioId,
    evaluaciones,
    rutina: { ejercicios, ...rutina },
    sesiones,
  }: HistorialSeed,
  idEjercicio: Map<string, string>,
): Promise<void> {
  for (const { medidas, ...evaluacion } of evaluaciones) {
    const datosEvaluacion = {
      ...evaluacion,
      fecha: new Date(evaluacion.fecha),
      usuarioId,
      instructorId: INSTRUCTOR_ID,
    };
    await prisma.evaluacion.upsert({
      where: { id: evaluacion.id },
      create: datosEvaluacion,
      update: datosEvaluacion,
    });
    for (const m of medidas) {
      await prisma.medida.upsert({
        where: {
          evaluacionId_tipo_nombre: {
            evaluacionId: evaluacion.id,
            tipo: m.tipo,
            nombre: m.nombre,
          },
        },
        create: { ...m, evaluacionId: evaluacion.id },
        update: { valor: m.valor, unidad: m.unidad },
      });
    }
  }

  await prisma.$transaction([
    // Garantiza una sola rutina vigente por usuario antes de marcar la de ejemplo.
    prisma.rutina.updateMany({
      where: { usuarioId, vigente: true, NOT: { id: rutina.id } },
      data: { vigente: false },
    }),
    prisma.rutina.upsert({
      where: { id: rutina.id },
      create: { ...rutina, usuarioId, instructorId: INSTRUCTOR_ID },
      update: { ...rutina, vigente: true },
    }),
    prisma.rutinaEjercicio.deleteMany({ where: { rutinaId: rutina.id } }),
    prisma.rutinaEjercicio.createMany({
      data: ejercicios.map(({ nombre, ...e }, i) => ({
        ...e,
        rutinaId: rutina.id,
        ejercicioId: idEjercicio.get(nombre)!,
        orden: i + 1,
      })),
    }),
  ]);

  for (const sesion of sesiones) {
    const datosSesion = {
      usuarioId,
      rutinaId: rutina.id,
      inicio: new Date(sesion.inicio),
      fin: new Date(sesion.fin),
    };
    await prisma.sesion.upsert({
      where: { id: sesion.id },
      create: { id: sesion.id, ...datosSesion },
      update: datosSesion,
    });
    await prisma.serieRegistrada.createMany({
      data: sesion.series.map(({ nombre, ...serie }, i) => ({
        ...serie,
        sesionId: sesion.id,
        ejercicioId: idEjercicio.get(nombre)!,
        registradaEn: new Date(
          new Date(sesion.inicio).getTime() + (i + 1) * 3 * 60_000,
        ),
      })),
      skipDuplicates: true,
    });
  }
}

async function main(): Promise<void> {
  console.log('🌱 Sembrando datos de prueba…');
  await crearUsuariosAuth();

  for (const u of USUARIOS) {
    const datos = {
      documento: u.documento,
      correo: u.correo,
      nombres: u.nombres,
      apellidos: u.apellidos,
      rol: u.rol,
      sexo: u.sexo,
      fechaNacimiento: new Date(u.fechaNacimiento),
      objetivo: u.objetivo ?? null,
      nivelActividad: u.nivelActividad ?? null,
    };
    await prisma.usuario.upsert({
      where: { id: u.id },
      create: { id: u.id, ...datos },
      update: datos,
    });
  }
  console.log(`  ${USUARIOS.length} usuarios`);

  for (const e of EJERCICIOS) {
    await prisma.ejercicio.upsert({
      where: { nombre: e.nombre },
      create: { ...e, creadoPorId: INSTRUCTOR_ID },
      update: {
        grupoMuscular: e.grupoMuscular,
        descripcion: e.descripcion,
        activo: true,
      },
    });
  }
  const retirados = await prisma.ejercicio.updateMany({
    where: { nombre: { in: EJERCICIOS_RETIRADOS }, activo: true },
    data: { activo: false },
  });
  console.log(
    `  ${EJERCICIOS.length} ejercicios de la ficha del gimnasio` +
      (retirados.count ? ` (${retirados.count} de prueba desactivados)` : ''),
  );

  for (const f of FRANJAS_GIMNASIO) {
    const horaInicio = hora(f.horaInicio);
    await prisma.franjaGimnasio.upsert({
      where: { diaSemana_horaInicio: { diaSemana: f.diaSemana, horaInicio } },
      create: {
        diaSemana: f.diaSemana,
        horaInicio,
        horaFin: hora(f.horaFin),
        cupoMaximo: CUPO_GIMNASIO,
      },
      update: { horaFin: hora(f.horaFin) },
    });
  }
  console.log(`  ${FRANJAS_GIMNASIO.length} franjas del gimnasio`);

  await prisma.cancha.upsert({
    where: { id: CANCHA.id },
    create: CANCHA,
    update: CANCHA,
  });
  for (const f of FRANJAS_CANCHA) {
    const horaInicio = hora(f.horaInicio);
    await prisma.franjaCancha.upsert({
      where: {
        canchaId_diaSemana_horaInicio: {
          canchaId: CANCHA.id,
          diaSemana: f.diaSemana,
          horaInicio,
        },
      },
      create: {
        canchaId: CANCHA.id,
        diaSemana: f.diaSemana,
        horaInicio,
        horaFin: hora(f.horaFin),
      },
      update: { horaFin: hora(f.horaFin) },
    });
  }
  console.log(`  1 cancha con ${FRANJAS_CANCHA.length} franjas`);

  // Evaluaciones, rutina vigente y sesiones terminadas de los deportistas con historial.
  const nombres = new Set(
    HISTORIALES.flatMap((h) => [
      ...h.rutina.ejercicios.map((e) => e.nombre),
      ...h.sesiones.flatMap((s) => s.series.map((x) => x.nombre)),
    ]),
  );
  const catalogo = await prisma.ejercicio.findMany({
    where: { nombre: { in: [...nombres] } },
  });
  const idEjercicio = new Map(catalogo.map((e) => [e.nombre, e.id]));
  const faltantes = [...nombres].filter((n) => !idEjercicio.has(n));
  if (faltantes.length) {
    throw new Error(
      `Ejercicios que no están en el catálogo: ${faltantes.join(', ')}`,
    );
  }
  for (const historial of HISTORIALES) {
    await sembrarHistorial(historial, idEjercicio);
  }
  console.log(
    `  ${HISTORIALES.length} deportistas con historial: ` +
      `${HISTORIALES.reduce((n, h) => n + h.evaluaciones.length, 0)} evaluaciones, ` +
      `${HISTORIALES.length} rutinas vigentes y ` +
      `${HISTORIALES.reduce((n, h) => n + h.sesiones.length, 0)} sesiones terminadas`,
  );
  await sembrarReservasEjemplo();
  console.log('✅ Seed completo');
}

/**
 * Reservas de los socios de ejemplo de hoy y los 6 días siguientes (hora de Colombia), con las
 * horas pico del gimnasio. Se borran y se vuelven a crear en cada corrida: siempre son de esta semana.
 */
async function sembrarReservasEjemplo(): Promise<void> {
  for (const socio of SOCIOS_EJEMPLO) {
    await prisma.usuario.upsert({
      where: { id: socio.id },
      create: { ...socio, rol: 'DEPORTISTA' },
      update: { activo: false },
    });
  }
  const ids = SOCIOS_EJEMPLO.map((s) => s.id);
  const hoy = new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10);
  const fechas = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${hoy}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return d;
  });
  await prisma.reservaGimnasio.deleteMany({
    where: { usuarioId: { in: ids }, fecha: { gte: fechas[0] } },
  });

  const franjas = await prisma.franjaGimnasio.findMany({ where: { activa: true } });
  const datos = fechas.flatMap((fecha) => {
    const diaSemana = fecha.getUTCDay() === 0 ? 7 : fecha.getUTCDay();
    return franjas
      .filter((f) => f.diaSemana === diaSemana)
      .flatMap((f) =>
        ids
          .slice(0, reservasEjemplo(diaSemana, f.horaInicio.getUTCHours(), f.cupoMaximo))
          .map((usuarioId) => ({ usuarioId, franjaId: f.id, fecha })),
      );
  });
  await prisma.reservaGimnasio.createMany({ data: datos, skipDuplicates: true });
  console.log(`  ${datos.length} reservas de ejemplo para los próximos 7 días`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
