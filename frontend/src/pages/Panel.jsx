import { useEffect, useState } from 'react';
import { api, descargar, qs } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Cargando, Mensaje, fecha } from '../components/ui.jsx';

const ANIO_ACTUAL = new Date().getFullYear();
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function Indicador({ valor, texto, detalle }) {
  return (
    <div className="indicador">
      <div className="indicador-valor">{valor}</div>
      <div className="indicador-texto">{texto}</div>
      {detalle && <div className="muted">{detalle}</div>}
    </div>
  );
}

function Barras({ datos }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <ul className="barras">
      {datos.map((d) => (
        <li key={d.etiqueta}>
          <span className="barras-etiqueta">{d.etiqueta}</span>
          <span className="barras-pista"><span className="barras-relleno" style={{ width: `${(d.valor / max) * 100}%` }} /></span>
          <span className="barras-valor">{d.valor}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Panel() {
  const { esAdmin } = useAuth();
  const anioActual = ANIO_ACTUAL;
  const [anios, setAnios] = useState([anioActual]);
  const [modo, setModo] = useState(String(anioActual));
  const [rango, setRango] = useState({ desde: `${anioActual}-01-01`, hasta: `${anioActual}-12-31` });
  const [m, setM] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api('/metricas/anios').then(setAnios).catch(() => {}); }, []);

  useEffect(() => {
    api(`/metricas${qs(rango)}`).then((d) => { setM(d); setError(''); }).catch((e) => setError(e.message));
  }, [rango]);

  function elegir(e) {
    const v = e.target.value;
    setModo(v);
    if (v !== 'rango') setRango({ desde: `${v}-01-01`, hasta: `${v}-12-31` });
  }

  async function exportar(tipo) {
    try {
      await descargar(`/exportar/${tipo}${qs(rango)}`, `${tipo}_${rango.desde}_${rango.hasta}.xlsx`);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section>
      <h1>Panel de resultados</h1>
      <div className="filtros">
        <label>Periodo
          <select value={modo} onChange={elegir}>
            {anios.map((a) => <option key={a} value={a}>Año {a}</option>)}
            <option value="rango">Rango de fechas…</option>
          </select>
        </label>
        {modo === 'rango' && (
          <>
            <label>Desde<input type="date" value={rango.desde} onChange={(e) => setRango({ ...rango, desde: e.target.value })} /></label>
            <label>Hasta<input type="date" value={rango.hasta} onChange={(e) => setRango({ ...rango, hasta: e.target.value })} /></label>
          </>
        )}
      </div>
      <Mensaje>{error}</Mensaje>

      {!m ? <Cargando /> : (
        <>
          <p className="muted">Del {fecha(m.periodo.desde)} al {fecha(m.periodo.hasta)}. Los indicadores no muestran datos personales.</p>
          <div className="indicadores">
            <Indicador valor={m.actividades.total} texto="Actividades" detalle={`${m.actividades.cerradas} cerradas · ${m.actividades.abiertas} abiertas`} />
            <Indicador valor={m.voluntarios.participantesDistintos} texto="Voluntarios participantes" detalle={`${m.voluntarios.inscripciones} inscripciones · ${m.voluntarios.promedioPorActividad} por actividad`} />
            <Indicador valor={m.personas.nuevas} texto="Personas nuevas registradas" detalle={`${m.personas.atendidasConSeguimiento} atendidas con seguimiento`} />
            <Indicador valor={m.personas.interesadasEstudiosBiblicos} texto="Interesadas en estudios bíblicos" />
            <Indicador valor={m.seguimientos.completados} texto="Seguimientos completados" />
            <Indicador valor={m.seguimientos.pendientes} texto="Seguimientos pendientes" detalle={m.seguimientos.vencidosHoy ? `${m.seguimientos.vencidosHoy} vencidos a la fecha` : null} />
            <Indicador valor={m.voluntarios.donacionesMateriales} texto="Donaciones materiales indicadas" />
          </div>

          <div className="columnas">
            <div className="tarjeta">
              <h2>Actividades por tipo</h2>
              {m.actividades.total === 0 ? <p className="muted">Sin actividades en el periodo.</p> : (
                <Barras datos={Object.entries(m.actividades.porTipo).sort((a, b) => b[1] - a[1]).map(([etiqueta, valor]) => ({ etiqueta, valor }))} />
              )}
            </div>
            <div className="tarjeta">
              <h2>Actividades por mes</h2>
              {m.actividades.porMes.length === 0 ? <p className="muted">Sin actividades en el periodo.</p> : (
                <Barras datos={m.actividades.porMes.map((x) => ({ etiqueta: `${MESES[Number(x.mes.slice(5)) - 1]} ${x.mes.slice(0, 4)}`, valor: x.total }))} />
              )}
            </div>
          </div>

          {esAdmin && (
            <div className="tarjeta">
              <h2>Exportar a Excel</h2>
              <p className="muted">Se exporta la información del periodo elegido. Por privacidad no se incluyen teléfonos, direcciones, edades ni observaciones.</p>
              <div className="acciones izquierda">
                <button className="btn btn-sec" onClick={() => exportar('actividades')}>Actividades</button>
                <button className="btn btn-sec" onClick={() => exportar('personas')}>Personas atendidas</button>
                <button className="btn btn-sec" onClick={() => exportar('seguimientos')}>Seguimientos</button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
