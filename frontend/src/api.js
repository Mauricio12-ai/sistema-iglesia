const CLAVE_TOKEN = 'iglesia_token';

export function getToken() {
  try { return localStorage.getItem(CLAVE_TOKEN); } catch { return null; }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(CLAVE_TOKEN, token);
    else localStorage.removeItem(CLAVE_TOKEN);
  } catch { /* almacenamiento no disponible */ }
}

let alExpirar = () => {};
export const setAlExpirar = (fn) => { alExpirar = fn; };

const cabeceras = () => {
  const t = getToken();
  return { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
};

export function qs(filtros) {
  const p = new URLSearchParams();
  Object.entries(filtros).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export async function api(ruta, { method = 'GET', body } = {}) {
  let r;
  try {
    r = await fetch(`/api${ruta}`, { method, headers: cabeceras(), body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('No hay conexión con el servidor');
  }
  if (r.status === 401 && ruta !== '/auth/login') alExpirar();
  const data = (r.headers.get('content-type') || '').includes('json') ? await r.json() : null;
  if (!r.ok) throw new Error(data?.error || 'Ocurrió un error');
  return data;
}

export async function descargar(ruta, nombreArchivo) {
  const r = await fetch(`/api${ruta}`, { headers: cabeceras() });
  if (!r.ok) {
    const d = await r.json().catch(() => null);
    throw new Error(d?.error || 'No se pudo generar el archivo');
  }
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  a.click();
  URL.revokeObjectURL(url);
}
