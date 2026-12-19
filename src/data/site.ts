/**
 * Todos los datos editables de la web están aquí.
 * Los valores marcados con "PLACEHOLDER" tienes que cambiarlos antes de publicar.
 */

// PLACEHOLDER: tu dominio, sin https:// ni barra final.
const domain = 'tudominio.com';

export const site = {
  name: 'Sourcing Mario',
  person: 'Mario Medel',
  domain,
  url: `https://${domain}`,
  lang: 'es',
  locale: 'es_ES',

  title: 'Sourcing Mario · Importar de China sin jugártela con el proveedor',
  description:
    'Soy Mario Medel. Busco y verifico fábricas en China, te digo lo que te va a costar de verdad y llevo tu pedido hasta España. Y grabo todo el proceso.',

  contact: {
    // PLACEHOLDER: número con prefijo de país, sin "+", espacios ni guiones. Ej.: 34612345678
    whatsapp: '34XXXXXXXXX',
    // Mensaje que aparece ya escrito al abrir WhatsApp.
    whatsappMessage: 'Hola Mario, vengo de tu web. Quiero importar ',
    // PLACEHOLDER: tu email de contacto.
    email: 'hola@tudominio.com',
    // PLACEHOLDER: el ID de tu formulario de Formspree (lo que va después de formspree.io/f/).
    formspreeId: 'TU_ID_DE_FORMSPREE',
  },

  social: {
    youtube: 'https://www.youtube.com/@Sourcingmario',
    youtubeHandle: '@Sourcingmario',
    tiktok: 'https://www.tiktok.com/@sourcingmario',
    tiktokHandle: '@sourcingmario',
  },

  challenge: {
    // Día 1 del reto. El reto dura 80 días y termina con el vuelo.
    start: '2026-12-13',
    days: 80,
    // Fecha y hora del vuelo (hora de Madrid en invierno: +01:00). Cambia la hora si la sabes.
    flight: '2027-03-03T00:00:00+01:00',
    route: ['Madrid', 'Shanghái', 'Yiwu', 'Shenzhen', 'Guangzhou'],
    cities: ['Shanghái', 'Yiwu', 'Shenzhen', 'Guangzhou'],
  },

  videos: {
    // PLACEHOLDER: IDs de vídeos. Déjalos vacíos para mostrar las tarjetas de los canales.
    // YouTube: lo que va después de "watch?v=" (ej.: 'dQw4w9WgXcQ'). Admite Shorts.
    youtube: [] as string[],
    // TikTok: el número largo del final de la URL del vídeo (ej.: '7300000000000000000').
    tiktok: [] as string[],
  },

  // Fotos: el archivo va en src/assets/fotos/<clave>.jpg. Si no existe, el hueco no se muestra.
  // Si la licencia pide atribución, rellena credit y license: salen en el pie de página.
  photos: {
    shanghai: {
      alt: 'Skyline de Pudong, en Shanghái, visto desde el Bund',
      credit: 'DvTor8303',
      license: 'CC0',
      source: 'https://commons.wikimedia.org/wiki/File:Pudong_Skyline_from_The_Bund_20260417.jpg',
    },
    puerto: {
      alt: 'Grúas y buques portacontenedores en la terminal de Bremerhaven',
      credit: 'H. Zell',
      license: 'CC BY-SA 3.0',
      source: 'https://commons.wikimedia.org/wiki/File:Container-Terminal_Bremerhaven_01.jpg',
    },
    yiwu: {
      alt: 'Puesto del mercado mayorista de Yiwu con estanterías llenas de tazas y platos',
      credit: 'iamdanw',
      license: 'CC BY 2.0',
      source: 'https://commons.wikimedia.org/wiki/File:Tourist_goods_in_Yiwu_International_Trade_Mart.jpg',
    },
  },

  legal: {
    holder: 'Mario Medel', // PLACEHOLDER: nombre y apellidos completos.
    nif: '[NIF PENDIENTE]', // PLACEHOLDER
    address: '[DIRECCIÓN POSTAL PENDIENTE]', // PLACEHOLDER
    updated: '19 de diciembre de 2026',
  },
};

export const whatsappUrl = (text = site.contact.whatsappMessage) =>
  `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(text)}`;

export const isPlaceholder = {
  whatsapp: site.contact.whatsapp.includes('X'),
  email: site.contact.email.endsWith('tudominio.com'),
  formspree: site.contact.formspreeId === 'TU_ID_DE_FORMSPREE',
  domain: site.domain === 'tudominio.com',
};
