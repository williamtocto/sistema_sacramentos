import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  FamiliarRefDto,
  PagoInputDto,
  PersonaDatosDto,
} from '../../common/dto/sacramento-shared.dto';

export class CreateDefuncionDto {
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

  // Libro Parroquial (LIBRO, FOLIO, NÚMERO)
  @IsString()
  @MinLength(1, { message: 'El libro es obligatorio.' })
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

  // Registro Civil (AÑO, TOMO, FOLIO_R, ACTA, PARROQUIA)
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

  // Celebración / Exequias (IGLESIA, LUG_CEL, DIA/MES/AÑO_CEL)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  iglesia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lugarCelebracion?: string;

  @IsDateString({}, { message: 'La fecha de celebración / exequias es obligatoria.' })
  fechaCelebracion: string;

  // Fallecimiento (LUG_FAL, DIA/MES/AÑO_FAL)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lugarFallecimiento?: string | null;

  @IsOptional()
  @IsDateString()
  fechaFallecimiento?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(130)
  edad?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  causaMuerte?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  cementerio?: string | null;

  // Ministros (SAC_CEL)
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

  // Nota Marginal / Observaciones (OBS_FAL)
  @IsOptional()
  @IsString()
  notaMarginal?: string | null;

  // Pago / Arancel
  @IsOptional()
  @ValidateNested()
  @Type(() => PagoInputDto)
  pago?: PagoInputDto | null;
}

export class UpdateDefuncionDto extends CreateDefuncionDto {}
