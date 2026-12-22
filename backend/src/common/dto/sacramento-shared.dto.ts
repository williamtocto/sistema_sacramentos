import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { EstadoPago, MetodoPago, RolParticipante, Sexo } from '@prisma/client';
import { IsEcuadorianCedula } from '../validators/cedula-ecuador.validator';

/**
 * Datos de una Persona cuando se crea o actualiza inline desde un formulario de sacramento.
 */
export class PersonaDatosDto {
  @IsOptional()
  @IsString()
  @IsEcuadorianCedula()
  cedula?: string | null;

  @IsString()
  @MinLength(2, { message: 'Los apellidos son obligatorios.' })
  @MaxLength(100)
  apellidos: string;

  @IsString()
  @MinLength(2, { message: 'Los nombres son obligatorios.' })
  @MaxLength(100)
  nombres: string;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha de nacimiento debe tener formato válido (YYYY-MM-DD).' })
  fechaNacimiento?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  lugarNacimiento?: string | null;

  @IsOptional()
  @IsEnum(Sexo)
  sexo?: Sexo | null;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  telefono?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  direccion?: string | null;
}

/**
 * Permite vincular un Padre/Madre existente (id) o crearlo al vuelo si aún no existe.
 */
export class FamiliarRefDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number | null;

  @IsOptional()
  @IsString()
  @IsEcuadorianCedula()
  cedula?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  apellidos?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombres?: string;
}

/**
 * Padrino, Madrina o Testigo vinculado a una Persona existente o creada al vuelo.
 */
export class ParticipanteInputDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  personaId?: number | null;

  @IsOptional()
  @IsString()
  @IsEcuadorianCedula()
  cedula?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  apellidos?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombres?: string;

  @IsOptional()
  @IsEnum(RolParticipante)
  rol?: RolParticipante;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orden?: number;
}

/**
 * Registro de Pago / Arancel / Exoneración asociado a un sacramento.
 */
export class PagoInputDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  tipoArancelId?: number | null;

  @IsEnum(EstadoPago)
  estado: EstadoPago;

  @Type(() => Number)
  @IsNumber({}, { message: 'El monto debe ser un número válido.' })
  @Min(0, { message: 'El monto no puede ser negativo.' })
  monto: number;

  @IsOptional()
  @IsEnum(MetodoPago)
  metodoPago?: MetodoPago | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  numeroRecibo?: string | null;

  @IsOptional()
  @IsDateString()
  fechaPago?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  motivoExoneracion?: string | null;

  @IsOptional()
  @IsString()
  observaciones?: string | null;
}
