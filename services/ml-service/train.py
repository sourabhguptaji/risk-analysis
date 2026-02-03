import numpy as np
from sklearn.ensemble import IsolationForest
import joblib

# dummy random training data
X = np.random.rand(5000, 6)

model = IsolationForest(
    contamination=0.02,
    random_state=42
)

model.fit(X)

joblib.dump(model, "model.pkl")

print("Model trained & saved as model.pkl")
