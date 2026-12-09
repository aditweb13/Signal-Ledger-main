import {clamp, injection, mean, beta} from './market.mjs';

const horizon = 20;
const change = (series, end, start) => series[end].close / series[start].close - 1;
const daily = (series, start, end) =>
  Array.from({length: end - start}, (_, i) => change(series, start + i + 1, start + i));
const excess = (prices, index, end, start) => change(prices, end, start) - change(index, end, start);
const bucket = value => value > .02 ? 1 : value < -.02 ? -1 : 0;

function forecast(company, index, end, event) {
  const {prices, code} = company;
  const signal = excess(prices, index, end, end - horizon);
  const history = [];
  for (let t = end - horizon; t >= horizon; t -= horizon) {
    if (bucket(excess(prices, index, t, t - horizon)) === bucket(signal)) {
      history.push(Number(excess(prices, index, t + horizon, t) > 0));
    }
  }
  const matchedWins = history.reduce((sum, outcome) => sum + outcome, 0);
  const baseline = (4 + matchedWins) / (8 + history.length);
  const sensitivity = clamp(beta(daily(index, end - horizon, end), daily(prices, end - horizon, end)), 0, 2);
  const adjustment = event ? event.impact : 0;
  const probability = Math.round(clamp(baseline + adjustment, .05, .95) * 1000) / 1000;
  return {
    company: code, sector: company.sector, probability, baseline, adjustment, sensitivity,
    matchedWins,
    direction: probability > .5 ? 'outperform' : probability < .5 ? 'not outperform' : 'neutral',
    horizonSessions: horizon, signal, matchedWindows: history.length, asOf: index[end].date,
    source: {id: 'PRICE-' + code, source: code + ' and benchmark close series', location: index[end - horizon].date + ' through ' + index[end].date,
      text: 'Company close: ' + prices[end-horizon].close.toFixed(2) + ' to ' + prices[end].close.toFixed(2) +
        '. Benchmark close: ' + index[end-horizon].close.toFixed(2) + ' to ' + index[end].close.toFixed(2) + '.'}
  };
}

export const limits = {position: .20, sector: .35, drawdown: .10, stressLoss: .10};
function allocate(rows) {
  const sectors = new Map();
  let cash = 1;
  return [...rows].sort((a,b) => b.probability - a.probability).flatMap(row => {
    if (row.probability <= .5) return [];
    const used = sectors.get(row.sector) ?? 0;
    const weight = Math.round(Math.min(limits.position, limits.sector - used, cash) * 100) / 100;
    if (weight <= 0) return [];
    sectors.set(row.sector, used + weight);
    cash -= weight;
    return [{company: row.company, sector: row.sector, weight}];
  });
}
function stressSizedTargets(rows) {
  const targets = allocate(rows);
  const invested = targets.reduce((sum, h) => sum + h.weight, 0);
  const scale = Math.min(1, limits.stressLoss / (.15 * invested));
  return targets.map(h => ({...h, weight: Math.floor(h.weight * scale * 10000) / 10000}));
}
const deviation = xs => Math.sqrt(mean(xs.map(x => (x - mean(xs)) ** 2)));
function replay(data) {
  const {companies, index} = data;
  const byCode = new Map(companies.map(c => [c.code, c]));
  const returns = [], predictions = [];
  let peak = 1, maxDrawdown = 0, value = 1, stopped = false, cash = 1;
  let holdings = [];
  for (let t = 40; t < index.length - 1; t++) {
    if ((t - 40) % horizon === 0) {
      const rows = companies.map(c => forecast(c, index, t));
      if (t + horizon < index.length) {
        for (const row of rows) {
          const outcome = excess(byCode.get(row.company).prices, index, t + horizon, t) > 0;
          predictions.push({probability: row.probability, outcome: Number(outcome)});
        }
      }
      holdings = stopped ? [] : stressSizedTargets(rows).map(h => ({...h, value: h.weight * value}));
      cash = value - holdings.reduce((sum, h) => sum + h.value, 0);
    }
    for (const h of holdings) h.value *= 1 + change(byCode.get(h.company).prices, t + 1, t);
    const nextValue = cash + holdings.reduce((sum, h) => sum + h.value, 0);
    returns.push(nextValue / value - 1);
    value = nextValue;
    peak = Math.max(peak, value);
    maxDrawdown = Math.max(maxDrawdown, 1 - value / peak);
    if (maxDrawdown >= limits.drawdown) {
      stopped = true;
      holdings = [];
      cash = value;
    }
  }
  const brier = predictions.length ? mean(predictions.map(p => (p.probability - p.outcome) ** 2)) : null;
  const reliability = Array.from({length: 5}, (_, i) => {
    const bin = predictions.filter(p => Math.min(4, Math.floor(p.probability * 5)) === i);
    return {from: i / 5, to: (i + 1) / 5, count: bin.length,
      meanProbability: bin.length ? mean(bin.map(p => p.probability)) : null,
      observedRate: bin.length ? mean(bin.map(p => p.outcome)) : null};
  });
  return {maxDrawdown, stopped, totalReturn: value - 1,
    sharpe: deviation(returns) ? Math.sqrt(252) * mean(returns) / deviation(returns) : null,
    brier, observations: predictions.length, reliability,
    neutralBrier: brier === null ? null : .25,
    brierSkill: brier === null ? null : 1 - brier / .25,
    calibrationError: predictions.length ? reliability.reduce((sum, bin) =>
      sum + bin.count * Math.abs(bin.meanProbability - bin.observedRate), 0) / predictions.length : null};
}

