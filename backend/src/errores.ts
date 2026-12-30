/** Error de una regla de negocio: lleva el código HTTP y un mensaje para mostrar al usuario. */
export class ErrorNegocio extends Error {
  constructor(
    public status: number,
    public codigo: string,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export const datosInvalidos = (mensaje: string) => new ErrorNegocio(400, 'DATOS_INVALIDOS', mensaje);
export const noAutorizado = (mensaje = 'Tenés que iniciar sesión') => new ErrorNegocio(401, 'NO_AUTORIZADO', mensaje);
export const noEncontrado = (mensaje = 'No encontrado') => new ErrorNegocio(404, 'NO_ENCONTRADO', mensaje);
export const conflicto = (codigo: string, mensaje: string) => new ErrorNegocio(409, codigo, mensaje);
export const noPermitido = (codigo: string, mensaje: string) => new ErrorNegocio(422, codigo, mensaje);
