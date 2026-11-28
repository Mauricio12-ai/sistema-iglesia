import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, qs } from '../api.js';
import { Cargando, Mensaje, Vacio, fecha } from '../components/ui.jsx';

export default function Personas() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [soloInteres, setSoloInteres] = useState(false);
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/personas${qs({ q, interes: soloInteres ? 'true' : '' })}`).then(setLista).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q, soloInteres]);

  return (
    <section>
      <div className="titulo-fila">
        <h1>Personas atendidas</h1>
        <Link className="btn" to="/personas/nueva">+ Registrar persona</Link>
      </div>
      <div className="filtros">
        <label className="crece">Buscar por nombre<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre" /></label>
        <label className="check">
          <input type="checkbox" checked={soloInteres} onChange={(e) => setSoloInteres(e.target.checked)} />
          Solo con interés en estudios bíblicos
        </label>
      </div>
      <Mensaje>{error}</Mensaje>
      {!lista ? <Cargando /> : lista.length === 0 ? <Vacio>No se encontraron personas.</Vacio> : (
        <div className="tabla-scroll">
          <table className="tabla-clic">
            <thead>
              <tr><th>Nombre</th><th>Necesidad</th><th>Estudios bíblicos</th><th>Seguimientos</th><th>Próxima acción</th></tr>
            </thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id} onClick={() => navigate(`/personas/${p.id}`)}>
                  <td><Link to={`/personas/${p.id}`}>{p.nombres}</Link></td>
                  <td>{p.necesidad}</td>
                  <td>{p.interesEstudiosBiblicos ? 'Interesado' : '—'}</td>
                  <td>{p.totalSeguimientos}</td>
                  <td>{p.proximaAccion ? fecha(p.proximaAccion) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
