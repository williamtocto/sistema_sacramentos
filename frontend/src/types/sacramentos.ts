export type Sexo = 'MASCULINO' | 'FEMENINO';
export type RolParticipante = 'PADRINO' | 'MADRINA' | 'TESTIGO';
export type TipoTramite =
  | 'BAUTIZO'
  | 'COMUNION'
  | 'CONFIRMACION'
  | 'MATRIMONIO'
  | 'DEFUNCION'
  | 'CERTIFICADO'
  | 'OTRO';
export type EstadoPago = 'PAGADO' | 'EXONERADO' | 'PENDIENTE';
export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA' | 'OTRO';

export interface PersonaResumen {
  id: number;
  cedula: string | null;
  apellidos: string;
  nombres: string;
}

export interface Persona extends PersonaResumen {
  fechaNacimiento: string | null;
  lugarNacimiento: string | null;
  sexo: Sexo | null;
  telefono: string | null;
  direccion: string | null;
  padreId: number | null;
  madreId: number | null;
  padre?: PersonaResumen | null;
  madre?: PersonaResumen | null;
  bautizo?: {
    id: number;
    libro: string;
    folio: string;
    numeroActa: string;
    iglesia: string;
    lugarBautizo: string;
    fechaBautizo: string;
  } | null;
  comunion?: {
    id: number;
    libro: string;
    pagina: string;
    numeroActa: string;
    fechaComunion: string;
  } | null;
  confirmacion?: {
    id: number;
    libro: string;
    pagina: string;
    numeroActa: string;
    fechaConfirmacion: string;
  } | null;
  defuncion?: {
    id: number;
    libro: string;
    folio: string;
    numeroActa: string;
    fechaCelebracion: string;
    fechaFallecimiento: string | null;
  } | null;
  matrimoniosComoEsposo?: Array<{
    id: number;
    libro: string;
    folio: string;
    numeroActa: string;
    fechaMatrimonio: string;
  }>;
  matrimoniosComoEsposa?: Array<{
    id: number;
    libro: string;
    folio: string;
    numeroActa: string;
    fechaMatrimonio: string;
  }>;
  createdAt?: string;
}

export interface Parroco {
  id: number;
  cedula: string | null;
  titulo: string;
  apellidos: string;
  nombres: string;
  comunidad: string | null;
  telefono: string | null;
  observaciones: string | null;
  esParrocoActual: boolean;
  activo: boolean;
}

export interface ConfiguracionParroquia {
  id: number;
  nombreParroquia: string;
  arquidiocesis: string;
  iglesiaPorDefecto: string;
  parroquiaCivil: string;
  ciudad: string;
  pais: string;
  direccion: string | null;
  telefono: string | null;
  movil: string | null;
  correo: string | null;
  ruc: string | null;
  pieCertificado: string | null;
}

export interface TipoArancel {
  id: number;
  codigo: string;
  nombre: string;
  categoria: TipoTramite;
  valor: string | number;
  descripcion: string | null;
  activo: boolean;
}

export interface RegistroPago {
  id: number;
  tipoArancelId: number | null;
  tipoArancel?: TipoArancel | null;
  estado: EstadoPago;
  monto: string | number;
  metodoPago: MetodoPago | null;
  numeroRecibo: string | null;
  fechaPago: string | null;
  motivoExoneracion: string | null;
  observaciones: string | null;
}

export interface ParticipanteSacramento {
  id: number;
  personaId: number;
  persona: PersonaResumen;
  rol: RolParticipante;
  orden: number;
}

export interface Bautizo {
  id: number;
  personaId: number;
  persona: Persona;
  libro: string;
  folio: string;
  numeroActa: string;
  rcAnio: string | null;
  rcTomo: string | null;
  rcFolio: string | null;
  rcActa: string | null;
  rcParroquia: string | null;
  iglesia: string;
  lugarBautizo: string;
  fechaBautizo: string;
  ministroId: number | null;
  ministro: Parroco | null;
  ministroExterno: string | null;
  parrocoId: number | null;
  parroco: Parroco | null;
  padrinos: ParticipanteSacramento[];
  notaMarginal: string | null;
  pagoId: number | null;
  pago: RegistroPago | null;
  createdAt: string;
}

export interface Comunion {
  id: number;
  personaId: number;
  persona: Persona;
  libro: string;
  pagina: string;
  numeroActa: string;
  iglesia: string;
  lugarComunion: string;
  fechaComunion: string;
  catequesis: string | null;
  ministroId: number | null;
  ministro: Parroco | null;
  ministroExterno: string | null;
  parrocoId: number | null;
  parroco: Parroco | null;
  padrinos: ParticipanteSacramento[];
  notaMarginal: string | null;
  pagoId: number | null;
  pago: RegistroPago | null;
  createdAt: string;
}

