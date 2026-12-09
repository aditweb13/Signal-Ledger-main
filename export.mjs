import {readFile} from 'node:fs/promises';
import {demo, validate} from './market.mjs';
import {runDesk} from './desk.mjs';

const [path, feed = ''] = process.argv.slice(2);
const fixture = !path || path === '--demo';
const data = validate(fixture ? demo : JSON.parse(await readFile(path, 'utf8')));
console.log(JSON.stringify({fixture, ...runDesk(data, feed)}, null, 2));
