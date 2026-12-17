# JAPOST YANX STORE — Cloudflare Worker

Worker yang dipakai website:
- Nama Worker: `yanx-store`
- URL API: `https://yanx-store.ikhyanu11.workers.dev/api/japost`
- File sumber: `worker.js` di repository ini.

## Memperbarui Worker yang SUDAH ADA
Jangan membuat Worker baru dan jangan deploy dengan nama lain.
Perubahan file di GitHub/repository **tidak otomatis memperbarui Worker** kecuali integrasi deployment memang sudah disiapkan.

Untuk memasang kode terbaru pada Worker yang sudah ada:
1. Buka Cloudflare Dashboard → Workers & Pages → `yanx-store`.
2. Buka editor kode Worker.
3. Ganti isi kode dengan isi file `worker.js` dari repository ini.
4. Klik Deploy.

## Secrets produksi
Di Worker `yanx-store`, buka Settings → Variables and Secrets. Pada environment Production, pastikan dua item berikut tersimpan sebagai **Secret**:
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_PHONE_NUMBER_ID`

Jangan pernah menaruh nilai token di GitHub atau mengirimkannya lewat chat.

## Pemeriksaan
Buka `https://yanx-store.ikhyanu11.workers.dev/`.
Respons pemeriksaan harus menunjukkan:
- `secrets.accessToken: true`
- `secrets.phoneNumberId: true`

Jika salah satunya `false`, Worker produksi yang sedang berjalan belum menerima Secret tersebut. Mengubah file GitHub saja tidak memperbaikinya.

## Syarat pengiriman WhatsApp
WhatsApp Cloud API juga harus memiliki template yang sudah disetujui:
- `japost_yanx_image`: header IMAGE dan satu parameter BODY.
- `japost_yanx_text`: satu parameter BODY.
- Bahasa template: `id`.

Nomor tujuan Admin sudah ditetapkan di Worker: `6285196322613`.
