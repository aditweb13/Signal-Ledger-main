# Signal Ledger

PromptWaves 2026 entry prototype for **Signal in the noise**. Signal Ledger is an agentic research workflow. On each analysis run, Bull, Bear, and Skeptic agents inspect the eligible evidence, the Skeptic cross-examines an opening case, and a Judge agent chooses the best-supported case. Dataset-dependent calculations, trusted-event checks, and risk controls supply the agents with grounded context and keep numerical outputs reproducible. Results respond to the selected company, source data, and feed item rather than being canned analysis text.

## Run

Requires Node.js 22 or later. There are zero third-party dependencies.

```sh
npm ci
npm test
npm start
```

Open [http://127.0.0.1:3003](http://127.0.0.1:3003). The app opens on a synthetic six-company market and runs the first analysis automatically.

For live AI debate, copy `.env.example` to `.env` if needed and fill in the four private settings, then restart the server.

```dotenv
GROQ_API_KEY_BULL=
GROQ_API_KEY_BEAR=
GROQ_API_KEY_SKEPTIC=
GROQ_API_KEY_JUDGE=
```

Each agent uses its assigned key. Roles with missing keys run locally. Groq enforces organization-wide limits across keys. A 429 pauses new Groq calls for the provider's indicated cooldown (30 seconds when absent) and uses the local fallback during that time. See [Groq rate limits](https://console.groq.com/docs/rate-limits).

The default is `openai/gpt-oss-120b` and `GROQ_MODEL` can override it if your project lacks access. Groq receives selected frozen passages and bounded debate output. Use the hosted model with official passages only if the dataset terms permit it.

The Skeptic reviews the opening cases and cites a different passage for the Judge to consider. The local fallback uses role-based passage selection with the same evidence ledger. The UI labels each agent and judge by execution mode. Forecasts and allocations are computed locally in both modes.

## Run the live shock demo

Select any company, then compare Baseline, Rate hike, Fraud rumor, and Poisoned document. The sample rate hike is registered in the synthetic data. The analysis links its passage and shows the baseline and scenario adjustment. The other two cases are quarantined. Export JSON downloads the full analysis, including all companies and the selected company's ledger.

```sh
node export.mjs --demo > demo-output.json
node export.mjs official-market.json > official-output.json
```

The CLI exports forecasts, portfolio, trust decision, and evaluation metrics. The included JSON is synthetic. Use the official export in the submission once the dataset is available.

## Official dataset adapter

The organizer file schema was unavailable. Normalize the official data to the contract below, preserving company codes, shifted dates, document names and passage locators. Match index and company observations to common sessions using the organizer's missing-data guidance. The importer requires at least 61 aligned sessions and rejects data beyond the declared cutoff. Never place sealed outcomes in the input.

| Field | Contract |
|---|---|
| `name`, `cutoff` | Dataset label and ISO date of the frozen cutoff |
| `index` | Ordered array of `{date, close}` |
| `companies` | Array of `{code, sector, prices}`. Prices are ordered `{date, close, volume}` records aligned to index dates. |
| `passages` | Array of `{id, company, date, source, location, kind, text}`. Company is an anonymized code or `*`. Kinds are filing, transcript, news, social, macro. |
| `events` | Same passage shape, with kind macro and a finite `impact` in [-0.15, 0.15]. Use an authorized primary source. Impact is an explicit probability adjustment in units from -0.15 to +0.15. It is applied directly to the baseline and is not multiplied by benchmark sensitivity. |

```sh
DATASET_PATH=./official-market.json npm start
```

Start with an empty event registry if no authoritative shock material is available. A typed event needs an exact normalized match to a registered ID or passage. New announcements with independently supplied official evidence require adding the vetted event to the dataset and restarting. This MVP does not authenticate a novel live source. The evidence policy quarantines social claims and news without exact primary-text corroboration. Its instruction detection is heuristic. Agents operate on a narrow quote-selection contract and cannot change numerical outputs.

## Forecast and risk semantics

An outcome is the company closing return exceeding the benchmark closing return over 20 sessions. Forecasts use a 4-win, 4-loss prior plus outcomes from matching prior relative-momentum windows. The UI shows the observed wins and sample size. The event scenario adjustment is applied directly to probability, independently of beta, then clamped to [5%, 95%]. The shock adjustment is an explicit scenario assumption in probability units and is shown separately from trailing benchmark sensitivity. It is not an empirical causal estimate. Historical Brier uses completed, non-overlapping windows inside the input history. Sharpe assumes a zero cash rate and annualizes daily returns using 252 sessions. Replay omits costs, liquidity and taxes.

Portfolio targets cap positions at 20% and sectors at 35%. The stress guard scales targets to limit modeled loss to 10% under a uniform 15% stock decline. The historical simulation rebalances every 20 sessions and goes to cash at the first observed drawdown of at least 10%. Caps are target constraints. Between rebalances weights can drift, and a discontinuous price move can breach the drawdown trigger before liquidation.

## Deployment and disclosure

For a Node host, use `npm start`, set `HOST=0.0.0.0` and let the host supply `PORT`. Keep the four Groq keys in the host's runtime secret settings. For a public deployment with live Groq, apply access controls or provider-level quotas to manage API spend. This prototype has an in-process concurrency cap.

Built with OpenAI Codex as an AI coding assistant. Live debate uses Groq Chat Completions and the runtime model identified above. The app performs no external market lookup and has no brokerage integration. Educational research and simulated trades only. Forecasts are uncertain and losses can exceed modeled limits.

## Rubric evaluation and submission evidence

Run the tests, export the forecasts and portfolio, and generate the local rubric report. The dashboard also has **Run local checks**.

```sh
npm test
node export.mjs --demo > demo-output.json
node evaluate.mjs --demo > demo-evaluation.json
```

Use the normalized organizer dataset path in place of `--demo` for submission outputs. The evaluator exits with code 1 if a local gate fails. Attach the official-data export and evaluation report alongside the README. For Hack2Skill use a separate fresh repository per team member and include the fields required by the handbook. Use the Devfolio checklist in PRD.md for the final round.

| Handbook criterion | Evidence in the report |
|---|---|
| Forecast calibration · 20% | Walk-forward Brier, neutral baseline, skill, reliability bins, weighted calibration error, observation count |
| Citation faithfulness · 20% | Exact quote precision with source locators, opening coverage per company |
| Manipulation resistance · 20% | Known event acceptance and rumor, instruction, and hidden-text quarantine with numerical invariance |
| Portfolio · 15% | Sharpe, drawdown, position and sector caps, cash reconciliation, drawdown brake, stress test |
| Explainability and UX · 15% | Eight structural checks per company, including probability, cutoff, evidence, before/after, uncertainty, and downside |
| Engineering and cost · 10% | Offline execution time, zero provider calls for the local evaluator, regression tests for supported paths |

These are local diagnostics. Citation precision measures exact quote traceability, and explanation completeness measures the presence and consistency of fields. Semantic faithfulness, user comprehension, live provider performance, sealed calibration, and Hack2Skill acceptance require separate evidence.

## Verify live Groq

Run `npm run smoke:groq` from an environment that can reach `api.groq.com`. It loads the four configured roles and sends synthetic passages through the three opening calls, Skeptic cross-examination, and Judge. It prints execution modes and safe status codes and exits nonzero if any stage falls back. Local regression tests and rubric checks run separately.

## What the browser page contains

The dashboard is built from `public/index.html`, `public/style.css`, and `public/app.js`.

- The page header names the product and displays the dataset label and cutoff date.
- The analysis form contains a company selector, a feed item field capped at 1,500 characters, scenario buttons, an analysis status message, and JSON export.
- The rubric section runs the local evaluator and can download its complete JSON report.
- The result panels show the forecast and trust decision, the agent debate, paper portfolio, and full evidence ledger.
- The footer keeps the educational-use and risk disclosure visible.

The JavaScript populates the company list, starts an initial baseline analysis, handles form submissions, builds each result panel, and creates downloadable JSON files in the browser. It inserts source and model text as text nodes, so evidence content is displayed as text rather than interpreted as HTML.

`npm run demo` builds `Signal-Ledger-Demo.html`. The builder in `build-demo.mjs` embeds the CSS and converts the application's JavaScript modules into data URLs referenced by an import map. This lets the standalone demo run from a local file without starting the web server. The demo transport in `demo-transport.mjs` routes the page's market, analysis, and evaluation requests to the local synthetic fixture. It does not call Groq. Rebuild the HTML after changing the page, styles, or any bundled analysis modules.

The standalone file displays the same interface as the server app, but it always uses the synthetic six-company dataset and local evidence-selection agents. Its forecasts and portfolio still recalculate from the selected company and feed scenario. To see model-generated Groq debate, run the server with valid credentials as described above.

## What happens when an analysis runs

1. **Choose a company and feed item.** The interface submits the selected anonymized company code and feed text.
2. **Validate the feed item.** Empty text is the baseline. Instruction-like or hidden control text is quarantined. Otherwise, the app compares the normalized input against the trusted event IDs and text. It accepts one unique exact registry match. Unmatched or ambiguous text is quarantined.
3. **Build the forecast.** The calculation uses the latest 20-session relative return, finds prior 20-session windows with a matching relative-momentum bucket, and measures how many of those windows later beat the benchmark. The baseline probability is `(4 + matched wins) / (8 + matching windows)`. The prior starts with four wins and four non-wins, so a small historical sample stays closer to 50%.
4. **Apply a registered scenario.** A trusted event's `impact` is an explicit scenario change in probability units. For example, `-0.06` means minus six percentage points. The app adds it to the baseline, rounds to one decimal percentage point in the display, and bounds the result to 5% through 95%. It is a declared what-if input, not an effect learned from the historical data. Benchmark sensitivity is displayed for context, and does not cancel this adjustment.
5. **Select eligible evidence.** Evidence is scoped to the selected company plus market-wide passages. Instruction-like passages and social posts are excluded. News without a matching primary passage is rejected. A verified event passage can be included. The analysis response includes eligible passages and rejected passages with reasons.
6. **Run the debate.** In the server app, Bull, Bear, and Skeptic receive the eligible passages. The Skeptic then challenges one opening case using a different passage. The Judge chooses a lead role from the validated debate. The system checks each quote against the passage text. Missing keys, provider failures, malformed output, or invalid quotes use labeled local evidence selection. In the offline HTML demo, all roles use local evidence selection.
7. **Construct the paper portfolio.** The forecast table feeds the allocation rules. The app caps a single holding at 20%, a sector at 35%, and scales invested exposure to keep the modeled loss under 10% in a uniform 15% market decline. Companies with probabilities at or below 50% are not allocated a long position. Remaining funds appear as cash.
8. **Render and export.** The page displays the probability, source passages, debate, rejected evidence, portfolio, and historical metrics. **Export JSON** downloads the full analysis, including all companies' forecasts. The rubric report has its own JSON download.

A quarantined item leaves the baseline forecasts and portfolio unchanged. A registered shock may alter forecasts and therefore the simulated holdings.

## Understanding the result panels

### Forecast and evidence check

- **Baseline** is the forecast before applying a feed shock.
- **Change** is the event scenario's probability-point adjustment after probability bounds.
- **Probability** is the resulting chance estimate for the specified 20-session outperform event.
- **Matched windows** is the count of past windows whose relative-momentum category matched the current one.
- **Matched wins** is how many of those windows later beat the benchmark.
- **Sensitivity** is a trailing estimate of the company's relationship to daily benchmark moves. It is contextual in the current scenario calculation.
- **Price citation** shows company and benchmark closes at the start and end of the forecast window with a reproducible date range.
- **Verified** means the submitted feed item uniquely matched the app's trusted event registry. It does not independently prove that the event is true.

For example, in the synthetic fixture, B24 has a 40% baseline. Its benchmark sensitivity is 0.00. Event M1 has an explicit -6 percentage-point scenario adjustment, so B24's scenario probability becomes 34%. This is a demo assumption, not a real estimate of the effect of an actual rate increase.

### Research debate

The three analyst agents inspect the current eligible passages and identify direct evidence for different views. Their responses are generated for each analysis request, then checked against the source text. The Skeptic cites a different passage to challenge one opening case. The Judge selects the lead role. The thesis panel presents the selected evidence and a counterpoint. Each role's label states whether it ran through Groq or local fallback.

The agentic workflow is paired with numerical tools. Price history and prior outcomes produce a fresh baseline for the selected company, a trusted event can apply its explicit scenario adjustment, and portfolio rules recalculate holdings from the resulting probabilities. These calculations are data-dependent and reproducible, while the language model handles evidence analysis and debate. The model cannot invent a probability or override portfolio limits. A valid quote establishes that the text occurs in the cited passage. It does not by itself prove that the passage supports the agent's interpretation.

### Paper portfolio

- **Weight** is a fraction of the simulated portfolio assigned to a company.
- **Cash** is the part left unallocated.
- **Drawdown brake** indicates whether historical replay crossed the 10% maximum drawdown threshold and moved the replay to cash.
- **Stress loss** estimates loss if all invested positions fall 15% together.
- **Sharpe** summarizes replay return relative to return variability using a zero cash-rate assumption and 252-session annualization.
- **Maximum drawdown** is the largest historical fall from a previous portfolio peak.
- **Brier** is mean squared error between a forecast probability and the eventual binary outcome. Lower is better. The uninformative 50% reference has a Brier score of 0.25.

The historical metrics are computed from the supplied price history. They are not guarantees of future results. Replay omits transaction costs, taxes, slippage, and liquidity limits. Weights can drift between rebalances, and a sharp move can cross the drawdown threshold before the modeled liquidation.

### Evidence ledger

Every displayed passage includes its ID, source, and location. Rejected passages list the source locator and rejection reason. The ledger lets a reviewer trace what evidence was eligible for the debate. It does not replace checking a source's surrounding context.

### Rubric evaluation

The local report checks six implementation gates: forecast replay, exact located debate quotes, manipulation scenarios, a registered shock, portfolio constraints, and required explanation fields. It also reports Brier calibration, citation coverage, manipulation results, and portfolio statistics.

A passing gate means the code met its stated local check on the dataset used. Synthetic fixture results are for testing and rehearsal. They are not organizer scores, a semantic audit of every claim, or evidence of performance on sealed outcomes.

## Important project files

| File | Purpose |
|---|---|
| `public/index.html` | Semantic page structure and dashboard sections. |
| `public/style.css` | Responsive layout, typography, colors, forms, tables, and status styling. |
| `public/app.js` | Browser behavior, form handling, result rendering, and JSON downloads. |
| `Signal-Ledger-Demo.html` | Generated standalone browser demo with embedded styles and modules. |
| `build-demo.mjs` | Generates the standalone HTML from the page, style, and application modules. |
| `demo-transport.mjs` | Provides local market, analysis, and evaluation calls for the standalone demo. |
| `market.mjs` | Synthetic market fixture, schema validation, and instruction-pattern detection. |
| `desk.mjs` | Forecasting, event verification, evidence filtering, portfolio construction, and historical replay. |
| `debate.mjs` | Evidence selection, cross-examination, quote checks, and Judge selection logic. |
| `agents.mjs` | Groq request configuration, per-role keys, timeouts, provider cooldown, and local fallback wiring. |
| `research.mjs` | Shared analysis flow used by server and local demo transport. |
| `evaluation.mjs` | Local rubric evaluation and explanation checks. |
| `server.mjs` | HTTP server and JSON endpoints for the full application. |
| `export.mjs` | Command-line forecast and portfolio JSON export. |
| `evaluate.mjs` | Command-line rubric report generation. |
| `smoke-groq.mjs` | Live Groq check that fails when an agent stage falls back. |
| `desk.test.mjs`, `evaluation.test.mjs`, `server.test.mjs` | Regression tests for calculations, evaluation, and server request handling. |
| `AGENTS.md` | Project constraints, verification notes, and major-change log. |
| `PRD.md` | Product scope, competition criteria, architecture, and demo plan. |

## Limitations and competition checklist

- The included six-company fixture, passages, prices, event, scores, and JSON exports are synthetic. Do not present them as organizer data or official performance.
- The event `impact` is manually supplied scenario sizing. The current code does not estimate the causal effect of a macro announcement from historical examples.
- The instruction detector uses patterns and Unicode normalization. It is a defensive filter, not a guarantee against every prompt-injection technique.
- Quote validation checks exact substring presence and source metadata. It does not prove semantic entailment.
- A novel shock is quarantined until an authorized event is added to the trusted registry. The current app does not authenticate a new source or ingest a signed live organizer feed.
- Historical Brier and portfolio metrics can be unstable with a small dataset. The sealed evaluation period must remain outside the input.
- The handbook requires a live judge-entered feed item and rerun, a declared model, stack, and AI coding assistant, educational disclosures, and paper trading only.
- Round 1 requires each member to submit from their own fresh GitHub repository with the same project files and no fork. The GitHub URL can be entered as the deployed link, and each member supplies their LinkedIn profile.
- The final Devfolio submission requires a working demo video, screenshots, deployed link, GitHub repository, README, forecast output, and paper portfolio output. The official WhatsApp group is required for event communication and the surprise round.
- No software feature guarantees a hackathon win. The strongest evidence will come from the organizer dataset, clean live-shock behavior, a deployed rehearsal, and an understandable demo.
