const { copyFileSync, mkdirSync, readFileSync, writeFileSync, readdirSync } = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const target = path.join(__dirname, 'public');
mkdirSync(target, { recursive: true });
const pages = ['index.html', 'caterpro_auth.html'];
const allowed = new Set([...pages, 'firebase-client.js']);
if (readdirSync(target).some(name => !allowed.has(name))) {
  throw new Error('Unexpected files in the public directory. Review them before deploying.');
}
copyFileSync(path.join(__dirname, 'firebase-client.js'), path.join(target, 'firebase-client.js'));
for (const name of pages) {
  const html = readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
  // Pin the two authored scripts. User-provided HTML cannot grant itself a matching hash.
  const hashes = Array.from(html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g),
    match => "'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'");
  if (hashes.length !== 2 || /\son\w+\s*="/i.test(html)) throw new Error('Review script policy for ' + name);
  const policy = [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'none'",
    "script-src 'self' https://www.gstatic.com https://www.google.com/recaptcha/ https://www.recaptcha.net/recaptcha/ " + hashes.join(' '),
    "script-src-attr 'none'",
    "connect-src 'self' https://*.googleapis.com https://www.google.com/recaptcha/ https://www.recaptcha.net/recaptcha/ https://www.gstatic.com",
    "frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/ https://www.recaptcha.net/recaptcha/ https://dawat-caterers.firebaseapp.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https://www.gstatic.com"
  ].join('; ');
  const meta = '<meta http-equiv="Content-Security-Policy" content="' + policy + '">';
  writeFileSync(path.join(target, name), html.replace('<head>', '<head>\n' + meta));
}
