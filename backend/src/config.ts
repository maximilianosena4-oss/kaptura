/** Orígenes que el backend acepta por CORS: el front local y el publicado (FRONTEND_URL, puede haber varios separados por coma). */
export function origenesPermitidos(frontendUrl: string | undefined): string[] {
  const extra = (frontendUrl ?? '')
    .split(',')
    .map((u) => u.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return ['http://localhost:5173', ...extra];
}
