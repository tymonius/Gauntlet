# Gauntlet Rules Assistant

The unversioned public Rules Arbiter serves the canonical Gauntlet v0.7.2 release. Explicitly versioned older routes remain available for historical and compatibility purposes.

The public widget is framework-free and can be loaded on any Gauntlet browser page. It first tries the configured AI endpoint. The unversioned Worker routes current requests to the v0.7.2 implementation, and browser-side direct source lookup uses the frozen v0.7.2 release corpus when the service is unavailable. The dedicated browser shell source lives under `apps/rules-arbiter/`; widget presentation source lives under `apps/rules-assistant-widget/`. Publication materializes those sources at the stable `/rules-arbiter/` and `/rules-assistant/` URLs.

When a Cloudflare D1 database is attached, the Worker also records live website questions and answers, accepts optional player feedback, and exposes a token-protected review dashboard. The database starts empty. It does **not** import development chats, historical conversations, or curated regression questions.

## Files

The current and candidate Workers import `r13-classification.js`, `v071-gate3-c-remediation.js` and `v071-answer-verifier.js` from [the shared runtime](../packages/rules-arbiter-runtime/). The same filenames here forward exports for the archived v071 Worker and its tests. All three helpers run server-side.

- `../apps/rules-assistant-widget/widget.js` — floating accessible chat panel, anonymous session grouping, feedback controls, and API/fallback orchestration.
- `../apps/rules-assistant-widget/widget.css` — isolated responsive widget styling.
- `../apps/rules-assistant-widget/feedback.css`, answer-presentation assets, and mobile overrides — browser presentation support materialized with the widget.
- `../packages/rules-arbiter-runtime/local-search.js` — canonical generic document builder, retrieval, and lexical-fallback implementation shared by current and versioned corpora. Pages stages this exact implementation to `/rules-assistant/local-search.js`; the repository root file `local-search.js` only forwards exports for the dual-use published corpus loader and historical compatibility imports.
- **Deployment ownership:** the deployed `admin-refinement-worker.js` imports `worker-entry.js`, which also imports the smart/reliable compatibility fallback paths and their shared runtime dependencies. All root `rules-assistant/*.js` modules are watched by the protected Worker deployment and independent live-publication source classifier, so editing a fallback helper cannot silently leave a different bundled version deployed. Protected predeploy validation checks root `.js` syntax and its static dependency/trigger regression.
- `../packages/rules-arbiter-runtime/rules-intelligence.js`, `rules-packets.js`, `rules-deterministic.js`, `rules-plan-enrichment.js`, and `rules-openai.js` — maintained question-analysis, adjudication and model support owned by the shared runtime package; smart/reliable Workers and tooling import the package directly.
- `../packages/rules-arbiter-runtime/rules-status.js` — shared ruling/answer-mode normalization and out-of-scope logic consumed by persistence, smart-worker, and the archived v071 precheck; retain under active shared-runtime ownership.
- `../packages/rules-arbiter-runtime/rules-history.js` — D1 interaction-history helper imported by the smart-worker; shared interaction runtime, owned with persistence and status normalization.
- `../packages/rules-arbiter-runtime/rules-persistence.js` — shared interaction persistence, including version-compatible status/answer-mode storage, used by live and archived Workers. The package has no dependency on Worker entrypoints; its files are watched by protected deployment, independent live publication and historical regression.
- `source-lookup-review.js` — deployed unversioned `/api/source-lookup-review` review-capture handler. It accepts the **current** release from `config/release-lifecycle.json` and preserves already-supported historical v0.7.1 queued records with their original `gameVersion`; unsupported versions are rejected. Browser fallback reports are always recorded as low-confidence `source_lookup` with `model: null`, never as paid AI rulings. [#2032](https://github.com/tymonius/Gauntlet/issues/2032) tracks the previous current-page mismatch. <!-- DOC-HISTORICAL -->
- `v072-release-corpus.js` — current v0.7.2 frozen-release corpus loader and release/deployment validation.
- `worker-entry.js` — routes the unversioned public Rules Arbiter to the current v0.7.2 Worker while preserving explicitly versioned older routes.
- `worker-v072.js` — current v0.7.2 Rules Arbiter Worker.
- `../legacy/rules-assistant/v072-candidate/frozen-sources.mjs` — exact source bytes for the last pre-release candidate, pinned to `config/v072-release-freeze.json` and served by the still-live explicit candidate Worker route. The former live `/game-data/` and Rulebook source URLs are not used to load this versioned corpus. <!-- DOC-HISTORICAL -->
- `../legacy/rules-assistant/v070/` — historical v0.7.0 Worker/corpus source; the current `worker-entry.js` still serves its stable versioned compatibility route.
- `../legacy/rules-assistant/v071/` — historical v071 Worker, frozen release corpus loader, and its version-specific scope precheck; the deployed admin-refinement entrypoint continues to call the precheck through the exact `v071-scope-precheck.js` compatibility export, and `worker-entry.js` preserves the versioned Worker route. <!-- DOC-HISTORICAL -->
- `../legacy/rules-assistant/v062/` — withdrawn published v062 Worker/corpus plus the historical candidate Worker/corpus and deterministic rulings; `worker-entry.js` preserves both explicit historical routes. <!-- DOC-HISTORICAL -->
- `../legacy/rules-assistant/v064/` — superseded v0.6.4 candidate corpus, used for historical Proposal/Territory regression coverage. <!-- DOC-HISTORICAL -->
- `../legacy/rules-assistant/v063/` — historical v063 published Worker/corpus plus the earlier candidate Worker, development corpus, deterministic rulings, candidate entrypoint, and candidate Wrangler config; the current `worker-entry.js` preserves the explicit published v063 compatibility route. <!-- DOC-HISTORICAL -->
- `../legacy/rules-assistant/v060/worker-v060.js` — the original v0.6.0 base Worker, imported by the archived v061 compatibility implementation; retained as a still-routed historical dependency, not as a backend-root active Worker. Its admin-token/CSV exports forward to the maintained admin-owned functions. The old `rules-assistant/worker.js` file is removed; no import shim remains at that root path. <!-- DOC-HISTORICAL -->
- `../legacy/rules-assistant/v061/` — v0.6.1 compatibility Worker; current routing and the maintained shared-runtime helpers still import it for explicitly versioned use. <!-- DOC-HISTORICAL -->
- `../legacy/rules-assistant/v063/v063-last-stand-language.js` — version-specific historical Last Stand publication normalizer, owned alongside the archived v063 corpus; `v063-last-stand-language.js` in this backend root forwards the exact exports to retain existing publication-tool imports. The archived v063 corpus imports its local implementation directly. <!-- DOC-HISTORICAL -->
- `../tools/rules-assistant/admin/` — private review-dashboard composition, review intelligence, incremental export/checkpoint handlers, and related admin tooling served by the Worker. Administrative dashboard, review-export, and review-intelligence regression suites live under `../tools/rules-assistant/admin/tests/` and are executed by the historical-regression CI workflow. The canonical `admin-shared.js` owns bearer-token verification and CSV export formatting for maintained admin endpoints; the archived v060 base Worker imports and re-exports those exact functions for legacy compatibility, rather than serving as the admin utility owner. Production deployment syntax-checks and tests this boundary.
- `../tools/rules-assistant/refinement/` — deterministic triage, scaffold, snapshot, current-validity, and resolution-ledger tooling used by admin refinement workflows and repository scripts. Regression tests live in `../tools/rules-assistant/refinement/tests/` and run explicitly in historical-regression CI.
- `../tools/rules-assistant/qa/qa-semantic-evaluator.js` — maintained semantic QA verdict and evaluator HTTP handler. The deployed Worker retains `qa-semantic-evaluator.js` as an exact re-export shim; the live `/api/qa/semantic-evaluate` endpoint remains operational.
- `../tools/rules-assistant/qa/github-actions-qa-auth.js` — the sole maintained GitHub Actions OIDC authorization policy for the semantic evaluator, current and candidate Workers, versioned compatibility Workers, and admin refinement. This directory retains `github-actions-qa-auth.js` as an exact compatibility re-export. The authorized-workflow allowlist and security semantics remain unchanged.
- `../tools/rules-assistant/qa/evals/` — maintained Rules Arbiter benchmark, regression-replay, player-language, clarification, and correction fixtures consumed by QA scripts/workflows/tests.
- `../tools/rules-assistant/qa/v072-voice-smoke-report.js` — manually approved production voice-smoke case selection and report validation used by the live-QA script/workflow. It is not part of the deployed Worker. Maintained Worker-entry/deployment, historical benchmark, runtime-helper, status, deterministic ruling, semantic-evaluator, fallback, and versioned regression test suites run from `../tools/rules-assistant/qa/tests/`.
- `../artifacts/rules-qa/audits/` — retained historical/manual QA audit reports; evidence, not executable fixture authority.
- `migrations/` — **single transitional location** for the cross-service D1 SQL migration history. The Rules Arbiter and `../workers/playtest-sessions/` both reference these files, with ownership, ordered historical file identities and the one automatic remote migration executor enforced by `../config/shared-d1-schema.json` and `node scripts/validate-shared-d1-schema.mjs`. The Playtest Session deployment workflow applies remote migrations using the Rules Arbiter Wrangler config before deploying the Playtest Worker. Do not edit existing migration bytes or create a second copy; a new migration must be added to the manifest. A future move of this directory must update both Wrangler configs, all direct readers and deployment tests together.
- `wrangler.toml` — Worker deployment configuration.
- Maintained Rules Assistant regression suites live under `../tools/rules-assistant/qa/tests/`, with administrative and refinement tests in their respective `tools/` directories. The backend root retains a small source/QA boundary guard so the existing `test:rules-assistant` command remains runnable, while four known-stale suites remain explicitly quarantined. The historical-regression workflow covers all maintained locations.

## Source policy

For the unversioned public v0.7.2 Rules Arbiter, the governing live corpus is the frozen v0.7.2 release package selected by `config/release-lifecycle.json`, including:

1. `releases/v0.7.2/Gauntlet_v0.7.2_Complete_Rules.md`
2. `releases/v0.7.2/Gauntlet_v0.7.2_Canonical_Data.json`
3. `releases/v0.7.2/Gauntlet_v0.7.2_Manifest.json` and matching source-provenance binding

The model is instructed to use only retrieved passages, apply specific-over-general precedence, distinguish explicit rules from interpretations, and state when the rules do not resolve a question.

Explicit v0.6.1 and v0.6.2 routes intentionally continue to use their matching historical sources. The generic `local-search.js` retains older compatibility defaults; maintained callers must use an explicitly versioned corpus loader rather than relying on those defaults.

## Interaction data

Only live questions submitted through the website AI endpoint are stored. Each successful record includes:

- the player's exact question and the answer returned;
- the rules version, ruling status, confidence, answer mode, and model;
- the exact source citations and excerpts returned with the answer;
- an anonymous browser-tab session ID for grouping follow-up questions;
- optional `Yes`, `Unclear`, or `Incorrect` player feedback;
- review status, issue classifications, notes, resolution, and review history.

The system does not store names, email addresses, raw IP addresses, or user-agent strings. The existing privacy-preserving OpenAI safety identifier is not written to D1.

The curated Rules Assistant tests remain separate from live interaction analytics.

## Static-site integration

Include the stylesheet and module on a page:

```html
<link rel="stylesheet" href="/rules-assistant/widget.css">
<script type="module" src="/rules-assistant/widget.js"></script>
```

The widget defaults to `/api/rules`. To use a separately hosted endpoint, set this before loading the module:

```html
<script>
  window.GAUNTLET_RULES_ASSISTANT_ENDPOINT =
    "https://gauntlet-rules-assistant.example.workers.dev/api/rules";
</script>
```

The corresponding feedback endpoint is inferred automatically by replacing `/api/rules` with `/api/feedback`. It can be overridden explicitly:

```html
<script>
  window.GAUNTLET_RULES_FEEDBACK_ENDPOINT =
    "https://gauntlet-rules-assistant.example.workers.dev/api/feedback";
</script>
```

When the AI endpoint is not reachable, the widget can enter direct source-lookup mode against the current v0.7.2 release corpus. Local source-lookup answers are source-only rather than interpreted rulings, and they are not centrally logged because no server request succeeds.

## Deploying the backend

Install Wrangler and authenticate with Cloudflare:

```bash
npm install --global wrangler
wrangler login
```

From this directory, set required secrets:

```bash
wrangler secret put OPENAI_API_KEY
wrangler secret put SAFETY_ID_SALT
wrangler secret put ADMIN_TOKEN
```

`ADMIN_TOKEN` protects every review and export API. Use a long random value and do not put it in repository files. The dashboard stores it only in the current browser tab's `sessionStorage`.

### Create and attach D1

Create the database:

```bash
wrangler d1 create gauntlet-rules-assistant
```

Cloudflare will return a database ID. Add the following block to `wrangler.toml` using that real ID:

```toml
[[d1_databases]]
binding = "DB"
database_name = "gauntlet-rules-assistant"
database_id = "YOUR_REAL_D1_DATABASE_ID"
migrations_dir = "migrations"
```

Apply the schema:

```bash
wrangler d1 migrations apply gauntlet-rules-assistant --remote
```

The migration creates empty tables. There is intentionally no seed or import step for old Gauntlet chats.

Deploy:

```bash
wrangler deploy
```

Then set `window.GAUNTLET_RULES_ASSISTANT_ENDPOINT` to the deployed Worker URL and confirm that `ALLOWED_ORIGINS` includes the public site origin.

The OpenAI key, admin token, and D1 identifiers belong only in the Worker/Cloudflare configuration. They must never be added to GitHub Pages browser JavaScript, public repository files, or GitHub Actions logs.

## Review dashboard

Open the deployed Worker URL at:

```text
https://YOUR-WORKER.workers.dev/admin
```

Enter `ADMIN_TOKEN` to view:

- totals for all, unreviewed, negative-feedback, unresolved, and low-confidence answers;
- filters for question text, review status, feedback, ruling type, and confidence;
- full question/answer records, exact sources, and session follow-ups;
- classifications for incorrect answers, missing or ambiguous rules, terminology, uncovered interactions, unclear explanations, retrieval failures, and duplicates;
- review notes and resolutions;
- JSON and CSV exports.

The dashboard shell is publicly retrievable, but no interaction data or mutation endpoint is accessible without the admin bearer token. For a larger reviewer group, Cloudflare Access can later be placed in front of `/admin` and `/api/admin/*` as an additional identity layer.

## Local validation

From the repository root:

```bash
npx vitest run rules-assistant/*.test.mjs apps/rules-assistant-widget/*.test.mjs
node scripts/stage-pages-publication.mjs /tmp/gauntlet-pages
python3 -m http.server 8000 --directory /tmp/gauntlet-pages
```

Open `http://localhost:8000/`. The staged preview preserves the production source-to-URL mappings. With no backend configured, direct source lookup should use the release-selected rules sources. Run `wrangler dev` in a second terminal to exercise the Worker behavior locally.

For local D1 testing after the binding is configured:

```bash
wrangler d1 migrations apply gauntlet-rules-assistant --local
wrangler dev
```

## Operational controls

For production, configure an OpenAI project budget and rate limits. The Worker also:

- allows public requests only from configured origins;
- limits question, recent-history, feedback, and review-field sizes;
- disables OpenAI response storage;
- sends a privacy-preserving safety identifier;
- returns only source IDs that were supplied to the model;
- continues answering when D1 logging is unavailable;
- requires a secret bearer token for all review and export APIs; and
- preserves explicitly versioned historical routes alongside the current unversioned v0.7.2 route.
