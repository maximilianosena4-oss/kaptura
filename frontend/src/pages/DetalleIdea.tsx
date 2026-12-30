import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { EtiquetaEstado, EtiquetaPrioridad, Marco } from '../components';
import { ACCION_ESTADO, CATEGORIAS, PRIORIDADES, fechaCorta, type Idea } from '../textos';

export default function DetalleIdea() {
  const { id } = useParams();
  const [idea, setIdea] = useState<Idea | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({ titulo: '', descripcion: '', categoria: '', prioridad: '' });
  const [pidiendoPaso, setPidiendoPaso] = useState(false);
  const [paso, setPaso] = useState('');
  const [fechaHora, setFechaHora] = useState('');

  async function cargar() {
    try {
      setIdea(await api<Idea>('GET', `/ideas/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => { cargar(); }, [id]);

  async function hacer(accion: () => Promise<unknown>, ok: string) {
    setError('');
    setAviso('');
    try {
      await accion();
      await cargar();
      setAviso(ok);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  function empezarEdicion() {
    if (!idea) return;
    setForm({ titulo: idea.titulo, descripcion: idea.descripcion, categoria: idea.categoria, prioridad: idea.prioridad });
    setEditando(true);
  }

  async function guardarEdicion(e: FormEvent) {
    e.preventDefault();
    if (await hacer(() => api('PATCH', `/ideas/${id}`, form), 'Cambios guardados.')) setEditando(false);
  }

  async function cambiar(estado: string) {
    if (estado === 'desarrollo' && !pidiendoPaso) {
      setPidiendoPaso(true);
      return;
    }
    const cuerpo = estado === 'desarrollo' ? { estado, proximoPaso: paso } : { estado };
    if (await hacer(() => api('POST', `/ideas/${id}/estado`, cuerpo), 'Estado actualizado.')) {
      setPidiendoPaso(false);
      setPaso('');
    }
  }

  async function agregarRecordatorio(e: FormEvent) {
    e.preventDefault();
    if (await hacer(() => api('POST', `/ideas/${id}/recordatorios`, { fechaHora }), 'Recordatorio agregado.')) setFechaHora('');
  }

  if (!idea) {
    return <Marco><p><Link to="/">← Volver</Link></p>{error ? <p className="error">{error}</p> : <p className="sub">Cargando…</p>}</Marco>;
  }

  const editable = ['nueva', 'analisis', 'desarrollo'].includes(idea.estado);
  const abierta = editable;

  return (
    <Marco>
      <p><Link to="/">← Volver</Link></p>
      {error && <p className="error caja-aviso">{error}</p>}
      {aviso && <p className="ok caja-aviso">{aviso}</p>}

      <section className="panel">
        {!editando ? (
          <>
            <div className="fila-titulo">
              <h2>{idea.titulo}</h2>
              <div className="etiquetas"><EtiquetaPrioridad prioridad={idea.prioridad} /><EtiquetaEstado estado={idea.estado} /></div>
            </div>
            <p>{idea.descripcion || <span className="sub">Sin descripción.</span>}</p>
            <p className="sub">Categoría: {idea.categoria} · Creada el {fechaCorta(idea.creadaEn)}</p>
            {idea.proximoPaso && <p><b>Próximo paso:</b> {idea.proximoPaso}</p>}
            {idea.terminadaEn && <p className="sub">Terminada el {fechaCorta(idea.terminadaEn)}.</p>}
            {idea.reactivableHasta && <p className="sub">Descartada. Se puede reactivar hasta el {fechaCorta(idea.reactivableHasta)}.</p>}
            {editable && <button className="secundario" onClick={empezarEdicion}>Editar</button>}
          </>
        ) : (
          <form onSubmit={guardarEdicion}>
            <label>Título<input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} maxLength={80} /></label>
            <label>Descripción<textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} maxLength={500} /></label>
            <div className="dos">
              <label>Categoría<select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>Prioridad<select value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value })}>{PRIORIDADES.map((p) => <option key={p}>{p}</option>)}</select></label>
            </div>
            <button>Guardar</button> <button type="button" className="secundario" onClick={() => setEditando(false)}>Cancelar</button>
          </form>
        )}
      </section>

      {idea.cambiosPermitidos.length > 0 && (
        <section className="panel">
          <h3>Mover de estado</h3>
          <div className="acciones">
            {idea.cambiosPermitidos.map((e) => (
              <button key={e} className={e === 'descartada' ? 'peligro' : 'secundario'} onClick={() => cambiar(e)}>{ACCION_ESTADO[e]}</button>
            ))}
          </div>
          {pidiendoPaso && (
            <div className="paso">
              <label>¿Cuál es el próximo paso concreto?<input value={paso} onChange={(e) => setPaso(e.target.value)} maxLength={140} placeholder="Ej.: armar la pantalla de login" /></label>
              <button onClick={() => cambiar('desarrollo')}>Confirmar</button> <button className="secundario" onClick={() => setPidiendoPaso(false)}>Cancelar</button>
            </div>
          )}
        </section>
      )}

      <section className="panel">
        <h3>Recordatorios</h3>
        {idea.recordatorios?.length ? (
          <ul className="simple">
            {idea.recordatorios.map((r) => (
              <li key={r.id} className={`rec rec-${r.estado}`}>
                <span className="fecha">{fechaCorta(r.fechaHora)}</span> <span className={`etiqueta r-${r.estado}`}>{r.estado}</span>
                {r.estado !== 'cancelado' && (
                  <button className="link" onClick={() => hacer(() => api('DELETE', `/recordatorios/${r.id}`), 'Recordatorio borrado.')}>borrar</button>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="sub">Sin recordatorios.</p>}
        {abierta && (
          <form onSubmit={agregarRecordatorio} className="en-linea">
            <label>Nuevo recordatorio (hora de Argentina, de 08:00 a 22:00)
              <input type="datetime-local" value={fechaHora} onChange={(e) => setFechaHora(e.target.value)} required />
            </label>
            <button>Agregar</button>
          </form>
        )}
      </section>
    </Marco>
  );
}
