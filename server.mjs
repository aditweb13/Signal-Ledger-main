import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {demo, validate} from './market.mjs';
import {analyze, marketSummary} from './research.mjs';
import {debate} from './agents.mjs';
import {evaluate} from './evaluation.mjs';

const datasetPath = process.env.DATASET_PATH;
const data = validate(datasetPath ? JSON.parse(await readFile(datasetPath, 'utf8')) : demo);
const fixture = !datasetPath;
const assets = {'/': ['index.html','text/html'], '/app.js': ['app.js','text/javascript'], '/transport.js': ['transport.js','text/javascript'], '/style.css': ['style.css','text/css']};

function send(res, status, contentType, body) {
  res.writeHead(status, {'content-type': contentType + '; charset=utf-8', 'cache-control': 'no-store',
    'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'; object-src 'none'; frame-ancestors 'none'"});
  res.end(body);
}
const json = (res, status, body) => send(res, status, 'application/json', JSON.stringify(body));

async function readRequest(req) {
  let length = 0;
  const chunks = [];
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 8192) return null;
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
let active = 0;
let evaluation;
export async function handleRequest(req, res) {
  const path = req.url;
  try {
    if (req.method === 'GET' && Object.hasOwn(assets, path)) {
      const [file, type] = assets[path];
      return send(res, 200, type, await readFile(new URL('./public/' + file, import.meta.url), 'utf8'));
    }
    if (req.method === 'GET' && path === '/api/evaluation') {
      evaluation ??= await evaluate(data, {fixture});
      return json(res, 200, evaluation);
    }
    if (req.method === 'GET' && path === '/api/market') {
      return json(res, 200, marketSummary(data, fixture));
    }
    if (req.method === 'POST' && path === '/api/analyze') {
      const body = await readRequest(req);
      if (!data.companies.some(c => c.code === body?.company) ||
        typeof body.feed !== 'string' || body.feed.length > 1500) {
        return json(res, 400, {error: 'Select a company and limit feed text to 1,500 characters.'});
      }
      if (active >= 3) return json(res, 429, {error: 'Research desk is busy. Try again shortly.'});
      active++;
      try {
        return json(res, 200, await analyze(data, body, {fixture, discuss: debate}));
      } finally {
        active--;
      }
    }
    return json(res, 404, {error: 'Resource unavailable.'});
  } catch (error) {
    const invalid = error instanceof SyntaxError;
    if (!invalid) console.error('Request failed:', error.name);
    return json(res, invalid ? 400 : 500, {error: invalid ? 'Invalid JSON.' : 'Analysis could not be completed.'});
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer(handleRequest);
  const port = Number(process.env.PORT || 3003);
  const host = process.env.HOST || '127.0.0.1';
  server.on('error', error => {
    console.error('Signal Ledger could not listen on %s:%s (%s).', host, port, error.code ?? error.name);
    if (error.code === 'EPERM' || error.code === 'EACCES') {
      console.error('To open the synthetic dashboard without a listener, run npm run demo and open Signal-Ledger-Demo.html.');
    }
    process.exitCode = 1;
  });
  server.listen(port, host, () => console.log('Signal Ledger listening:', server.address()));
}
