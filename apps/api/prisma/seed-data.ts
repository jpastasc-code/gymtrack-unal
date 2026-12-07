/**
 * Datos de prueba de GymTrack UNAL (GYMM-16).
 * Los IDs son fijos para que el seed sea idempotente y los usuarios de prueba tengan
 * el mismo UUID en Supabase Auth (auth.users) y en la tabla `usuario`.
 */
import type {
  GrupoMuscular,
  MetodoEntrenamiento,
  NivelActividad,
  Objetivo,
  Rol,
  Sexo,
  TipoMedida,
} from '../src/generated/prisma/enums';

export interface UsuarioSeed {
  id: string;
  documento: string;
  correo: string;
  nombres: string;
  apellidos: string;
  rol: Rol;
  sexo: Sexo;
  fechaNacimiento: string;
  objetivo?: Objetivo;
  nivelActividad?: NivelActividad;
}

export const USUARIOS: UsuarioSeed[] = [
  {
    id: '00000000-0000-4000-a000-000000000001',
    documento: '1000000001',
    correo: 'deportista@gymtrack.test',
    nombres: 'Daniela',
    apellidos: 'Deportista Prueba',
    rol: 'DEPORTISTA',
    sexo: 'FEMENINO',
    fechaNacimiento: '2003-05-14',
    objetivo: 'GANAR_MASA_MUSCULAR',
    nivelActividad: 'MODERADO',
  },
  {
    id: '00000000-0000-4000-a000-000000000002',
    documento: '1000000002',
    correo: 'deportista2@gymtrack.test',
    nombres: 'Santiago',
    apellidos: 'Deportista Prueba',
    rol: 'DEPORTISTA',
    sexo: 'MASCULINO',
    fechaNacimiento: '2001-11-02',
    objetivo: 'PERDER_GRASA',
    nivelActividad: 'LIGERO',
  },
  {
    id: '00000000-0000-4000-a000-000000000003',
    documento: '1000000003',
    correo: 'instructor@gymtrack.test',
    nombres: 'Iván',
    apellidos: 'Instructor Prueba',
    rol: 'INSTRUCTOR',
    sexo: 'MASCULINO',
    fechaNacimiento: '1990-03-21',
  },
  {
    id: '00000000-0000-4000-a000-000000000004',
    documento: '1000000004',
    correo: 'deportes@gymtrack.test',
    nombres: 'Paula',
    apellidos: 'Personal Deportes',
    rol: 'PERSONAL_DEPORTES',
    sexo: 'FEMENINO',
    fechaNacimiento: '1988-08-09',
  },
  {
    id: '00000000-0000-4000-a000-000000000005',
    documento: '1000000005',
    correo: 'admin@gymtrack.test',
    nombres: 'Andrés',
    apellidos: 'Administrador',
    rol: 'ADMIN',
    sexo: 'MASCULINO',
    fechaNacimiento: '1985-01-30',
  },
  // Deportistas con historial para mostrar Progreso en la demo (ver HISTORIALES al final).
  {
    id: '00000000-0000-4000-a000-000000000006',
    documento: '1000000006',
    correo: 'deportista3@gymtrack.test',
    nombres: 'Valentina',
    apellidos: 'Ríos Prueba',
    rol: 'DEPORTISTA',
    sexo: 'FEMENINO',
    fechaNacimiento: '1999-07-18',
    objetivo: 'PERDER_GRASA',
    nivelActividad: 'MODERADO',
  },
  {
    id: '00000000-0000-4000-a000-000000000007',
    documento: '1000000007',
    correo: 'deportista4@gymtrack.test',
    nombres: 'Mateo',
    apellidos: 'Herrera Prueba',
    rol: 'DEPORTISTA',
    sexo: 'MASCULINO',
    fechaNacimiento: '2002-02-11',
    objetivo: 'GANAR_MASA_MUSCULAR',
    nivelActividad: 'ALTO',
  },
  {
    id: '00000000-0000-4000-a000-000000000008',
    documento: '1000000008',
    correo: 'deportista5@gymtrack.test',
    nombres: 'Laura',
    apellidos: 'Gómez Prueba',
    rol: 'DEPORTISTA',
    sexo: 'FEMENINO',
    fechaNacimiento: '2005-04-03',
    objetivo: 'MANTENER',
    nivelActividad: 'LIGERO',
  },
];

export const DEPORTISTA_ID = USUARIOS[0].id;
export const INSTRUCTOR_ID = USUARIOS[2].id;

export interface EjercicioSeed {
  nombre: string;
  grupoMuscular: GrupoMuscular;
  descripcion: string | null;
}

/** Ejercicios de una zona de la ficha: [nombre, descripción o null]. */
const zona = (
  grupoMuscular: GrupoMuscular,
  ejercicios: [string, string | null][],
): EjercicioSeed[] =>
  ejercicios.map(([nombre, descripcion]) => ({
    nombre,
    grupoMuscular,
    descripcion,
  }));

