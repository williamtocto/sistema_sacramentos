import type { RuleObject } from 'antd/es/form';
import { personasApi } from '../api/client';

export function normalizarCedula(valor?: string | null): string | null {
  if (!valor) return null;
  const limpio = valor.replace(/[\s-]/g, '').trim();
  return limpio.length === 0 ? null : limpio;
}

/**
 * Valida la estructura y el dígito verificador (Módulo 10) de una cédula ecuatoriana.
 * Retorna un mensaje de error si es inválida, o null si es válida / vacía.
 */
export function validarCedulaEcuatoriana(valor?: string | null): string | null {
  const cedula = normalizarCedula(valor);
  if (!cedula) return null;

  if (!/^\d{10}$/.test(cedula)) {
    return 'La cédula ecuatoriana debe tener exactamente 10 dígitos numéricos.';
  }

  const provincia = parseInt(cedula.substring(0, 2), 10);
  if (!((provincia >= 1 && provincia <= 24) || provincia === 30)) {
    return 'Código de provincia inválido (debe ser 01–24 o 30).';
  }

  const tercerDigito = parseInt(cedula.charAt(2), 10);
  if (tercerDigito < 0 || tercerDigito > 5) {
    return 'El tercer dígito debe estar entre 0 y 5.';
  }

  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let digito = parseInt(cedula.charAt(i), 10);
    if (i % 2 === 0) {
      digito *= 2;
      if (digito >= 10) digito -= 9;
    }
    suma += digito;
  }

  const residuo = suma % 10;
  const verificadorEsperado = residuo === 0 ? 0 : 10 - residuo;
  const verificadorReal = parseInt(cedula.charAt(9), 10);

  if (verificadorReal !== verificadorEsperado) {
    return 'Cédula inválida (dígito verificador incorrecto).';
  }

  return null;
}

/**
 * Regla de validación de Ant Design que valida formato ecuatoriano + unicidad en el servidor.
 */
export function createCedulaFormRule(
  options: { checkBackend?: boolean; excludePersonaId?: number | null } = {},
): RuleObject {
  const { checkBackend = true, excludePersonaId } = options;

  return {
    validator: async (_rule, value: string | undefined) => {
      const cedula = normalizarCedula(value);
      if (!cedula) return;

      const errorFormato = validarCedulaEcuatoriana(cedula);
      if (errorFormato) {
        throw new Error(errorFormato);
      }

      if (checkBackend) {
        try {
          const res = await personasApi.verificarCedula(
            cedula,
            excludePersonaId ?? undefined,
          );
          if (!res.valida || !res.disponible) {
            throw new Error(
              res.mensaje || 'Esta cédula ya se encuentra registrada en el sistema.',
            );
          }
        } catch (err) {
          if (err instanceof Error && err.message.includes('cédula')) {
            throw err;
          }
          // Si hay un fallo de red temporal, la validación del backend lo interceptará al guardar
        }
      }
    },
  };
}
