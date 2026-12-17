const GRAPH_VERSION = 'v25.0';
const ADMIN_PHONE = '6285196322613';
const ALLOWED_ORIGINS = new Set([
  'https://hasballah-dev.github.io',
  'https://yanx-store.vercel.app'
]);

function json(data, status = 200, origin = '') {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return new Response(JSON.stringify(data), { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin || '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          'Vary': 'Origin'
        }
      });
    }

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return json({ success: false, error: 'Asal permintaan tidak diizinkan.' }, 403, origin);
    }

    if (url.pathname === '/' && request.method === 'GET') {
      return json({ ok: true, service: 'YANX STORE JAPOST API', platform: 'Cloudflare Workers', secrets: { accessToken: Boolean(env.WHATSAPP_ACCESS_TOKEN), phoneNumberId: Boolean(env.WHATSAPP_PHONE_NUMBER_ID) } }, 200, origin);
    }

    if (url.pathname !== '/api/japost') return json({ success: false, error: 'Endpoint tidak ditemukan.' }, 404, origin);
    if (request.method !== 'POST') return json({ success: false, error: 'Method tidak diizinkan.' }, 405, origin);

    if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
      return json({
        success: false,
        error: 'Server JAPOST belum terhubung. Admin perlu mengisi Secret WHATSAPP_ACCESS_TOKEN dan WHATSAPP_PHONE_NUMBER_ID di Cloudflare Workers.'
      }, 503, origin);
    }

    try {
      const data = await request.json();
      const { type, message, imageBase64, imageMimeType, imageName } = data || {};

      if (!['BELI AKUN', 'JUAL AKUN'].includes(type) || typeof message !== 'string' || !message.trim() || message.length > 1024) {
        return json({ success: false, error: 'Data JAPOST tidak valid.' }, 400, origin);
      }

      const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;
      if (type === 'JUAL AKUN' && !hasImage) {
        return json({ success: false, error: 'Gambar akun wajib dipilih untuk JUAL AKUN.' }, 400, origin);
      }
      if (hasImage && !['image/jpeg', 'image/png'].includes(imageMimeType)) {
        return json({ success: false, error: 'Format gambar harus JPG atau PNG.' }, 400, origin);
      }
      if (hasImage && imageBase64.length > 3800000) {
        return json({ success: false, error: 'Ukuran gambar terlalu besar. Maksimal 2,8 MB.' }, 413, origin);
      }

      let mediaId = '';
      if (hasImage) {
        const binary = atob(imageBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

        const ext = imageMimeType === 'image/png' ? 'png' : 'jpg';
        const form = new FormData();
        form.append('messaging_product', 'whatsapp');
        form.append('type', imageMimeType);
        form.append('file', new Blob([bytes], { type: imageMimeType }), imageName || ('japost.' + ext));

        const upload = await fetch(`https://graph.facebook.com/${env.WHATSAPP_API_VERSION || GRAPH_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/media`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}` },
          body: form
        });
        const uploaded = await upload.json().catch(() => ({}));
        if (!upload.ok || !uploaded.id) {
          return json({ success: false, error: uploaded.error?.message || 'Gagal mengunggah gambar ke WhatsApp.' }, 502, origin);
        }
        mediaId = uploaded.id;
      }

      const template = {
        name: hasImage ? (env.WHATSAPP_TEMPLATE_IMAGE || 'japost_yanx_image') : (env.WHATSAPP_TEMPLATE_TEXT || 'japost_yanx_text'),
        language: { code: env.WHATSAPP_TEMPLATE_LANGUAGE || 'id' },
        components: []
      };

      if (hasImage) {
        template.components.push({
          type: 'header',
          parameters: [{ type: 'image', image: { id: mediaId } }]
        });
      }
      template.components.push({
        type: 'body',
        parameters: [{ type: 'text', text: message }]
      });

      const sent = await fetch(`https://graph.facebook.com/${env.WHATSAPP_API_VERSION || GRAPH_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: env.JAPOST_ADMIN_PHONE || ADMIN_PHONE,
          type: 'template',
          template
        })
      });

      const result = await sent.json().catch(() => ({}));
      if (!sent.ok || !result.messages?.[0]?.id) {
        return json({ success: false, error: result.error?.message || 'WhatsApp menolak pesan. Periksa template yang sudah disetujui Meta.' }, 502, origin);
      }

      return json({ success: true, messageId: result.messages[0].id }, 200, origin);
    } catch (error) {
      return json({ success: false, error: error?.message || 'Terjadi kesalahan server.' }, 500, origin);
    }
  }
};
