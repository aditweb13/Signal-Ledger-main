# Signal Ledger project instructions

## Working rules

- Use the PromptWaves handbook for competition requirements and PRD.md for product scope. Preserve anonymized company codes and shifted dates. Keep sealed outcomes and post-cutoff data out of forecasts and historical evaluation.
- Use the frozen organizer dataset for market facts. Label synthetic fixtures, scores, and exports as synthetic. Trace claims to exact passages or reproducible price calculations.
- Keep the Bull, Bear, Skeptic, and Judge credentials separate and server-side. Put values in the ignored .env file. Package .env.example without credentials.
- Send agents eligible evidence only. Validate their structured results before display or downstream use. Preserve the numerical forecast and paper portfolio when a feed item is quarantined or the AI provider is unavailable.
- Keep paper trading educational. Preserve the disclosures, risk controls, and reproducible output.
- Run npm test after behavior changes. Verify the CLI export if the dataset, forecast, or portfolio changes. Record live verification separately from mocked verification.
- Update this changelog for every major change to agent behavior, data, scoring, risk, API, UI, or deployment. Record what changed, why, what was verified, and what remains open.

## Major changes

### 2026-12-09

- Built the initial research desk with synthetic data, four-week forecasts, chronological evaluation, a paper portfolio, live shock triage, and JSON export.
- Assigned separate Groq credentials to Bull, Bear, Skeptic, and Judge. Added a shared cooldown after 429 responses. Mocked tests verify role routing and local fallback.
- Added Skeptic cross-examination of the Bull and Bear cases before the Judge decides. The challenge cites a different eligible passage and identifies which case it questions. The API, dashboard, and downloadable analysis include the challenge. Mocked tests verify call order, quote validation, and fallback.

- Added a rubric evaluator, dashboard and JSON report. It compares Brier to an even-odds baseline, checks citation traceability and explanation completeness, verifies quarantine invariance, and checks portfolio constraints. Historical rebalances now use the same stress sizing as current targets. Verified with the synthetic fixture and request-handler tests. Official scoring and live provider behavior remain open.

- Added a cited Judge thesis and counterpoint to the dashboard and analysis export. Added a live Groq smoke command that fails if any stage falls back and reports safe diagnostic codes. Rechecked against the handbook. All four credentials were populated and live requests failed at DNS before authentication in this workspace. Local tests cover the thesis and fallback.

- Configured the local Groq model override to GPT-OSS 120B, raised the completion budget to 2,048 tokens, and selected low reasoning effort for GPT-OSS models to leave room for structured output. All seven automated tests passed. The live smoke attempt used synthetic evidence and failed with ENOTFOUND at all five stages before authentication, so live verification remains open.

- A live Mac smoke run reached Groq for all five stages and accepted four responses. Cross-examination fell back after validation. The prompt now lists allowed passages per target, and smoke output reports a safe validation code if the cross-examination is rejected. A follow-up live smoke run from the Mac Terminal passed all five stages with GPT-OSS 120B and the synthetic fixture. Bull, Bear, Skeptic, cross-examination, and Judge all reported Groq mode with no local fallback.

- Reviewed all eight handbook requirements. Reserved price citation IDs, quarantined ambiguous event matches and multiline instructions, tightened agent evidence instructions and explained shock sizing in the UI. Promoted the previously live-tested GPT-OSS model to the shared default. Nine tests and the synthetic CLI export and evaluator passed. Fresh live smoke requests stopped at DNS in this workspace. Official outcomes and final submission assets remain open.

- Fixed registered shock semantics after a demo exposed zero-beta cancellation. Event impact is now an explicit probability-point scenario applied independently of benchmark sensitivity. Forecast UI reports matched historical win count and the 4/4 prior. Nine previously passing tests plus regression coverage were updated. Official-data calibration and live prompt verification still require the organizer dataset and network-capable runner.

## Open verification

- Official dataset ingestion and sealed scores await the organizer dataset.
- Novel live shock verification still requires a trusted event to be registered. Browser verification remains open because this workspace blocked localhost binding.
