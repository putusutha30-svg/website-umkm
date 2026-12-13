import app from './_app.js';

export default function handler(req, res) {
  const rawUrl = req.url || '/api';
  const url = new URL(rawUrl, 'http://localhost');
  const vercelPath = url.searchParams.get('__vercel_path');

  if (vercelPath !== null) {
    url.searchParams.delete('__vercel_path');
    if (
      url.pathname === '/api' ||
      url.pathname === '/api/' ||
      url.pathname === '/api/index' ||
      url.pathname === '/api/index.js'
    ) {
      const cleaned = vercelPath.replace(/^\/+/, '');
      url.pathname = cleaned ? `/api/${cleaned}` : '/api';
    }
    req.url = `${url.pathname}${url.search}`;
  }

  return app(req, res);
}
