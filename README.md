# OpsSignal — Healthcare Equipment Reliability Intelligence

OpsSignal is an Atlassian Forge app that helps biomedical engineering and facilities teams prioritize healthcare equipment maintenance using illustrative reliability risk scores. It surfaces critical equipment, tracks breakdown and downtime patterns, and creates Jira investigations for follow-up — all inside Jira.

## Hackathon submission

- **Category:** Apps for Specialized Industries (Healthcare)
- **Bonus prizes targeting:**
  - Best Agents (Rovo agent + skill modules)
- **Main product integration:** Jira (via `requestJira`, issue creation, Jira investigations)

## What OpsSignal does

- **Dashboard:** Equipment reliability overview — total equipment, critical/high attention count, overdue maintenance, recorded downtime.
- **Equipment Explorer:** Search and filter equipment by department and risk level. Open a detail drawer to see the full evidence breakdown behind each risk score (overdue PM, recurring breakdowns, downtime, repair duration, criticality, backup availability).
- **Maintenance Schedule:** Track upcoming, overdue, and completed maintenance records.
- **Breakdown Insights:** Breakdown patterns by month, failure category, and department.
- **Jira Investigations:** Create a real Jira issue in project `OPS` for any equipment, labelled `opssignal`, with the full reliability evidence as the issue description.
- **Rovo Agent:** `OpsSignal Equipment Reliability Agent` answers natural-language questions about critical equipment, breakdowns, downtime, and risk scoring.
- **Rovo Skill:** `getEquipmentList`, `getCriticalEquipment`, `getEquipmentById` — invokable tools for other agents.

## Technology

- Atlassian Forge (Custom UI global full page, UI Kit-compatible resolver)
- React + Vite frontend
- Jira REST API via `@forge/bridge` (`requestJira`)
- Forge Rovo agent / skill modules
- Forge MCP server module

## Important disclaimers

- All equipment, maintenance, and breakdown data is **synthetic demonstration data**.
- Reliability scores are **illustrative only** — not clinically validated predictions and not a substitute for professional biomedical engineering review.
- The Jira project `OPS` must exist in the target Jira site for issue creation to work. If it does not exist, the app shows existing investigations or a graceful error.

## Prerequisites

- Atlassian Forge CLI installed and logged in (`forge login`)
- A Jira site (development or production) to install the app on

## Install and deploy

```powershell
# 1. Install dependencies
npm install
cd static/hello-world
npm install
cd ..

# 2. Build the frontend
cd static/hello-world
npm run build
cd ..

# 3. Deploy to production
forge deploy --non-interactive --e production

# 4. Install on your Jira site
forge install --non-interactive --site <YOUR_JIRA_SITE_URL> --product jira --environment production
```

## Submission links

- **Installation link:** Forge app ID `48ec5d17-232f-40a4-b339-a121f31607a6`. Install via `forge install` on your Jira site (see commands above). Custom Forge apps install per-site via the CLI.
- **Demo video:** YouTube video (under 5 minutes) — link to be added before submission.
- **Source code:** Public GitHub repository — link to be added before submission.

## Files to exclude from public repository

Never commit these:
- `.forge/`
- `node_modules/`
- `static/hello-world/build/`
- `.env` files
- Any Forge credentials or API tokens
