import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  FamiliarRefDto,
  PagoInputDto,
  ParticipanteInputDto,
  PersonaDatosDto,
} from '../../common/dto/sacramento-shared.dto';

export class CreateBautizoDto {
  // Persona principal (reutilizar existente o crear nueva)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  personaId?: number | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => PersonaDatosDto)
  persona?: PersonaDatosDto;

  // Filiación (Padres)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  padreId?: number | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => FamiliarRefDto)
  padre?: FamiliarRefDto | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  madreId?: number | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => FamiliarRefDto)
  madre?: FamiliarRefDto | null;

  // Libro Parroquial
  @IsString()
  @MinLength(1, { message: 'El número de libro es obligatorio.' })
  @MaxLength(15)
  libro: string;

  @IsString()
  @MinLength(1, { message: 'El folio es obligatorio.' })
  @MaxLength(15)
  folio: string;

  @IsString()
  @MinLength(1, { message: 'El número de acta es obligatorio.' })
  @MaxLength(20)
  numeroActa: string;

  // Registro Civil (opcional)
  @IsOptional()
  @IsString()
  @MaxLength(10)
  rcAnio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  rcTomo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  rcFolio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  rcActa?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  rcParroquia?: string | null;

  // Celebración
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iglesia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lugarBautizo?: string;

  @IsDateString({}, { message: 'La fecha de bautizo es obligatoria y debe ser válida.' })
  fechaBautizo: string;

  // Ministros
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  ministroId?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  ministroExterno?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parrocoId?: number | null;

  // Padrinos (1 a 4)
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParticipanteInputDto)
  padrinos?: ParticipanteInputDto[];

  // Nota Marginal / Observaciones
  @IsOptional()
  @IsString()
  notaMarginal?: string | null;

  // Pago / Arancel
  @IsOptional()
  @ValidateNested()
  @Type(() => PagoInputDto)
  pago?: PagoInputDto | null;
}

export class UpdateBautizoDto extends CreateBautizoDto {}
