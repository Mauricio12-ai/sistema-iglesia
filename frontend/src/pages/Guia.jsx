import { useAuth } from '../auth.jsx';

// HU21 - Guía básica de aprendizaje dentro del sistema.
export default function Guia() {
  const { esGestor, esAdmin } = useAuth();
  return (
    <section className="angosto guia">
      <h1>Guía de uso</h1>

      <div className="tarjeta">
        <h2>1. Ingresar al sistema</h2>
        <p>Entre con el correo y la contraseña que le dio un administrador. Si olvida su contraseña, pida a un administrador que le asigne una nueva. Al terminar, use el botón <b>Salir</b>, sobre todo en un celular o computadora compartida.</p>
      </div>

      <div className="tarjeta">
        <h2>2. Actividades y voluntariado</h2>
        <ul>
          <li>En <b>Actividades</b> verá las actividades. Use los filtros para buscar por estado, tipo o fechas.</li>
          <li>Entre a una actividad <b>abierta</b> y pulse <b>Inscribirme</b>. Si la actividad lo permite, puede indicar qué bien o material llevará (no se registra dinero).</li>
          <li>Si ya no puede asistir, entre a la actividad y pulse <b>Cancelar inscripción</b>.</li>
          <li>Si no tiene celular, puede entrar con su mismo correo y contraseña desde cualquier computadora, por ejemplo la de la iglesia, y pedir ayuda a un responsable.</li>
          <li>Las actividades <b>cerradas</b> ya no reciben inscripciones.</li>
        </ul>
      </div>

      {esGestor && (
        <>
          <div className="tarjeta">
            <h2>3. Para responsables: organizar actividades</h2>
            <ul>
              <li>Cree una actividad con <b>+ Nueva actividad</b>: tipo, fecha, lugar y descripción.</li>
              <li>Dentro de la actividad verá la lista de voluntarios inscritos y lo que llevarán.</li>
              <li>Cuando ya no quiera recibir inscripciones, pulse <b>Cerrar inscripciones</b>.</li>
            </ul>
          </div>
          <div className="tarjeta">
            <h2>4. Personas atendidas y seguimiento</h2>
            <ul>
              <li>Registre a la persona con <b>+ Registrar persona</b>. Pida siempre su consentimiento y anote solo lo necesario.</li>
              <li>En la ficha de la persona registre cada visita, llamada o estudio bíblico. Si es algo que hará después, elija <b>Programar (pendiente)</b>.</li>
              <li>En <b>Seguimientos</b> verá lo que está pendiente; los vencidos aparecen resaltados. El sistema no envía recordatorios: revise esta lista con frecuencia.</li>
            </ul>
          </div>
          <div className="tarjeta">
            <h2>5. Panel de resultados</h2>
            <p>Elija un año o un rango de fechas para ver cuántas actividades se hicieron, cuántos voluntarios participaron y cómo van los seguimientos. Sirve para revisar años anteriores y planificar.</p>
          </div>
        </>
      )}

      {esAdmin && (
        <div className="tarjeta">
          <h2>6. Para administradores</h2>
          <ul>
            <li>En <b>Usuarios</b> cree cuentas, cambie roles o desactive a quien ya no participa.</li>
            <li>Mantenga dos administradores activos. El sistema no permite quedarse sin ninguno.</li>
            <li>Cuando cambien los encargados, use <b>Transferir mi rol</b>. La información histórica se conserva.</li>
            <li>En el <b>Panel</b> puede exportar actividades, personas y seguimientos a Excel.</li>
          </ul>
        </div>
      )}
    </section>
  );
}
