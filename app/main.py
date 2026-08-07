"""Neural Network Architecture Evolution Map — FastAPI application."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
DATA_DIR = BASE_DIR / "data"
FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"

app = FastAPI(
    title="NN Architecture Map",
    description="Interactive map of neural network architecture evolution",
    version="1.0.0",
)

TEAM = [
    "Denis Stepanenko",
    "Daniil Rochev",
    "Polina Pokrovskaya",
    "Anna Zabalueva",
    "Olga Markuze",
    "Aleksei Rodin",
]


@lru_cache(maxsize=1)
def load_catalog() -> dict:
    families = json.loads((DATA_DIR / "families.json").read_text(encoding="utf-8"))
    architectures = json.loads((DATA_DIR / "architectures.json").read_text(encoding="utf-8"))
    edges = json.loads((DATA_DIR / "edges.json").read_text(encoding="utf-8"))
    mechanisms = json.loads((DATA_DIR / "mechanisms.json").read_text(encoding="utf-8"))

    family_by_id = {f["id"]: f for f in families}
    arch_by_id = {a["id"]: a for a in architectures}

    for arch in architectures:
        family = family_by_id[arch["family_id"]]
        arch["family_name"] = family["name"]
        arch["family_abbreviation"] = family.get("abbreviation")
        arch["family_color"] = family["color"]
        arch["incoming"] = []
        arch["outgoing"] = []

    for edge in edges:
        src = arch_by_id[edge["source"]]
        tgt = arch_by_id[edge["target"]]
        kind = edge.get("kind", "direct")
        src["outgoing"].append(
            {
                "id": edge["id"],
                "architecture_id": tgt["id"],
                "architecture_name": tgt["name"],
                "note": edge.get("note", ""),
                "kind": kind,
            }
        )
        tgt["incoming"].append(
            {
                "id": edge["id"],
                "architecture_id": src["id"],
                "architecture_name": src["name"],
                "note": edge.get("note", ""),
                "kind": kind,
            }
        )

    return {
        "families": families,
        "architectures": architectures,
        "edges": edges,
        "mechanisms": mechanisms,
        "family_by_id": family_by_id,
        "arch_by_id": arch_by_id,
        "team": TEAM,
        "year": 2026,
        "version": "v1.0",
    }


@app.get("/api/catalog")
async def api_catalog():
    catalog = load_catalog()
    return {
        "families": catalog["families"],
        "architectures": catalog["architectures"],
        "edges": catalog["edges"],
        "mechanisms": catalog["mechanisms"],
    }


@app.get("/api/meta")
async def api_meta():
    catalog = load_catalog()
    return {
        "team": catalog["team"],
        "year": catalog["year"],
        "version": catalog["version"],
        "app_name": "NN Architecture Map",
    }


@app.get("/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}


@app.get("/")
async def spa_index():
    index = FRONTEND_DIST / "index.html"
    if not index.exists():
        return {
            "detail": "Frontend build not found. Run: cd frontend && npm install && npm run build",
        }
    return FileResponse(index)


if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")


@app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    """Serve SPA routes and static files from the frontend build."""
    if full_path.startswith("api/") or full_path == "health":
        return {"detail": "Not found"}

    candidate = FRONTEND_DIST / full_path
    if candidate.is_file():
        return FileResponse(candidate)

    index = FRONTEND_DIST / "index.html"
    if index.exists():
        return FileResponse(index)

    return {
        "detail": "Frontend build not found. Run: cd frontend && npm install && npm run build",
    }
