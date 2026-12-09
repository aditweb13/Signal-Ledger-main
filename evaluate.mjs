import {readFile} from 'node:fs/promises';
import {demo, validate} from './market.mjs';
import {evaluate} from './evaluation.mjs';

const [path] = process.argv.slice(2);
const fixture = !path || path === '--demo';
const data = validate(fixture ? demo : JSON.parse(await readFile(path, 'utf8')));
const report = await evaluate(data, {fixture});
console.log(JSON.stringify(report, null, 2));
if (!report.passed) process.exitCode = 1;
