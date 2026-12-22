import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TipoTramite } from '@prisma/client';

export class UpdateConfiguracionParroquiaDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  nombreParroquia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  arquidiocesis?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  iglesiaPorDefecto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  parroquiaCivil?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ciudad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  pais?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  direccion?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  movil?: string | null;

  @IsOptional()
  @IsEmail({}, { message: 'Ingrese un correo electrónico válido.' })
  @MaxLength(120)
  correo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(13)
  ruc?: string | null;

  @IsOptional()
  @IsString()
  pieCertificado?: string | null;
}

export class CreateTipoArancelDto {
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  codigo: string;

  @IsString()
  @MinLength(3)
  @MaxLength(120)
  nombre: string;

  @IsEnum(TipoTramite)
  categoria: TipoTramite;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor: number;

  @IsOptional()
  @IsString()
  descripcion?: string | null;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateTipoArancelDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(30)
  codigo?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  nombre?: string;

  @IsOptional()
  @IsEnum(TipoTramite)
  categoria?: TipoTramite;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  valor?: number;

  @IsOptional()
  @IsString()
  descripcion?: string | null;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
