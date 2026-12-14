'use strict';
const { createServer } = require('node:http');
const port = Number(process.env.PORT || 3210);
const db = new Map(Array.from({ length: 13 }, (_, i) => {
  const id = i + 1;
  return [id, { id, title: i % 2 ? `Desk lamp ${id}` : `Phone stand ${id}`,
    category: 'accessories', price: 5 + id, stock: 10 + id, rating: 4, description: 'Synthetic demo product' }];
}));
let nextId = db.size + 1;
const send = (res, code, body) => res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
const valid = (body, partial) => body && typeof body === 'object' && !Array.isArray(body)
  && ['title', 'price', 'category'].every(key => (partial && !Object.hasOwn(body, key)) || (
    key === 'price' ? typeof body[key] === 'number' && Number.isFinite(body[key]) && body[key] >= 0
                    : typeof body[key] === 'string' && body[key].trim().length > 0));
const fields = body => Object.fromEntries(['title', 'price', 'category'].filter(key => Object.hasOwn(body,key)).map(key => [key, body[key]]));
const server = createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  const method = req.method;
  if (method === 'GET' && pathname === '/health') return send(res, 200, { ok: true });
  if (method === 'GET' && ['/products','/products/search'].includes(pathname)) {
    const limit = Number(searchParams.get('limit') ?? 10);
    const skip = Number(searchParams.get('skip') ?? 0);
    if (!Number.isInteger(limit) || limit < 1 || !Number.isInteger(skip) || skip < 0)
      return send(res, 400, { message: 'Invalid pagination' });
    const q = (searchParams.get('q') ?? '').toLowerCase();
    const all = [...db.values()].filter(p => pathname !== '/products/search' || p.title.toLowerCase().includes(q));
    return send(res, 200, { products: all.slice(skip, skip + limit), total: all.length, skip, limit });
  }
  const match = /^\/products\/(\d+)$/.exec(pathname);
  const id = match ? Number(match[1]) : null;
  const current = db.get(id);
  const create = method === 'POST' && pathname === '/products/add';
  if (!create && !current) return send(res, 404, { message: 'Product not found' });
  if (method === 'GET') return send(res, 200, current);
  if (method === 'DELETE') {
    db.delete(id);
    return send(res, 200, { ...current, isDeleted: true, deletedOn: new Date().toISOString() });
  }
  if (create || method === 'PUT' || method === 'PATCH') {
    let body;
    try {
      let raw = '';
      for await (const chunk of req.setEncoding('utf8')) {
        raw += chunk;
        if (raw.length > 16384) { send(res, 413, { message: 'Body too large' }); return; }
      }
      body = JSON.parse(raw);
    } catch { return send(res, 400, { message: 'Invalid JSON' }); }
    if (!valid(body, method === 'PATCH')) return send(res, 400, { message: 'Invalid product fields' });
    const defaults = { stock: 0, rating: 0, description: '' };
    const product = { ...(method === 'PATCH' ? current : defaults), ...fields(body), id: create ? nextId++ : id };
    db.set(product.id, product);
    return send(res, create ? 201 : 200, product);
  }
  send(res, 405, { message: 'Method not allowed' });
});
server.listen(port, '127.0.0.1', () => console.log(`Mock products API: http://127.0.0.1:${port}`));
