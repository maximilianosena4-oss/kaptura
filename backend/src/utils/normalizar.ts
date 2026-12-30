/** Minúsculas, sin tildes y con un solo espacio entre palabras (glosario: "título normalizado"). */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}
