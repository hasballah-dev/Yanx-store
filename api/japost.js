export const config = { api: { bodyParser: { sizeLimit: '5mb' } } };

const GRAPH_VERSION = process.env.WHATSAPP_API_VERSION || 'v25.0';
const ADMIN_PHONE = process.env.JAPOST_ADMIN_PHONE || '6285196322613';

export default async function handler(req, res) {
  // Endpoint ini dipanggil dari website GitHub Pages ke server Render.
  // Wildcard aman untuk endpoint publik ini karena tidak memakai cookie/session browser.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method tidak diizinkan.' });

  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const imageTemplate = process.env.WHATSAPP_TEMPLATE_IMAGE || 'japost_yanx_image';
  const textTemplate = process.env.WHATSAPP_TEMPLATE_TEXT || 'japost_yanx_text';
  const templateLanguage = process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'id';
  if (!token || !phoneNumberId) {
    return res.status(503).json({ success: false, error: 'Server JAPOST belum terhubung. Admin perlu mengisi WHATSAPP_ACCESS_TOKEN dan WHATSAPP_PHONE_NUMBER_ID pada Environment Render.' });
  }

  try {
    const { type, message, imageBase64, imageMimeType, imageName } = req.body || {};
    if (!['BELI AKUN', 'JUAL AKUN'].includes(type) || typeof message !== 'string' || message.length > 1024) {
      return res.status(400).json({ success: false, error: 'Data JAPOST tidak valid.' });
    }
    const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;
    if (type === 'JUAL AKUN' && !hasImage) {
      return res.status(400).json({ success: false, error: 'Gambar akun wajib dipilih untuk JUAL AKUN.' });
    }
    if (hasImage && !['image/jpeg', 'image/png'].includes(imageMimeType)) {
      return res.status(400).json({ success: false, error: 'Format gambar harus JPG atau PNG.' });
    }
    if (hasImage && imageBase64.length > 3800000) {
      return res.status(413).json({ success: false, error: 'Ukuran gambar terlalu besar. Maksimal 2,8 MB.' });
    }

    let mediaId = '';
    if (hasImage) {
      const bytes = Buffer.from(imageBase64, 'base64');
      const ext = imageMimeType === 'image/png' ? 'png' : 'jpg';
      const form = new FormData();
      form.append('messaging_product', 'whatsapp');
      form.append('type', imageMimeType);
      form.append('file', new Blob([bytes], { type: imageMimeType }), imageName || ('japost.' + ext));
      const upload = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/media`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      });
      const uploaded = await upload.json().catch(() => ({}));
      if (!upload.ok || !uploaded.id) {
        return res.status(502).json({ success: false, error: uploaded.error?.message || 'Gagal mengunggah gambar ke WhatsApp.' });
      }
      mediaId = uploaded.id;
    }

    const template = {
      name: hasImage ? imageTemplate : textTemplate,
      language: { code: templateLanguage },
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

    const sent = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: ADMIN_PHONE,
        type: 'template',
        template
      })
    });
    const result = await sent.json().catch(() => ({}));
    if (!sent.ok || !result.messages?.[0]?.id) {
      return res.status(502).json({ success: false, error: result.error?.message || 'WhatsApp menolak pesan. Periksa template yang sudah disetujui Meta.' });
    }
    return res.status(200).json({ success: true, messageId: result.messages[0].id });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || 'Terjadi kesalahan server.' });
  }
}