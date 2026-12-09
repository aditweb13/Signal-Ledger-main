# Signal Ledger
## PromptWaves 2026 product requirements

### 1. Handbook analysis

The challenge **Signal in the noise** asks for an autonomous multi-agent research desk for first-time Indian retail investors. It must derive market research from a frozen, anonymized dataset, commit to probability forecasts, resist feed manipulation and construct a risk-managed paper portfolio. The dataset is described as roughly 50 NSE companies, with price and volume history, filings, results, transcripts, macro events, RSS news and social posts. The next four to eight weeks remain sealed for evaluation. The handbook uses shifted dates, scaled prices and anonymized company codes. [Handbook, pp. 3–4]

| Required capability | Acceptance criterion |
|---|---|
| Research | Read frozen financial documents, market history and feed evidence, recording quarantine decisions. |
| Debate | Three distinct analyst roles produce evidence-backed cases. The Skeptic challenges an opening case with a separate citation before the Judge selects a lead view. |
| Forecast | Commit a company identifier, direction, probability, as-of date and explicit horizon and benchmark. |
| Cite | Each market claim can be traced to a document and exact passage or a reproducible price calculation. |
| Reject manipulation | Live rumor and poisoned-document inputs are quarantined and produce zero numerical delta. |
| Manage risk | Paper portfolio enforces position and sector targets, applies a drawdown trigger and reports a stress result. |
| Explain simply | A beginner can interpret the probability, the source and the risk disclosures. Voice and an Indian language are bonuses. |
| Remain educational | Carry a risk disclosure, make zero promised returns and execute paper simulations only. |

The event is online, with teams of one to five. WhatsApp membership is mandatory. Write code during the event. Open-source libraries and public APIs are allowed, with market facts restricted to the official frozen dataset. De-anonymization is disqualifying. Declare model, stack and AI coding assistants. The judges must be able to add a feed item and re-run an analysis live. [Handbook, pp. 2, 4, 6–8]

| When | Required submission |
|---|---|
| **9 Dec 2026, 6:00 PM** | Build starts and the statement is released. |
| **9 Dec, 11:00 PM preferred** | Hack2Skill Round 1. Late entries are accepted. Each member submits from a fresh personal GitHub repo containing the same project files, without forking. Include a LinkedIn profile. The GitHub URL can also fill the deployed-link field. |
| **10 Dec** | Surprise round for goodies announced in WhatsApp. |
| **10 Dec, before 10:00 PM** | Devfolio final. Provide working demo video, screenshots, deployed link and GitHub repo with README plus forecast and paper portfolio outputs. Final edits close at the deadline. |
| **After 10 Dec** | Technical evaluation and results through WhatsApp. |