/**
 * Catálogo del Centro de Acondicionamiento y Preparación Física (UNAL Manizales),
 * con los nombres tal como aparecen en la ficha de entrenamiento personalizado.
 * Las zonas de la ficha se asignan al grupo muscular más cercano: Muslo →
 * cuádriceps o isquiotibiales, Cadera → glúteos. Los ejercicios sin descripción
 * son nombres propios del gimnasio: la escribe un instructor desde el catálogo.
 */
export const EJERCICIOS: EjercicioSeed[] = [
  // Muslo
  ...zona('CUADRICEPS', [
    [
      'Sentadilla',
      'Barra sobre la espalda alta; bajar hasta que los muslos queden paralelos al piso y subir.',
    ],
    [
      'Tijera',
      'Un pie adelante y otro atrás; bajar la rodilla trasera cerca del piso y subir.',
    ],
    [
      'Extensión de rodillas',
      'Sentado en la máquina, extender las rodillas hasta tener las piernas rectas.',
    ],
    [
      'Prensa invertida',
      'Acostado bajo la plataforma, empujarla hacia arriba sin bloquear las rodillas.',
    ],
    [
      'Prensa inclinada',
      'Empujar la plataforma inclinada sin bloquear las rodillas al final.',
    ],
    [
      'Sentadilla búlgara',
      'Pie trasero apoyado en un banco; bajar la rodilla trasera hacia el piso.',
    ],
  ]),
  ...zona('ISQUIOTIBIALES', [
    [
      'Peso muerto',
      'Levantar la barra desde el piso con la espalda neutra, extendiendo cadera y rodillas.',
    ],
    [
      'Flexión de rodillas',
      'En la máquina, flexionar las rodillas llevando los talones hacia los glúteos.',
    ],
  ]),
  // Pantorrilla
  ...zona('PANTORRILLAS', [
    [
      'Plantiflexión barra individual',
      'Con la barra, subir sobre la punta de un pie a la vez y bajar controlado.',
    ],
    [
      'Plantiflexión mancuerna',
      'Con mancuerna en la mano, subir sobre la punta de los pies y bajar controlado.',
    ],
    [
      'Plantiflexión con máquina',
      'En la máquina de pantorrilla, subir sobre la punta de los pies y bajar controlado.',
    ],
    [
      'Plantiflexión barra',
      'Con la barra sobre la espalda, subir sobre la punta de los pies y bajar controlado.',
    ],
  ]),
  // Cadera
  ...zona('GLUTEOS', [
    [
      'Extensión cadera total cadera',
      'En la máquina total cadera, llevar la pierna hacia atrás con la rodilla extendida.',
    ],
    [
      'Aducción máquina',
      'Sentado, juntar las piernas contra la resistencia de la máquina.',
    ],
    [
      'Abducción máquina',
      'Sentado, separar las piernas contra la resistencia de la máquina.',
    ],
    [
      'Hip thrust',
      'Espalda apoyada en un banco, elevar la cadera con la barra sobre ella.',
    ],
    [
      'Flexión cadera total cadera',
      'En la máquina total cadera, llevar la rodilla hacia el pecho.',
    ],
    [
      'Extensión cadera torre múltiple',
      'Con el tobillo en la polea baja, llevar la pierna hacia atrás.',
    ],
    [
      'Abducción torre múltiple',
      'Con el tobillo en la polea baja, llevar la pierna hacia afuera.',
    ],
    [
      'Aducción torre múltiple',
      'Con el tobillo en la polea baja, llevar la pierna hacia adentro.',
    ],
    [
      'Aducción total cadera',
      'En la máquina total cadera, llevar la pierna hacia adentro.',
    ],
    [
      'Abducción total cadera',
      'En la máquina total cadera, llevar la pierna hacia afuera.',
    ],
    ['Búlgara', null],
  ]),
  ...zona('PECHO', [
    [
      'Press banco plano',
      'Acostado en banco plano, bajar la barra al pecho y empujar hasta extender los brazos.',
    ],
    [
      'Press banco declinado',
      'En banco declinado, bajar la barra a la parte baja del pecho y empujar.',
    ],
    [
      'Press banco inclinado',
      'En banco inclinado, bajar la barra a la parte alta del pecho y empujar.',
    ],
    [
      'Crossover',
      'De pie entre las poleas altas, cerrar los brazos al frente cruzando las manos.',
    ],
    ['Cabina pecho', null],
    [
      'Aberturas con mancuernas banco inclinado',
      'En banco inclinado, abrir los brazos con los codos semiflexionados y cerrarlos sobre el pecho.',
    ],
    ['Press de banco', null],
    ['Presión pecho', null],
    [
      'Press banco cerrado',
      'Press en banco plano con agarre cerrado y los codos pegados al cuerpo.',
    ],
  ]),
  ...zona('ESPALDA', [
    [
      'Pull over torre',
      'En la polea alta, llevar la barra con los brazos extendidos desde arriba hasta los muslos.',
    ],
    ['Remo con barra', 'Torso inclinado, halar la barra hacia el abdomen.'],
    [
      'Remo polea baja',
      'Sentado en la polea baja, halar el agarre hacia el abdomen juntando las escápulas.',
    ],
    ['Pull over romana', null],
    [
      'Polea al pecho cerrado supino',
      'Halar la barra al pecho con agarre cerrado y las palmas hacia la cara.',
    ],
    [
      'Polea alta atrás',
      'Halar la barra de la polea alta por detrás de la nuca.',
    ],
    [
      'Polea al pecho abierto prono',
      'Halar la barra al pecho con agarre abierto y las palmas hacia adelante.',
    ],
    [
      'Dominadas',
      'Colgado de la barra, subir hasta pasar la barbilla sobre la barra.',
    ],
    [
      'Serrucho',
      'Remo a una mano con mancuerna, apoyando rodilla y mano en un banco.',
    ],
    ['Voladora', null],
  ]),
  ...zona('HOMBROS', [
    [
      'Press Arnold',
      'Sentado, empujar las mancuernas hacia arriba girando las palmas de adentro hacia afuera.',
    ],
    [
      'Press hombro máquina',
      'En la máquina, empujar las manijas por encima de la cabeza.',
    ],
    [
      'Press adelante con barra',
      'Empujar la barra desde el frente de los hombros por encima de la cabeza.',
    ],
    [
      'Elevaciones posteriores',
      'Torso inclinado, abrir los brazos hacia los lados para trabajar el hombro posterior.',
    ],
    [
      'Face pull',
      'En la polea alta con cuerda, halar hacia la cara separando las manos.',
    ],
    [
      'Elevación frontal mancuerna',
      'Elevar las mancuernas al frente hasta la altura de los hombros.',
    ],
    [
      'Elevación lateral mancuerna',
      'Elevar las mancuernas a los lados hasta la altura de los hombros.',
    ],
    ['Halón polea', null],
    [
      'Elevación lateral polea',
      'Con la polea baja, elevar el brazo hacia el lado hasta la altura del hombro.',
    ],
    [
      'Recta al mentón barra',
      'Halar la barra desde los muslos hasta el mentón, con los codos por encima de las manos.',
    ],
    [
      'Circunducción mancuerna',
      'Con mancuernas livianas, hacer círculos amplios con los brazos.',
    ],
  ]),
  ...zona('TRICEPS', [
    [
      'Press prono torre múltiple',
      'En la polea alta con agarre prono, extender los codos hacia abajo.',
    ],
    [
      'Extensión atrás con mancuerna',
      'Torso inclinado, extender el codo llevando la mancuerna hacia atrás.',
    ],
    ['Press barra romana', null],
    [
      'Copa',
      'Sostener una mancuerna con ambas manos detrás de la cabeza y extender los codos.',
    ],
    [
      'Extensión tríceps polea baja',
      'De espaldas a la polea baja, extender los codos por encima de la cabeza.',
    ],
    [
      'Press francés',
      'Acostado, bajar la barra hacia la frente flexionando los codos y extenderlos.',
    ],
    ['Fondos', 'Bajar flexionando los codos y empujar hasta extenderlos.'],
  ]),
  ...zona('BICEPS', [
    [
      'Curl barra Z',
      'Flexionar los codos con la barra Z sin balancear el torso.',
    ],
    [
      'Curl predicador',
      'Brazos apoyados en el banco predicador, flexionar los codos.',
    ],
    [
      'Curl alternado',
      'Con mancuernas, flexionar un codo a la vez girando la palma hacia arriba.',
    ],
    [
      'Curl barra recta',
      'Flexionar los codos llevando la barra hacia los hombros sin balancear el torso.',
    ],
    [
      'Curl concentrado',
      'Sentado, con el codo apoyado en el muslo, flexionar el brazo con la mancuerna.',
    ],
    [
      'Curl martillo',
      'Curl con mancuernas y agarre neutro (palmas enfrentadas).',
    ],
    [
      'Curl 21',
      '7 repeticiones de la mitad inferior, 7 de la mitad superior y 7 completas.',
    ],
    [
      'Curl bíceps banco',
      'Sentado en banco inclinado, flexionar los codos con mancuernas.',
    ],
    [
      'Curl torre múltiple',
      'Flexionar los codos con la barra de la polea baja.',
    ],
  ]),
  // Antebrazo
  ...zona('ANTEBRAZOS', [
    ['Curl prono', null],
    ['Curl supino', null],
  ]),
];

