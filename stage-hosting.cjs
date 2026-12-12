const { copyFileSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const target = path.join(__dirname, 'public');
mkdirSync(target, { recursive: true });
for (const name of ['index.html', 'caterpro_auth.html', 'firebase-client.js']) {
  copyFileSync(path.join(__dirname, name), path.join(target, name));
}
