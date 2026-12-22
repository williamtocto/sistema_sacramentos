import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

/**
 * Normaliza una cédula eliminando espacios y guiones.
 * Retorna null si viene vacía o solo espacios (permitido para registros históricos antiguos).
 */
export function normalizarCedula(valor?: string | null): string | null {
  if (valor === undefined || valor === null) {
    return null;
  }
  const limpio = String(valor).replace(/[\s-]/g, '').trim();
  return limpio.length === 0 ? null : limpio;
}

/**
 * Valida una cédula de ciudadanía ecuatoriana (10 dígitos, provincia 01-24 o 30,
 * tercer dígito 0-5 y dígito verificador Módulo 10).
 * Retorna un mensaje de error si es inválida, o null si es válida (o vacía).
 */
export function validarCedulaEcuatoriana(valor?: string | null): string | null {
  const cedula = normalizarCedula(valor);
  if (!cedula) {
    return null; // Opcional para registros históricos antiguos
  }

  if (!/^\d{10}$/.test(cedula)) {
    return 'La cédula ecuatoriana debe tener exactamente 10 dígitos numéricos.';
  }

  const provincia = parseInt(cedula.substring(0, 2), 10);
  if (!((provincia >= 1 && provincia <= 24) || provincia === 30)) {
    return 'Los dos primeros dígitos de la cédula no corresponden a una provincia válida de Ecuador (01-24 o 30).';
  }

  const tercerDigito = parseInt(cedula.charAt(2), 10);
  if (tercerDigito < 0 || tercerDigito > 5) {
    return 'El tercer dígito de la cédula de persona natural debe estar entre 0 y 5.';
  }

  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let digito = parseInt(cedula.charAt(i), 10);
    if (i % 2 === 0) {
      digito *= 2;
      if (digito >= 10) {
        digito -= 9;
      }
    }
    suma += digito;
  }

  const residuo = suma % 10;
  const digitoVerificadorEsperado = residuo === 0 ? 0 : 10 - residuo;
  const digitoVerificadorReal = parseInt(cedula.charAt(9), 10);

  if (digitoVerificadorReal !== digitoVerificadorEsperado) {
    return 'La cédula ingresada no es válida (dígito verificador incorrecto).';
  }

  return null;
}

/**
 * Decorador class-validator para validar cédulas ecuatorianas opcionales.
 */
export function IsEcuadorianCedula(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isEcuadorianCedula',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: any) {
          if (value === undefined || value === null || String(value).trim() === '') {
            return true;
          }
          return validarCedulaEcuatoriana(String(value)) === null;
        },
        defaultMessage(args: ValidationArguments) {
          const error = validarCedulaEcuatoriana(args.value ? String(args.value) : null);
          return error || 'La cédula ecuatoriana no tiene un formato válido.';
        },
      },
    });
  };
}
