import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Cargando, Mensaje } from '../components/ui.jsx';

const VACIA = { titulo: '', tipo: '', fecha: '', hora: '', lugar: '', descripcion: '', admiteDonaciones: false, responsableId: '' };

export default function ActividadForm() {
  const { id } = useParams();
  const { esAdmin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(id ? null : VACIA);
  const [tipos, setTipos] = useState([]);
  const [responsables, setResponsables] = useState([]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api('/actividades/tipos').then(setTipos);
    if (esAdmin) api('/usuarios/responsables').then(setResponsables);
    if (id) {
      api(`/actividades/${id}`)
        .then((a) => setForm({
          titulo: a.titulo, tipo: a.tipo, fecha: a.fecha, hora: a.hora || '', lugar: a.lugar,
          descripcion: a.descripcion || '', admiteDonaciones: a.admiteDonaciones, responsableId: a.responsableId,
        }))
        .catch((e) => setError(e.message));
    }
  }, [id, esAdmin]);

  if (!form) return error ? <Mensaje>{error}</Mensaje> : <Cargando />;

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  async function guardar(e) {
    e.preventDefault();
    setError('');
    setGuardando(true);
    try {
      const act = id
        ? await api(`/actividades/${id}`, { method: 'PUT', body: form })
        : await api('/actividades', { method: 'POST', body: form });
      navigate(`/actividades/${act.id}`);
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  }

  return (
    <section className="angosto">
      <h1>{id ? 'Editar actividad' : 'Nueva actividad'}</h1>
      <form className="tarjeta formulario" onSubmit={guardar}>
        <Mensaje>{error}</Mensaje>
        <label>Título *<input name="titulo" value={form.titulo} onChange={cambiar} required maxLength={150} /></label>
        <label>Tipo *
          <select name="tipo" value={form.tipo} onChange={cambiar} required>
            <option value="">Seleccione…</option>
            {tipos.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <div className="fila">
          <label>Fecha *<input type="date" name="fecha" value={form.fecha} onChange={cambiar} required /></label>
          <label>Hora<input type="time" name="hora" value={form.hora} onChange={cambiar} /></label>
        </div>
        <label>Lugar *<input name="lugar" value={form.lugar} onChange={cambiar} required maxLength={150} /></label>
        {esAdmin && (
          <label>Responsable
            <select name="responsableId" value={form.responsableId} onChange={cambiar}>
              <option value="">Yo mismo</option>
              {responsables.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
            </select>
          </label>
        )}
        <label>Descripción<textarea name="descripcion" value={form.descripcion} onChange={cambiar} rows={3} /></label>
        <label className="check">
          <input type="checkbox" name="admiteDonaciones" checked={form.admiteDonaciones} onChange={cambiar} />
          Los voluntarios pueden indicar una donación de bienes o materiales (no dinero)
        </label>
        <div className="acciones">
          <Link className="btn btn-sec" to={id ? `/actividades/${id}` : '/actividades'}>Cancelar</Link>
          <button className="btn" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </section>
  );
}