/**
 * Ejercicios del catálogo de prueba anterior que no están en la ficha del gimnasio.
 * El seed los desactiva (no los borra: pueden estar en rutinas o en el histórico).
 */
export const EJERCICIOS_RETIRADOS = [
  'Press de banca plano con barra',
  'Press inclinado con mancuernas',
  'Aperturas en máquina (pec deck)',
  'Flexiones de pecho',
  'Jalón al pecho en polea',
  'Remo sentado en polea',
  'Press militar con barra',
  'Elevaciones laterales con mancuernas',
  'Curl de bíceps con barra',
  'Curl martillo con mancuernas',
  'Extensión de tríceps en polea',
  'Fondos en paralelas',
  'Sentadilla con barra',
  'Prensa de piernas',
  'Extensión de cuádriceps en máquina',
  'Peso muerto rumano',
  'Curl femoral acostado',
  'Hip thrust con barra',
  'Zancadas con mancuernas',
  'Elevación de talones de pie',
  'Plancha abdominal',
  'Crunch en polea',
  'Burpees',
  'Bicicleta estática',
  'Trotadora',
];

/** Genera franjas de 1 hora entre `desde` y `hasta` (horas enteras, 24 h). */
function franjasHorarias(dias: number[], desde: number, hasta: number) {
  const franjas: { diaSemana: number; horaInicio: string; horaFin: string }[] =
    [];
  for (const diaSemana of dias) {
    for (let h = desde; h < hasta; h++) {
      const hh = (n: number) => `${String(n).padStart(2, '0')}:00:00`;
      franjas.push({ diaSemana, horaInicio: hh(h), horaFin: hh(h + 1) });
    }
  }
  return franjas;
}

