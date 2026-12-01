const J = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const enc = new TextEncoder();
async function sign(env, t) {
  const k = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(t))))).replace(/[^\w]/g, '');
}
const same = (a, b) => a.length === b.length && [...a].reduce((x, c, i) => x | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
async function authed(r, env) {
  if (!env.SESSION_SECRET) return false;
  const m = /(?:^|; )s=(\d+)\.(\w+)/.exec(r.headers.get('cookie') || '');
  return !!m && +m[1] > Date.now() && same(m[2], await sign(env, m[1]));
}
const SET = ['name','initials','available','availability_text','hero','intro','about_bio','about_background','about_interests','about_goals','email','phone','location','instagram','linkedin','site_title','meta_desc','photo','logo','favicon'];
const PF = ['slug','title','category','role','date','venue','summary','description','cover','gallery','hidden'];
const slugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const str = (v, n = 5000) => String(v ?? '').slice(0, n);

async function content(db, all) {
  const w = all ? '' : 'WHERE hidden=0';
  const [s, p, k, i] = await Promise.all([
    db.prepare('SELECT k,v FROM settings').all(),
    db.prepare(`SELECT * FROM projects ${w} ORDER BY pos,id`).all(),
    db.prepare('SELECT * FROM skills ORDER BY pos,id').all(),
    db.prepare(`SELECT * FROM inventory ${w} ORDER BY pos,id`).all()]);
  return { settings: Object.fromEntries(s.results.map(x => [x.k, x.v])), projects: p.results.map(x => ({ ...x, gallery: JSON.parse(x.gallery || '[]') })), skills: k.results, inventory: i.results };
}
function projVals(b, partial) {
  const o = {};
  for (const f of PF) if (!partial || f in b) {
    let v = b[f];
    if (f === 'slug') v = slugify(v || b.title);
    else if (f === 'gallery') v = JSON.stringify((Array.isArray(v) ? v : []).filter(x => /^[\w.-]+$/.test(x)).slice(0, 60));
    else if (f === 'hidden') v = v ? 1 : 0;
    else if (f === 'cover') v = /^[\w.-]*$/.test(v || '') ? v || '' : '';
    else v = str(v, f === 'description' ? 20000 : 300);
    o[f] = v;
  }
  return o;
}

export async function onRequest({ request: r, env, params }) {
  const p = params.path.join('/'), m = r.method, db = env.DB;
  try {
    if (p === 'content' && m === 'GET') return J(await content(db, false));
    if (p === 'inquiry' && m === 'POST') {
      const b = await r.json();
      if (b.website) return J({ ok: true });
      const f = str(b.first, 80).trim(), l = str(b.last, 80).trim(), email = str(b.email, 200).trim(), body = str(b.body, 3000).trim(), type = str(b.type, 40), phone = str(b.phone, 40), date = str(b.date, 20);
      if (!f || !l || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !['Equipment Hire', 'Sound Tech Service', 'Musician Hire'].includes(type) || !body) return J({ error: 'Please fill in the required fields (*) and a valid email address.' }, 400);
      await db.prepare('INSERT INTO inquiries(first,last,email,phone,type,date,body) VALUES(?,?,?,?,?,?,?)').bind(f, l, email, phone, type, date, body).run();
      return J({ ok: true });
    }
    if (p === 'login' && m === 'POST') {
      const b = await r.json();
      if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return J({ error: 'Admin secrets are not configured.' }, 500);
      if (!same(await sign(env, String(b.password || '')), await sign(env, env.ADMIN_PASSWORD))) return J({ error: 'Incorrect password.' }, 401);
      const exp = Date.now() + 7 * 864e5;
      return J({ ok: true }, 200, { 'set-cookie': `s=${exp}.${await sign(env, String(exp))}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800` });
    }
    if (p === 'logout') return J({ ok: true }, 200, { 'set-cookie': 's=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0' });
    if (!p.startsWith('admin/')) return J({ error: 'Not found' }, 404);
    if (!(await authed(r, env))) return J({ error: 'Sign in required.' }, 401);
    const a = p.slice(6).split('/'), id = +a[1];

    if (a[0] === 'content') return J(await content(db, true));
    if (a[0] === 'inquiries') return J((await db.prepare('SELECT * FROM inquiries ORDER BY id DESC LIMIT 100').all()).results);
    if (a[0] === 'settings' && m === 'PUT') {
      const b = await r.json();
      await db.batch(Object.keys(b).filter(k => /^[a-z0-9_]{1,40}$/.test(k)).map(k => db.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, str(b[k]))));
      return J({ ok: true });
    }
    if (a[0] === 'upload' && m === 'POST') {
      const f = (await r.formData()).get('file');
      const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }[f?.type];
      if (!ext) return J({ error: 'Use a JPEG, PNG or WebP image.' }, 400);
      if (f.size > 8e6) return J({ error: 'Image is larger than 8 MB.' }, 400);
      const key = `${crypto.randomUUID()}.${ext}`;
      await env.R2.put(key, f.stream(), { httpMetadata: { contentType: f.type } });
      return J({ key });
    }
    if (a[0] === 'projects') {
      if (a[1] === 'reorder' && m === 'POST') {
        const { ids } = await r.json();
        await db.batch(ids.map((x, i) => db.prepare('UPDATE projects SET pos=? WHERE id=?').bind(i + 1, +x)));
        return J({ ok: true });
      }
      if (m === 'POST') {
        const v = projVals(await r.json(), false);
        if (!v.title.trim() || !v.slug) return J({ error: 'A title is required.' }, 400);
        const pos = ((await db.prepare('SELECT MAX(pos) n FROM projects').first()).n || 0) + 1;
        const ks = Object.keys(v);
        const res = await db.prepare(`INSERT INTO projects(${ks},pos) VALUES(${ks.map(() => '?')},?)`).bind(...ks.map(k => v[k]), pos).run();
        return J({ id: res.meta.last_row_id });
      }
      if (m === 'PUT') {
        const v = projVals(await r.json(), true), ks = Object.keys(v);
        if (!ks.length) return J({ ok: true });
        await db.prepare(`UPDATE projects SET ${ks.map(k => k + '=?')} WHERE id=?`).bind(...ks.map(k => v[k]), id).run();
        return J({ ok: true });
      }
      if (m === 'DELETE') {
        const row = await db.prepare('SELECT cover,gallery FROM projects WHERE id=?').bind(id).first();
        await db.prepare('DELETE FROM projects WHERE id=?').bind(id).run();
        if (row) for (const k of [row.cover, ...JSON.parse(row.gallery || '[]')].filter(Boolean)) await env.R2.delete(k);
        return J({ ok: true });
      }
    }
    if (a[0] === 'inventory') {
      if (a[1] === 'reorder' && m === 'POST') {
        const { ids } = await r.json();
        await db.batch(ids.map((x, i) => db.prepare('UPDATE inventory SET pos=? WHERE id=?').bind(i + 1, +x)));
        return J({ ok: true });
      }
      const b = ['POST', 'PUT'].includes(m) ? await r.json() : {};
      const v = [str(b.name, 150), str(b.price, 40), /^[\w.-]*$/.test(b.image || '') ? b.image || '' : '', b.hidden ? 1 : 0];
      if (m !== 'DELETE' && !v[0].trim()) return J({ error: 'An item needs a name.' }, 400);
      if (m === 'POST') { const pos = ((await db.prepare('SELECT MAX(pos) n FROM inventory').first()).n || 0) + 1; return J({ id: (await db.prepare('INSERT INTO inventory(name,price,image,hidden,pos) VALUES(?,?,?,?,?)').bind(...v, pos).run()).meta.last_row_id }); }
      if (m === 'PUT') { await db.prepare('UPDATE inventory SET name=?,price=?,image=?,hidden=? WHERE id=?').bind(...v, id).run(); return J({ ok: true }); }
      if (m === 'DELETE') { const row = await db.prepare('SELECT image FROM inventory WHERE id=?').bind(id).first(); await db.prepare('DELETE FROM inventory WHERE id=?').bind(id).run(); if (row && row.image) await env.R2.delete(row.image); return J({ ok: true }); }
    }
    if (a[0] === 'skills') {
      const b = ['POST', 'PUT'].includes(m) ? await r.json() : {};
      const vals = [str(b.name, 120), str(b.category, 80) || 'General', str(b.level, 60), str(b.note, 300)];
      if (m !== 'DELETE' && !vals[0].trim()) return J({ error: 'A skill needs a name.' }, 400);
      if (m === 'POST') { const pos = ((await db.prepare('SELECT MAX(pos) n FROM skills').first()).n || 0) + 1; return J({ id: (await db.prepare('INSERT INTO skills(name,category,level,note,pos) VALUES(?,?,?,?,?)').bind(...vals, pos).run()).meta.last_row_id }); }
      if (m === 'PUT') { await db.prepare('UPDATE skills SET name=?,category=?,level=?,note=? WHERE id=?').bind(...vals, id).run(); return J({ ok: true }); }
      if (m === 'DELETE') { await db.prepare('DELETE FROM skills WHERE id=?').bind(id).run(); return J({ ok: true }); }
    }
    return J({ error: 'Not found' }, 404);
  } catch (e) {
    const dup = /UNIQUE/.test(e.message);
    return J({ error: dup ? 'That project address (slug) is already used.' : 'Something went wrong. Try again.' }, dup ? 409 : 500);
  }
}