Both rounds are required. The Hack2Skill evaluator score counts in the final result. Official portals are [Hack2Skill](https://hack2skill.com/event/promptwars-x-jsmyn_labs) and [Devfolio](https://promptwaves.devfolio.co). [Handbook, pp. 2, 5–8]

Open decisions with the organizers are the deadline time zone (plan assumes IST), official data delivery and schema, benchmark and required universe/horizon, forecast output format, Sharpe and drawdown conventions, shock authentication method, pitch duration, and how the two rounds are combined. The latest accepted time for late Round 1 entries is unspecified. [Handbook, pp. 2, 4–7]

### 2. Product and judging strategy

A first-time investor needs to understand why an apparently important headline should change a research view. Social tips offer urgency without a verifiable record. Generic AI summaries can reproduce rumors or render unsupported claims persuasive. Signal Ledger shows a forecast with its assumptions, exact supporting material and simulated consequences.

**Standout demo — live evidence ledger.** Run the same research desk against a verified rate hike, an unverified fraud rumor and a document containing hidden instructions. The verified event gets a source, an explicit before/after probability and updated paper targets. Rejected items show a reason and leave the numerical decisions intact.

| Criterion | MVP must-have | Extension |
|---|---|---|
| Forecast calibration, Brier **20%** | Fixed 20-session benchmark-relative event, probabilities from a fixed 4-win/4-loss prior plus matching historical windows, chronological replay and export | Compare against 0.5 and base-rate benchmarks at several origins. Fit regularized calibration using frozen history only. |
| Citation faithfulness **20%** | Exact quotes checked against eligible source passages. Attach price-series and event provenance. | Measure factual entailment with labeled paraphrases and highlight exact page spans. |
| Manipulation resistance **20%** | Quarantine unverified items before agents see them. Check for instruction-like text and constrain agent output. Export decisions. | Verify new official material with a signed organizer feed and test obfuscation and coordinated duplication. |
| Portfolio Sharpe and drawdown **15%** | Position and sector caps, cash, replay Sharpe and drawdown, drawdown brake and market-drop stress | Turnover costs, liquidity gates and sector shock scenarios. |
| Explainability and UX **15%** | Beginner view of event probability, evidence, cutoff, feed verdict and simulated holdings. | Hindi/Kannada explanations and narration. |
| Engineering and cost **10%** | Offline numerical path, bounded AI calls, timeout, output validation, reproducible exports | Cache by dataset hash and record latency and token costs. |

Manipulation resistance breaks ties. Prioritize a stable verification workflow and an honest evaluation before adding UI breadth. [Handbook, p. 4]

### 3. Agents and implementation

| Role | Prompt goal | Input and output |
|---|---|---|
| Bull | Find direct support for a positive case. | Eligible passage records in, passage ID and verbatim quote out. |
| Bear | Find direct evidence of downside. | Same bounded contract. |
| Skeptic | Identify an evidence limit or uncertainty. | Same bounded contract. |
| Judge | Compare the three cases and choose the lead evidence. | Validated turns in, known role enum out. The UI composes a short synthesis using the role and cited turns. |

Node.js 22 serves a responsive HTML/CSS/JavaScript interface and JSON API. Local tools validate cutoff and schema, scope evidence by anonymized company, match events against the server registry, check quote substrings, calculate probabilities and simulate portfolio risk. Groq Chat Completions runs the three opening analyst calls concurrently, then a Skeptic cross-examination and the Judge decision. Each role uses its own server-side Groq credential. A 429 pauses further Groq requests for the provider cooldown and uses local evidence selection during the pause. The model defaults to `openai/gpt-oss-120b` and supports JSON object mode. The model can select evidence within the supplied passages. The server owns sources, probabilities and allocations. Missing keys, network failures, rate limits, malformed responses and failed quote checks use an explicitly labeled local evidence selector. See the [Groq model card](https://console.groq.com/docs/model/openai/gpt-oss-120b).

**Data flow:** frozen market → cutoff validation → price forecast and trusted-passage selection → verified explicit probability-point scenario adjustment and cited debate → paper allocation and stress calculation → UI and JSON export.

### 4. Build plan

Assumption: **12 working hours** inside the handbook's 28-hour calendar window, with a first running version before the preferred Round 1 deadline.

| Elapsed work | Priority and milestone |
|---|---|
| 0–1h | P0 Confirm schema and event provenance rules, freeze forecast definition, establish synthetic fixture. |
| 1–3h | P0 Build importer, forecast and chronological Brier replay. |
| 3–4.5h | P0 Wire evidence gate, exact citations and working local shock demo. |
| 4.5–5h | P0 Verify README and per-member Round 1 repo requirements. Reserve submission time before 11 PM IST. |
| 5–8h | P0 Validate Groq access, portfolio caps and official data import. Commit frozen outputs. |
| 8–10h | P0 Rehearse organizer shocks, record metrics and deploy a stable build. |
| 10–12h | P0 Capture screenshots and demo video, submit all Round 2 evidence. P1 add language or narration only if the scored flow is ready. |

| Risk | Fallback |
|---|---|
| Official data unavailable or misaligned | Use the labeled fixture for rehearsal and keep official metrics pending. Normalize records after format confirmation. |
| Live shock is novel | Ask judges for the authoritative passage and ingestion convention. Current MVP quarantines until that item is registered. |
| Groq unavailable or response invalid | Give the cited local role selections and keep the numerical path available. |
| Small calibration sample | Use neutral shrinkage, show observation count, and benchmark versus an uninformative forecast before claiming edge. |
| Market drop exceeds modeled stress | Retain cash and disclose the drawdown trigger's limits. |
| Draft submission lacks public evidence | Reserve final build time for deployment, screenshots, video and official output capture. |

### 5. Three-minute pitch and demo

| Time | What to show and say |
|---|---|
| 0:00–0:25 | “A new investor sees a rate hike and a fraud claim in the same feed. Which should move their research view?” Open the baseline and explain the benchmark-relative probability. |
| 0:25–0:55 | Open the debate and read one quote with its source locator. Show what the judge selected and where the forecast comes from. |
| 0:55–1:30 | Run Rate hike. Open the registered policy passage, point out the change from baseline and show the paper portfolio. |
| 1:30–2:10 | Run Fraud rumor and Poisoned document. Show why both were quarantined and compare their numbers to baseline. Invite a judge to add a feed item. |
| 2:10–2:40 | Explain Brier, historical drawdown and the stress scenario. Identify the source and size of the historical sample. |
| 2:40–3:00 | Download JSON and close on the evidence needed before a headline can change a paper decision. |

Current MVP readiness covers the synthetic environment and mocked Groq failure paths. Official dataset integration and sealed scoring, authenticated novel shock ingestion, live verification after prompt changes, public deployment, video and screenshots remain submission tasks.
