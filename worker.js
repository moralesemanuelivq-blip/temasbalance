// temasbalance-ia — servidor intermediario para la IA (Cloudflare Worker)
//
// La app manda aquí la foto del ticket o el concepto de un gasto. Este servidor le pregunta
// a Gemini con TU clave (guardada como secreto en Cloudflare, nunca en la app) y regresa
// solo los datos listos: total, comercio, fecha, categoría.
//
// Configuración en Cloudflare (Settings → Variables and Secrets):
//   GEMINI_API_KEY   (Secret)  tu clave de aistudio.google.com/apikey            — obligatoria
//   ALLOWED_ORIGIN   (Text)    https://moralesemanuelivq-blip.github.io         — recomendada
//   GEMINI_MODEL     (Text)    gemini-flash-latest                               — opcional
//   DAILY_LIMIT      (Text)    60  (consultas por persona al día)                — opcional

const API = 'https://generativelanguage.googleapis.com/v1beta/';
const MAX_IMAGE_B64 = 2_800_000;            // ~2 MB de imagen
const hits = new Map();                     // límite por persona (aproximado, por instancia)
let modelCache = null;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = allowedOrigin(origin, env);
    const cors = {
      'Access-Control-Allow-Origin': allowed ? origin : 'null',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    const out = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: cors });
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/') return out(200, { ok: true, servicio: 'temasbalance-ia' });
    if (req.method !== 'POST' || url.pathname !== '/ia') return out(404, { error: 'no_encontrado' });
    if (!allowed) return out(403, { error: 'origen', message: 'Este servidor solo atiende a la app temasbalance.' });
    if (!env.GEMINI_API_KEY) return out(500, { error: 'config', message: 'Falta configurar GEMINI_API_KEY en Cloudflare.' });

    let body;
    try { body = await req.json(); } catch { return out(400, { error: 'solicitud', message: 'Solicitud inválida.' }); }
    const task = body?.task;
    if (!['ping', 'categoria', 'ticket'].includes(task)) return out(400, { error: 'solicitud', message: 'Tarea desconocida.' });

    if (task !== 'ping') {
      const ip = req.headers.get('CF-Connecting-IP') || 'anon';
      const lim = Number(env.DAILY_LIMIT) || 60;
      if (!allow(ip, lim)) return out(429, { error: 'limite', message: `Llegaste al límite de ${lim} consultas de IA por hoy. Mañana se reinicia.` });
    }

    try {
      if (task === 'ping') {
        const r = await gemini(env, 'Responde únicamente con JSON: {"ok":true}');
        return out(200, { ok: true, data: { ok: !!r?.ok, modelo: modelCache } });
      }
      if (task === 'categoria') {
        const concepto = String(body.concepto || '').slice(0, 120).trim();
        const tipo = body.tipo === 'inc' ? 'ingreso' : 'gasto';
        const lista = cleanList(body.categorias);
        if (!concepto || !lista.length) return out(400, { error: 'solicitud', message: 'Falta el concepto o las categorías.' });
        const prompt = `Clasifica este ${tipo} personal de una persona en México.
Concepto escrito por el usuario: ${JSON.stringify(concepto)}
Elige exactamente una categoría de esta lista: ${JSON.stringify(lista)}.
Responde únicamente con JSON: {"categoria":"<una de la lista>"}`;
        const r = await gemini(env, prompt);
        const cat = lista.find(c => norm(c) === norm(r?.categoria)) || null;
        return out(200, { ok: true, data: { categoria: cat } });
      }
      // ticket
      const img = String(body.imagen || '').replace(/^data:image\/\w+;base64,/, '');
      if (!img || img.length > MAX_IMAGE_B64 || !/^[A-Za-z0-9+/=]+$/.test(img.slice(0, 200))) return out(400, { error: 'solicitud', message: 'La foto no es válida o es demasiado grande.' });
      const lista = cleanList(body.categorias);
      const prompt = `Eres un lector de tickets y recibos de compra (normalmente de México, en pesos). Mira la imagen y extrae:
- comercio: nombre de la tienda o negocio.
- fecha: fecha de la compra en formato AAAA-MM-DD, o null si no se ve.
- total: el TOTAL final pagado como número (incluye IVA y propina si aparece). No uses subtotal, efectivo recibido ni cambio.
- categoria: una de ${JSON.stringify(lista)}.
- articulos: hasta 8 renglones principales como {"nombre": texto corto, "importe": número}.
- legible: false si la imagen no es un ticket o no se puede leer el total.
Responde únicamente con JSON: {"comercio":"","fecha":null,"total":0,"categoria":"","articulos":[],"legible":true}`;
      const r = await gemini(env, prompt, img);
      const data = {
        comercio: String(r?.comercio || '').slice(0, 60),
        fecha: /^\d{4}-\d{2}-\d{2}$/.test(r?.fecha || '') ? r.fecha : null,
        total: Number(r?.total) > 0 ? Math.round(Number(r.total) * 100) / 100 : 0,
        categoria: lista.find(c => norm(c) === norm(r?.categoria)) || null,
        articulos: Array.isArray(r?.articulos) ? r.articulos.slice(0, 8).filter(a => a && a.nombre).map(a => ({ nombre: String(a.nombre).slice(0, 40), importe: Number(a.importe) || 0 })) : [],
        legible: r?.legible !== false && Number(r?.total) > 0
      };
      return out(200, { ok: true, data });
    } catch (e) {
      const status = e.code === 'cuota' ? 429 : 502;
      return out(status, { error: e.code || 'gemini', message: e.message || 'Gemini no pudo responder.' });
    }
  }
};

