import { describe, it, expect } from 'vitest';
import { origenesPermitidos } from '../src/config.js';

describe('T-14 configuración para publicar', () => {
  it('sin FRONTEND_URL solo se acepta el front local', () => {
    expect(origenesPermitidos(undefined)).toEqual(['http://localhost:5173']);
  });

  it('suma la dirección de Netlify sin la barra final', () => {
    expect(origenesPermitidos('https://kaptura-maxi.netlify.app/')).toEqual(['http://localhost:5173', 'https://kaptura-maxi.netlify.app']);
  });

  it('acepta varias direcciones separadas por coma', () => {
    expect(origenesPermitidos('https://a.netlify.app, https://b.netlify.app')).toHaveLength(3);
  });
});