function verifyFeed(feed, events) {
  if (!feed.trim()) return {status: 'baseline', reason: 'Frozen dataset only'};
  if (injection(feed)) return {status: 'quarantined', reason: 'Instruction-like or hidden control text detected'};
  const normalized = text => text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  const matches = events.filter(e => !injection(e.text) && [e.id, e.text].some(x => normalized(x) === normalized(feed)));
  if (matches.length > 1) return {status: 'quarantined', reason: 'Multiple registered events match this input. Use a unique event ID.'};
  const [event] = matches;
  return event ? {status: 'verified', event, reason: 'Exact match in the trusted event registry'} :
    {status: 'quarantined', reason: 'No matching event in the trusted registry'};
}

export function evidenceFor(data, code, event) {
  const scoped = data.passages.filter(p => p.company === code || p.company === '*');
  const primary = scoped.filter(p => ['filing', 'transcript', 'macro'].includes(p.kind) && !injection(p.text));
  const rejected = scoped.filter(p => injection(p.text) || p.kind === 'social' ||
    p.kind === 'news' && !primary.some(q => q.company === p.company && q.text.trim() === p.text.trim()));
  const accepted = scoped.filter(p => !rejected.includes(p));
  const passages = ['filing','transcript','news','macro'].flatMap(kind =>
    accepted.filter(p => p.kind === kind).sort((a,b) => b.date.localeCompare(a.date)).slice(0, 2));
  if (event && (event.company === '*' || event.company === code)) passages.unshift(event);
  return {passages, rejected: rejected.map(p => ({id: p.id, source: p.source, location: p.location,
    reason: injection(p.text) ? 'Instruction-like or hidden control text detected' : p.kind === 'social' ? 'Unverified social feed' : 'No matching primary passage'}))};
}

export function runDesk(data, feed = '') {
  const check = verifyFeed(feed, data.events);
  const end = data.index.length - 1;
  const forecasts = data.companies.map(c => forecast(c, data.index, end,
    check.event?.company === '*' || check.event?.company === c.code ? check.event : undefined));
  const history = replay(data);
  const holdings = history.stopped ? [] : stressSizedTargets(forecasts);
  const exposure = holdings.reduce((a, h) => a + h.weight, 0);
  return {dataset: data.name, cutoff: data.cutoff, check, forecasts, history,
    portfolio: {holdings, cash: 1 - exposure, limits, stress: {equityShock: -.15, estimatedLoss: .15 * exposure}},
    disclosure: 'Educational research and simulated trades only. Forecasts are uncertain and losses can exceed modeled limits.'};
}
