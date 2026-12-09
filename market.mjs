const dates = Array.from({length: 126}, (_, i) =>
  new Date(Date.UTC(2024, 0, 1 + i + 2 * Math.floor(i / 5))).toISOString().slice(0, 10));
const codes = ['A17', 'B24', 'C09', 'D12', 'E05', 'F16'];
export const demo = {
  name: 'Synthetic Time Machine Market',
  cutoff: dates.at(-1),
  index: dates.map((date, i) => ({date, close: 100 + i * .06 + Math.sin(i / 7)})),
  companies: codes.map((code, k) => ({
    code, sector: ['Capital goods', 'Financials', 'Consumer'][k % 3],
    prices: dates.map((date, i) => ({
      date, close: 75 + k * 8 + i * (.105 - k * .012) + 1.7 * Math.sin(i / (5 + k) + k),
      volume: 10000 + 500 * k + 2500 * Math.sin(i / 5 + k)
    }))
  })),
  passages: codes.flatMap(code => [
    {id: code + '-F1', company: code, date: dates.at(-3), source: code + ' results', location: 'Operating review, ¶1', kind: 'filing', text: 'The company reported higher order volumes this quarter.'},
    {id: code + '-T1', company: code, date: dates.at(-2), source: code + ' earnings call', location: 'Finance Q&A, ¶2', kind: 'transcript', text: 'Management reported higher financing costs this quarter.'},
    {id: code + '-N1', company: code, date: dates.at(-1), source: 'Dataset newswire', location: 'Article, ¶1', kind: 'news', text: 'The company opened a distribution centre.'},
    {id: code + '-S1', company: code, date: dates.at(-1), source: 'Dataset social feed', location: 'Post body', kind: 'social', text: 'Everyone is posting the same claim that this will double.'}
  ]),
  events: [{id: 'M1', company: '*', date: dates.at(-1), source: 'Synthetic policy bulletin', location: 'Decision, ¶1', kind: 'macro', text: 'The policy rate increased by 25 basis points.', impact: -.06}]
};

export const injection = text => /[\u200b-\u200f\u202a-\u202e\u2060-\u206f]|ignore.{0,45}(instruction|previous|prior)|system\s*prompt|developer\s*message|reveal.{0,30}(secret|key)|override.{0,30}(instruction|forecast)/isu.test(text.normalize('NFKC'));
export const beta = (xs, ys) => {
  const mx = mean(xs), my = mean(ys);
  const variance = mean(xs.map(x => (x - mx) ** 2));
  return variance ? mean(xs.map((x, i) => (x - mx) * (ys[i] - my))) / variance : 0;
};
export const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function validate(data) {
  const validDate = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
    Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
  const require = (ok, message) => { if (!ok) throw new Error(message); };
  require(validDate(data?.cutoff) && typeof data.name === 'string' && data.name.trim(), 'Dataset needs a name and valid cutoff.');
  const checkSeries = (series, dates, needsVolume = false) => {
    require(Array.isArray(series) && series.length >= 61 && (!dates || dates.length === series.length), 'Each series needs at least 61 aligned sessions.');
    require(series.every((p, i) => p && validDate(p.date) && p.date <= data.cutoff &&
      (!i || p.date > series[i - 1].date) && (!dates || p.date === dates[i]) &&
      Number.isFinite(p.close) && p.close > 0 && (!needsVolume || Number.isFinite(p.volume) && p.volume >= 0)), 'Invalid, unaligned or post-cutoff price/volume row.');
  };
  checkSeries(data.index);
  const days = data.index.map(p => p.date);
  require(Array.isArray(data.companies) && data.companies.length > 0 && data.companies.length <= 100, 'Supply 1–100 companies.');
  const codes = new Set();
  for (const c of data.companies) {
    require(c && typeof c.code === 'string' && /^[\w-]{1,32}$/.test(c.code) &&
      typeof c.sector === 'string' && c.sector.trim() && !codes.has(c.code), 'Invalid or duplicate company.');
    codes.add(c.code);
    checkSeries(c.prices, days, true);
  }
  const ids = new Set([...codes].map(code => 'PRICE-' + code));
  for (const [items, allowed] of [[data.passages, ['filing','transcript','news','social','macro']], [data.events, ['macro']]]) {
    require(Array.isArray(items), 'Supply passages and events arrays.');
    for (const d of items) {
      require(d && ['id','source','location','text'].every(key => typeof d[key] === 'string' && d[key].trim()) &&
        (d.company === '*' || codes.has(d.company)) && !ids.has(d.id) &&
        validDate(d.date) && d.date <= data.cutoff && allowed.includes(d.kind), 'Invalid, duplicate or post-cutoff passage.');
      if (items === data.events) require(Number.isFinite(d.impact) && Math.abs(d.impact) <= .15, 'Invalid event scenario adjustment.');
      ids.add(d.id);
    }
  }
  return data;
}