/** Gimnasio: lunes a viernes 6:00–21:00, sábado 8:00–13:00. */
export const CUPO_GIMNASIO = 30;
export const FRANJAS_GIMNASIO = [
  ...franjasHorarias([1, 2, 3, 4, 5], 6, 21),
  ...franjasHorarias([6], 8, 13),
];

export const CANCHA = {
  id: '00000000-0000-4000-c000-000000000001',
  nombre: 'Cancha sintética',
  descripcion: 'Cancha de fútbol 5 en grama sintética.',
};

/** Cancha: lunes a viernes 14:00–21:00, sábado 8:00–17:00. */
export const FRANJAS_CANCHA = [
  ...franjasHorarias([1, 2, 3, 4, 5], 14, 21),
  ...franjasHorarias([6], 8, 17),
];

/** Evaluación de ejemplo para el deportista principal. */
export const EVALUACION_DEMO = {
  id: '00000000-0000-4000-e000-000000000001',
  fecha: '2026-09-22T15:00:00Z',
  pesoKg: 62.5,
  tallaCm: 165,
  porcentajeGrasa: 24.5,
  nivelActividad: 'MODERADO' as NivelActividad,
  observaciones: 'Evaluación inicial de prueba.',
  medidas: [
    {
      tipo: 'PERIMETRO' as TipoMedida,
      nombre: 'Cintura',
      valor: 72,
      unidad: 'cm',
    },
    {
      tipo: 'PERIMETRO' as TipoMedida,
      nombre: 'Cadera',
      valor: 98,
      unidad: 'cm',
    },
    {
      tipo: 'PERIMETRO' as TipoMedida,
      nombre: 'Brazo relajado',
      valor: 27.5,
      unidad: 'cm',
    },
    {
      tipo: 'PERIMETRO' as TipoMedida,
      nombre: 'Muslo',
      valor: 55,
      unidad: 'cm',
    },
    {
      tipo: 'TEST_FISICO' as TipoMedida,
      nombre: 'Flexiones en 1 minuto',
      valor: 18,
      unidad: 'rep',
    },
    {
      tipo: 'TEST_FISICO' as TipoMedida,
      nombre: 'Salto horizontal',
      valor: 165,
      unidad: 'cm',
    },
  ],
};

/** Las tres series de 10 a 12 repeticiones que indica la ficha para cada ejercicio. */
const BASE = {
  series: 3,
  repeticionesObjetivo: '10-12',
  metodo: 'TRADICIONAL' as MetodoEntrenamiento,
  descansoSegundos: 60,
};
const dia = (numero: number, nombres: string[]) =>
  nombres.map((nombre) => ({ ...BASE, nombre, dia: numero }));

/**
 * Rutina vigente de ejemplo asignada por el instructor al deportista principal.
 * Es la de una ficha real del gimnasio: el número que el instructor escribe junto
 * a cada ejercicio es el día en que se hace ("3-1" = días 3 y 1).
 */
export const RUTINA_DEMO = {
  id: '00000000-0000-4000-b000-000000000001',
  nombre: 'Ficha de entrenamiento – 3 días',
  descripcion: '3 series de 10 a 12 repeticiones en cada ejercicio.',
  ejercicios: [
    ...dia(1, [
      'Sentadilla',
      'Peso muerto',
      'Flexión de rodillas',
      'Abducción máquina',
      'Hip thrust',
      'Plantiflexión mancuerna',
      'Plantiflexión con máquina',
      'Elevación lateral mancuerna',
    ]),
    ...dia(2, [
      'Press banco plano',
      'Press banco declinado',
      'Press banco inclinado',
      'Pull over romana',
      'Dominadas',
      'Extensión atrás con mancuerna',
      'Extensión tríceps polea baja',
      'Curl predicador',
      'Curl martillo',
    ]),
    ...dia(3, [
      'Extensión de rodillas',
      'Prensa inclinada',
      'Sentadilla búlgara',
      'Abducción total cadera',
      'Hip thrust',
      'Plantiflexión mancuerna',
      'Plantiflexión con máquina',
      'Press Arnold',
    ]),
  ],
};

/**
 * Historial de ejemplo de la deportista principal, para que Progreso y la ficha física tengan
 * qué mostrar desde el primer inicio (demo final): dos evaluaciones más, después de la inicial…
 */
