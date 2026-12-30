import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useSesion } from '../sesion';

export default function Registrarse() {
  const { entrar } = useSesion();
  const navegar = useNavigate();
  const [datos, setDatos] = useState({ nombre: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await api('POST', '/usuarios', datos);
      await entrar(datos.email, datos.password);
      navegar('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  const campo = (k: keyof typeof datos) => ({
    value: datos[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDatos({ ...datos, [k]: e.target.value }),
  });

  return (
    <main className="caja-chica">
      <h1>Crear cuenta</h1>
      <form onSubmit={enviar}>
        <label>Nombre<input {...campo('nombre')} required /></label>
        <label>Email<input type="email" {...campo('email')} required /></label>
        <label>Contraseña (mínimo 8)<input type="password" {...campo('password')} required /></label>
        {error && <p className="error">{error}</p>}
        <button disabled={enviando}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
      </form>
      <p>¿Ya tenés cuenta? <Link to="/ingresar">Entrá</Link></p>
    </main>
  );
}
