export function getFriendlyError(error: any, fallback = 'Ocurrió un error. Inténtalo de nuevo.'): string {
  if (error?.response) {
    const body = error.response.data;
    if (__DEV__) console.warn('[API error]', error.response.status, JSON.stringify(body));
    const message = typeof body === 'string' ? body : body?.message ?? body?.title;
    if (message) return String(message);
    if (error.response.status === 401) return 'Tu sesión venció. Ingresa nuevamente.';
    return fallback;
  }
  if (error?.request) return 'Sin conexión con el servidor. Revisa tu internet.';
  return error?.message || fallback;
}
