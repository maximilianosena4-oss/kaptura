import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Marco } from '../components';
import { CATEGORIAS, PRIORIDADES, type Idea } from '../textos';

export default function NuevaIdea() {
  const navegar = useNavigate();
  const [datos, setDatos] = useState({ titulo: '', descripcion: '', categoria: 'otra', prioridad: 'media' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const idea = await api<Idea>('POST', '/ideas', datos);
      navegar(`/ideas/${idea.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Marco>
      <p><Link to="/">← Volver</Link></p>
      <section className="panel">
        <h2>Nueva idea</h2>
        <form onSubmit={guardar}>
          <label>Título<input value={datos.titulo} onChange={(e) => setDatos({ ...datos, titulo: e.target.value })} maxLength={80} required /></label>
          <label>Descripción (opcional)<textarea value={datos.descripcion} onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })} maxLength={500} /></label>
          <div className="dos">
            <label>Categoría
              <select value={datos.categoria} onChange={(e) => setDatos({ ...datos, categoria: e.target.value })}>
                {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Prioridad
              <select value={datos.prioridad} onChange={(e) => setDatos({ ...datos, prioridad: e.target.value })}>
                {PRIORIDADES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
          </div>
          {error && <p className="error">{error}</p>}
          <button disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar idea'}</button>
        </form>
      </section>
    </Marco>
  );
}
