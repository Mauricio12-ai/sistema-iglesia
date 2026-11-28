import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api.js';
import { Cargando, Mensaje, Vacio, fecha, hoyISO } from '../components/ui.jsx';

export default function Seguimientos() {
  const [soloHastaHoy, setSoloHastaHoy] = useState(false);
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(
    () => api(`/seguimientos/pendientes${qs({ hasta: soloHastaHoy ? hoyISO() : '' })}`).then(setLista).catch((e) => setError(e.message)),
    [soloHastaHoy],
  );
  useEffect(() => { cargar(); }, [cargar]);

  async function completar(id) {
    try {
      await api(`/seguimientos/${id}`, { method: 'PATCH', body: { estado: 'completado' } });
      cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  const hoy = hoyISO();
  return (
    <section>
      <h1>Seguimientos pendientes</h1>
      <div className="filtros">
        <label className="check">
          <input type="checkbox" checked={soloHastaHoy} onChange={(e) => setSoloHastaHoy(e.target.checked)} />
          Solo los que vencen hoy o ya vencieron
        </label>
      </div>
      <Mensaje>{error}</Mensaje>
      {!lista ? <Cargando /> : lista.length === 0 ? <Vacio>No hay seguimientos pendientes. 🙌</Vacio> : (
        <div className="tabla-scroll">
          <table>
            <thead><tr><th>Fecha</th><th>Persona</th><th>Acción</th><th>Responsable</th><th></th></tr></thead>
            <tbody>
              {lista.map((s) => (
                <tr key={s.id} className={s.fecha < hoy ? 'vencido' : ''}>
                  <td>{fecha(s.fecha)}{s.fecha < hoy && <span className="badge badge-vencido">Vencido</span>}</td>
                  <td><Link to={`/personas/${s.persona.id}`}>{s.persona.nombres}</Link></td>
                  <td>{s.tipo}</td>
                  <td>{s.responsable?.nombre}</td>
                  <td><button className="btn btn-sec btn-chico" onClick={() => completar(s.id)}>Completado</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
