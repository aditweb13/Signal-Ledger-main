import {demo, validate} from './market.mjs';
import {evaluate} from './evaluation.mjs';
import {analyze, marketSummary} from './research.mjs';

const data = validate(demo);
const fixture = true;
let evaluation;

export async function request(path, body) {
  switch (path) {
    case '/api/market': return marketSummary(data, fixture);
    case '/api/evaluation': return evaluation ??= evaluate(data, {fixture});
    case '/api/analyze': return analyze(data, body, {fixture});
    default: throw new Error('Resource unavailable.');
  }
}
