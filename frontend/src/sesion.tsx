import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, configurarSesion } from './api';

interface Usuario {
  id: number;
  nombre: string;
  email: string;
}
interface Sesion {
  usuario: Usuario | null;
  entrar: (email: string, password: string) => Promise<void>;
  salir: () => void;
}

const CLAVE = 'kaptura-sesion';
const Contexto = createContext<Sesion>(null as unknown as Sesion);

function leerGuardada(): { token: string; usuario: Usuario } | null {
  try {
    const texto = localStorage.getItem(CLAVE);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [guardada, setGuardada] = useState(leerGuardada);

  function salir() {
    try {
      localStorage.removeItem(CLAVE);
    } catch {}
    setGuardada(null);
  }

  // Se configura antes de pintar a los hijos, así sus pedidos ya salen con el token.
  configurarSesion(guardada?.token ?? null, salir);
  useEffect(() => configurarSesion(guardada?.token ?? null, salir), [guardada]);

  async function entrar(email: string, password: string) {
    const r = await api<{ token: string; usuario: Usuario }>('POST', '/sesion', { email, password });
    const nueva = { token: r.token, usuario: r.usuario };
    try {
      localStorage.setItem(CLAVE, JSON.stringify(nueva));
    } catch {}
    setGuardada(nueva);
  }

  return <Contexto.Provider value={{ usuario: guardada?.usuario ?? null, entrar, salir }}>{children}</Contexto.Provider>;
}

export const useSesion = () => useContext(Contexto);
