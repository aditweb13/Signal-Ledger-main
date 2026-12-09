import {runDebate} from './debate.mjs';
import {evidenceFor, runDesk} from './desk.mjs';
import {assessAnalysis} from './evaluation.mjs';

export function marketSummary(data, fixture) {
  return {fixture, name: data.name, cutoff: data.cutoff,
    companies: data.companies.map(({code}) => code), demoEvent: fixture ? data.events[0]?.text ?? null : null};
}

export async function analyze(data, {company, feed}, {fixture, discuss = runDebate}) {
  const result = runDesk(data, feed);
  const evidence = evidenceFor(data, company, result.check.event);
  const debate = await discuss(evidence.passages);
  return {...result, fixture, ...evidence, debate,
    assessment: assessAnalysis(result, company, debate, evidence)};
}
