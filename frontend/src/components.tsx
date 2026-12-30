import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useSesion } from './sesion';
import { NOMBRE_ESTADO } from './textos';

export function Marco({ children }: { children: ReactNode }) {
  const { usuario, salir } = useSesion();
  return (
    <main className="contenedor">
      <header className="barra">
        <Link to="/" className="logo">Kaptura</Link>
        <span>Hola, {usuario?.nombre} · <button className="link" onClick={salir}>Salir</button></span>
      </header>
      {children}
    </main>
  );
}

export function EtiquetaEstado({ estado }: { estado: string }) {
  return <span className={`etiqueta e-${estado}`}>{NOMBRE_ESTADO[estado] ?? estado}</span>;
}

export function EtiquetaPrioridad({ prioridad }: { prioridad: string }) {
  return <span className={`etiqueta p-${prioridad}`}>prioridad {prioridad}</span>;
}