export const EVALUACIONES_HISTORIAL = [
  {
    id: '00000000-0000-4000-e000-000000000002',
    fecha: '2026-10-20T15:00:00Z',
    pesoKg: 62,
    tallaCm: 165,
    porcentajeGrasa: 23.6,
    nivelActividad: 'MODERADO' as NivelActividad,
    observaciones: 'Buen avance en fuerza de piernas.',
    medidas: [
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Cintura',
        valor: 71.2,
        unidad: 'cm',
      },
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Cadera',
        valor: 97.5,
        unidad: 'cm',
      },
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Brazo relajado',
        valor: 27.8,
        unidad: 'cm',
      },
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Muslo',
        valor: 55.5,
        unidad: 'cm',
      },
      {
        tipo: 'TEST_FISICO' as TipoMedida,
        nombre: 'Flexiones en 1 minuto',
        valor: 19,
        unidad: 'rep',
      },
      {
        tipo: 'TEST_FISICO' as TipoMedida,
        nombre: 'Salto horizontal',
        valor: 169,
        unidad: 'cm',
      },
    ],
  },
  {
    id: '00000000-0000-4000-e000-000000000003',
    fecha: '2026-11-24T15:00:00Z',
    pesoKg: 61.6,
    tallaCm: 165,
    porcentajeGrasa: 22.8,
    nivelActividad: 'MODERADO' as NivelActividad,
    observaciones: 'Mantener la rutina y subir cargas en sentadilla.',
    medidas: [
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Cintura',
        valor: 70.6,
        unidad: 'cm',
      },
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Cadera',
        valor: 97,
        unidad: 'cm',
      },
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Brazo relajado',
        valor: 28.1,
        unidad: 'cm',
      },
      {
        tipo: 'PERIMETRO' as TipoMedida,
        nombre: 'Muslo',
        valor: 56,
        unidad: 'cm',
      },
      {
        tipo: 'TEST_FISICO' as TipoMedida,
        nombre: 'Flexiones en 1 minuto',
        valor: 21,
        unidad: 'rep',
      },
      {
        tipo: 'TEST_FISICO' as TipoMedida,
        nombre: 'Salto horizontal',
        valor: 173,
        unidad: 'cm',
      },
    ],
  },
];

/** …y ocho sesiones terminadas del Día 1, una por semana, con cargas que suben poco a poco. */
const FECHAS_SESIONES = [
  '2026-10-13',
  '2026-10-20',
  '2026-10-27',
  '2026-11-03',
  '2026-11-10',
  '2026-11-17',
  '2026-11-24',
  '2026-12-01',
];
const CARGAS_POR_SESION: Record<string, number[]> = {
  Sentadilla: [30, 32.5, 32.5, 35, 37.5, 37.5, 40, 42.5],
  'Peso muerto': [35, 35, 37.5, 40, 40, 42.5, 45, 47.5],
  'Hip thrust': [40, 45, 45, 50, 52.5, 55, 55, 60],
};
/** Repeticiones de las tres series: bajan un poco cuando la carga sube. */
const REPETICIONES = [12, 11, 10];

export const SESIONES_DEMO = FECHAS_SESIONES.map((fecha, i) => ({
  id: `00000000-0000-4000-5000-${String(i + 1).padStart(12, '0')}`,
  inicio: `${fecha}T13:00:00Z`,
  fin: `${fecha}T14:05:00Z`,
  series: Object.entries(CARGAS_POR_SESION).flatMap(([nombre, cargas]) =>
    REPETICIONES.map((repeticiones, s) => ({
      nombre,
      numeroSerie: s + 1,
      cargaKg: cargas[i],
      repeticiones,
    })),
  ),
}));

// ─── Historiales de entrenamiento y evaluaciones ────────────────────────────────

export interface MedidaSeed {
  tipo: TipoMedida;
  nombre: string;
  valor: number;
  unidad: string;
}

export interface EvaluacionSeed {
  id: string;
  fecha: string;
  pesoKg: number;
  tallaCm: number;
  porcentajeGrasa: number;
  nivelActividad: NivelActividad;
  observaciones: string;
  medidas: MedidaSeed[];
}

export interface EjercicioRutinaSeed {
  nombre: string;
  dia: number;
  series: number;
  repeticionesObjetivo: string;
  metodo: MetodoEntrenamiento;
  descansoSegundos: number;
}

export interface RutinaSeed {
  id: string;
  nombre: string;
  descripcion: string;
  ejercicios: EjercicioRutinaSeed[];
}

export interface SesionSeed {
  id: string;
  inicio: string;
  fin: string;
  series: {
    nombre: string;
    numeroSerie: number;
    cargaKg: number;
    repeticiones: number;
  }[];
}

/** Lo que un deportista ya trae hecho: evaluaciones, su rutina vigente y sesiones terminadas. */
export interface HistorialSeed {
  usuarioId: string;
  evaluaciones: EvaluacionSeed[];
  rutina: RutinaSeed;
  sesiones: SesionSeed[];
}

