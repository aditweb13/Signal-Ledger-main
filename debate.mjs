const roles = {
  Bull: 'Find evidence for a positive case. Prefer a documented operating improvement and keep its qualifiers. Identify one direct quote and its passage ID.',
  Bear: 'Find evidence for a downside case. Prefer a documented cost, exposure, or deterioration and preserve its time frame. Identify one direct quote and its passage ID.',
  Skeptic: 'Find a limitation or uncertainty in what the evidence actually establishes. Identify one direct quote and its passage ID.'
};

const preferences = {Bull: ['filing','transcript'], Bear: ['transcript','macro'], Skeptic: ['macro','filing']};
function localPick(role, passages, used) {
  const candidates = passages.filter(p => !used.has(p.id));
  const preferred = preferences[role].map(kind => candidates.find(p => p.kind === kind)).find(Boolean);
  const passage = preferred ?? candidates[0] ?? passages[0];
  return passage ? {id: passage.id, quote: passage.text.slice(0, 280).trim()} : null;
}

function checkQuote(pick, passages) {
  const quote = typeof pick?.quote === 'string' ? pick.quote.trim() : '';
  if (quote.length >= 8 && quote.length <= 280 &&
      passages.some(p => p.id === pick.id && p.text.includes(quote))) {
    return {id: pick.id, quote};
  }
}

async function crossExamine(request, turns, passages, diagnostics) {
  const cases = turns.filter(t => t.role !== 'Skeptic' && t.evidence);
  const distinct = cases.filter(t => passages.some(p => p.id !== t.evidence.id));
  if (!distinct.length) return null;
  if (request) {
    try {
      const options = distinct.map(({role, evidence}) => ({
        target: role, openingEvidence: evidence,
        allowedPassages: passages.filter(p => p.id !== evidence.id)
      }));
      const pick = await request('Cross-examination',
        'Cross-examine the opening cases. Choose one option and one of its allowedPassages that challenges its opening evidence. Return a flat JSON object with the string fields target, id and quote. Copy target from the chosen option and id from its allowed passage. Copy 8 to 280 consecutive characters verbatim from that passage text as quote.',
        {options});
      const option = options.find(({target}) => target === pick?.target);
      const evidence = option && checkQuote(pick, option.allowedPassages);
      if (evidence) return {target: option.target, evidence, mode: 'Groq'};
      const code = !option ? 'INVALID_TARGET' : pick.id === option.openingEvidence.id
        ? 'REUSED_OPENING_PASSAGE' : 'INVALID_PASSAGE_OR_QUOTE';
      diagnostics?.({stage: 'Cross-examination', response: 'rejected', code});
    } catch {}
  }
  const target = distinct[0];
  const evidence = localPick('Skeptic', passages.filter(p => p.id !== target.evidence.id), new Set());
  return {target: target.role, evidence, mode: 'Local evidence selection'};
}

export async function runDebate(passages, {requestFor = () => undefined, model = null, diagnostics} = {}) {
  const input = passages.map(({id, kind, text}) => ({id, kind, text: text.slice(0, 2000)}));
  const results = await Promise.all(Object.entries(roles).map(async ([role, instruction]) => {
    const request = requestFor(role);
    if (!request || !passages.length) return {role};
    try {
      const pick = await request(role, instruction + ' Return JSON with id and exact quote of up to 280 characters.', input);
      const evidence = checkQuote(pick, input);
      if (evidence) return {role, pick: evidence, mode: 'Groq'};
    } catch {}
    return {role};
  }));
  const used = new Set();
  const turns = results.map(({role, pick, mode}) => {
    const evidence = pick ?? localPick(role, passages, used);
    if (evidence) used.add(evidence.id);
    return {role, evidence, mode: mode ?? 'Local evidence selection'};
  });
  const rebuttal = await crossExamine(requestFor('Skeptic'), turns, input, diagnostics);
  let lead = turns.find(t => t.evidence)?.role ?? null;
  let judgeMode = 'Local synthesis';
  const judge = requestFor('Judge');
  if (judge && turns.some(t => t.evidence)) {
    try {
      const verdict = await judge('Judge', 'Compare the opening cases and weigh the Skeptic challenge if present. Prefer the case with the most directly relevant evidence. Discount repeated citations and distinguish reported facts from expectations. Return JSON with lead, the role with the strongest direct evidence. Use one of the supplied role names.', {turns, rebuttal});
      if (turns.some(t => t.role === verdict?.lead && t.evidence)) {
        lead = verdict.lead;
        judgeMode = 'Groq';
      }
    } catch {}
  }
  const usedGroq = judgeMode === 'Groq' || rebuttal?.mode === 'Groq' || turns.some(t => t.mode === 'Groq');
  const leadingCase = turns.find(t => t.role === lead);
  const counterpoint = rebuttal?.target === lead ? rebuttal.evidence :
    turns.find(t => t.role !== lead && t.evidence && t.evidence.id !== leadingCase?.evidence?.id)?.evidence;
  const thesis = leadingCase?.evidence ? {lead: leadingCase.evidence, counterpoint: counterpoint ?? null} : null;
  return {turns, rebuttal, lead, thesis, judgeMode, model: usedGroq ? model : null};
}
