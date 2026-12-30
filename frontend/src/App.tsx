import { Navigate, Route, Routes } from 'react-router-dom';
import { useSesion } from './sesion';
import Ingresar from './pages/Ingresar';
import Registrarse from './pages/Registrarse';

function Inicio() {
  const { usuario, salir } = useSesion();
  return (
    <main className="contenedor">
      <header className="barra">
        <strong>Kaptura</strong>
        <span>Hola, {usuario?.nombre} · <button className="link" onClick={salir}>Salir</button></span>
      </header>
      <p>Próximamente: tus ideas.</p>
    </main>
  );
}

export default function App() {
  const { usuario } = useSesion();
  if (!usuario) {
    return (
      <Routes>
        <Route path="/registro" element={<Registrarse />} />
        <Route path="*" element={<Ingresar />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
