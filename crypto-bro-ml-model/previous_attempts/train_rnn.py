import pandas as pd
import numpy as np
import joblib
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import classification_report, accuracy_score, precision_score, recall_score, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split


def create_sequences(data, seq_length, target_col_idx):
    """
    Create sequences for RNN training
    
    Args:
        data: Normalized data array
        seq_length: Length of input sequences
        target_col_idx: Index of the target column (VTHO price)
    
    Returns:
        X: Input sequences of shape (samples, seq_length, n_features)
        y: Target values (binary classification)
    """
    X = []
    y = []
    
    for i in range(seq_length, len(data) - 1):
        # Input sequence: past seq_length days
        X.append(data[i-seq_length:i])
        
        # Target: whether VTHO price increases (1) or not (0)
        current_price = data[i, target_col_idx]
        next_price = data[i + 1, target_col_idx]
        y.append(1 if next_price > current_price else 0)
    
    return np.array(X), np.array(y)


def build_rnn_model(input_shape, model_type='lstm'):
    """
    Build RNN model for crypto price prediction
    
    Args:
        input_shape: Shape of input data (seq_length, n_features)
        model_type: 'lstm' or 'gru'
    
    Returns:
        Compiled Keras model
    """
    model = keras.Sequential()
    
    # First RNN layer with dropout
    if model_type == 'lstm':
        model.add(layers.LSTM(100, return_sequences=True, input_shape=input_shape))
    else:
        model.add(layers.GRU(100, return_sequences=True, input_shape=input_shape))
    
    model.add(layers.Dropout(0.2))
    
    # Second RNN layer
    if model_type == 'lstm':
        model.add(layers.LSTM(50, return_sequences=False))
    else:
        model.add(layers.GRU(50, return_sequences=False))
    
    model.add(layers.Dropout(0.2))
    
    # Dense layers
    model.add(layers.Dense(25, activation='relu'))
    model.add(layers.Dense(1, activation='sigmoid'))
    
    # Compile model
    model.compile(
        optimizer='adam',
        loss='binary_crossentropy',
        metrics=['accuracy']
    )
    
    return model


# === Load and Prepare Data ===
print("Loading multi-crypto data...")
df = pd.read_csv("multi_crypto_365_days.csv", parse_dates=["timestamp"])
df = df.sort_values("timestamp").reset_index(drop=True)

# Select features (price and volume for BTC, VET, VTHO)
feature_columns = [
    'bitcoin_price', 'bitcoin_volume',
    'vechain_price', 'vechain_volume', 
    'vethor-token_price', 'vethor-token_volume'
]

# Additional features can be added if needed
# Uncomment to include technical indicators
# for crypto in ['bitcoin', 'vechain', 'vethor-token']:
#     feature_columns.extend([
#         f'{crypto}_ma_7', f'{crypto}_ma_30',
#         f'{crypto}_rsi', f'{crypto}_macd'
#     ])

# Extract features
features_df = df[feature_columns]

# === Feature Scaling (MinMaxScaler as per article) ===
scaler = MinMaxScaler()
scaled_data = scaler.fit_transform(features_df)
joblib.dump(scaler, "rnn_scaler.pkl")

# Find VTHO price column index for target creation
vtho_price_idx = feature_columns.index('vethor-token_price')

# === Create Sequences ===
SEQUENCE_LENGTH = 5  # Past 5 days as per article
X, y = create_sequences(scaled_data, SEQUENCE_LENGTH, vtho_price_idx)

print(f"Input shape: {X.shape}")
print(f"Output shape: {y.shape}")
print(f"Class distribution - 0: {np.sum(y==0)}, 1: {np.sum(y==1)}")

# === Train/Validation Split ===
# Using 80/20 split (keeping last 20% for validation to respect time series nature)
split_idx = int(len(X) * 0.8)
X_train, X_val = X[:split_idx], X[split_idx:]
y_train, y_val = y[:split_idx], y[split_idx:]

print(f"\nTraining samples: {len(X_train)}")
print(f"Validation samples: {len(X_val)}")

# === Build and Train RNN Model ===
model = build_rnn_model(
    input_shape=(SEQUENCE_LENGTH, len(feature_columns)),
    model_type='lstm'  # Can switch to 'gru'
)

model.summary()

# Early stopping callback
early_stopping = keras.callbacks.EarlyStopping(
    monitor='val_loss',
    patience=10,
    restore_best_weights=True
)

# Model checkpoint
checkpoint = keras.callbacks.ModelCheckpoint(
    'best_rnn_model.h5',
    monitor='val_loss',
    save_best_only=True
)

# Train model
history = model.fit(
    X_train, y_train,
    validation_data=(X_val, y_val),
    epochs=50,
    batch_size=32,
    callbacks=[early_stopping, checkpoint],
    verbose=1
)

# === Evaluation ===
y_pred_proba = model.predict(X_val)
y_pred = (y_pred_proba > 0.5).astype(int).flatten()

print("\n=== Model Evaluation ===")
print(f"Accuracy:  {accuracy_score(y_val, y_pred):.4f}")
print(f"Precision: {precision_score(y_val, y_pred):.4f}")
print(f"Recall:    {recall_score(y_val, y_pred):.4f}")
print(f"F1 Score:  {f1_score(y_val, y_pred):.4f}")
print(f"ROC AUC:   {roc_auc_score(y_val, y_pred_proba):.4f}")
print("\nClassification Report:")
print(classification_report(y_val, y_pred))

# === Save Model ===
model.save("crypto_rnn_model.h5")
print("\nModel saved as 'crypto_rnn_model.h5' and scaler as 'rnn_scaler.pkl'")

# === Plot Training History ===
import matplotlib.pyplot as plt

plt.figure(figsize=(12, 4))

plt.subplot(1, 2, 1)
plt.plot(history.history['loss'], label='Training Loss')
plt.plot(history.history['val_loss'], label='Validation Loss')
plt.title('Model Loss')
plt.xlabel('Epoch')
plt.ylabel('Loss')
plt.legend()

plt.subplot(1, 2, 2)
plt.plot(history.history['accuracy'], label='Training Accuracy')
plt.plot(history.history['val_accuracy'], label='Validation Accuracy')
plt.title('Model Accuracy')
plt.xlabel('Epoch')
plt.ylabel('Accuracy')
plt.legend()

plt.tight_layout()
plt.savefig('training_history.png')
print("\nTraining history saved as 'training_history.png'") 