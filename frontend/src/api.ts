// Cliente de la API. El front no tiene reglas: manda pedidos y muestra lo que responde el backend.
const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export class ErrorApi extends Error {
  constructor(public status: number, mensaje: string) {
    super(mensaje);
  }
}

let token: string | null = null;
let alVencer: () => void = () => {};

export function configurarSesion(nuevoToken: string | null, cuandoVence: () => void) {
  token = nuevoToken;
  alVencer = cuandoVence;
}

export async function api<T = any>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${ruta}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Si está recién despertando, esperá unos segundos y probá de nuevo.');
  }
  if (res.status === 204) return undefined as T;
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) alVencer(); // la sesión venció: volver a entrar
    throw new ErrorApi(res.status, datos.error ?? 'Algo salió mal');
  }
  return datos as T;
}
