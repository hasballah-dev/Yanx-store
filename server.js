import express from 'express';
import japostHandler from './api/japost.js';

const app = express();
const PORT = process.env.PORT || 10000;

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

app.use(express.json({ limit: '5mb' }));

app.get('/', (_req, res) => res.status(200).json({ ok: true, service: 'YANX STORE JAPOST API' }));
app.all('/api/japost', japostHandler);

app.use((err, _req, res, _next) => {
  res.status(err.status || 500).json({
    success: false,
    error: err.type === 'entity.too.large'
      ? 'Gambar terlalu besar. Maksimal 2,8 MB.'
      : 'Server JAPOST mengalami kesalahan.'
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('YANX STORE JAPOST API aktif pada port ' + PORT);
});
