from fastapi import FastAPI
import numpy as np
import joblib

app = FastAPI(title="Risk ML Service")

# load model on startup
model = joblib.load("model.pkl")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/score")
def score(features: dict):
    """
    Receives numeric features and returns anomaly score
    """

    x = np.array([list(features.values())])

    anomaly_score = model.decision_function(x)[0]

    # convert anomaly → risk score (0-100)
    ml_score = float(max(0, -anomaly_score * 100))

    return {
        "mlScore": round(ml_score, 2)
    }