/** Las mismas cuatro medidas y dos tests de las evaluaciones de Daniela. */
const medidas = (
  cintura: number,
  cadera: number,
  brazo: number,
  muslo: number,
  flexiones: number,
  salto: number,
): MedidaSeed[] => [
  { tipo: 'PERIMETRO', nombre: 'Cintura', valor: cintura, unidad: 'cm' },
  { tipo: 'PERIMETRO', nombre: 'Cadera', valor: cadera, unidad: 'cm' },
  { tipo: 'PERIMETRO', nombre: 'Brazo relajado', valor: brazo, unidad: 'cm' },
  { tipo: 'PERIMETRO', nombre: 'Muslo', valor: muslo, unidad: 'cm' },
  {
    tipo: 'TEST_FISICO',
    nombre: 'Flexiones en 1 minuto',
    valor: flexiones,
    unidad: 'rep',
  },
  {
    tipo: 'TEST_FISICO',
    nombre: 'Salto horizontal',
    valor: salto,
    unidad: 'cm',
  },
];

const ejerciciosDeDia = (
  numero: number,
  nombres: string[],
  pauta: Omit<EjercicioRutinaSeed, 'nombre' | 'dia'>,
): EjercicioRutinaSeed[] =>
  nombres.map((nombre) => ({ ...pauta, nombre, dia: numero }));

/**
 * Sesiones terminadas de un día de la rutina: una por fecha, con la carga de cada ejercicio
 * en esa sesión. `bloque` separa los ids de cada deportista y de cada día (hex de 4 cifras).
 */
const sesionesDeDia = (
  bloque: string,
  fechas: string[],
  horaUtc: string,
  minutos: number,
  cargas: Record<string, number[]>,
  repeticiones: number[],
): SesionSeed[] =>
  fechas.map((fecha, i) => {
    const inicio = new Date(`${fecha}T${horaUtc}:00Z`);
    return {
      id: `00000000-0000-4000-${bloque}-${String(i + 1).padStart(12, '0')}`,
      inicio: inicio.toISOString(),
      fin: new Date(inicio.getTime() + minutos * 60_000).toISOString(),
      series: Object.entries(cargas).flatMap(([nombre, porSesion]) =>
        repeticiones.map((reps, s) => ({
          nombre,
          numeroSerie: s + 1,
          cargaKg: porSesion[i],
          repeticiones: reps,
        })),
      ),
    };
  });

const evaluacion = (
  id: string,
  fecha: string,
  tallaCm: number,
  pesoKg: number,
  porcentajeGrasa: number,
  nivelActividad: NivelActividad,
  observaciones: string,
  m: MedidaSeed[],
): EvaluacionSeed => ({
  id,
  fecha: `${fecha}T15:00:00Z`,
  pesoKg,
  tallaCm,
  porcentajeGrasa,
  nivelActividad,
  observaciones,
  medidas: m,
});

/** Valentina: pierde peso y grasa. Tres meses, dos días por semana (17:30 en Bogotá). */
const VALENTINA: HistorialSeed = {
  usuarioId: USUARIOS[5].id,
  evaluaciones: [
    evaluacion(
      '00000000-0000-4000-e100-000000000001',
      '2026-09-08',
      160,
      72.4,
      33.1,
      'LIGERO',
      'Evaluación inicial. Objetivo: bajar porcentaje de grasa.',
      medidas(86, 106, 31, 61, 8, 125),
    ),
    evaluacion(
      '00000000-0000-4000-e100-000000000002',
      '2026-10-06',
      160,
      70.8,
      31.6,
      'MODERADO',
      'Buena constancia. Subir un poco las cargas de pierna.',
      medidas(84, 104.5, 30.6, 60.2, 11, 131),
    ),
    evaluacion(
      '00000000-0000-4000-e100-000000000003',
      '2026-11-03',
      160,
      69.1,
      30.2,
      'MODERADO',
      'Bajó 3,3 kg desde septiembre. Mantener el ritmo.',
      medidas(82.3, 103, 30.1, 59.4, 13, 137),
    ),
    evaluacion(
      '00000000-0000-4000-e100-000000000004',
      '2026-12-01',
      160,
      67.9,
      28.9,
      'MODERADO',
      'Cintura -5,5 cm desde la primera evaluación. Excelente avance.',
      medidas(80.5, 101.8, 29.8, 58.7, 16, 142),
    ),
  ],
  rutina: {
    id: '00000000-0000-4000-b100-000000000001',
    nombre: 'Pérdida de grasa – 2 días',
    descripcion:
      'Circuito de cuerpo completo: 3 series de 12 a 15 repeticiones, descansos cortos.',
    ejercicios: [
      ...ejerciciosDeDia(
        1,
        ['Sentadilla', 'Hip thrust', 'Prensa inclinada', 'Abducción máquina'],
        {
          series: 3,
          repeticionesObjetivo: '12-15',
          metodo: 'CIRCUITO',
          descansoSegundos: 45,
        },
      ),
      ...ejerciciosDeDia(
        2,
        [
          'Press banco plano',
          'Remo polea baja',
          'Press Arnold',
          'Curl martillo',
        ],
        {
          series: 3,
          repeticionesObjetivo: '12-15',
          metodo: 'CIRCUITO',
          descansoSegundos: 45,
        },
      ),
    ],
  },
  sesiones: [
    ...sesionesDeDia(
      '5100',
      [
        '2026-09-15',
        '2026-09-29',
        '2026-10-13',
        '2026-10-27',
        '2026-11-10',
        '2026-11-24',
        '2026-12-01',
      ],
      '22:30',
      55,
      {
        Sentadilla: [15, 17.5, 20, 22.5, 25, 27.5, 30],
        'Hip thrust': [20, 25, 25, 30, 35, 40, 42.5],
        'Prensa inclinada': [40, 45, 50, 55, 60, 65, 70],
      },
      [15, 13, 12],
    ),
    ...sesionesDeDia(
      '5200',
      [
        '2026-09-17',
        '2026-10-01',
        '2026-10-15',
        '2026-10-29',
        '2026-11-12',
        '2026-11-26',
        '2026-12-03',
      ],
      '22:30',
      50,
      {
        'Press banco plano': [10, 12.5, 12.5, 15, 15, 17.5, 20],
        'Remo polea baja': [20, 22.5, 25, 25, 27.5, 30, 32.5],
        'Press Arnold': [4, 5, 5, 6, 6, 7, 8],
      },
      [15, 13, 12],
    ),
  ],
};

