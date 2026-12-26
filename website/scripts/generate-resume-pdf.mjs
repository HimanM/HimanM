import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'out');
const outPdf = path.join(outDir, 'resume.pdf');
const publicPdf = path.join(root, 'public', 'resume.pdf');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
};

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'No Chrome/Chromium binary found. Set CHROME_PATH or install Google Chrome/Chromium to generate resume.pdf.'
  );
}

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');

function startStaticServer(directory) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (basePath && (urlPath === basePath || urlPath.startsWith(`${basePath}/`))) {
        urlPath = urlPath.slice(basePath.length) || '/';
      }
      let filePath = path.join(directory, urlPath === '/' ? 'index.html' : urlPath);

      if (!filePath.startsWith(directory)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      } else if (!existsSync(filePath) && existsSync(`${filePath}.html`)) {
        filePath = `${filePath}.html`;
      }

      if (!existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': mimeTypes[ext] || 'application/octet-stream',
        Connection: 'close',
      });
      res.end(readFileSync(filePath));
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Failed to bind local static server port'));
        return;
      }
      resolve({ server, port: address.port });
    });
  });
}

function countPdfPages(pdfBuffer) {
  const matches = pdfBuffer.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

async function main() {
  if (!existsSync(path.join(outDir, 'resume.html'))) {
    throw new Error('Missing website/out/resume.html. Run "npm run build" first.');
  }

  const chrome = findChromeBinary();
  const { server, port } = await startStaticServer(outDir);
  const url = `http://127.0.0.1:${port}${basePath}/resume.html`;

  try {
    await execFileAsync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-extensions',
        '--disable-background-networking',
        '--no-first-run',
        '--disable-sync',
        '--no-pdf-header-footer',
        `--print-to-pdf=${outPdf}`,
        url,
      ],
      { timeout: 30000 }
    );
  } finally {
    server.close();
  }

  const pdfBytes = readFileSync(outPdf);
  const pageCount = countPdfPages(pdfBytes);
  if (pageCount !== 1) {
    throw new Error(`Expected a 1-page A4 resume PDF, but Chrome generated ${pageCount} page(s).`);
  }

  if (process.argv.includes('--sync-public')) {
    copyFileSync(outPdf, publicPdf);
  }

  console.log(`Generated 1-page A4 resume PDF (${Math.round(pdfBytes.length / 1024)} KB) at ${outPdf}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
