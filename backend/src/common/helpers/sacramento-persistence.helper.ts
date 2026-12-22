import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  EstadoPago,
  MetodoPago,
  Prisma,
  RolParticipante,
} from '@prisma/client';
import {
  FamiliarRefDto,
  PagoInputDto,
  ParticipanteInputDto,
  PersonaDatosDto,
} from '../dto/sacramento-shared.dto';
import {
  normalizarCedula,
  validarCedulaEcuatoriana,
} from '../validators/cedula-ecuador.validator';

export function parseOptionalDate(value?: string | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function cleanText(value?: string | null): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

/**
 * Verifica que una cédula no esté duplicada en la tabla `personas`.
 */
export async function verificarCedulaPersonaDisponible(
  tx: Prisma.TransactionClient,
  cedulaRaw?: string | null,
  excludePersonaId?: number,
): Promise<string | null> {
  const cedula = normalizarCedula(cedulaRaw);
  if (!cedula) return null;

  const errorFormato = validarCedulaEcuatoriana(cedula);
  if (errorFormato) {
    throw new BadRequestException(errorFormato);
  }

  const existente = await tx.persona.findUnique({
    where: { cedula },
    select: { id: true, apellidos: true, nombres: true },
  });

  if (existente && existente.id !== excludePersonaId) {
    throw new ConflictException(
      `La cédula ${cedula} ya pertenece a ${existente.apellidos} ${existente.nombres} (ID #${existente.id}). Seleccione la persona existente en lugar de duplicarla.`,
    );
  }

  return cedula;
}

/**
 * Resuelve un familiar (Padre o Madre): usa el ID existente o crea una Persona nueva.
 */
export async function resolverFamiliar(
  tx: Prisma.TransactionClient,
  familiar?: FamiliarRefDto | null,
): Promise<number | null | undefined> {
  if (familiar === undefined) return undefined;
  if (familiar === null) return null;

  if (familiar.id) {
    const existe = await tx.persona.findUnique({ where: { id: familiar.id } });
    if (!existe) {
      throw new BadRequestException(`No se encontró la persona referenciada (ID #${familiar.id}).`);
    }
    return existe.id;
  }

  const apellidos = cleanText(familiar.apellidos);
  const nombres = cleanText(familiar.nombres);
  if (!apellidos && !nombres) {
    return null;
  }
  if (!apellidos || !nombres) {
    throw new BadRequestException(
      'Para registrar un padre o madre nuevo debe ingresar tanto apellidos como nombres.',
    );
  }

  const cedula = await verificarCedulaPersonaDisponible(tx, familiar.cedula);
  const creado = await tx.persona.create({
    data: {
      cedula,
      apellidos: apellidos.toUpperCase(),
      nombres: nombres.toUpperCase(),
    },
  });
  return creado.id;
}

/**
 * Resuelve la Persona principal del sacramento (reutiliza si existe personaId o crea una nueva),
 * actualizando también sus datos complementarios y filiación (padre/madre) si se proporcionan.
 */
export async function resolverPersonaPrincipal(
  tx: Prisma.TransactionClient,
  params: {
    personaId?: number | null;
    persona?: PersonaDatosDto;
    padreId?: number | null;
    padre?: FamiliarRefDto | null;
    madreId?: number | null;
    madre?: FamiliarRefDto | null;
  },
): Promise<number> {
  const resolvedPadreId =
    params.padreId !== undefined
      ? params.padreId
      : await resolverFamiliar(tx, params.padre);

  const resolvedMadreId =
    params.madreId !== undefined
      ? params.madreId
      : await resolverFamiliar(tx, params.madre);

  if (params.personaId) {
    const existente = await tx.persona.findUnique({
      where: { id: params.personaId },
    });
    if (!existente) {
      throw new BadRequestException(
        `La persona seleccionada (ID #${params.personaId}) no existe.`,
      );
    }

    const updateData: Prisma.PersonaUpdateInput = {};

    if (params.persona) {
      if (params.persona.cedula !== undefined) {
        updateData.cedula = await verificarCedulaPersonaDisponible(
          tx,
          params.persona.cedula,
          existente.id,
        );
      }
      if (params.persona.apellidos) {
        updateData.apellidos = params.persona.apellidos.trim().toUpperCase();
      }
      if (params.persona.nombres) {
        updateData.nombres = params.persona.nombres.trim().toUpperCase();
      }
      if (params.persona.fechaNacimiento !== undefined) {
        updateData.fechaNacimiento = parseOptionalDate(params.persona.fechaNacimiento);
      }
      if (params.persona.lugarNacimiento !== undefined) {
        updateData.lugarNacimiento = cleanText(params.persona.lugarNacimiento)?.toUpperCase() ?? null;
      }
      if (params.persona.sexo !== undefined) {
        updateData.sexo = params.persona.sexo;
      }
      if (params.persona.telefono !== undefined) {
        updateData.telefono = cleanText(params.persona.telefono);
      }
      if (params.persona.direccion !== undefined) {
        updateData.direccion = cleanText(params.persona.direccion);
      }
    }

    if (resolvedPadreId !== undefined) {
      if (resolvedPadreId === existente.id) {
        throw new BadRequestException('Una persona no puede ser su propio padre.');
      }
      updateData.padre = resolvedPadreId
        ? { connect: { id: resolvedPadreId } }
        : { disconnect: true };
    }

    if (resolvedMadreId !== undefined) {
      if (resolvedMadreId === existente.id) {
        throw new BadRequestException('Una persona no puede ser su propia madre.');
      }
      updateData.madre = resolvedMadreId
        ? { connect: { id: resolvedMadreId } }
        : { disconnect: true };
    }

    if (Object.keys(updateData).length > 0) {
      await tx.persona.update({
        where: { id: existente.id },
        data: updateData,
      });
    }

    return existente.id;
  }

  if (!params.persona) {
    throw new BadRequestException(
      'Debe seleccionar una persona existente o ingresar los datos de la persona.',
    );
  }

  const cedula = await verificarCedulaPersonaDisponible(tx, params.persona.cedula);

  const nuevaPersona = await tx.persona.create({
    data: {
      cedula,
      apellidos: params.persona.apellidos.trim().toUpperCase(),
      nombres: params.persona.nombres.trim().toUpperCase(),
      fechaNacimiento: parseOptionalDate(params.persona.fechaNacimiento),
      lugarNacimiento: cleanText(params.persona.lugarNacimiento)?.toUpperCase() ?? null,
      sexo: params.persona.sexo ?? null,
      telefono: cleanText(params.persona.telefono),
      direccion: cleanText(params.persona.direccion),
      padreId: resolvedPadreId ?? null,
      madreId: resolvedMadreId ?? null,
    },
  });

  return nuevaPersona.id;
}

/**
 * Resuelve la lista de padrinos/madrinas (existentes por personaId o creados al vuelo).
 */
export async function resolverParticipantes(
  tx: Prisma.TransactionClient,
  participantes?: ParticipanteInputDto[],
): Promise<Array<{ personaId: number; rol: RolParticipante; orden: number }>> {
  if (!participantes || participantes.length === 0) {
    return [];
  }

  const resultado: Array<{ personaId: number; rol: RolParticipante; orden: number }> = [];

  for (let i = 0; i < participantes.length; i++) {
    const item = participantes[i];
    let personaId = item.personaId ?? null;

    if (!personaId) {
      const apellidos = cleanText(item.apellidos);
      const nombres = cleanText(item.nombres);
      if (!apellidos && !nombres) {
        continue;
      }
      if (!apellidos || !nombres) {
        throw new BadRequestException(
          `El padrino/madrina #${i + 1} requiere apellidos y nombres completos.`,
        );
      }
      const cedula = await verificarCedulaPersonaDisponible(tx, item.cedula);
      const creada = await tx.persona.create({
        data: {
          cedula,
          apellidos: apellidos.toUpperCase(),
          nombres: nombres.toUpperCase(),
        },
      });
      personaId = creada.id;
    } else {
      const existe = await tx.persona.findUnique({ where: { id: personaId } });
      if (!existe) {
        throw new BadRequestException(`No existe el padrino/madrina seleccionado (ID #${personaId}).`);
      }
    }

    resultado.push({
      personaId,
      rol: item.rol ?? RolParticipante.PADRINO,
      orden: item.orden ?? i + 1,
    });
  }

  return resultado;
}

/**
 * Crea o actualiza el RegistroPago de un sacramento.
 */
export async function upsertRegistroPago(
  tx: Prisma.TransactionClient,
  pagoInput?: PagoInputDto | null,
  existingPagoId?: number | null,
): Promise<number | null | undefined> {
  if (pagoInput === undefined) return undefined;

  if (pagoInput === null) {
    if (existingPagoId) {
      await tx.registroPago.delete({ where: { id: existingPagoId } }).catch(() => undefined);
    }
    return null;
  }

  const esExonerado = pagoInput.estado === EstadoPago.EXONERADO;
  const data: Prisma.RegistroPagoUncheckedCreateInput = {
    tipoArancelId: pagoInput.tipoArancelId ?? null,
    estado: pagoInput.estado,
    monto: esExonerado ? 0 : pagoInput.monto,
    metodoPago: esExonerado ? null : (pagoInput.metodoPago ?? MetodoPago.EFECTIVO),
    numeroRecibo: cleanText(pagoInput.numeroRecibo),
    fechaPago: parseOptionalDate(pagoInput.fechaPago) ?? (pagoInput.estado === EstadoPago.PAGADO ? new Date() : null),
    motivoExoneracion: esExonerado ? cleanText(pagoInput.motivoExoneracion) : null,
    observaciones: cleanText(pagoInput.observaciones),
  };

  if (existingPagoId) {
    const updated = await tx.registroPago.update({
      where: { id: existingPagoId },
      data,
    });
    return updated.id;
  }

  const created = await tx.registroPago.create({ data });
  return created.id;
}
