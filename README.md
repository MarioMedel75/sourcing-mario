# Sourcing Mario

Web personal de Mario Medel: servicios de importación desde China para pymes y emprendedores, y la cuenta atrás de 80 días hasta su viaje a China.
Hecha con [Astro](https://astro.build). Es una web estática: se publica en Vercel sin configuración.

## Arrancarla en tu ordenador

Necesitas [Node.js](https://nodejs.org) 22 o superior.

```bash
npm install
```

```bash
npm run dev
```

Abre http://localhost:4321. Los cambios se ven al guardar.

Para generar la versión final (carpeta `dist/`) y revisarla:

```bash
npm run build
```

```bash
npm run preview
```

> Mientras el blog no tenga artículos, `npm run build` muestra el aviso *The collection "blog" does not exist or is empty*. Es normal.

## Qué tienes que rellenar

Todo está en **`src/data/site.ts`**. Busca la palabra `PLACEHOLDER`.

| Dato | Dónde | Valor actual |
| --- | --- | --- |
| Dominio | `domain` | `tudominio.com` |
| WhatsApp | `contact.whatsapp` (con prefijo, sin `+` ni espacios: `34612345678`) | `34XXXXXXXXX` |
| Email | `contact.email` | `hola@tudominio.com` |
| ID de Formspree | `contact.formspreeId` | `TU_ID_DE_FORMSPREE` |
| Vídeos de YouTube | `videos.youtube` (lista de IDs) | vacío |
| Vídeos de TikTok | `videos.tiktok` (lista de IDs) | vacío |
| Nombre completo del titular | `legal.holder` | `Mario Medel` |
| NIF | `legal.nif` | `[NIF PENDIENTE]` |
| Dirección postal | `legal.address` | `[DIRECCIÓN POSTAL PENDIENTE]` |

En el mismo archivo están también las redes, el mensaje que se escribe solo en WhatsApp, la fecha del día 1 del reto
(`2026-12-13`) y la del vuelo (`2027-03-03`, a las 00:00 de Madrid: cambia la hora si quieres que el contador acabe a la
hora real del vuelo).

### Formspree (formulario de contacto)

1. Crea una cuenta en [formspree.io](https://formspree.io) y un formulario nuevo con tu email.
2. Copia el ID: es lo que va después de `formspree.io/f/` (por ejemplo, `xyzabcde`).
3. Pégalo en `contact.formspreeId`.

Mientras siga el placeholder, el formulario no envía nada: avisa al visitante de que use WhatsApp o el email.

### Vídeos

- **YouTube**: el ID es lo que va después de `watch?v=` (o de `/shorts/`).
- **TikTok**: el número largo del final de la URL del vídeo.

Con al menos un ID, la sección "El proceso, en vídeo" muestra los vídeos (solo se cargan al pulsar reproducir). Sin IDs,
muestra dos tarjetas que llevan a tus canales.

### Textos legales

`/aviso-legal` y `/privacidad` son un texto base según la LSSI y el RGPD, con los datos pendientes marcados en rojo.
Revísalos antes de publicar (si facturas como autónomo o con una sociedad, los datos del titular cambian). No aparecen
en Google (`noindex`) ni en el sitemap.

### Blog

Está preparado pero oculto. Para publicar el primer artículo, copia `src/content/blog/_plantilla.md`, quítale el guion
bajo y cámbiale el nombre (el nombre del archivo es la URL). Al haber un artículo, "Blog" aparece solo en el menú y en el
sitemap.

### Imagen para redes y favicon

`public/og.png` (1200×630) es la imagen que se ve al compartir el enlace. `public/favicon.svg`, `favicon.png` y
`apple-touch-icon.png` son el icono con las iniciales SM. Puedes sustituirlos por otros con el mismo nombre.

## Fotos

Las fotos están en `src/assets/fotos/`. Astro las optimiza solas al compilar (tamaños y formatos para cada pantalla).

| Archivo | Dónde sale | Origen |
| --- | --- | --- |
| `mario.jpg` | Contacto | Tuya |
| `yiwu.jpg` | Servicios, junto a la hoja de costes | Wikimedia Commons, iamdanw, CC BY 2.0 |
| `puerto.jpg` | De la idea a tu almacén | Wikimedia Commons, H. Zell, CC BY-SA 3.0 (Bremerhaven) |
| `shanghai.jpg` | Rumbo a China, viaje de marzo | Wikimedia Commons, DvTor8303, CC0 |

- Para cambiar una foto, sustituye el archivo por otro con el mismo nombre.
- Si borras `yiwu.jpg`, `puerto.jpg` o `shanghai.jpg`, su hueco desaparece sin romper nada.
- Autor, licencia y texto alternativo de cada foto están en `photos` dentro de `src/data/site.ts`. Los créditos salen en el pie de página; si cambias una foto por una tuya, deja `credit` vacío y desaparece.
- Todas se muestran en blanco y negro (filtro CSS) para ir a juego con tu retrato.
- Cuando vuelvas de China, lo ideal es sustituir Shanghái, el puerto y Yiwu por fotos tuyas.

## Publicarla en Vercel con tu dominio

1. Sube esta carpeta a un repositorio de GitHub (puede ser privado).
2. En [vercel.com](https://vercel.com), entra con GitHub y pulsa **Add New → Project**. Elige el repositorio.
3. Vercel detecta Astro solo. No cambies nada y pulsa **Deploy**. En un minuto tendrás una URL `*.vercel.app`.
4. Para tu dominio: en el proyecto, **Settings → Domains**, escribe `tudominio.com` y pulsa **Add**. Añade también
   `www.tudominio.com` y deja que redirija al dominio principal.
5. Vercel te dirá qué registros DNS crear en tu proveedor de dominio (normalmente un registro `A` para el dominio
   principal y un `CNAME` para `www`). Cuando se propaguen, el certificado HTTPS se activa solo.
6. Comprueba que `domain` en `src/data/site.ts` coincide con tu dominio: de él salen el canonical, la imagen para redes,
   el sitemap y `robots.txt`.

Cada vez que hagas push a la rama principal, Vercel publica la nueva versión.

## Estructura

```
src/
  data/site.ts          ← todos los datos editables
  components/           ← secciones de la página (Hero, Services, Steps, Challenge, Faq, Videos, Contact…)
  content/blog/         ← artículos del blog (Markdown)
  layouts/              ← plantilla base (SEO) y plantilla de páginas legales
  pages/                ← inicio, blog, aviso legal, privacidad y robots.txt
  scripts/challenge.ts  ← cálculos de fechas del reto
  styles/global.css     ← colores, tipografías y botones
public/                 ← favicon, og.png
```

Tipografías: Anybody (títulos) e Instrument Sans (texto), incluidas en el proyecto con licencia OFL vía Fontsource.
