# Finance AI Systems Lab

Created by Jakob Rich.

Finance AI Systems Lab is a portfolio application that turns a finance AI dossier into five working software demos. The app focuses on employer-relevant finance AI topics: model-risk scoring, hallucination control, ML leakage review, hedging stress tests, and controlled-corpus RAG.

The demos use simulated inputs, controlled document examples, deterministic scoring, review gates, audit trails, and structured JSON outputs. They are designed to show product thinking, typed logic, explainable workflows, and finance-domain implementation discipline.

## Capability Notice

This is a capability demonstration only. It uses simulated/demo data and controlled document examples. It is not financial, investment, legal, tax, accounting, credit, hedging, regulatory, model-validation, or business-use approval advice.

## Working Demos

| Demo | Focus | What It Demonstrates |
| --- | --- | --- |
| AI Model-Risk Scorecard | Model governance and review workflows | Model-specific weights, weighted scoring, risk thresholds, review gates, audit trail, and structured JSON |
| Financial Hallucination Detector | Finance answer review | Claim extraction, numeric checking, evidence matching, conflicting evidence detection, recommendation gates, and report export |
| Finance ML Leakage Review Lab | Finance ML validation discipline | Time-series validation, look-ahead bias detection, target leakage detection, suspicious performance checks, and backtest inflation simulation |
| Robust Hedging Simulator | Hedge strategy stress testing | Simulated P&L paths, hedge effectiveness, strategy ranking, stress controls, hard-gate overrides, and hedge-risk scoring |
| Multi-Document Finance RAG Demo | Controlled-corpus retrieval | Retrieval ranking, grounding scores, source-quality weighting, review gates, evidence signals, and audit-friendly citations |

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Vitest
- ESLint

## Run Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the app:

```text
http://localhost:3000
```

## Quality Checks

Run lint:

```bash
npm run lint
```

Run TypeScript checks:

```bash
npx tsc --noEmit
```

Run tests:

```bash
npm run test:run
```

Create a production build:

```bash
npm run build
```

## Project Structure

```text
src/app
  Next.js app entry, page shell, and global styles

src/components
  Shared UI and methodology components

src/features
  Five working finance AI demo modules

src/lib
  Shared report schema helpers
```

## Notes For Reviewers

- The app does not call live finance, market, SEC, web, or model APIs.
- Scores and labels are deterministic demo outputs.
- JSON reports are intended to be audit-friendly examples, not formal audit records.
- The RAG demo retrieves from a controlled in-app finance document corpus.
- The ML leakage demo simulates backtest inflation; it does not train or validate a production ML model.