/** Mateo: gana masa muscular y fuerza. Pirámide en los básicos, dos días por semana (6:00 en Bogotá). */
const MATEO: HistorialSeed = {
  usuarioId: USUARIOS[6].id,
  evaluaciones: [
    evaluacion(
      '00000000-0000-4000-e200-000000000001',
      '2026-09-15',
      176,
      68.2,
      14.8,
      'ALTO',
      'Evaluación inicial. Objetivo: ganar masa muscular.',
      medidas(78, 92, 31.5, 54, 32, 215),
    ),
    evaluacion(
      '00000000-0000-4000-e200-000000000002',
      '2026-10-13',
      176,
      69.5,
      14.6,
      'ALTO',
      'Buena técnica en sentadilla. Aumentar calorías.',
      medidas(78.4, 93, 32.4, 55.2, 36, 220),
    ),
    evaluacion(
      '00000000-0000-4000-e200-000000000003',
      '2026-11-10',
      176,
      70.9,
      14.9,
      'ALTO',
      '+2,7 kg con la grasa estable: el aumento es masa muscular.',
      medidas(79, 94.1, 33.3, 56.3, 40, 226),
    ),
    evaluacion(
      '00000000-0000-4000-e200-000000000004',
      '2026-12-03',
      176,
      72.1,
      15,
      'ALTO',
      'Brazo +2,6 cm y press banca +17,5 kg desde octubre.',
      medidas(79.3, 95, 34.1, 57.4, 44, 231),
    ),
  ],
  rutina: {
    id: '00000000-0000-4000-b200-000000000001',
    nombre: 'Hipertrofia – pierna y torso',
    descripcion:
      'Pirámide en los ejercicios básicos: 4 series de 10, 8, 8 y 6 repeticiones.',
    ejercicios: [
      ...ejerciciosDeDia(1, ['Sentadilla', 'Peso muerto', 'Prensa inclinada'], {
        series: 4,
        repeticionesObjetivo: '10, 8, 8, 6',
        metodo: 'PIRAMIDE',
        descansoSegundos: 120,
      }),
      ...ejerciciosDeDia(
        1,
        ['Extensión de rodillas', 'Plantiflexión con máquina'],
        {
          series: 3,
          repeticionesObjetivo: '10-12',
          metodo: 'TRADICIONAL',
          descansoSegundos: 60,
        },
      ),
      ...ejerciciosDeDia(
        2,
        ['Press banco plano', 'Press banco inclinado', 'Remo polea baja'],
        {
          series: 4,
          repeticionesObjetivo: '10, 8, 8, 6',
          metodo: 'PIRAMIDE',
          descansoSegundos: 120,
        },
      ),
      ...ejerciciosDeDia(
        2,
        ['Curl predicador', 'Extensión tríceps polea baja'],
        {
          series: 3,
          repeticionesObjetivo: '10-12',
          metodo: 'SUPERSERIE',
          descansoSegundos: 60,
        },
      ),
    ],
  },
  sesiones: [
    ...sesionesDeDia(
      '5300',
      [
        '2026-10-05',
        '2026-10-12',
        '2026-10-19',
        '2026-10-26',
        '2026-11-02',
        '2026-11-09',
        '2026-11-16',
        '2026-11-23',
        '2026-11-30',
      ],
      '11:00',
      75,
      {
        Sentadilla: [60, 62.5, 65, 67.5, 70, 72.5, 75, 80, 85],
        'Peso muerto': [70, 75, 77.5, 80, 85, 87.5, 90, 95, 100],
        'Prensa inclinada': [120, 125, 130, 140, 145, 150, 160, 165, 170],
      },
      [10, 8, 8, 6],
    ),
    ...sesionesDeDia(
      '5400',
      [
        '2026-10-07',
        '2026-10-14',
        '2026-10-21',
        '2026-10-28',
        '2026-11-04',
        '2026-11-11',
        '2026-11-18',
        '2026-11-25',
        '2026-12-02',
      ],
      '11:00',
      70,
      {
        'Press banco plano': [50, 52.5, 55, 55, 57.5, 60, 62.5, 65, 67.5],
        'Press banco inclinado': [40, 42.5, 42.5, 45, 47.5, 50, 50, 52.5, 55],
        'Remo polea baja': [45, 47.5, 50, 52.5, 55, 57.5, 60, 62.5, 65],
      },
      [10, 8, 8, 6],
    ),
  ],
};

