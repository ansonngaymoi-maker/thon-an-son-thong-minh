import { createClient } from '@supabase/supabase-js';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const stripMarkdown = (str = '') =>
  String(str)
    .replace(/[#*_`>~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extractCleanContentAndImage = (rawContent = '', fallbackImg = '') => {
  let text = String(rawContent || '');
  let foundImg = String(fallbackImg || '').trim();

  if (text.startsWith('__ANN_SCHEDULE__:')) {
    const nl = text.indexOf('\n');
    text = nl === -1 ? '' : text.slice(nl + 1);
  }
  if (text.startsWith('__IS_NEWS__:1\n')) {
    text = text.slice('__IS_NEWS__:1\n'.length);
  }
  if (text.startsWith('__NEWS_IMAGE__:')) {
    const nl = text.indexOf('\n');
    const jsonPart = nl === -1 ? text.slice('__NEWS_IMAGE__:'.length) : text.slice('__NEWS_IMAGE__:'.length, nl);
    text = nl === -1 ? '' : text.slice(nl + 1);
    try {
      const meta = JSON.parse(jsonPart);
      if (meta?.imageUrl && !foundImg) {
        foundImg = String(meta.imageUrl).trim();
      }
    } catch (_) {}
  }

  return { text, foundImg };
};

export default async function handler(req, res) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;

  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'thon-an-son-thong-minh.vercel.app';
  const origin = `${proto}://${host}`;

  const rawParam = String(req.query?.id || req.query?.post || '').trim();
  const rawType = String(req.query?.type || '').trim();

  let parsedTable = rawType;
  let parsedId = rawParam;

  const prefixMatch = rawParam.match(/^(announcements|news|events|digital_albums)-(.+)$/);
  if (prefixMatch) {
    parsedTable = prefixMatch[1];
    parsedId = prefixMatch[2];
  }

  let title = 'Thôn An Sơn – Xã Cam Lộ, Tỉnh Quảng Trị';
  let description = 'Cổng thông tin, thông báo, tin tức và thư viện ảnh Thôn An Sơn, xã Cam Lộ, tỉnh Quảng Trị.';
  let image = `${origin}/logo.png`;
  let targetUrl = `${origin}/`;

  if (parsedId) {
    const postKey = parsedTable ? `${parsedTable}-${parsedId}` : parsedId;
    targetUrl = `${origin}/?post=${encodeURIComponent(postKey)}`;
  }

  if (supabaseUrl && supabaseKey && parsedId) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const candidateTables = parsedTable
        ? [parsedTable, 'announcements', 'news', 'digital_albums', 'events']
        : ['announcements', 'news', 'digital_albums', 'events'];
      const uniqueTables = [...new Set(candidateTables)];

      for (const table of uniqueTables) {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .eq('id', parsedId)
          .maybeSingle();

        if (!error && data) {
          const itemTitle =
            data.title ||
            data.tieu_de ||
            data.name ||
            'Thông tin Thôn An Sơn – Xã Cam Lộ';

          const rawBody =
            data.summary ||
            data.content ||
            data.noi_dung ||
            data.description ||
            description;

          const directImg =
            data.image_url ||
            data.cover_url ||
            data.thumbnail_url ||
            data.image ||
            (Array.isArray(data.photos) && data.photos[0]?.url) ||
            '';

          const { text: cleanBody, foundImg } = extractCleanContentAndImage(rawBody, directImg);
          const cleanDesc = stripMarkdown(cleanBody).slice(0, 180) || description;

          title = `${itemTitle} | Thôn An Sơn – Xã Cam Lộ`;
          description = cleanDesc;
          if (foundImg && /^https?:\/\//i.test(foundImg)) {
            image = foundImg;
          }
          break;
        }
      }
    } catch (_) {
      // Giữ thẻ mặc định nếu truy vấn lỗi
    }
  }

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeImage = escapeHtml(image);
  const safeTarget = escapeHtml(targetUrl);
  const safeShareUrl = escapeHtml(`${origin}${req.url || ''}`);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');

  res.status(200).send(`<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />

    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Thôn An Sơn – Xã Cam Lộ, Tỉnh Quảng Trị" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:url" content="${safeShareUrl}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />

    <meta http-equiv="refresh" content="0;url=${safeTarget}" />
  </head>
  <body style="font-family: system-ui, -apple-system, sans-serif; padding: 24px; text-align: center; color: #1e293b;">
    <p>Đang mở nội dung <strong>${safeTitle}</strong>...</p>
    <p><a href="${safeTarget}" style="color: #15803d; font-weight: 600;">Bấm vào đây nếu trình duyệt không tự chuyển trang</a></p>
    <script>
      window.location.replace(${JSON.stringify(targetUrl)});
    </script>
  </body>
</html>`);
}
