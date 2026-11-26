# Manufacturing Quality Prediction (Injection Molding Quality Predictor)

A full-stack Machine Learning web application for predicting injection molding product quality, explaining model decisions using **SHAP**, recommending optimal process parameters, and exporting analysis reports.

---

## Key Features

- **End-to-End 9-Step Quality Analysis Workflow**
  1. **Upload & Validation**: CSV ingestion with strict schema, column, unit, and range validation.
  2. **Dataset Overview & Preprocessing**: Summary statistics, missing value handling, and duplicate removal.
  3. **Model Training & Benchmarking**: Trains and evaluates 7 ML models (including Random Forest, XGBoost, LightGBM, and CatBoost) with confusion matrices and per-class metrics.
  4. **Real-Time Prediction**: Predicts molding cycle quality class with confidence scores and class probabilities.
  5. **Explainable AI (XAI)**: Uses SHAP (`TreeExplainer`) to show feature-level contributions for each prediction.
  6. **Parameter Optimization**: Recommends parameter adjustments to reach target quality.
  7. **What-If Simulator**: Interactive simulation of molding parameter changes.
  8. **Report Export**: Generates downloadable PDF reports (with charts, confusion matrix, and tables) and CSV exports.
- **Batch Prediction**: Upload multiple molding cycles at once and download predicted results as CSV.
- **Authentication & Analysis History**: JWT-based login with `bcrypt` password hashing and MySQL persistence (`users`, `analyses`, `predictions`).
- **Demo Mode Support**: Frontend can also run standalone in browser demo mode when the backend is not connected.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts, PapaParse, jsPDF |
| **Backend API** | Python, Flask, Flask-CORS, SQLAlchemy, PyJWT, bcrypt |
| **Machine Learning** | scikit-learn, XGBoost, LightGBM, CatBoost, SHAP, pandas, NumPy, joblib |
| **Database** | MySQL (Local or Cloud via `PyMySQL`) |
| **Testing** | PyTest (unit & integration tests), Node built-in test runner (`node --test`) |

---

## Project Structure

```text
├── frontend/             # React + Vite + Tailwind CSS client
├── backend/              # Flask REST API, JWT auth, and SQLAlchemy MySQL models
├── ml_final/             # ML training pipeline, Jupyter notebook, and saved artifacts
├── tests/                # Unit and integration test suites (PyTest)
├── report_screenshots/   # Generated HTML test & academic verification reports
├── run_backend.bat       # Windows launcher for Flask backend
├── run_frontend.bat      # Windows launcher for React frontend
└── run_tests.bat         # Automated frontend + backend test runner
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & loaded model status |
| `POST` | `/api/auth/login` | User authentication returning JWT token |
| `POST` | `/api/train` | Train and benchmark ML models on uploaded dataset |
| `POST` | `/api/predict` | Real-time single-cycle quality prediction |
| `POST` | `/api/predict_batch` | Batch prediction for multiple molding cycles |
| `POST` | `/api/explain` | SHAP feature influence explanation |
| `POST` | `/api/recommend` | Parameter optimization recommendations |
| `GET` | `/api/history` | Fetch saved analyses from MySQL |
| `POST` | `/api/history` | Save an analysis snapshot to MySQL |
| `DELETE` | `/api/history/<id>` | Delete a saved analysis |

---

## Local Setup

### 1. Backend (Flask + MySQL)
```bash
cd backend
pip install -r requirements.txt
```
Create `backend/.env` from `backend/.env.example` and configure either local MySQL (`MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`) or a cloud `DATABASE_URL`, then start the server:
```bash
python app.py
```
The API runs on `http://localhost:5000` (tables and default demo accounts are initialized on startup).

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
```
Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` (e.g., `http://localhost:5000`), then start the dev server:
```bash
npm run dev
```
The app runs on `http://localhost:5173`.

*(On Windows, you can also use `run_backend.bat` and `run_frontend.bat` from the root directory.)*

---

## Running Tests

Run the frontend unit tests:
```bash
cd frontend
npm test
```

Run the backend and ML pipeline unit & integration tests:
```bash
pytest tests -v
```
*(Or run `run_tests.bat` on Windows to execute all suites and generate HTML reports in `report_screenshots/`.)*