/** Laura: recién empieza. Una evaluación de ingreso, otra de control y sus primeras sesiones. */
const LAURA: HistorialSeed = {
  usuarioId: USUARIOS[7].id,
  evaluaciones: [
    evaluacion(
      '00000000-0000-4000-e300-000000000001',
      '2026-11-17',
      158,
      55.3,
      26.2,
      'SEDENTARIO',
      'Primera vez en el gimnasio. Aprender técnica con cargas bajas.',
      medidas(70, 93, 25.5, 51, 6, 120),
    ),
    evaluacion(
      '00000000-0000-4000-e300-000000000002',
      '2026-12-01',
      158,
      55,
      25.7,
      'LIGERO',
      'Buena adaptación. Ya puede subir cargas poco a poco.',
      medidas(69.4, 92.6, 25.6, 51.2, 9, 126),
    ),
  ],
  rutina: {
    id: '00000000-0000-4000-b300-000000000001',
    nombre: 'Iniciación – cuerpo completo',
    descripcion:
      '3 series de 12 repeticiones con cargas bajas para aprender la técnica.',
    ejercicios: ejerciciosDeDia(
      1,
      [
        'Sentadilla',
        'Hip thrust',
        'Abducción máquina',
        'Press banco plano',
        'Remo polea baja',
      ],
      {
        series: 3,
        repeticionesObjetivo: '12',
        metodo: 'TRADICIONAL',
        descansoSegundos: 90,
      },
    ),
  },
  sesiones: sesionesDeDia(
    '5500',
    ['2026-11-24', '2026-11-26', '2026-12-01', '2026-12-03'],
    '19:00',
    50,
    {
      Sentadilla: [10, 12.5, 12.5, 15],
      'Hip thrust': [20, 20, 25, 25],
      'Abducción máquina': [20, 22.5, 22.5, 25],
    },
    [12, 12, 10],
  ),
};

/** Historiales que carga el seed: Daniela (el de siempre) y los tres deportistas de Progreso. */
export const HISTORIALES: HistorialSeed[] = [
  {
    usuarioId: DEPORTISTA_ID,
    evaluaciones: [EVALUACION_DEMO, ...EVALUACIONES_HISTORIAL],
    rutina: RUTINA_DEMO,
    sesiones: SESIONES_DEMO,
  },
  VALENTINA,
  MATEO,
  LAURA,
];

/**
 * Socios de ejemplo (inactivos: no aparecen en las listas del personal ni pueden entrar) que
 * llenan las franjas del gimnasio de los próximos 7 días con reservas, para que la gráfica
 * «¿A qué hora ir?» de la pantalla de Reservas muestre las horas pico reales del gimnasio:
 * hacia las 10:30 y las 11 a. m. y a las 6 p. m.
 */
export const SOCIOS_EJEMPLO = Array.from({ length: 30 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0');
  return {
    id: `00000000-0000-4000-a100-0000000000${n}`,
    documento: `90000000${n}`,
    correo: `socio${n}@ejemplo.gymtrack.test`,
    nombres: `Socio ${n}`,
    apellidos: 'Ejemplo',
    activo: false,
  };
});

/** Fracción del cupo que suele estar reservada a cada hora (lunes a viernes y sábado). */
const AFLUENCIA_SEMANA: Record<number, number> = {
  6: 0.4, 7: 0.35, 8: 0.3, 9: 0.5, 10: 0.85, 11: 0.92, 12: 0.55, 13: 0.4,
  14: 0.25, 15: 0.2, 16: 0.3, 17: 0.6, 18: 0.95, 19: 0.6, 20: 0.3,
};
const AFLUENCIA_SABADO: Record<number, number> = { 8: 0.35, 9: 0.55, 10: 0.8, 11: 0.85, 12: 0.4 };
/** Los viernes van menos; el lunes y el miércoles, más. 1 = lunes … 7 = domingo. */
const FACTOR_DIA: Record<number, number> = { 1: 1, 2: 0.95, 3: 1, 4: 0.9, 5: 0.7, 6: 1, 7: 0 };

/** Cuántos socios de ejemplo reservan una franja; siempre deja al menos 2 cupos libres. */
export function reservasEjemplo(diaSemana: number, hora: number, cupo: number): number {
  const base = (diaSemana === 6 ? AFLUENCIA_SABADO : AFLUENCIA_SEMANA)[hora] ?? 0.2;
  const variacion = ((diaSemana * 7 + hora * 3) % 5) - 2;
  const n = Math.round(cupo * base * FACTOR_DIA[diaSemana]) + variacion;
  return Math.max(0, Math.min(cupo - 2, n, SOCIOS_EJEMPLO.length));
}
