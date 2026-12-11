# Servidor de IA de temasbalance (Cloudflare, gratis)

Este servidor guarda **tu** clave de Gemini y atiende a la app. Tus usuarios no configuran nada:
instalan temasbalance y la IA ya funciona.

```
iPhone (temasbalance) ──foto o concepto──▶ tu servidor en Cloudflare ──▶ Gemini
                       ◀──total, comercio, categoría──
```

Necesitas: una cuenta de Google (para la clave de Gemini) y una cuenta gratis de Cloudflare. Toma unos 10 minutos.

---

## Paso 1. Ten lista tu clave de Gemini

1. Entra a **aistudio.google.com/apikey**.
2. Si ya compartiste tu clave en algún lado, bórrala y crea una nueva con **Create API key** (Crear clave de API).
3. Déjala a la mano. La pegarás en el paso 4. **No la pegues en la app ni en GitHub.**

## Paso 2. Crea tu cuenta de Cloudflare

1. Entra a **dash.cloudflare.com/sign-up** y regístrate gratis. No pide tarjeta.
2. Confirma tu correo.

## Paso 3. Crea el servidor (Worker)

1. En el panel de Cloudflare, en el menú de la izquierda, entra a **Compute (Workers) → Workers & Pages**.
2. Toca **Create** (Crear) → **Create Worker** (o "Start with Hello World!").
3. En **Worker name** escribe: `temasbalance-ia` y toca **Deploy** (Desplegar).
4. Toca **Edit code** (Editar código).
5. **Borra todo** el código que aparece y **pega todo el contenido de `worker.js`** (ábrelo con el Bloc de notas, Ctrl+A, Ctrl+C).
6. Toca **Deploy** (arriba a la derecha).
7. Copia la dirección de tu servidor. Se ve así:
   `https://temasbalance-ia.TU-SUBDOMINIO.workers.dev`

Si la abres en el navegador debe decir: `{"ok":true,"servicio":"temasbalance-ia"}`.

## Paso 4. Guarda tu clave como secreto

1. Regresa a la página de tu Worker `temasbalance-ia` → pestaña **Settings** (Configuración).
2. Busca **Variables and Secrets** → **Add** (Agregar).
3. Agrega estas dos:

| Type | Variable name | Value |
|---|---|---|
| **Secret** | `GEMINI_API_KEY` | tu clave de Gemini |
| Text | `ALLOWED_ORIGIN` | `https://moralesemanuelivq-blip.github.io` |

4. Toca **Deploy** o **Save**.

`ALLOWED_ORIGIN` hace que tu servidor solo atienda a tu app, y no a otras páginas que quieran usar tu cuota.

Opcional: agrega `DAILY_LIMIT` (Text) con el número de consultas de IA por persona al día. Si no lo agregas, son 60.

## Paso 5. Mándale la dirección a Claude

Pásame la dirección del paso 3 (`https://temasbalance-ia.….workers.dev`). Yo la pongo en la app y
te mando el `index.html` final para subir a GitHub. **La dirección no es secreta; la clave sí.**

---

## Bueno saber

- **Costo:** $0 con el plan gratuito de Cloudflare Workers y el plan gratuito de Gemini. Los dos tienen límites diarios. Para ti y algunos amigos sobra.
- **Privacidad:** en el plan gratuito de Gemini, Google puede usar las fotos y los conceptos que se envían para mejorar sus productos.
- **Límite por persona:** es aproximado. Cloudflare puede tener varias copias del servidor y cada una cuenta por separado.
- **Cambiar la clave:** Settings → Variables and Secrets → edita `GEMINI_API_KEY`. No hay que cambiar nada en la app.
- **Ver si hay errores:** en tu Worker, pestaña **Logs** (Registros).
