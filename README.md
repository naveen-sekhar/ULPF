# ULPF — Universal Log Pre-processing Framework

Enterprise SOC-style prototype for vendor-agnostic log ingestion → OCSF normalization → ML anomaly detection.

![Stack](https://img.shields.io/badge/FastAPI-009688?style=flat) ![React](https://img.shields.io/badge/React-149eca?style=flat) ![OCSF](https://img.shields.io/badge/OCSF-1.3.0-0f766e?style=flat)

## Run — Docker (preferred)
```bash
docker compose up --build
# web: http://localhost:3000  api: http://localhost:8000
```

## Run — Local (no Docker)
```bash
pip install -r backend/requirements.txt
python -m uvicorn app:app --app-dir backend --port 8000 --reload

# second terminal
npm --prefix frontend install
npm --prefix frontend run dev
# http://localhost:5173
```

## Demo
- 50,842 pre-seeded events, 7 Drain3 templates, 6 sources
- Upload `.log/.txt/.json/.csv` or paste raw logs on **Ingestion** — pipeline animates 10 stages, real SHA-256, real parsing
- **Events** → click row for raw vs OCSF drawer → **Traceability** for full provenance chain
- **Templates / Field Mapping / Analytics / System** fully interactive
- Reset via header button or `POST /api/reset`

## Pipeline
Log Sources → Ingestion API (FastAPI) → Kafka/Redpanda → MinIO (Immutable Raw Store, SHA-256) → Drain3 → Semantic Mapping → OCSF 1.3.0 → Isolation Forest → Dashboard

## Sample Logs
`sample_logs/` — firewall.log, ids_cef.log, vpn.json, proxy.csv

## API
`GET /api/overview /api/events /api/templates /api/mappings /api/analytics /api/trace/{id} /api/sources`
`POST /api/ingest (multipart: file|raw_text, source, format) /api/sources /api/reset`
