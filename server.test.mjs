import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';

delete process.env.DATASET_PATH;
for (const role of ['BULL', 'BEAR', 'SKEPTIC', 'JUDGE']) delete process.env['GROQ_API_KEY_' + role];
const {handleRequest} = await import('./server.mjs');

async function request(method, url, body) {
  const req = Readable.from(body ? [Buffer.from(body)] : []);
  Object.assign(req, {method, url});
  const response = {};
  await handleRequest(req, {
    writeHead(status, headers) { Object.assign(response, {status, headers}); },
    end(text) { response.text = text; }
  });
  return response;
}

test('normal request handler serves the UI and returns analysis for a judge shock', async () => {
  const page = await request('GET', '/');
  assert.equal(page.status, 200);
  assert.match(page.text, /Market Research Desk/);
  const asset = await request('GET', '/app.js');
  assert.equal(asset.status, 200);
  const market = JSON.parse((await request('GET', '/api/market')).text);
  const body = {company: market.companies[0], feed: market.demoEvent};
  const analysis = await request('POST', '/api/analyze', JSON.stringify(body));
  assert.equal(analysis.status, 200);
  const report = JSON.parse(analysis.text);
  assert.equal(report.check.status, 'verified');
  assert.equal(report.debate.turns.length, 3);
  assert.ok(report.debate.rebuttal?.evidence.id);
  assert.ok(report.passages.some(p => p.id === report.debate.thesis.lead.id &&
    p.text.includes(report.debate.thesis.lead.quote)));
  assert.notEqual(report.debate.thesis.counterpoint.id, report.debate.thesis.lead.id);
  assert.ok(report.portfolio.cash >= 0);
  assert.ok(report.portfolio.holdings.every(position => position.weight <= report.portfolio.limits.position));
  assert.ok(Math.abs(report.portfolio.cash + report.portfolio.holdings.reduce((sum, position) => sum + position.weight, 0) - 1) < 1e-8);
  assert.ok(report.assessment.explanation.probabilityDelta <= 0);
  const baseline = JSON.parse((await request('POST', '/api/analyze',
    JSON.stringify({...body, feed: ''}))).text);
  assert.ok(report.forecasts.some((row, i) => row.probability !== baseline.forecasts[i].probability));
  for (const feed of ['Anonymous fraud allegation', 'Unverified report​']) {
    const rejected = JSON.parse((await request('POST', '/api/analyze',
      JSON.stringify({...body, feed}))).text);
    assert.equal(rejected.check.status, 'quarantined');
    assert.deepEqual(rejected.forecasts, baseline.forecasts);
    assert.deepEqual(rejected.portfolio, baseline.portfolio);
  }
  const evaluation = await request('GET', '/api/evaluation');
  assert.equal(evaluation.status, 200);
  assert.equal(JSON.parse(evaluation.text).passed, true);
  const bad = await request('POST', '/api/analyze', '{"company":"X","feed":""}');
  assert.equal(bad.status, 400);
  assert.equal((await request('GET', '/.env')).status, 404);
});
