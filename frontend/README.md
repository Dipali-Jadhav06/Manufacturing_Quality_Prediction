# Injection Molding Quality Predictor (Front End)

React + Vite + Tailwind CSS front end for the final year project.

## Run
```
npm install
npm run dev
```
Open the link shown in the terminal (usually http://localhost:5173).

## Login (dummy users, for testing)
admin@demo.com / Admin@123
engineer@demo.com / Engineer@123
student@demo.com / Student@123

The session ends automatically after 2 hours (change with VITE_SESSION_MINUTES).
The real login (hashed passwords, token, MySQL) comes with the backend.

## What is inside
- Dashboard: summary cards, continue your analysis, recent analyses
- Analysis (9 steps): upload, dataset details, preprocessing, train models (with confusion matrix and per-class results), prediction, explanation (XAI), recommendations, what-if simulator, export report
- Batch prediction: upload many cycles, predict all, download CSV
- History: saved analyses per user, search, filter, download the PDF report again, delete
- PDF report with charts, confusion matrix, tables; CSV of recommendations
- Dark mode, toast messages, loading placeholders, help icons (?), error screen, 404 screen

## Test datasets
See `test-data/README.txt` (3 files should pass, 5 should be rejected).

## Demo mode vs backend
By default the app runs in demo mode (no backend needed):
- Upload checks, details and preprocessing run for real in the browser.
- Model comparison shows the real numbers from the sample dataset.
- The confusion matrix, prediction, explanation, recommendations, what-if and batch results use a simple in-browser model.

To connect Flask later: copy `.env.example` to `.env` and set `VITE_API_URL`.
All backend calls are in `src/services/` (api.js, auth.js, history.js).
Routes expected: /api/train, /api/predict, /api/predict_batch, /api/explain, /api/recommend, /api/auth/login (history routes later).

## Edit expected columns, units and ranges
`src/schema.js`  (check the unit text against your dataset documentation)

## Not included yet (needs backend or a router)
- Separate web addresses for each step (needs React Router)
- Admin page to manage users
