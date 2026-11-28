import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import { Cargando } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Actividades from './pages/Actividades.jsx';
import ActividadForm from './pages/ActividadForm.jsx';
import ActividadDetalle from './pages/ActividadDetalle.jsx';
import Personas from './pages/Personas.jsx';
import PersonaForm from './pages/PersonaForm.jsx';
import PersonaDetalle from './pages/PersonaDetalle.jsx';
import Seguimientos from './pages/Seguimientos.jsx';
import Panel from './pages/Panel.jsx';
import Usuarios from './pages/Usuarios.jsx';
import Guia from './pages/Guia.jsx';

// Protege las rutas según la sesión y el rol (la API vuelve a validar cada permiso).
function Protegida({ children, permitido = true }) {
  const { usuario, cargando } = useAuth();
  if (cargando) return <main className="contenido"><Cargando /></main>;
  if (!usuario) return <Navigate to="/login" replace />;
  if (!permitido) return <Navigate to="/actividades" replace />;
  return children;
}

export default function App() {
  const { usuario, esAdmin, esGestor } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={usuario ? <Navigate to="/actividades" replace /> : <Login />} />
      <Route element={<Protegida><Layout /></Protegida>}>
        <Route path="/actividades" element={<Actividades />} />
        <Route path="/actividades/nueva" element={<Protegida permitido={esGestor}><ActividadForm /></Protegida>} />
        <Route path="/actividades/:id" element={<ActividadDetalle />} />
        <Route path="/actividades/:id/editar" element={<Protegida permitido={esGestor}><ActividadForm /></Protegida>} />
        <Route path="/personas" element={<Protegida permitido={esGestor}><Personas /></Protegida>} />
        <Route path="/personas/nueva" element={<Protegida permitido={esGestor}><PersonaForm /></Protegida>} />
        <Route path="/personas/:id" element={<Protegida permitido={esGestor}><PersonaDetalle /></Protegida>} />
        <Route path="/personas/:id/editar" element={<Protegida permitido={esGestor}><PersonaForm /></Protegida>} />
        <Route path="/seguimientos" element={<Protegida permitido={esGestor}><Seguimientos /></Protegida>} />
        <Route path="/panel" element={<Protegida permitido={esGestor}><Panel /></Protegida>} />
        <Route path="/usuarios" element={<Protegida permitido={esAdmin}><Usuarios /></Protegida>} />
        <Route path="/guia" element={<Guia />} />
      </Route>
      <Route path="*" element={<Navigate to={usuario ? '/actividades' : '/login'} replace />} />
    </Routes>
  );
}
