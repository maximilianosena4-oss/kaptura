/** Única fuente de la hora del sistema (ver AGENTS.md). Nadie usa new Date() suelto para saber la hora. */
export interface Reloj {
  ahora(): Date;
}

/** En producción: la hora real. */
export const relojReal: Reloj = {
  ahora: () => new Date(),
};

/** En los tests: el "control remoto del tiempo". Se fija y se adelanta. */
export class RelojDeTest implements Reloj {
  private ms: number;

  constructor(inicio: Date) {
    this.ms = inicio.getTime();
  }

  ahora() {
    return new Date(this.ms);
  }

  fijar(fecha: Date) {
    this.ms = fecha.getTime();
  }

  avanzar({ dias = 0, horas = 0, minutos = 0 }: { dias?: number; horas?: number; minutos?: number }) {
    this.ms += ((dias * 24 + horas) * 60 + minutos) * 60_000;
  }
}
