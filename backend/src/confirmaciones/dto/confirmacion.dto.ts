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

export class CreateConfirmacionDto {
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

  // Celebración (IGL_CON, LUG_CON, DIA/MES/AÑO_CON)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iglesia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lugarConfirmacion?: string;

  @IsDateString({}, { message: 'La fecha de Confirmación es obligatoria.' })
  fechaConfirmacion: string;

  // Obispo / Ministro Delegado (OBISPO) y Párroco
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  ministroId?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  obispoMinistro?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parrocoId?: number | null;

  // Referencia de Bautizo (IGL_BAU, LUG_BAU, DIA/MES/AÑO_BAU)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iglesiaBautizo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lugarBautizo?: string | null;

  @IsOptional()
  @IsDateString()
  fechaBautizoRef?: string | null;

  // Padrinos
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParticipanteInputDto)
  padrinos?: ParticipanteInputDto[];

  // Observaciones / Nota Marginal (OBS_CON)
  @IsOptional()
  @IsString()
  notaMarginal?: string | null;

  // Pago / Arancel
  @IsOptional()
  @ValidateNested()
  @Type(() => PagoInputDto)
  pago?: PagoInputDto | null;
}

export class UpdateConfirmacionDto extends CreateConfirmacionDto {}
