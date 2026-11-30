# Health Condition and Diagonists - Clinical Intelligence & Population Analytics Platform

A modern, production-grade clinical triage decision support assistant and population health analytics platform. Transformed from a standalone command-line Python script into a full-stack, responsive, and secure medical intelligence system.

---

## 🌟 Executive Overview & Key Highlights

* **Clinical Triage ML Pipeline:** Dual-model inference utilizing the original **Decision Tree** trajectory paired with an ensemble **Calibrated Random Forest** classifier over **132 clinical symptom features** and **41 disease targets**.
* **Real-time Analytics Engine:** Aggregated KPI metrics, volume trends, diurnal (hourly) patterns, symptom frequency charts, condition distributions, and period-over-period comparisons calculated from stored database consultations.
* **Dual Interaction Paradigms:**
  1. **Clinical Symptom Checker:** Multi-select symptom explorer, duration slider, age stratification, and transparent confidence scoring.
  2. **AI Conversational Assistant:** Guided multi-turn dialogue with typing indicators, audio speech synthesis (browser Web Speech API matching original `pyttsx3` intent), quick reply pills, and inline diagnostic report cards.
* **Audit & Consultation Management:** Searchable, filterable consultation records table with status lifecycle (`unresolved`, `in_progress`, `resolved`), detailed inspection view, and one-click **CSV export**.
* **Medical Safety & Data Integrity:** Strict pseudonymous identifiers (`CNS-YYYYMMDD-XXXX`, `USR-XXXX`), patient consent controls, explicit differentiation between consult volume vs. unique patients, and prominent medical disclaimers.

---

## 🏗️ System Architecture

```
healthcare-chatbot/
│
├── backend/                       # Modern FastAPI Backend
│   └── app/
│       ├── main.py                # App entrypoint, CORS, static SPA mount & routers
│       ├── database.py            # SQLite engine, session management & ORM base
│       ├── models.py              # Consultation database model
│       ├── schemas.py             # Pydantic validation schemas
│       ├── seed_data.py           # Realistic historical consultations seeder
│       ├── ml/
│       │   └── model_service.py   # Decision Tree & RF inference, feature mapping & precautions
│       └── routes/
│           ├── health.py          # /api/health probe
│           ├── symptoms_conditions.py # Taxonomy endpoints (/api/symptoms, /api/conditions)
│           ├── predict.py         # /api/predict triage endpoint
│           ├── chat.py            # /api/chat interactive conversational flow
│           ├── dashboard.py       # /api/dashboard/summary KPIs & distributions
│           ├── analytics.py       # /api/analytics/daily, /symptoms, /predictions
│           └── consultations.py   # /api/consultations, status patch & /export CSV
│
├── frontend/                      # React 19 + TypeScript + Tailwind CSS v4 + Recharts
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/            # Sidebar, Header, Date Filters, Theme toggle
│   │   │   ├── dashboard/         # 8 KPI Cards, Area/Line, Donut & Bar charts
│   │   │   ├── checker/           # Searchable multi-select triage & diagnostic card
│   │   │   ├── chat/              # Chatbot conversation stream, speech synthesis
│   │   │   ├── analytics/         # Population Health audit matrix & comparative trends
│   │   │   ├── consultations/     # Searchable records table, detail modal & CSV export
│   │   │   └── insights/          # Clinical condition taxonomy & model specs
│   │   ├── services/api.ts        # Typed API service client
│   │   ├── types/index.ts         # TypeScript data structures
│   │   └── App.tsx                # Main view router & state container
│   ├── dist/                      # Pre-built production frontend assets
│   └── vite.config.ts             # Vite configuration with @tailwindcss/vite & API proxy
│
├── Data/                          # Original Training.csv, Testing.csv, dataset.csv
├── MasterData/                    # Original symptom_Description.csv, symptom_precaution.csv, Symptom_severity.csv
├── tests/                         # Automated test suite (pytest)
│   └── test_api.py                # 10 integration tests covering all routes
├── chat_bot.py                    # Original legacy script (preserved intact)
├── run_app.py                     # Unified multi-mode application launcher
├── requirements.txt               # Complete Python dependencies
└── .env.example                   # Environment configuration template
```

