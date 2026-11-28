import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Cargando, Mensaje } from '../components/ui.jsx';

const ROLES = [
  { valor: 'administrador', texto: 'Administrador' },
  { valor: 'responsable', texto: 'Responsable' },
  { valor: 'voluntario', texto: 'Voluntario' },
];

export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const navigate = useNavigate();
  const [lista, setLista] = useState(null);
  const [nuevo, setNuevo] = useState({ nombre: '', email: '', password: '', rol: 'voluntario' });
  const [destino, setDestino] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(() => api('/usuarios').then(setLista).catch((e) => setError(e.message)), []);
  useEffect(() => { cargar(); }, [cargar]);

  async function accion(fn, textoOk) {
    setError(''); setAviso('');
    try {
      await fn();
      setAviso(textoOk);
      await cargar();
      return true;
    } catch (e) {
      setError(e.message);
      await cargar();
      return false;
    }
  }

  async function crear(e) {
    e.preventDefault();
    const ok = await accion(() => api('/usuarios', { method: 'POST', body: nuevo }), `Se creó la cuenta de ${nuevo.nombre}.`);
    if (ok) setNuevo({ nombre: '', email: '', password: '', rol: 'voluntario' });
  }

  const cambiar = (u, datos, texto) => accion(() => api(`/usuarios/${u.id}`, { method: 'PATCH', body: datos }), texto);

  async function transferir() {
    const d = lista.find((u) => String(u.id) === destino);
    if (!d || !window.confirm(`¿Transferir su rol de administrador a ${d.nombre}? Usted quedará como responsable.`)) return;
    const ok = await accion(() => api('/usuarios/transferir-admin', { method: 'POST', body: { usuarioId: d.id } }), '');
    // Quien transfiere deja de ser administrador: recargamos la sesión.
    if (ok) { navigate('/actividades'); window.location.reload(); }
  }

  if (!lista) return error ? <Mensaje>{error}</Mensaje> : <Cargando />;
  const admins = lista.filter((u) => u.rol === 'administrador' && u.activo).length;

  return (
    <section>
      <h1>Usuarios y roles</h1>
      <Mensaje>{error}</Mensaje>
      <Mensaje tipo="ok">{aviso}</Mensaje>
      {admins < 2 && <Mensaje tipo="aviso">Se recomienda tener dos administradores activos para que el sistema no dependa de una sola persona.</Mensaje>}

      <div className="tarjeta">
        <div className="tabla-scroll">
          <table>
            <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th></tr></thead>
            <tbody>
              {lista.map((u) => (
                <tr key={u.id} className={u.activo ? '' : 'inactivo'}>
                  <td>{u.nombre}{u.id === yo.id && ' (usted)'}</td>
                  <td>{u.email}</td>
                  <td>
                    <select value={u.rol} onChange={(e) => cambiar(u, { rol: e.target.value }, `Rol de ${u.nombre} actualizado.`)} aria-label={`Rol de ${u.nombre}`}>
                      {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
                    </select>
                  </td>
                  <td>
                    <button className="btn btn-sec btn-chico" onClick={() => cambiar(u, { activo: !u.activo }, u.activo ? `${u.nombre} fue desactivado.` : `${u.nombre} fue activado.`)}>
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="columnas">
        <form className="tarjeta formulario" onSubmit={crear}>
          <h2>Crear cuenta</h2>
          <label>Nombre *<input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} required /></label>
          <label>Correo *<input type="email" value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} required /></label>
          <label>Contraseña inicial * (mínimo 8 caracteres)
            <input type="password" value={nuevo.password} onChange={(e) => setNuevo({ ...nuevo, password: e.target.value })} minLength={8} required autoComplete="new-password" />
          </label>
          <label>Rol
            <select value={nuevo.rol} onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value })}>
              {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.texto}</option>)}
            </select>
          </label>
          <button className="btn">Crear cuenta</button>
        </form>

        <div className="tarjeta formulario">
          <h2>Transferir mi rol de administrador</h2>
          <p className="muted">Úselo cuando cambien los encargados. La persona elegida pasa a ser administradora y usted queda como responsable. No se borra ninguna información.</p>
          <label>Nuevo administrador
            <select value={destino} onChange={(e) => setDestino(e.target.value)}>
              <option value="">Seleccione…</option>
              {lista.filter((u) => u.id !== yo.id && u.activo).map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
            </select>
          </label>
          <button className="btn btn-peligro" onClick={transferir} disabled={!destino}>Transferir rol</button>
        </div>
      </div>
    </section>
  );
}
