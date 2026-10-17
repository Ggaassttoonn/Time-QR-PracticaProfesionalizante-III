import { TransformFnParams } from 'class-transformer';

/**
 * Recorta los espacios sobrantes de un valor string. Se usa con `@Transform`
 * para que la normalizacion corra *antes* de las validaciones del
 * `ValidationPipe` (p. ej. `@IsEmail`), que de lo contrario rechazarian un
 * email como `"  user@example.com  "`.
 */
export function trimValue({ value }: TransformFnParams): unknown {
  return typeof value === 'string' ? value.trim() : (value as unknown);
}
