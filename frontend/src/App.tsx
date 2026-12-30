import { Navigate, Route, Routes } from 'react-router-dom';
import { useSesion } from './sesion';
import Ingresar from './pages/Ingresar';
import Registrarse from './pages/Registrarse';
import Ideas from './pages/Ideas';
import NuevaIdea from './pages/NuevaIdea';
import DetalleIdea from './pages/DetalleIdea';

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
      <Route path="/" element={<Ideas />} />
      <Route path="/ideas/nueva" element={<NuevaIdea />} />
      <Route path="/ideas/:id" element={<DetalleIdea />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
