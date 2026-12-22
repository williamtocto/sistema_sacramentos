import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCertificadoSolteriaDto {
  @IsOptional()
  @IsString()
  @MaxLength(20)
  tratamientoSolicitante?: string;

  @IsString()
  @MinLength(2, { message: 'El nombre del solicitante es obligatorio.' })
  @MaxLength(150)
  solicitante: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tratamientoTestigo1?: string;

  @IsString()
  @MinLength(2, { message: 'El nombre del primer testigo es obligatorio.' })
  @MaxLength(150)
  testigo1: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tratamientoTestigo2?: string;

  @IsString()
  @MinLength(2, { message: 'El nombre del segundo testigo es obligatorio.' })
  @MaxLength(150)
  testigo2: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  parroquiaDomicilio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  aniosDomicilio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  estadoCivil?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tratamientoPareja?: string;

  @IsString()
  @MinLength(2, { message: 'El nombre de la futura pareja es obligatorio.' })
  @MaxLength(150)
  parejaNombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  parejaParroquia?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  impedimentoTexto?: string;

  @IsOptional()
  @IsDateString()
  fechaEmision?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parrocoId?: number | null;

  @IsOptional()
  @IsString()
  observaciones?: string | null;
}

export class UpdateCertificadoSolteriaDto extends CreateCertificadoSolteriaDto {}

export class CreateCertificadoMatrimonioDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  matrimonioId?: number | null;

  @IsString()
  @MinLength(1, { message: 'El tomo es obligatorio.' })
  @MaxLength(20)
  tomo: string;

  @IsString()
  @MinLength(1, { message: 'El folio es obligatorio.' })
  @MaxLength(20)
  folio: string;

  @IsString()
  @MinLength(1, { message: 'El número es obligatorio.' })
  @MaxLength(20)
  numero: string;

  @IsString()
  @MinLength(2, { message: 'El nombre del esposo es obligatorio.' })
  @MaxLength(150)
  esposoNombre: string;

  @IsString()
  @MinLength(2, { message: 'El nombre de la esposa es obligatorio.' })
  @MaxLength(150)
  esposaNombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  parroquiaCelebracion?: string;

  @IsDateString({}, { message: 'La fecha de matrimonio es obligatoria.' })
  fechaMatrimonio: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  ministroCelebrante?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  testigosTexto?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  padrinosTexto?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  rcLugar?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  rcAnio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  rcTomo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  rcFolio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  rcNumero?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  lugarEmision?: string | null;

  @IsOptional()
  @IsDateString()
  fechaEmision?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parrocoId?: number | null;

  @IsOptional()
  @IsString()
  observaciones?: string | null;
}

export class UpdateCertificadoMatrimonioDto extends CreateCertificadoMatrimonioDto {}
