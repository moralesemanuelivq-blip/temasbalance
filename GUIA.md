# temasbalance: cómo publicarla gratis e instalarla como app

Esta carpeta es la app completa. Todo funciona sin servidor propio y sin pagar nada:

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La app |
| `manifest.webmanifest` | Nombre, ícono y modo pantalla completa al instalarla |
| `sw.js` | Guarda la app en el teléfono para que abra sin internet |
| `icons/` | Íconos para Android, iPhone y el navegador |

> Los datos de cada persona se guardan **en su propio teléfono**. Nadie más los ve, ni siquiera tú como dueño de la app.

---

## 1. Publicarla en internet (GitHub Pages, gratis)

1. Crea una cuenta gratis en **github.com**.
2. Arriba a la derecha: **+ → New repository**.
   - **Nombre recomendado:** `TUUSUARIO.github.io` (con tu usuario exacto). Así la app queda en `https://TUUSUARIO.github.io/` y después puedes sacar el APK de Android sin barra de navegador.
   - Si prefieres otro nombre, por ejemplo `temasbalance`, la app quedará en `https://TUUSUARIO.github.io/temasbalance/`.
   - Márcalo como **Public** y da clic en **Create repository**.
3. En la página del repositorio da clic en **uploading an existing file**.
4. Arrastra **todo el contenido** de esta carpeta: `index.html`, `manifest.webmanifest`, `sw.js` y la carpeta `icons`. `GUIA.md` es opcional. Da clic en **Commit changes**.
5. Ve a **Settings → Pages**. En **Source** elige **Deploy from a branch**, rama **main**, carpeta **/ (root)** y da clic en **Save**.
6. Espera 1 o 2 minutos y abre la dirección que aparece arriba en esa misma página.

Otras opciones gratis: **Netlify Drop** (app.netlify.com/drop), donde solo arrastras la carpeta, o **Cloudflare Pages**.

## 2. Instalarla en el teléfono (lo que hacen tus usuarios)

- **Android (Chrome):** abre el enlace y toca **Instalar app** en el aviso de la propia app, o ve a menú ⋮ → **Instalar app**. Si dejas presionado el ícono aparecen accesos directos a *Registrar gasto* y *Registrar ingreso*.
- **iPhone (Safari):** abre el enlace y toca **Compartir → Agregar a pantalla de inicio**. La app muestra estas instrucciones la primera vez.

Una vez instalada, abre desde su ícono a pantalla completa, sin barra del navegador, y funciona sin internet. Solo la IA necesita conexión.

## 3. Activar la IA con Gemini (gratis)

Cada usuario usa **su propia clave**, así que a ti no te cuesta nada:

1. Entra a **aistudio.google.com/apikey** con una cuenta de Google.
2. Toca **Create API key** y cópiala.
3. En temasbalance ve a **Ajustes → Inteligencia artificial**, pega la clave y toca **Probar conexión**.

Con eso la foto del ticket va a Gemini y regresa el total, el comercio, la fecha y la categoría. Los conceptos que no reconocen las reglas internas también se clasifican con Gemini.

**Debes saber:**
- La clave se guarda solo en ese teléfono.
- En el plan gratuito, Google puede usar lo que envías (fotos de tickets y conceptos) para mejorar sus productos. Si eso te preocupa, la clasificación por palabras clave y lo que la app aprende de ti funcionan sin IA.
- El plan gratuito tiene un límite de consultas por minuto y por día. Para uso personal sobra.

## 4. Pasar tus datos desde la versión de Claude

1. En la versión de Claude: **Ajustes → Respaldo → Copiar respaldo**.
2. En la app instalada: **Ajustes → Respaldo**, pega el texto en el campo *O pega aquí un respaldo copiado* y toca fuera del campo.

Haz **Descargar respaldo** de vez en cuando, porque si borras la app o cambias de teléfono, los datos no se pasan solos.

## 5. APK para Android sin Play Store (opcional, gratis)

1. Con la app ya publicada, entra a **pwabuilder.com** y pega tu dirección.
2. Toca **Package for stores → Android → Generate**. Descarga el ZIP.
3. Dentro vienen:
   - El archivo `.apk`, que es el que compartes.
   - Un archivo de firma (`signing.keystore` y sus contraseñas). **Guárdalo bien**, porque lo necesitas para sacar actualizaciones.
   - Un archivo `assetlinks.json`.
4. Para que el APK abra sin barra de dirección, sube `assetlinks.json` a tu repositorio dentro de una carpeta `.well-known`. Esto solo funciona si el repositorio se llama `TUUSUARIO.github.io` (paso 1).
5. Comparte el `.apk` con un enlace o un QR. Puedes subirlo en GitHub → **Releases**. Al instalarlo, Android pedirá permitir "instalar apps de origen desconocido".

En iPhone no hay APK. Ahí la forma gratis y correcta es el paso 2.

## 6. Actualizar la app después

1. Sube el `index.html` nuevo al repositorio, reemplazando el anterior.
2. En `sw.js` cambia `const VERSION = 'tb-v1'` por `'tb-v2'`, luego `'tb-v3'`, etc. y súbelo también.
3. Los teléfonos reciben la versión nueva la siguiente vez que abren la app con internet.
