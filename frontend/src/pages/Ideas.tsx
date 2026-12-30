import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { EtiquetaEstado, EtiquetaPrioridad, Marco } from '../components';
import { ESTADOS, NOMBRE_ESTADO, fechaCorta, type Idea, type Recordatorio } from '../textos';

interface Resumen {
  porEstado: Record<string, number>;
  proximosRecordatorios: Recordatorio[];
}

export default function Ideas() {
  const [params, setParams] = useSearchParams();
  const filtro = params.get('estado') ?? '';
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api<Idea[]>('GET', `/ideas${filtro ? `?estado=${filtro}` : ''}`).then(setIdeas).catch((e) => setError(e.message));
  }, [filtro]);

  useEffect(() => {
    api<Resumen>('GET', '/resumen').then(setResumen).catch(() => {});
  }, []);

  const total = resumen ? Object.values(resumen.porEstado).reduce((a, b) => a + b, 0) : 0;

  return (
    <Marco>
      <section className="resumen">
        <button className={`tarjeta ${filtro === '' ? 'activa' : ''}`} onClick={() => setParams({})}>
          <b>{total}</b><span>Todas</span>
        </button>
        {ESTADOS.map((e) => (
          <button key={e} className={`tarjeta ${filtro === e ? 'activa' : ''}`} onClick={() => setParams({ estado: e })}>
            <b>{resumen?.porEstado[e] ?? '·'}</b><span>{NOMBRE_ESTADO[e]}</span>
          </button>
        ))}
      </section>

      {resumen && resumen.proximosRecordatorios.length > 0 && (
        <section className="panel">
          <h3>Próximos recordatorios</h3>
          <ul className="simple">
            {resumen.proximosRecordatorios.map((r) => (
              <li key={r.id}>
                <span className="fecha">{fechaCorta(r.fechaHora)}</span> · <Link to={`/ideas/${r.ideaId}`}>{r.ideaTitulo}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="fila-titulo">
        <h2>{filtro ? NOMBRE_ESTADO[filtro] : 'Todas mis ideas'}</h2>
        <Link to="/ideas/nueva" className="boton">+ Nueva idea</Link>
      </div>

      {error && <p className="error">{error}</p>}
      {ideas === null && !error && <p className="sub">Cargando…</p>}
      {ideas?.length === 0 && <p className="sub">No hay ideas acá todavía.</p>}
      <ul className="lista">
        {ideas?.map((i) => (
          <li key={i.id}>
            <Link to={`/ideas/${i.id}`} className="item">
              <div>
                <strong>{i.titulo}</strong>
                <div className="sub">{i.categoria}{i.proximoPaso ? ` · próximo paso: ${i.proximoPaso}` : ''}</div>
              </div>
              <div className="etiquetas">
                <EtiquetaPrioridad prioridad={i.prioridad} />
                <EtiquetaEstado estado={i.estado} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Marco>
  );
}
