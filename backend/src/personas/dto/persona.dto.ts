import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Sexo } from '@prisma/client';
import { IsEcuadorianCedula } from '../../common/validators/cedula-ecuador.validator';

export class CreatePersonaDto {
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
  @IsDateString()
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

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  padreId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  madreId?: number | null;
}

export class UpdatePersonaDto {
  @IsOptional()
  @IsString()
  @IsEcuadorianCedula()
  cedula?: string | null;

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
  @IsDateString()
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

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  padreId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  madreId?: number | null;
}
