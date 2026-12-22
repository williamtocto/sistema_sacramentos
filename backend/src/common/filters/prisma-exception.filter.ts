import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

/**
 * Traduce errores conocidos de Prisma (P2002 duplicados, P2025 no encontrado, P2003 FK)
 * a respuestas HTTP limpias con mensajes claros en español.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception.code === 'P2002') {
      const target = Array.isArray(exception.meta?.target)
        ? (exception.meta?.target as string[]).join(', ')
        : String(exception.meta?.target || '');

      let message = 'Ya existe un registro con el mismo valor único en la base de datos.';
      if (target.includes('cedula')) {
        message = 'La cédula ingresada ya se encuentra registrada en el sistema. No se permiten cédulas duplicadas.';
      } else if (target.includes('personaId')) {
        message = 'Esta persona ya tiene registrado este sacramento en el sistema.';
      } else if (target.includes('codigo')) {
        message = 'Ya existe un arancel con ese código.';
      }

      return response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        error: 'Conflict',
        message,
      });
    }

    if (exception.code === 'P2025') {
      return response.status(HttpStatus.NOT_FOUND).json({
        statusCode: HttpStatus.NOT_FOUND,
        error: 'Not Found',
        message: 'El registro solicitado no fue encontrado.',
      });
    }

    if (exception.code === 'P2003') {
      return response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message:
          'No se puede completar la operación porque existen registros relacionados que dependen de este elemento.',
      });
    }

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Error inesperado en la base de datos.',
    });
  }
}
