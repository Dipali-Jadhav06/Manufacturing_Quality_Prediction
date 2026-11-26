# ML part: Injection Molding Quality Predictor

## Files
- `Injection_Molding_ML_Final.ipynb`  the notebook (run it for the paper results and to create the model files)
- `ml_pipeline.py`                    all ML code (the notebook and the Flask backend both use it)
- `requirements.txt`                  libraries

## Run the notebook
1. `pip install -r requirements.txt`
2. Put `data.csv` in this folder (semicolon or comma separated).
3. Open the notebook and click Run All. It creates the folder `ml_artifacts/`.

## Before you use the results in the paper
- Check `CLASS_LABELS` in `ml_pipeline.py` against the dataset documentation (which number is Waste, Target, ...).
- Check the `UNITS` text in `ml_pipeline.py` (they are typical guesses).
- If the notebook prints a CHECK message about one very dominant feature, discuss it with your guide.

## Files created in `ml_artifacts/`
- `model_bundle.joblib`  best model, selected features, class labels, Target-class medians
- `metadata.json`        features, units, ranges, selected features, class labels
- `model_metrics.json`   model comparison, confusion matrix, per-class results, feature ranking, preprocessing steps
- `sample_cycles.json`   one real test cycle per class

## How the Flask backend will use it
```python
import ml_pipeline as ml

bundle = ml.load_bundle("ml_artifacts")        # once, when the server starts

# POST /api/predict        body: {"row": {13 feature values}}
ml.predict_row(bundle, row)

# POST /api/predict_batch  body: {"rows": [ ... ]}
ml.predict_batch(bundle, rows)

# POST /api/explain        body: {"row": {...}, "predicted": 2}
ml.explain_row(bundle, row, predicted)

# POST /api/recommend      body: {"row": {...}, "predicted": 2}
ml.recommend_row(bundle, row, predicted)

# upload check (same rules as the upload page)
ml.validate_dataset(df)

# POST /api/train: whole workflow on an uploaded dataset
payload, bundle = ml.train_pipeline(df)        # payload is JSON-ready for the front end
```
All answers are plain dicts and lists, in the shape the React front end already expects
(`models`, `best`, `confusion`, `predicted/label/confidence/probabilities`,
`feature/unit/actual/value/share`, `alreadyBest/recs`).

## Notes for the integration step
- The front end sends all 13 values; the model uses only the selected features and ignores the rest.
- `/api/train` should receive the whole cleaned dataset (the backend does its own stratified split with the same seed).
- XGBoost labels (0 to 3) are handled inside `ZeroBasedClassifier`, so no manual +1 / -1 is needed.
- Models are chosen by cross-validation on the training set, not by the test set.
