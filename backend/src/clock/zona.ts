// RN-16: las reglas de horario se miden en hora de Argentina; la base guarda UTC.
// La conversión la hace Intl con la zona; no se suman ni restan horas a mano.
export const ZONA = 'America/Argentina/Buenos_Aires';

const formato = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONA,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export interface Partes {
  anio: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
}

/** Fecha y hora "de reloj de pared" en Argentina para un instante dado. */
export function partesEnArgentina(fecha: Date): Partes {
  const p = Object.fromEntries(formato.formatToParts(fecha).map((x) => [x.type, x.value]));
  return {
    anio: Number(p.year),
    mes: Number(p.month),
    dia: Number(p.day),
    hora: Number(p.hour),
    minuto: Number(p.minute),
  };
}

function comoUtc(p: Partes) {
  return Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto);
}

/** Convierte "AAAA-MM-DDTHH:mm" (hora de Argentina) al instante UTC. Devuelve null si el texto no es una fecha válida. */
export function argentinaAUtc(texto: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(texto ?? '');
  if (!m) return null;
  const buscado: Partes = { anio: +m[1], mes: +m[2], dia: +m[3], hora: +m[4], minuto: +m[5] };
  if (buscado.hora > 23 || buscado.minuto > 59) return null;
  const control = new Date(Date.UTC(buscado.anio, buscado.mes - 1, buscado.dia));
  if (control.getUTCMonth() !== buscado.mes - 1 || control.getUTCDate() !== buscado.dia) return null;

  // Se calcula la diferencia que aplica la zona en ese momento y se corrige (dos pasadas por si cambia).
  let instante = comoUtc(buscado);
  for (let i = 0; i < 2; i++) {
    const diferencia = comoUtc(partesEnArgentina(new Date(instante))) - comoUtc(buscado);
    instante -= diferencia;
  }
  return new Date(instante);
}

const dos = (n: number) => String(n).padStart(2, '0');

/** Instante UTC → "AAAA-MM-DDTHH:mm" en hora de Argentina (para mostrar). */
export function utcAArgentinaTexto(fecha: Date): string {
  const p = partesEnArgentina(fecha);
  return `${p.anio}-${dos(p.mes)}-${dos(p.dia)}T${dos(p.hora)}:${dos(p.minuto)}`;
}
