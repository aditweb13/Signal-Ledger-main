import {readFile, writeFile} from 'node:fs/promises';
import {posix} from 'node:path';

const files = ['public/app.js', 'demo-transport.mjs', 'research.mjs', 'debate.mjs',
  'desk.mjs', 'evaluation.mjs', 'market.mjs'];
const root = new URL('./', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');
const specifier = name => 'signal-ledger/' + name;

const imports = Object.fromEntries(await Promise.all(files.map(async name => {
  const source = (await read(name)).replace(/^(import .* from )'([^']+)'/gm, (_, statement, dependency) => {
    const target = dependency === './transport.js' && name === 'public/app.js'
      ? 'demo-transport.mjs'
      : posix.join(posix.dirname(name), dependency);
    if (!files.includes(target)) throw new Error('Unavailable demo dependency: ' + dependency);
    return statement + JSON.stringify(specifier(target));
  });
  return [specifier(name), 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')];
})));
const styles = await read('public/style.css');
const html = (await read('public/index.html'))
  .replace('<link rel="stylesheet" href="/style.css">', () => '<style>\n' + styles + '\n</style>')
  .replace('<script type="module" src="/app.js"></script>', () =>
    '<script type="importmap">' + JSON.stringify({imports}) + '</script>\n' +
    '<script type="module">import "' + specifier('public/app.js') + '";</script>')
  .replace('<span id="dataset"></span>', '<span id="dataset">Offline demo</span>');
const target = new URL('Signal-Ledger-Demo.html', root);
await writeFile(target, html);
console.log('Open Signal-Ledger-Demo.html in your browser.');
