/* Жүктөлгөн файлдар (multer → эс тутум → PostgreSQL files таблицасы). */
import multer from 'multer';
import { fail } from '../utils/httpError.js';

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const upload = (maxMb) => multer({ storage: multer.memoryStorage(), limits: { fileSize: maxMb * 1024 * 1024, files: 1, fields: 10 } }).single('file');

/** Сүрөттүн чыныгы түрү файлдын башынан текшерилет (браузер айткан түргө гана ишенбейбиз). */
export function sniffImage(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.toString('ascii', 0, 4) === 'GIF8') return 'image/gif';
  return null;
}

const safeName = (n) => (n || 'file').replace(/[\/\r\n"<>:|?*\x00-\x1f]+/g, '_').slice(-200);

export async function saveFile(q, { ownerId, kind, file, mime }) {
  const r = await q.query('insert into files (owner_id, kind, name, mime, size, data) values ($1, $2, $3, $4, $5, $6) returning id',
    [ownerId, kind, safeName(Buffer.from(file.originalname, 'latin1').toString('utf8')), mime, file.size, file.buffer]);
  return r.rows[0].id;
}

/** Файлды жөнөтөт. download = true болсо, браузер аны ачпай, жүктөп алат (HTML/SVG сайттын ичинде иштебесин). */
export function sendFile(res, f, { download = false, cache = 'private, no-store' } = {}) {
  if (!f) fail(404, 'not_found');
  res.set({ 'Content-Type': download ? 'application/octet-stream' : f.mime, 'Content-Length': f.size, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'Content-Security-Policy': "default-src 'none'; sandbox" });
  res.end(f.data);
}