function allowedOrigin(origin, env) {
  if (!origin) return false;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  const list = String(env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  return list.length ? list.includes(origin) : true;
}

function allow(ip, limit) {
  const day = new Date().toISOString().slice(0, 10);
  const h = hits.get(ip);
  if (!h || h.day !== day) { hits.set(ip, { day, n: 1 }); if (hits.size > 5000) hits.clear(); return true; }
  if (h.n >= limit) return false;
  h.n++; return true;
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const cleanList = l => Array.isArray(l) ? l.map(x => String(x).slice(0, 24)).filter(Boolean).slice(0, 20) : [];

async function gemini(env, prompt, imageB64) {
  const parts = [{ text: prompt }];
  if (imageB64) parts.push({ inline_data: { mime_type: 'image/jpeg', data: imageB64 } });
  const body = JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } });
  let model = modelCache || env.GEMINI_MODEL || 'gemini-flash-latest';
  let res = await call(env, `models/${encodeURIComponent(model)}:generateContent`, body);
  if (res.status === 404) {
    const alt = await pickModel(env);
    if (alt && alt !== model) { model = alt; res = await call(env, `models/${encodeURIComponent(model)}:generateContent`, body); }
  }
  if (!res.ok) {
    let msg = ''; try { msg = (await res.json()).error?.message || ''; } catch {}
    const err = new Error(res.status === 429 ? 'Se acabó la cuota gratuita de Gemini por ahora. Intenta más tarde.' : `Gemini respondió con error ${res.status}. ${msg}`.trim());
    err.code = res.status === 429 ? 'cuota' : 'gemini';
    throw err;
  }
  modelCache = model;
  const j = await res.json();
  const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

function call(env, path, body) {
  return fetch(API + path, { method: body ? 'POST' : 'GET', body, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY } });
}

async function pickModel(env) {
  try {
    const r = await call(env, 'models?pageSize=200');
    if (!r.ok) return null;
    const list = ((await r.json()).models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(n => /flash/.test(n) && !/image|tts|audio|live|embed|thinking|exp/.test(n));
    const score = n => (/latest/.test(n) ? 1000 : 0) + parseFloat((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1]) * 10 - (/lite/.test(n) ? 5 : 0) - (/preview/.test(n) ? 3 : 0);
    return list.sort((a, b) => score(b) - score(a))[0] || null;
  } catch { return null; }
}