export interface Confirmacion {
  id: number;
  personaId: number;
  persona: Persona;
  libro: string;
  pagina: string;
  numeroActa: string;
  iglesia: string;
  lugarConfirmacion: string;
  fechaConfirmacion: string;
  ministroId: number | null;
  ministro: Parroco | null;
  obispoMinistro: string | null;
  parrocoId: number | null;
  parroco: Parroco | null;
  iglesiaBautizo: string | null;
  lugarBautizo: string | null;
  fechaBautizoRef: string | null;
  padrinos: ParticipanteSacramento[];
  notaMarginal: string | null;
  pagoId: number | null;
  pago: RegistroPago | null;
  createdAt: string;
}

export interface Matrimonio {
  id: number;
  esposoId: number;
  esposo: Persona;
  esposaId: number;
  esposa: Persona;
  libro: string;
  folio: string;
  numeroActa: string;
  rcAnio: string | null;
  rcTomo: string | null;
  rcFolio: string | null;
  rcActa: string | null;
  rcParroquia: string | null;
  fechaMatrimonio: string;
  ministroId: number | null;
  ministro: Parroco | null;
  ministroExterno: string | null;
  parrocoId: number | null;
  parroco: Parroco | null;
  participantes: ParticipanteSacramento[];
  notaMarginal: string | null;
  pagoId: number | null;
  pago: RegistroPago | null;
  createdAt: string;
}

export interface NotificacionMatrimonio {
  id: number;
  matrimonioId: number | null;
  contrayente: string;
  conyuge: string;
  padresTexto: string | null;
  iglesiaBautizo: string | null;
  lugarBautizo: string | null;
  fechaBautizo: string | null;
  tomo: string | null;
  pagina: string | null;
  acta: string | null;
  fechaMatrimonio: string | null;
  observaciones: string | null;
  createdAt: string;
}

export interface AvisoMatrimonio {
  id: number;
  matrimonioId: number | null;
  parroquiaDestino: string | null;
  fechaEmision: string | null;
  parrocoId: number | null;
  parroco?: Parroco | null;
  contrayente: string;
  conyuge: string;
  padresTexto: string | null;
  iglesiaBautizo: string | null;
  lugarBautizo: string | null;
  fechaBautizo: string | null;
  tomo: string | null;
  folio: string | null;
  numero: string | null;
  lugarMatrimonio: string | null;
  fechaMatrimonio: string | null;
  talonParrocoDestino: string | null;
  talonParroquia: string | null;
  talonPagina: string | null;
  talonNumero: string | null;
  talonTomo: string | null;
  talonNombre: string | null;
  observaciones: string | null;
  createdAt: string;
}

export interface CertificadoSolteria {
  id: number;
  tratamientoSolicitante: string;
  solicitante: string;
  tratamientoTestigo1: string;
  testigo1: string;
  tratamientoTestigo2: string;
  testigo2: string;
  parroquiaDomicilio: string;
  aniosDomicilio: string | null;
  estadoCivil: string;
  tratamientoPareja: string;
  parejaNombre: string;
  parejaParroquia: string | null;
  impedimentoTexto: string;
  fechaEmision: string;
  parrocoId: number | null;
  parroco?: Parroco | null;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CertificadoMatrimonioEmitido {
  id: number;
  matrimonioId: number | null;
  tomo: string;
  folio: string;
  numero: string;
  esposoNombre: string;
  esposaNombre: string;
  parroquiaCelebracion: string;
  fechaMatrimonio: string;
  ministroCelebrante: string | null;
  testigosTexto: string | null;
  padrinosTexto: string | null;
  rcLugar: string | null;
  rcAnio: string | null;
  rcTomo: string | null;
  rcFolio: string | null;
  rcNumero: string | null;
  lugarEmision: string | null;
  fechaEmision: string;
  parrocoId: number | null;
  parroco?: Parroco | null;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Defuncion {
  id: number;
  personaId: number;
  persona: Persona;
  libro: string;
  folio: string;
  numeroActa: string;
  rcAnio: string | null;
  rcTomo: string | null;
  rcFolio: string | null;
  rcActa: string | null;
  rcParroquia: string | null;
  iglesia: string;
  lugarCelebracion: string;
  fechaCelebracion: string;
  lugarFallecimiento: string | null;
  fechaFallecimiento: string | null;
  edad: number | null;
  causaMuerte: string | null;
  cementerio: string | null;
  ministroId: number | null;
  ministro: Parroco | null;
  ministroExterno: string | null;
  parrocoId: number | null;
  parroco: Parroco | null;
  notaMarginal: string | null;
  pagoId: number | null;
  pago: RegistroPago | null;
  createdAt: string;
}

export interface DashboardResumen {
  totalPersonas: number;
  totalBautizos: number;
  totalComuniones: number;
  totalConfirmaciones: number;
  totalMatrimonios: number;
  totalDefunciones: number;
  parrocosActivos: number;
  totalRecaudado: number;
  tramitesPagados: number;
  tramitesExonerados: number;
  configuracion: ConfiguracionParroquia;
}
