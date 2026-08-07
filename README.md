# NN Architecture Map

Interactive educational map of neural network architecture evolution.

The public web app shows a directed graph of architectures by family and time, detail cards, and a mechanisms reference with deep links.

## Stack

- Python 3.11+ — FastAPI API
- React + TypeScript + Vite — frontend
- [Consta UI](https://consta.design/) (`@consta/uikit`) — buttons, search, tabs, sidebar, modals
- Cytoscape.js — interactive graph (styled to match Consta)

## Quick start

### Backend

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend (development)

```bash
cd frontend
npm install
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) (Vite proxies `/api` to FastAPI).

### Production-style (API serves built SPA)

```bash
cd frontend && npm run build
cd .. && source .venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

## Pages

- `/` — interactive architecture map
- `/mechanisms` — mechanisms reference (search + anchors like `/mechanisms#attention`)
- `/api/catalog` — JSON catalog
- `/health` — healthcheck

## Accessibility

- Modals close with **Escape**, the top-right close control, or an outside click
- Keyboard-focusable Consta controls for navigation, search, and actions

## Data

Content lives in `app/data/`:

- `families.json`
- `architectures.json`
- `edges.json`
- `mechanisms.json`

**Run in Colab** buttons are placeholders (`colab_url: null`). Set a URL when a notebook is ready.

## Team

Denis Stepanenko · Daniil Rochev · Polina Pokrovskaya · Anna Zabalueva · Olga Markuze · Aleksei Rodin

Version: **v1.0** · 2026
