import {debate} from './agents.mjs';
import {evidenceFor} from './desk.mjs';
import {demo, validate} from './market.mjs';

const roles = ['BULL', 'BEAR', 'SKEPTIC', 'JUDGE'];
const missing = roles.filter(role => !process.env['GROQ_API_KEY_' + role]?.trim());
if (missing.length) {
  console.error('Missing Groq credentials for:', missing.join(', '));
  process.exitCode = 1;
} else {
  const statuses = [];
  const market = validate(demo);
  const evidence = evidenceFor(market, market.companies[0].code, market.events[0]);
  const run = await debate(evidence.passages, {diagnostics: event => statuses.push(event)});
  const modes = {...Object.fromEntries(run.turns.map(turn => [turn.role, turn.mode])),
    crossExamination: run.rebuttal?.mode, Judge: run.judgeMode};
  console.log(JSON.stringify({dataset: 'synthetic', modes, statuses}, null, 2));
  if (Object.values(modes).some(mode => mode !== 'Groq')) process.exitCode = 1;
}
