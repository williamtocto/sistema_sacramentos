import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsEcuadorianCedula } from '../../common/validators/cedula-ecuador.validator';

export class CreateParrocoDto {
  @IsOptional()
  @IsString()
  @IsEcuadorianCedula()
  cedula?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  titulo?: string;

  @IsString()
  @MinLength(2, { message: 'Los apellidos del sacerdote son obligatorios.' })
  @MaxLength(100)
  apellidos: string;

  @IsString()
  @MinLength(2, { message: 'Los nombres del sacerdote son obligatorios.' })
  @MaxLength(100)
  nombres: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  comunidad?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  telefono?: string | null;

  @IsOptional()
  @IsString()
  observaciones?: string | null;

  @IsOptional()
  @IsBoolean()
  esParrocoActual?: boolean;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateParrocoDto {
  @IsOptional()
  @IsString()
  @IsEcuadorianCedula()
  cedula?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  titulo?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  apellidos?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nombres?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  comunidad?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(25)
  telefono?: string | null;

  @IsOptional()
  @IsString()
  observaciones?: string | null;

  @IsOptional()
  @IsBoolean()
  esParrocoActual?: boolean;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class ToggleEstadoParrocoDto {
  @IsBoolean()
  activo: boolean;
}
