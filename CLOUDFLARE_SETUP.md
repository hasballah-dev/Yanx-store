# Setup Cloudflare Workers — JAPOST YANX STORE

## File yang sudah disiapkan
- `worker.js`: API JAPOST Cloudflare Workers.
- `wrangler.toml`: nama Worker dan konfigurasi dasar.

## Deploy gratis
1. Masuk ke https://dash.cloudflare.com/ lalu buka **Workers & Pages**.
2. Pilih **Create application** → **Import a repository** / **Connect GitHub**.
3. Izinkan Cloudflare mengakses repository **hasballah-dev/Yanx-store**.
4. Pilih branch **main**. Pastikan konfigurasi memakai `wrangler.toml` di root repository, lalu deploy Worker bernama `yanx-store-japost-api`.
5. Setelah deploy, Cloudflare memberikan alamat `https://...workers.dev`. Simpan alamat itu.

## Rahasia WhatsApp (jangan dimasukkan ke GitHub)
Di pengaturan Worker, buka **Settings → Variables and Secrets** lalu tambahkan sebagai **Secret**:
- `WHATSAPP_ACCESS_TOKEN` — token akses WhatsApp Cloud API dari Meta.
- `WHATSAPP_PHONE_NUMBER_ID` — Phone Number ID dari WhatsApp Cloud API.

Variabel non-rahasia sudah disediakan di `wrangler.toml`:
- Admin: `6285196322613`
- API version: `v25.0`
- Template gambar: `japost_yanx_image`
- Template teks: `japost_yanx_text`
- Bahasa template: `id`

## Penting sebelum JAPOST aktif
1. Di Meta WhatsApp Manager, buat dan tunggu persetujuan template `japost_yanx_image` dengan header IMAGE dan satu variabel BODY `{{1}}`.
2. Buat template `japost_yanx_text` dengan satu variabel BODY `{{1}}`.
3. Pastikan nomor Admin `6285196322613` dapat menerima pesan dari nomor WhatsApp Cloud API.
4. Setelah Worker berhasil deploy, alamat `workers.dev` perlu dipasang ke URL fetch pada `index.html`. Jangan mengira API sudah aktif sebelum tes kirim berhasil.

**Jangan kirim token rahasia ke chat atau simpan token di file GitHub.**
