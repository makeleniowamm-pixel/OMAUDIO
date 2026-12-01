export async function onRequestGet({ env, params }) {
  const o = await env.R2.get(params.key.join('/'));
  if (!o) return new Response('Not found', { status: 404 });
  return new Response(o.body, { headers: {
    'content-type': o.httpMetadata?.contentType || 'application/octet-stream',
    'cache-control': 'public, max-age=31536000, immutable', etag: o.httpEtag } });
}
