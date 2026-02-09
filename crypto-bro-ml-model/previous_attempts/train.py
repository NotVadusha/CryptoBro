import pandas as pd
import numpy as np
import joblib

from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    classification_report, accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
)
from sklearn.model_selection import TimeSeriesSplit, GridSearchCV

# === Load and Prepare Data ===
df = pd.read_csv("eth_past_365_days.csv", parse_dates=["timestamp"])
df = df.sort_values("timestamp").dropna().reset_index(drop=True)

# Define target: 1 if next price is higher
df["future_price"] = df["price"].shift(-1)
df["target"] = (df["future_price"] > df["price"]).astype(int)

# Add lag features
for lag in [1, 2, 3]:
    df[f"lag_{lag}"] = df["price"].shift(lag)

# Add volatility features
for win in [7, 14, 30]:
    df[f"vol_{win}"] = df["log_return"].rolling(win).std()

# Drop NaNs from shifting/rolling
df = df.dropna().reset_index(drop=True)

# Select features
features = [
    "price", "market_cap", "volume", "log_return",
    "ma_7", "ma_30", "ema_7", "ema_30",
    "volatility_7", "rsi", "macd", "macd_signal", "macd_diff",
    "lag_1", "lag_2", "lag_3", "vol_7", "vol_14", "vol_30"
]

X = df[features]
y = df["target"]

# === Feature Scaling ===
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)
joblib.dump(scaler, "scaler.pkl")

# === TimeSeries Cross-Validation + GridSearch ===
tscv = TimeSeriesSplit(n_splits=5)
param_grid = {
    "n_estimators": [100, 200],
    "max_depth": [5, 10, None],
    "max_features": ["sqrt", "log2"]
}

grid_search = GridSearchCV(
    RandomForestClassifier(random_state=42),
    param_grid,
    cv=tscv,
    scoring="accuracy",
    n_jobs=-1
)
grid_search.fit(X_scaled, y)

best_model = grid_search.best_estimator_
print("Best hyperparameters:", grid_search.best_params_)

# === Final Train/Test Split (80/20) ===
split = int(len(X) * 0.8)
X_train, X_test = X_scaled[:split], X_scaled[split:]
y_train, y_test = y[:split], y[split:]

# === Train Final Model ===
best_model.fit(X_train, y_train)

# === Evaluation ===
y_pred = best_model.predict(X_test)
print("\n=== Model Evaluation ===")
print(f"Accuracy:  {accuracy_score(y_test, y_pred):.4f}")
print(f"Precision: {precision_score(y_test, y_pred):.4f}")
print(f"Recall:    {recall_score(y_test, y_pred):.4f}")
print(f"F1 Score:  {f1_score(y_test, y_pred):.4f}")
print(f"ROC AUC:   {roc_auc_score(y_test, y_pred):.4f}")
print("\nClassification Report:")
print(classification_report(y_test, y_pred))

# === Save Model ===
joblib.dump(best_model, "eth_rf_model.pkl")
print("Model saved as 'eth_rf_model.pkl' and scaler as 'scaler.pkl'")