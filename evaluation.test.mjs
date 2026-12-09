import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demo, validate} from './market.mjs';
import {evaluate} from './evaluation.mjs';

test('synthetic evaluator passes local gates and accounts for each calibration outcome', async () => {
  const report = await evaluate(validate(demo), {fixture: true});
  assert.equal(report.fixture, true);
  assert.equal(report.passed, true);
  assert.equal(report.calibration.reliability.reduce((n, b) => n + b.count, 0), report.calibration.observations);
  assert.equal(report.calibration.brierSkill, 1 - report.calibration.brier / .25);
  assert.equal(report.citation.precision, 1);
  assert.equal(report.explainability.passedChecks, report.explainability.totalChecks);
  assert.equal(report.manipulation.find(c => c.name === 'Registered shock').changed, true);
});

test('evaluator fails closed when evidence and registered events are missing', async () => {
  const report = await evaluate(validate({...demo, passages: [], events: []}));
  assert.equal(report.passed, false);
  assert.equal(report.gates.citedDebate, false);
  assert.equal(report.gates.registeredShockAvailable, false);
  assert.equal(report.citation.precision, null);
});
