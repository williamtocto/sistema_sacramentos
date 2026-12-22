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
  PagoInputDto,
  ParticipanteInputDto,
  PersonaDatosDto,
} from '../../common/dto/sacramento-shared.dto';

export class CreateMatrimonioDto {
  // Esposo (existente por ID o creado inline)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  esposoId?: number | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => PersonaDatosDto)
  esposo?: PersonaDatosDto;

  // Esposa (existente por ID o creada inline)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  esposaId?: number | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => PersonaDatosDto)
  esposa?: PersonaDatosDto;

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

  // Celebración
  @IsDateString({}, { message: 'La fecha de matrimonio es obligatoria.' })
  fechaMatrimonio: string;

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

  // Testigos y Padrinos
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ParticipanteInputDto)
  participantes?: ParticipanteInputDto[];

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

export class UpdateMatrimonioDto extends CreateMatrimonioDto {}

export class CreateNotificacionMatrimonioDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  matrimonioId?: number | null;

  @IsString()
  @MinLength(2, { message: 'El nombre del contrayente es obligatorio.' })
  @MaxLength(120)
  contrayente: string;

  @IsString()
  @MinLength(2, { message: 'El nombre del cónyuge es obligatorio.' })
  @MaxLength(120)
  conyuge: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  padresTexto?: string | null;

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
  fechaBautizo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  tomo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  pagina?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  acta?: string | null;

  @IsOptional()
  @IsDateString()
  fechaMatrimonio?: string | null;

  @IsOptional()
  @IsString()
  observaciones?: string | null;
}

export class UpdateNotificacionMatrimonioDto extends CreateNotificacionMatrimonioDto {}

export class CreateAvisoMatrimonioDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  matrimonioId?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  parroquiaDestino?: string | null;

  @IsOptional()
  @IsDateString()
  fechaEmision?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parrocoId?: number | null;

  @IsString()
  @MinLength(2, { message: 'El nombre del contrayente es obligatorio.' })
  @MaxLength(120)
  contrayente: string;

  @IsString()
  @MinLength(2, { message: 'El nombre del cónyuge es obligatorio.' })
  @MaxLength(120)
  conyuge: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  padresTexto?: string | null;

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
  fechaBautizo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  tomo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  folio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  numero?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lugarMatrimonio?: string | null;

  @IsOptional()
  @IsDateString()
  fechaMatrimonio?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  talonParrocoDestino?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  talonParroquia?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  talonPagina?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  talonNumero?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  talonTomo?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  talonNombre?: string | null;

  @IsOptional()
  @IsString()
  observaciones?: string | null;
}

export class UpdateAvisoMatrimonioDto extends CreateAvisoMatrimonioDto {}
