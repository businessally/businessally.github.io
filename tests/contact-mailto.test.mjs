import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildContactMailto } from '../src/contact-mailto.ts';

test('prepara destinatario, asunto y los datos introducidos en el cuerpo', () => {
  const href = buildContactMailto({
    name: 'Inés Rojas',
    email: 'ines+ventas@example.es',
    service: 'Web 3D',
    message: 'Quiero una tienda con catálogo.\nY una experiencia interactiva.',
  });
  const draft = new URL(href);
  const body = draft.searchParams.get('body');

  assert.equal(draft.protocol, 'mailto:');
  assert.equal(draft.pathname, 'contact@cassowary.pro');
  assert.equal(draft.searchParams.get('subject'), 'Consulta web · Web 3D');
  assert.match(body, /Nombre: Inés Rojas/);
  assert.match(body, /Correo: ines\+ventas@example\.es/);
  assert.match(body, /Quiero una tienda con catálogo\./);
  assert.match(body, /Y una experiencia interactiva\./);
});

test('usa una frase de plantilla cuando el mensaje libre está vacío', () => {
  const href = buildContactMailto({
    name: 'Leo',
    email: 'leo@example.com',
    service: 'Agentes de IA',
    message: '  ',
  });
  const body = new URL(href).searchParams.get('body');

  assert.match(body, /Me gustaría recibir más información sobre Agentes de IA\./);
  assert.match(body, /Nombre: Leo/);
});
