import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Cargando, Estado, Mensaje, Vacio, fecha } from '../components/ui.jsx';

export default function Actividades() {
  const { esGestor } = useAuth();
  const [tipos, setTipos] = useState([]);
  // Los voluntarios ven primero las actividades abiertas, que son en las que pueden inscribirse.
  const [filtros, setFiltros] = useState({ estado: esGestor ? '' : 'abierta', tipo: '', desde: '', hasta: '', q: '' });
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api('/actividades/tipos').then(setTipos).catch(() => {}); }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/actividades${qs(filtros)}`).then(setLista).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [filtros]);

  const cambiar = (e) => setFiltros({ ...filtros, [e.target.name]: e.target.value });

  return (
    <section>
      <div className="titulo-fila">
        <h1>Actividades</h1>
        {esGestor && <Link className="btn" to="/actividades/nueva">+ Nueva actividad</Link>}
      </div>

      <div className="filtros">
        <label>Estado
          <select name="estado" value={filtros.estado} onChange={cambiar}>
            <option value="">Todas</option>
            <option value="abierta">Abiertas</option>
            <option value="cerrada">Cerradas</option>
          </select>
        </label>
        <label>Tipo
          <select name="tipo" value={filtros.tipo} onChange={cambiar}>
            <option value="">Todos</option>
            {tipos.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Desde<input type="date" name="desde" value={filtros.desde} onChange={cambiar} /></label>
        <label>Hasta<input type="date" name="hasta" value={filtros.hasta} onChange={cambiar} /></label>
        <label className="crece">Buscar<input name="q" placeholder="Título o lugar" value={filtros.q} onChange={cambiar} /></label>
      </div>

      <Mensaje>{error}</Mensaje>
      {!lista ? <Cargando /> : lista.length === 0 ? <Vacio>No hay actividades con esos filtros.</Vacio> : (
        <div className="lista-tarjetas">
          {lista.map((a) => (
            <Link key={a.id} to={`/actividades/${a.id}`} className="tarjeta tarjeta-link">
              <div className="tarjeta-cabecera">
                <strong>{a.titulo}</strong>
                <Estado valor={a.estado} />
              </div>
              <div className="muted">{a.tipo}</div>
              <div className="dato">📅 {fecha(a.fecha)}{a.hora ? ` · ${a.hora}` : ''}</div>
              <div className="dato">📍 {a.lugar}</div>
              <div className="dato">👤 {a.responsable?.nombre}</div>
              <div className="tarjeta-pie">
                <span>{a.totalInscritos} {a.totalInscritos === 1 ? 'inscrito' : 'inscritos'}</span>
                {a.inscrito && <span className="badge badge-ok">Estás inscrito</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
