import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

const NOMBRE_ROL = { administrador: 'Administrador', responsable: 'Responsable', voluntario: 'Voluntario' };

export default function Layout() {
  const { usuario, logout, esAdmin, esGestor } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();

  const enlaces = [
    { to: '/actividades', texto: 'Actividades', ver: true },
    { to: '/personas', texto: 'Personas', ver: esGestor },
    { to: '/seguimientos', texto: 'Seguimientos', ver: esGestor },
    { to: '/panel', texto: 'Panel', ver: esGestor },
    { to: '/usuarios', texto: 'Usuarios', ver: esAdmin },
    { to: '/guia', texto: 'Guía', ver: true },
  ].filter((e) => e.ver);

  function salir() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app">
      <header className="barra">
        <div className="barra-interior">
          <span className="marca">Actividades Comunitarias</span>
          <button className="menu-boton" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label="Abrir menú">☰</button>
          <nav className={`nav ${abierto ? 'nav-abierta' : ''}`} onClick={() => setAbierto(false)}>
            {enlaces.map((e) => <NavLink key={e.to} to={e.to}>{e.texto}</NavLink>)}
            <span className="usuario-actual">
              {usuario.nombre} · {NOMBRE_ROL[usuario.rol]}
            </span>
            <button className="btn btn-sec btn-chico" onClick={salir}>Salir</button>
          </nav>
        </div>
      </header>
      <main className="contenido">
        <Outlet />
      </main>
    </div>
  );
}
