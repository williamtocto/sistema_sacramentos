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

export class CreateComunionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  personaId?: number | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => PersonaDatosDto)
  persona?: PersonaDatosDto;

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

  // Libro Parroquial (LIBRO, PAGINA, ACTA)
  @IsString()
  @MinLength(1, { message: 'El libro es obligatorio.' })
  @MaxLength(15)
  libro: string;

  @IsString()
  @MinLength(1, { message: 'La página es obligatoria.' })
  @MaxLength(15)
  pagina: string;

  @IsString()
  @MinLength(1, { message: 'El número de acta es obligatorio.' })
  @MaxLength(20)
  numeroActa: string;

  // Celebración (IGL_COM, LUG_COM, DIA/MES/AÑO_COM, CAT_COM)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iglesia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lugarComunion?: string;

  @IsDateString({}, { message: 'La fecha de Primera Comunión es obligatoria.' })
  fechaComunion: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  catequesis?: string | null;

  // Ministros (SAC_COM)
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

  // Padrino / Madrina
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParticipanteInputDto)
  padrinos?: ParticipanteInputDto[];

  // Observaciones / Referencia de Bautizo (OBS_BAU)
  @IsOptional()
  @IsString()
  notaMarginal?: string | null;

  // Pago / Arancel
  @IsOptional()
  @ValidateNested()
  @Type(() => PagoInputDto)
  pago?: PagoInputDto | null;
}

export class UpdateComunionDto extends CreateComunionDto {}
