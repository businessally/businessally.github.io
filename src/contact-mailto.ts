export type ContactMailtoInput = {
  name: string;
  email: string;
  service: string;
  message: string;
};

const CONTACT_ADDRESS = 'contact@cassowary.pro';

export function buildContactMailto({ name, email, service, message }: ContactMailtoInput): string {
  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const cleanService = service.trim();
  const cleanMessage = message.trim();
  const subject = `Consulta web · ${cleanService}`;
  const requestText = cleanMessage
    ? `Quiero comentaros este proyecto:\r\n${cleanMessage}`
    : `Me gustaría recibir más información sobre ${cleanService}.`;
  const body = [
    'Hola, equipo de Cassowary:',
    '',
    `Me interesa: ${cleanService}`,
    '',
    requestText,
    '',
    'Mis datos de contacto:',
    `Nombre: ${cleanName}`,
    `Correo: ${cleanEmail}`,
    '',
    'Gracias.',
  ].join('\r\n');

  return `mailto:${CONTACT_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
