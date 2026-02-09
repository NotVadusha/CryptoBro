# RNN-Based Crypto Trading Bot

This implementation follows the approach from the Medium article on building an ML-based crypto trading bot using Python. The bot uses a Recurrent Neural Network (RNN) to predict whether the VTHO (VeThor Token) price will increase or decrease based on historical price and volume data from multiple cryptocurrencies.

## Overview

The trading bot analyzes price and volume data from:
- Bitcoin (BTC) - as the market leader
- VeChain (VET) - the main token in the VeChain ecosystem
- VeThor Token (VTHO) - the target cryptocurrency for predictions

## Architecture

```
Data Collection → Preprocessing → RNN Model → Prediction → Trading Signal
     ↓                ↓               ↓            ↓             ↓
CoinGecko API    MinMaxScaler    LSTM/GRU    Buy/Sell    Execute Trade
```

## Installation

1. Install required dependencies:
```bash
pip install -r requirements.txt
```

2. Ensure you have Python 3.8+ installed.

## Usage

### 1. Data Collection

First, collect historical data for the cryptocurrencies:

```bash
python data_collection.py
```

This will fetch 365 days of historical data for BTC, VET, and VTHO and save it to `multi_crypto_365_days.csv`.

### 2. Train the RNN Model

Train the LSTM-based RNN model:

```bash
python train_rnn.py
```

This will:
- Load and preprocess the data
- Create sequences of 5 days for input
- Train an LSTM model with dropout for regularization
- Save the trained model as `crypto_rnn_model.h5`
- Save the scaler as `rnn_scaler.pkl`
- Generate training history plots

### 3. Real-time Predictions

To make predictions with the trained model:

```bash
python predict_realtime.py
```

This script provides two modes:
- **Single prediction**: Makes one prediction based on current market data
- **Continuous bot**: Runs continuously, making predictions at regular intervals

## Model Details

### Input Features
- Price and volume data for BTC, VET, and VTHO
- Sequence length: 5 days (past 5 days used to predict next day)
- Data normalization: MinMaxScaler (range [0, 1])

### Model Architecture
- Layer 1: LSTM (100 units, return_sequences=True)
- Dropout: 0.2
- Layer 2: LSTM (50 units)
- Dropout: 0.2
- Dense Layer: 25 units (ReLU activation)
- Output Layer: 1 unit (Sigmoid activation for binary classification)

### Training Parameters
- Optimizer: Adam
- Loss: Binary Crossentropy
- Batch size: 32
- Epochs: 50 (with early stopping)
- Validation split: 80/20 (time-series aware)

## Trading Strategy

The bot implements a simple trading strategy:
1. **Prediction = 1 (price increase expected)**: BUY or HOLD
2. **Prediction = 0 (price decrease expected)**: SELL or WAIT

The bot includes a confidence threshold (default: 0.7) to filter out low-confidence predictions.

## Files Structure

```
.
├── data_collection.py      # Fetches historical crypto data
├── train_rnn.py           # Trains the RNN model
├── predict_realtime.py    # Makes real-time predictions
├── requirements.txt       # Python dependencies
├── README.md             # This file
│
├── multi_crypto_365_days.csv  # Historical data (generated)
├── crypto_rnn_model.h5       # Trained model (generated)
├── rnn_scaler.pkl           # Data scaler (generated)
└── training_history.png     # Training plots (generated)
```

## Extending the Bot

### Adding More Features
You can uncomment the technical indicators section in `train_rnn.py` to include:
- Moving averages (MA_7, MA_30)
- RSI (Relative Strength Index)
- MACD (Moving Average Convergence Divergence)

### Integration with Trading Platforms
To execute actual trades, integrate with exchange APIs:
- Binance API
- Bitvavo API
- Other cryptocurrency exchanges

Add the trading logic in the `run_bot()` method of `predict_realtime.py`.

### Deployment
For 24/7 operation, deploy on:
- Cloud VPS (AWS, Google Cloud, etc.)
- PythonAnywhere
- Heroku with scheduled tasks

## Risk Management

**Important**: This is an educational implementation. Real trading involves significant risks:
- Always test strategies with paper trading first
- Implement stop-loss mechanisms
- Never invest more than you can afford to lose
- Consider transaction fees in your strategy
- Monitor and update the model regularly

## Performance Metrics

The model evaluation includes:
- Accuracy
- Precision
- Recall
- F1 Score
- ROC AUC Score

Check the training output for detailed performance metrics.

## Disclaimer

This trading bot is for educational purposes only. Cryptocurrency trading carries substantial risk of loss. Past performance does not guarantee future results. Always do your own research and consider consulting with a financial advisor.

## License

This project is provided as-is for educational purposes. 