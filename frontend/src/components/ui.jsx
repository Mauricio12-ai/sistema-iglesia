// Componentes y utilidades pequeñas reutilizadas en varias pantallas.

export function fecha(valor) {
  if (!valor) return '';
  const s = String(valor);
  // Fechas "AAAA-MM-DD" se muestran sin convertir zona horaria.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [a, m, d] = s.split('-');
    return `${d}/${m}/${a}`;
  }
  return new Date(s).toLocaleDateString('es-PE');
}

export const hoyISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export function Mensaje({ tipo = 'error', children }) {
  if (!children) return null;
  return <div className={`mensaje mensaje-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export function Cargando() {
  return <p className="muted">Cargando…</p>;
}

export function Estado({ valor }) {
  const textos = { abierta: 'Abierta', cerrada: 'Cerrada', pendiente: 'Pendiente', completado: 'Completado' };
  return <span className={`badge badge-${valor}`}>{textos[valor] || valor}</span>;
}

export function Vacio({ children }) {
  return <p className="vacio">{children}</p>;
}