---

## 🤖 ML Inference & Triage Engine

### 1. Training & Features
- **Feature Space:** 132 binary symptom indicators derived from `Data/Training.csv` (4,920 records).
- **Disease Classes:** 41 prognostic labels (e.g., *Fungal infection, GERD, Diabetes, Hypertension, Bronchial Asthma*).
- **Cross-Validation Accuracy:** 100% on `Data/Testing.csv` (41 test cases).

### 2. Dual-Model Logic
1. **Decision Tree (`DecisionTreeClassifier`):** Recreates the exact branch navigation from the original script to map primary symptoms to target leaf diseases.
2. **Calibrated Random Forest (`RandomForestClassifier`):** Computes smooth multi-class probability estimates without inventing arbitrary numbers.
3. **Characteristic Symptom Overlap:** Calculates overlap ratio against the typical symptom profile from the disease signature matrix (`reduced_data`).
4. **Transparent Confidence Score:**
   $$\text{Confidence} = 0.65 \times P_{\text{RF}}(\text{Disease}) + 0.35 \times \text{Overlap Ratio}$$
   Expressed in clear language rather than claiming false diagnostic certainty.

### 3. Severity & Urgency Index (Preserving Original Formulation)
$$\text{Severity Score} = \frac{\sum \text{Severity}(\text{reported symptoms}) \times \text{Duration (days)}}{\text{Count}(\text{symptoms}) + 1}$$
- **Score > 13:** Flags **"Consultation with a qualified medical doctor is recommended."**
- **Score > 18:** Flags **"Severe presentation: urgent medical consultation advised."**
- **Score ≤ 13:** Flags **"Mild to moderate symptoms: follow recommended precautions and monitor."**

---

## 📊 Population Health & KPI Calculation

All dashboard metrics are computed via dynamic SQL queries on actual stored records in `healthcare.db`:
- **Total Consultations:** Stored records within the selected date range.
- **Consultations Today & Growth:** Current UTC calendar day vs. previous day count with percentage delta.
- **Unique Patients:** Distinct `user_id` pseudonyms to prevent conflating consultation volume with patient prevalence.
- **Symptom Surges & Condition Distributions:** Dynamic counting and percentage calculation across time windows (Today, 7 Days, 30 Days, All Time).
- **Follow-up Rate:** Percentage of consultations moved from `unresolved` to `in_progress` or `resolved`.

---

## 🚀 Quick Start Guide (Windows)

### Prerequisites
- Python 3.10+ (tested with Python 3.11)
- Node.js 18+ & npm (for frontend development)

### 1. Clone & Setup Virtual Environment
```powershell
# Navigate to project folder
cd D:\Project-Mtech\healthcare-chatbot

# Activate virtual environment
.\.venv\Scripts\Activate.ps1

# Install required dependencies
pip install -r requirements.txt
```

