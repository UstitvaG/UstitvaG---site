# Astitva's portfolio

A responsive personal portfolio built with plain HTML, CSS, and JavaScript.
There is no package install or build step. Project cards use genuine screenshots
from the deployed applications and link to their repositories and live sites.

## Run locally

Use the VS Code Live Server extension: open this folder, right-click
`index.html`, and choose **Open with Live Server**.

You can also run a local server from this folder with Python:

```text
python -m http.server 8000
```

Visit `http://localhost:8000`.

## Featured projects

- **GB Wind Day-Ahead Procurement Support** — Historical January 2026 GB wind
  forecast and actual-generation analysis using the 11:00 UTC D−1 decision
  cutoff. It is not a live forecast.
- **WaterWatch** — Crowd-reported flood and waterlogging map with severity
  levels and optional photo reports. The deployed page also includes street
  and area search.
- **Todoing** — Task-management frontend connected to a separate Express REST
  API. The frontend is deployed on Vercel and the backend on Zerops.

The preview images are snapshots; selecting a preview or live-demo link opens
the current external deployment. These services may change independently of
this portfolio.

## Coding activity

The coding activity section fetches all-time daily contributions from the
public [TUF Stats heatmap API](https://tuf-stats.tashif.codes/). Total
contributions and active days are calculated from those daily records. The
best streak is shown only when the records reconcile with the API's all-time
totals, date range, and reported streak. Contest participation is fetched from
the documented `/ustitvag/contests` endpoint. Unavailable or unverifiable
statistics are omitted; no example values are used.

## Customize

- Update portfolio copy and project details in `index.html`.
- Replace screenshots in `project-previews/` when the deployed interfaces
  change.
- Adjust the portfolio palette, cards, and responsive layout in
  `portfolio.css`.
