// A separate, dependency-light distribution for PCs with no registry access.
import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'
import manifest from '../manifest.mjs'
const require = createRequire(import.meta.url),
  esbuild = require('esbuild')
const extra = process.env.NODE_PATH?.split(path.delimiter).filter(Boolean) ?? []
await fs.mkdir('dist/assets', { recursive: true })
await esbuild.build({
  entryPoints: ['src/main.tsx'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  outfile: 'dist/assets/app.js',
  jsx: 'automatic',
  nodePaths: extra,
  legalComments: 'linked',
  define: {
    'process.env.NODE_ENV': '"production"',
    'import.meta.env.PROD': 'true',
    'import.meta.env.BASE_URL': '"./"',
  },
  plugins: [
    {
      name: 'standalone-idb',
      setup(b) {
        b.onResolve({ filter: /^\.\/storage$/ }, () => ({
          path: path.resolve('scripts/storage-native.ts'),
        }))
        b.onLoad({ filter: /style\.css$/ }, async (args) => ({
          contents: (await fs.readFile(args.path, 'utf8')).replace(
            '@tailwind utilities;',
            '',
          ),
          loader: 'css',
        }))
      },
    },
  ],
})
await fs.cp('public', 'dist', { recursive: true })
let html = await fs.readFile('index.html', 'utf8')
html = html
  .replace(
    '<script type="module" src="/src/main.tsx"></script>',
    '<script type="module" src="./assets/app.js"></script>',
  )
  .replace(
    '</head>',
    '<link rel="manifest" href="./manifest.webmanifest"><link rel="stylesheet" href="./assets/app.css"></head>',
  )
await fs.writeFile('dist/index.html', html)
await fs.writeFile('dist/manifest.webmanifest', JSON.stringify(manifest))
const files = [
  './index.html',
  './assets/app.js',
  './assets/app.css',
  './manifest.webmanifest',
  ...manifest.icons.map((i) => './' + i.src),
  './icons/apple.png',
]
const hash = crypto.createHash('sha256')
for (const f of files) hash.update(await fs.readFile(path.join('dist', f)))
const version = hash.digest('hex').slice(0, 16)
await fs.writeFile(
  'dist/sw.js',
  `const prefix='lmt:'+self.registration.scope+':',cacheName=prefix+'${version}',files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
e.respondWith(caches.open(cacheName).then(async c=>{const hit=await c.match(e.request.mode==='navigate'?'./index.html':e.request);return hit||fetch(e.request)}))});`,
)
console.log('Distribuzione generata: ' + version)
const js = await fs.readFile('dist/assets/app.js', 'utf8'),
  css = await fs.readFile('dist/assets/app.css', 'utf8')
const icon = (await fs.readFile('dist/icons/icon-192.png')).toString('base64')
const single = html
  .replace(/<link rel="(apple-touch-icon|manifest)"[^>]*>/g, '')
  .replace('./icons/icon-192.png', 'data:image/png;base64,' + icon)
  .replace(
    '<link rel="stylesheet" href="./assets/app.css">',
    () => '<style>' + css + '</style>',
  )
  .replace(
    '<script type="module" src="./assets/app.js"></script>',
    () =>
      '<script type="module">' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
const notices = await fs.readFile('public/licenses.txt', 'utf8')
await fs.writeFile(
  'Apri-sul-PC.html',
  single.replace(
    '</html>',
    () => '<!--' + notices.replaceAll('--', '- -') + '--></html>',
  ),
)
