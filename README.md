# Sourcing Mario

Web de Mario Medel, agente de importación de China a España. Es una web estática: HTML, CSS y JavaScript, sin nada que instalar ni compilar. Se publica en Vercel tal cual.

## Qué hay en cada carpeta

| Carpeta | Qué es |
| --- | --- |
| `index.html` | La página principal. |
| `css/site.css` | Todos los estilos. |
| `js/site.js` | Animaciones, cuenta atrás y el formulario que prepara el mensaje de WhatsApp. |
| `js/realmap.js` | El mapa real de China: las zonas de fábricas de cada producto están en `HUBS`. |
| `js/china-shape.js` | El contorno de China (Natural Earth). |
| `data/map/` | Calles y edificios de cada zona, empaquetados (los genera `map-src/`). |
| `img/` | Fotos. |
| `blog/`, `legal/` | Páginas generadas: **no las edites a mano**. |
| `src/` | Los artículos del blog, los textos legales y el script que genera esas páginas. |
| `map-src/` | El script que descarga y empaqueta los datos del mapa. |

## Cambiar cosas

**Escribir un artículo.** Copia uno de `src/posts/`, cambia los datos del comentario del principio y el texto, y ejecuta:

```bash
python3 src/build.py
```

**Datos del aviso legal y la privacidad.** Están en `LEGAL`, al principio de `src/build.py`. Cámbialos y ejecuta el mismo comando.

**Añadir o mover una zona del mapa.** Cambia la zona en `HUBS` (`js/realmap.js`) y en `SPOTS` (`map-src/build_map_data.py`), y ejecuta:

```bash
python3 map-src/build_map_data.py
```

## Publicar

Está conectada a Vercel: cada cambio que se sube a la rama `main` de este repositorio se publica solo en un minuto.

Para conectarla la primera vez: en [vercel.com](https://vercel.com), entra con GitHub, pulsa **Add New → Project**, elige este repositorio y pulsa **Deploy**. No hay que cambiar ningún ajuste.

Para usar tu dominio: en el proyecto de Vercel, **Settings → Domains**, añade el dominio y sigue los pasos que te indica para tu proveedor de dominio.

## Créditos

- Mapa: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), esquema OpenMapTiles, servido por OpenFreeMap. Contorno de China: Natural Earth.
- Librería del mapa: [MapLibre GL JS](https://maplibre.org) (BSD-3-Clause), cargada desde jsDelivr.
- Fotos: autores y licencias en el pie de la página principal.
