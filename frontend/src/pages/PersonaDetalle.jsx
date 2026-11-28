import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Cargando, Estado, Mensaje, Vacio, fecha, hoyISO } from '../components/ui.jsx';

export default function PersonaDetalle() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [tipos, setTipos] = useState([]);
  const [nuevo, setNuevo] = useState({ tipo: '', fecha: hoyISO(), observaciones: '', estado: 'completado' });
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(() => api(`/personas/${id}`).then(setP).catch((e) => setError(e.message)), [id]);
  useEffect(() => {
    cargar();
    api('/personas/tipos-seguimiento').then(setTipos).catch(() => {});
  }, [cargar]);

  async function accion(fn, textoOk) {
    setError(''); setAviso(''); setOcupado(true);
    try {
      await fn();
      setAviso(textoOk);
      await cargar();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  if (!p) return error ? <Mensaje>{error}</Mensaje> : <Cargando />;

  const cambiarNuevo = (e) => {
    const { name, value } = e.target;
    const datos = { ...nuevo, [name]: value };
    // Una fecha futura normalmente es una acción programada.
    if (name === 'fecha') datos.estado = value > hoyISO() ? 'pendiente' : 'completado';
    setNuevo(datos);
  };

  async function registrar(e) {
    e.preventDefault();
    const ok = await accion(
      () => api(`/personas/${id}/seguimientos`, { method: 'POST', body: nuevo }),
      nuevo.estado === 'pendiente' ? 'Próxima acción programada.' : 'Acción registrada en el historial.',
    );
    if (ok) setNuevo({ tipo: '', fecha: hoyISO(), observaciones: '', estado: 'completado' });
  }

  const completar = (s) => accion(() => api(`/seguimientos/${s.id}`, { method: 'PATCH', body: { estado: 'completado' } }), 'Seguimiento marcado como completado.');
  const cambiarInteres = () => accion(
    () => api(`/personas/${id}`, { method: 'PUT', body: { interesEstudiosBiblicos: !p.interesEstudiosBiblicos } }),
    'Interés en estudios bíblicos actualizado.',
  );

  return (
    <section>
      <Link to="/personas" className="volver">← Personas</Link>
      <div className="titulo-fila">
        <h1>{p.nombres}</h1>
        <Link className="btn btn-sec btn-chico" to={`/personas/${id}/editar`}>Editar datos</Link>
      </div>
      <Mensaje>{error}</Mensaje>
      <Mensaje tipo="ok">{aviso}</Mensaje>

      <div className="columnas">
        <div className="tarjeta">
          <h2>Ficha</h2>
          <dl className="ficha">
            <dt>Necesidad</dt><dd>{p.necesidad}</dd>
            {p.telefono && <><dt>Teléfono</dt><dd>{p.telefono}</dd></>}
            {p.referencia && <><dt>Referencia</dt><dd>{p.referencia}</dd></>}
            {p.edad != null && <><dt>Edad</dt><dd>{p.edad}</dd></>}
            <dt>Contactado en</dt><dd>{p.actividad ? <Link to={`/actividades/${p.actividad.id}`}>{p.actividad.titulo}</Link> : '—'}</dd>
            <dt>Registrado por</dt><dd>{p.registradoPor?.nombre} · {fecha(p.createdAt)}</dd>
            <dt>Consentimiento</dt><dd>{p.fechaConsentimiento ? `Sí, ${fecha(p.fechaConsentimiento)}` : '—'}</dd>
            <dt>Estudios bíblicos</dt>
            <dd>
              {p.interesEstudiosBiblicos ? 'Interesado' : 'Sin interés registrado'}{' '}
              <button className="enlace" onClick={cambiarInteres} disabled={ocupado}>cambiar</button>
            </dd>
          </dl>
          {p.observaciones && <p className="descripcion">{p.observaciones}</p>}
        </div>

        <form className="tarjeta formulario" onSubmit={registrar}>
          <h2>Registrar seguimiento</h2>
          <div className="fila">
            <label>Tipo *
              <select name="tipo" value={nuevo.tipo} onChange={cambiarNuevo} required>
                <option value="">Seleccione…</option>
                {tipos.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Fecha *<input type="date" name="fecha" value={nuevo.fecha} onChange={cambiarNuevo} required /></label>
          </div>
          <label>Estado
            <select name="estado" value={nuevo.estado} onChange={cambiarNuevo}>
              <option value="completado">Ya se realizó</option>
              <option value="pendiente">Programar (pendiente)</option>
            </select>
          </label>
          <label>Observaciones<textarea name="observaciones" value={nuevo.observaciones} onChange={cambiarNuevo} rows={2} /></label>
          <button className="btn" disabled={ocupado}>Guardar</button>
        </form>
      </div>

      <div className="tarjeta">
        <h2>Historial de seguimiento</h2>
        {p.seguimientos.length === 0 ? <Vacio>Aún no hay acciones registradas.</Vacio> : (
          <ol className="historial">
            {p.seguimientos.map((s) => (
              <li key={s.id} className={s.estado === 'pendiente' && s.fecha < hoyISO() ? 'vencido' : ''}>
                <div className="historial-cabecera">
                  <strong>{fecha(s.fecha)} · {s.tipo}</strong>
                  <Estado valor={s.estado} />
                </div>
                {s.observaciones && <p>{s.observaciones}</p>}
                <div className="muted">Responsable: {s.responsable?.nombre}</div>
                {s.estado === 'pendiente' && (
                  <button className="btn btn-sec btn-chico" onClick={() => completar(s)} disabled={ocupado}>Marcar como completado</button>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