### 2. Run the Full-Stack Application (Single Command)
FastAPI automatically serves both the backend API and the compiled React frontend:
```powershell
python run_app.py
```
* **Application Web UI:** [http://localhost:8000/](http://localhost:8000/)
* **Interactive OpenAPI Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
* **ReDoc API Reference:** [http://localhost:8000/redoc](http://localhost:8000/redoc)
* **System Health Check:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

---

## 💻 Frontend Development Mode (Hot-Reloading)

To run the frontend in development mode with instant Vite hot-module replacement:

### Terminal 1: Backend
```powershell
python run_app.py --reload
```

### Terminal 2: Frontend
```powershell
cd frontend
npm.cmd run dev
```
* The Vite dev server will run at [http://localhost:5173/](http://localhost:5173/) with requests to `/api/*` automatically proxied to the backend on port 8000.

---

## 🧪 Automated Testing

An automated integration test suite is included in `tests/test_api.py`. Run tests using `run_app.py`:
```powershell
python run_app.py --test
```
or via pytest directly:
```powershell
pytest tests/test_api.py -v
```

### Test Coverage Highlights:
- ✅ `test_health_check`: Validates model status, feature count (132), and disease count (41).
- ✅ `test_symptoms_list`: Validates 132 symptoms with categories and severity scores.
- ✅ `test_conditions_list`: Validates 41 conditions with descriptions and precaution lists.
- ✅ `test_predict_disease_success`: Validates prediction accuracy, severity scoring, and consent.
- ✅ `test_predict_invalid_symptom`: Validates 422 input validation handling.
- ✅ `test_chat_flow`: Validates multi-step interactive conversation and duration extraction.
- ✅ `test_dashboard_summary`: Validates KPI calculations and date range filters.
- ✅ `test_analytics_daily`: Validates daily trend velocity and 24-hour diurnal volume.
- ✅ `test_consultations_list_and_patch`: Validates pagination and status lifecycle patching.
- ✅ `test_consultations_export_csv`: Validates CSV streaming and anonymized headers.

---

## 📋 Comprehensive API Catalog

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | System health, model readiness & record count |
| `GET` | `/api/symptoms` | Full clinical dictionary of 132 features |
| `GET` | `/api/conditions` | Full taxonomy of 41 conditions with descriptions |
| `POST` | `/api/predict` | Run symptom-based triage assessment |
| `POST` | `/api/chat` | Conversational triage interaction session |
| `GET` | `/api/dashboard/summary` | Filterable KPI cards & distribution summaries |
| `GET` | `/api/analytics/daily` | Longitudinal daily trend & diurnal hourly volume |
| `GET` | `/api/analytics/symptoms` | Aggregated symptom frequency distribution |
| `GET` | `/api/analytics/predictions` | Aggregated condition prediction distribution |
| `GET` | `/api/consultations` | Paginated, searchable consultation audit log |
| `GET` | `/api/consultations/{id}` | Single consultation details |
| `PATCH`| `/api/consultations/{id}` | Update triage follow-up status & notes |
| `GET` | `/api/consultations/export` | Stream anonymized consultation history CSV |

---

## 🛡️ Privacy, Security & Medical Safety Standards

1. **Pseudonymous Identifiers:** No patient names, phone numbers, or emails are stored. Records utilize random identifiers (`CNS-YYYYMMDD-XXXX` and `USR-XXXX`).
2. **Data Collection Consent:** Explicit consent toggle allows users to opt-in or opt-out of persistent recording.
3. **Transparent Probabilities:** The system does not invent artificial certainty. If symptoms partially align, differential diagnoses and symptom overlap counts are explicitly reported.
4. **Clear Attribution:** All population statistics are explicitly labeled as **chatbot user interactions** rather than population epidemiological incidence.
5. **Medical Disclaimers:** Every assessment card, chat summary, and analytics view includes a prominent disclaimer specifying that the system provides automated triage decision support and does not replace professional clinical evaluation or emergency care.

---

## ⚠️ Known Model & Dataset Limitations

1. **Synthetic Training Data Representation:** The underlying dataset (`Training.csv` with 4,920 records) represents distinct binary permutations of symptoms for 41 conditions. Rare diseases or non-binary symptom severities (e.g., mild vs. debilitating headache) are modeled through heuristic severity scores.
2. **Co-morbidities:** The underlying model targets single-disease classification; multiple concurrent independent illnesses require professional differential diagnosis.
3. **Emergency Presentations:** Conditions requiring emergency department care (e.g., acute myocardial infarction, acute anaphylaxis) trigger severity warnings, but the system must not be relied upon to rule out emergencies.
