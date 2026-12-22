import { PrismaClient, TipoTramite } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Configuración institucional por defecto
  await prisma.configuracionParroquia.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      nombreParroquia: 'Parroquia Eclesiástica San Pedro de Sayausí',
      arquidiocesis: 'Arquidiócesis de Cuenca',
      iglesiaPorDefecto: 'San Pedro de Sayausí',
      parroquiaCivil: 'Sayausí',
      ciudad: 'Cuenca',
      pais: 'Ecuador',
      direccion: 'Centro Parroquial de Sayausí, Cuenca - Ecuador',
      telefono: '4020064',
      movil: '0991283853',
      correo: 'sanpedrosayausi@gmail.com',
      pieCertificado:
        'Lo certifico según consta en los libros parroquiales del archivo de esta Parroquia.',
    },
  });

  // 2. Párroco inicial (tomado de PARROCO.DBF)
  const parrocoExistente = await prisma.parroco.findFirst({
    where: { apellidos: 'IÑAGUAZO MACAS', nombres: 'WILLIAM' },
  });

  if (!parrocoExistente) {
    await prisma.parroco.create({
      data: {
        cedula: null,
        titulo: 'Pbro.',
        apellidos: 'IÑAGUAZO MACAS',
        nombres: 'WILLIAM',
        comunidad: 'DIOCESANO',
        telefono: '2950744',
        observaciones: 'Registro migrado desde PARROCO.DBF (código histórico: 070658954-1).',
        esParrocoActual: true,
        activo: true,
      },
    });
  }

  // 3. Catálogo inicial de aranceles parroquiales
  const arancelesIniciales: Array<{
    codigo: string;
    nombre: string;
    categoria: TipoTramite;
    valor: number;
    descripcion: string;
  }> = [
    {
      codigo: 'ARA-BAU',
      nombre: 'Inscripción y Celebración de Bautizo',
      categoria: TipoTramite.BAUTIZO,
      valor: 15.0,
      descripcion: 'Arancel parroquial por inscripción y registro de bautismo',
    },
    {
      codigo: 'ARA-COM',
      nombre: 'Inscripción de Primera Comunión',
      categoria: TipoTramite.COMUNION,
      valor: 10.0,
      descripcion: 'Arancel parroquial por registro en libro de Primera Comunión',
    },
    {
      codigo: 'ARA-CON',
      nombre: 'Inscripción de Confirmación',
      categoria: TipoTramite.CONFIRMACION,
      valor: 15.0,
      descripcion: 'Arancel parroquial por registro en libro de Confirmaciones',
    },
    {
      codigo: 'ARA-CERT',
      nombre: 'Certificado / Partida Sacramental',
      categoria: TipoTramite.CERTIFICADO,
      valor: 3.0,
      descripcion: 'Emisión de partida o fe sacramental firmada por el párroco',
    },
    {
      codigo: 'ARA-MAT',
      nombre: 'Inscripción de Matrimonio',
      categoria: TipoTramite.MATRIMONIO,
      valor: 50.0,
      descripcion: 'Arancel parroquial por expediente y celebración de matrimonio',
    },
    {
      codigo: 'ARA-DEF',
      nombre: 'Registro de Defunción / Exequias',
      categoria: TipoTramite.DEFUNCION,
      valor: 10.0,
      descripcion: 'Arancel parroquial por registro de acta de defunción',
    },
  ];

  for (const item of arancelesIniciales) {
    await prisma.tipoArancel.upsert({
      where: { codigo: item.codigo },
      update: {},
      create: item,
    });
  }

  console.log('Seed completado: configuración parroquial, párroco inicial y aranceles creados.');
}

main()
  .catch((e) => {
    console.error('Error ejecutando seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
