import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { Cargando, Mensaje, fecha } from '../components/ui.jsx';

export default function PersonaForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(id ? null : {
    nombres: '', telefono: '', referencia: '', edad: '', necesidad: '', observaciones: '',
    interesEstudiosBiblicos: false, actividadId: params.get('actividad') || '', consentimiento: false,
  });
  const [actividades, setActividades] = useState([]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api('/actividades').then(setActividades).catch(() => {});
    if (id) {
      api(`/personas/${id}`).then((p) => setForm({
        nombres: p.nombres, telefono: p.telefono || '', referencia: p.referencia || '', edad: p.edad ?? '',
        necesidad: p.necesidad, observaciones: p.observaciones || '', interesEstudiosBiblicos: p.interesEstudiosBiblicos,
        actividadId: p.actividadId || '',
      })).catch((e) => setError(e.message));
    }
  }, [id]);

  if (!form) return error ? <Mensaje>{error}</Mensaje> : <Cargando />;

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  async function guardar(e) {
    e.preventDefault();
    setError('');
    if (!id && !form.consentimiento) {
      setError('Para registrar a la persona se necesita su consentimiento.');
      return;
    }
    setGuardando(true);
    try {
      const p = id
        ? await api(`/personas/${id}`, { method: 'PUT', body: form })
        : await api('/personas', { method: 'POST', body: form });
      navigate(`/personas/${p.id}`);
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  }

  return (
    <section className="angosto">
      <h1>{id ? 'Editar datos de la persona' : 'Registrar persona atendida'}</h1>
      <form className="tarjeta formulario" onSubmit={guardar}>
        <p className="nota">Registre solo los datos necesarios para el seguimiento. Los campos con * son obligatorios.</p>
        <Mensaje>{error}</Mensaje>
        <label>Nombres y apellidos *<input name="nombres" value={form.nombres} onChange={cambiar} required maxLength={120} /></label>
        <div className="fila">
          <label>Teléfono<input name="telefono" value={form.telefono} onChange={cambiar} maxLength={30} inputMode="tel" /></label>
          <label>Edad<input type="number" name="edad" value={form.edad} onChange={cambiar} min={0} max={120} /></label>
        </div>
        <label>Dirección o referencia<input name="referencia" value={form.referencia} onChange={cambiar} maxLength={200} /></label>
        <label>Necesidad identificada *<input name="necesidad" value={form.necesidad} onChange={cambiar} required maxLength={200} /></label>
        <label>Observaciones<textarea name="observaciones" value={form.observaciones} onChange={cambiar} rows={3} /></label>
        <label>Actividad donde se le contactó
          <select name="actividadId" value={form.actividadId} onChange={cambiar}>
            <option value="">Ninguna</option>
            {actividades.map((a) => <option key={a.id} value={a.id}>{fecha(a.fecha)} · {a.titulo}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" name="interesEstudiosBiblicos" checked={form.interesEstudiosBiblicos} onChange={cambiar} />
          Manifestó interés en estudios bíblicos
        </label>
        {!id && (
          <label className="check consentimiento">
            <input type="checkbox" name="consentimiento" checked={form.consentimiento} onChange={cambiar} />
            La persona aceptó que la iglesia registre estos datos (incluido su interés en estudios bíblicos)
            solo para darle seguimiento. Sus datos no se comparten y solo los ven usuarios autorizados.
          </label>
        )}
        <div className="acciones">
          <Link className="btn btn-sec" to={id ? `/personas/${id}` : '/personas'}>Cancelar</Link>
          <button className="btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </section>
  );
}
