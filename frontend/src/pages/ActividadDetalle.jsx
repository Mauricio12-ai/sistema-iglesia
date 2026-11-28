import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Cargando, Estado, Mensaje, Vacio, fecha } from '../components/ui.jsx';

export default function ActividadDetalle() {
  const { id } = useParams();
  const { esGestor } = useAuth();
  const [act, setAct] = useState(null);
  const [donacion, setDonacion] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(() => api(`/actividades/${id}`).then(setAct).catch((e) => setError(e.message)), [id]);
  useEffect(() => { cargar(); }, [cargar]);

  async function accion(fn, textoOk) {
    setError(''); setAviso(''); setOcupado(true);
    try {
      await fn();
      setAviso(textoOk);
      await cargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  if (!act) return error ? <Mensaje>{error}</Mensaje> : <Cargando />;

  const inscribirse = () => accion(
    () => api(`/actividades/${id}/inscripcion`, { method: 'POST', body: { donacionMaterial: donacion } }),
    'Listo, quedó inscrito en la actividad.',
  );
  const cancelar = () => {
    if (!window.confirm('¿Seguro que desea cancelar su inscripción?')) return;
    accion(() => api(`/actividades/${id}/inscripcion`, { method: 'DELETE' }), 'Su inscripción fue cancelada.');
  };
  const cambiarEstado = () => {
    const nuevo = act.estado === 'abierta' ? 'cerrada' : 'abierta';
    accion(() => api(`/actividades/${id}/estado`, { method: 'PATCH', body: { estado: nuevo } }),
      nuevo === 'cerrada' ? 'La actividad fue cerrada.' : 'La actividad fue reabierta.');
  };

  return (
    <section>
      <Link to="/actividades" className="volver">← Actividades</Link>
      <div className="titulo-fila">
        <h1>{act.titulo}</h1>
        <Estado valor={act.estado} />
      </div>
      <Mensaje>{error}</Mensaje>
      <Mensaje tipo="ok">{aviso}</Mensaje>

      <div className="columnas">
        <div className="tarjeta">
          <dl className="ficha">
            <dt>Tipo</dt><dd>{act.tipo}</dd>
            <dt>Fecha</dt><dd>{fecha(act.fecha)}{act.hora ? ` · ${act.hora}` : ''}</dd>
            <dt>Lugar</dt><dd>{act.lugar}</dd>
            <dt>Responsable</dt><dd>{act.responsable?.nombre}</dd>
            <dt>Inscritos</dt><dd>{act.totalInscritos}</dd>
          </dl>
          {act.descripcion && <p className="descripcion">{act.descripcion}</p>}
          {act.puedeEditar && (
            <div className="acciones">
              <Link className="btn btn-sec" to={`/actividades/${id}/editar`}>Editar</Link>
              <button className="btn btn-sec" onClick={cambiarEstado} disabled={ocupado}>
                {act.estado === 'abierta' ? 'Cerrar inscripciones' : 'Reabrir inscripciones'}
              </button>
            </div>
          )}
        </div>

        <div className="tarjeta">
          <h2>Mi participación</h2>
          {act.miInscripcion ? (
            <>
              <p>✅ Está inscrito en esta actividad.</p>
              {act.miInscripcion.donacionMaterial && <p className="muted">Donación indicada: {act.miInscripcion.donacionMaterial}</p>}
              {act.estado === 'abierta' && <button className="btn btn-peligro" onClick={cancelar} disabled={ocupado}>Cancelar inscripción</button>}
            </>
          ) : act.estado === 'abierta' ? (
            <>
              {act.admiteDonaciones && (
                <label>¿Llevará alguna donación? (opcional, solo bienes o materiales)
                  <input value={donacion} onChange={(e) => setDonacion(e.target.value)} maxLength={200} placeholder="Ej.: 2 kg de arroz" />
                </label>
              )}
              <button className="btn" onClick={inscribirse} disabled={ocupado}>Inscribirme</button>
            </>
          ) : (
            <p className="muted">La actividad está cerrada y ya no recibe inscripciones.</p>
          )}
        </div>
      </div>

      {esGestor && (
        <div className="tarjeta">
          <div className="titulo-fila">
            <h2>Voluntarios inscritos ({act.participantes.length})</h2>
            <Link className="btn btn-sec btn-chico" to={`/personas/nueva?actividad=${act.id}`}>+ Registrar persona atendida</Link>
          </div>
          {act.participantes.length === 0 ? <Vacio>Todavía no hay voluntarios inscritos.</Vacio> : (
            <div className="tabla-scroll">
              <table>
                <thead><tr><th>Voluntario</th><th>Donación material</th><th>Fecha de inscripción</th></tr></thead>
                <tbody>
                  {act.participantes.map((p) => (
                    <tr key={p.id}><td>{p.voluntario?.nombre}</td><td>{p.donacionMaterial || '—'}</td><td>{fecha(p.fecha)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
