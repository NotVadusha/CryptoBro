import pandas as pd
import numpy as np
import joblib
import tensorflow as tf
from tensorflow import keras
from pycoingecko import CoinGeckoAPI
from datetime import datetime, timedelta
import time


class CryptoTradingBot:
    def __init__(self, model_path='crypto_rnn_model.h5', scaler_path='rnn_scaler.pkl'):
        """
        Initialize the trading bot with pretrained model and scaler
        """
        self.model = keras.models.load_model(model_path)
        self.scaler = joblib.load(scaler_path)
        self.cg = CoinGeckoAPI()
        self.sequence_length = 5
        self.cryptos = ['bitcoin', 'vechain', 'vethor-token']
        self.feature_columns = [
            'bitcoin_price', 'bitcoin_volume',
            'vechain_price', 'vechain_volume', 
            'vethor-token_price', 'vethor-token_volume'
        ]
        
    def get_recent_data(self, days=7):
        """
        Get recent crypto data from CoinGecko API
        
        Args:
            days: Number of days of data to fetch
            
        Returns:
            DataFrame with recent price and volume data
        """
        all_data = {}
        
        for crypto_id in self.cryptos:
            # Get market chart data
            result = self.cg.get_coin_market_chart_by_id(
                id=crypto_id,
                vs_currency='usd',
                days=days,
                interval='daily'
            )
            
            prices = result.get('prices', [])
            volumes = result.get('total_volumes', [])
            
            df = pd.DataFrame({
                'timestamp': [datetime.utcfromtimestamp(p[0] // 1000) for p in prices],
                f'{crypto_id}_price': [p[1] for p in prices],
                f'{crypto_id}_volume': [v[1] for v in volumes],
            })
            
            all_data[crypto_id] = df
        
        # Merge all dataframes
        merged_df = all_data[self.cryptos[0]]
        for crypto_id in self.cryptos[1:]:
            merged_df = pd.merge(merged_df, all_data[crypto_id], on='timestamp', how='outer')
        
        merged_df = merged_df.sort_values('timestamp').reset_index(drop=True)
        merged_df = merged_df.fillna(method='ffill').dropna()
        
        return merged_df
    
    def prepare_input(self, df):
        """
        Prepare input data for prediction
        
        Args:
            df: DataFrame with recent data
            
        Returns:
            Normalized input sequence ready for prediction
        """
        # Select only the required features
        features_df = df[self.feature_columns]
        
        # Normalize the data
        scaled_data = self.scaler.transform(features_df)
        
        # Take the last sequence_length days
        if len(scaled_data) < self.sequence_length:
            raise ValueError(f"Need at least {self.sequence_length} days of data")
        
        input_sequence = scaled_data[-self.sequence_length:]
        
        # Reshape for model input (1, sequence_length, n_features)
        input_sequence = input_sequence.reshape(1, self.sequence_length, len(self.feature_columns))
        
        return input_sequence
    
    def predict(self):
        """
        Make a prediction on whether VTHO price will increase
        
        Returns:
            Dictionary with prediction details
        """
        try:
            # Get recent data
            print("Fetching recent market data...")
            df = self.get_recent_data(days=self.sequence_length + 2)
            
            # Prepare input
            input_data = self.prepare_input(df)
            
            # Make prediction
            prediction_proba = self.model.predict(input_data, verbose=0)[0][0]
            prediction_class = 1 if prediction_proba > 0.5 else 0
            
            # Get current VTHO price
            current_vtho_price = df['vethor-token_price'].iloc[-1]
            
            result = {
                'timestamp': datetime.now(),
                'prediction_class': prediction_class,
                'prediction_probability': float(prediction_proba),
                'action': 'BUY/HOLD' if prediction_class == 1 else 'SELL/WAIT',
                'confidence': float(prediction_proba) if prediction_class == 1 else float(1 - prediction_proba),
                'current_vtho_price': current_vtho_price,
                'recent_prices': {
                    'bitcoin': df['bitcoin_price'].iloc[-1],
                    'vechain': df['vechain_price'].iloc[-1],
                    'vethor-token': df['vethor-token_price'].iloc[-1]
                }
            }
            
            return result
            
        except Exception as e:
            print(f"Error making prediction: {str(e)}")
            return None
    
    def run_bot(self, interval_hours=1, confidence_threshold=0.7):
        """
        Run the trading bot continuously
        
        Args:
            interval_hours: Hours between predictions
            confidence_threshold: Minimum confidence to take action
        """
        print(f"Starting trading bot...")
        print(f"Making predictions every {interval_hours} hour(s)")
        print(f"Confidence threshold: {confidence_threshold}")
        print("-" * 50)
        
        while True:
            try:
                # Make prediction
                result = self.predict()
                
                if result:
                    print(f"\n[{result['timestamp']}]")
                    print(f"Prediction: {result['action']}")
                    print(f"Confidence: {result['confidence']:.2%}")
                    print(f"Current VTHO Price: ${result['current_vtho_price']:.6f}")
                    
                    # Check if confidence meets threshold
                    if result['confidence'] >= confidence_threshold:
                        print(f"⚠️  HIGH CONFIDENCE - Action recommended: {result['action']}")
                        
                        # Here you would integrate with a trading platform API
                        # Example: self.execute_trade(result['action'])
                    else:
                        print("ℹ️  Low confidence - No action taken")
                    
                    print("-" * 50)
                
                # Wait for next iteration
                time.sleep(interval_hours * 3600)
                
            except KeyboardInterrupt:
                print("\nBot stopped by user")
                break
            except Exception as e:
                print(f"\nError in bot loop: {str(e)}")
                print("Waiting 5 minutes before retry...")
                time.sleep(300)


def main():
    """
    Example usage of the trading bot
    """
    # Initialize bot
    bot = CryptoTradingBot()
    
    # Option 1: Make a single prediction
    print("Making a single prediction...")
    result = bot.predict()
    
    if result:
        print("\n=== Prediction Result ===")
        print(f"Timestamp: {result['timestamp']}")
        print(f"Action: {result['action']}")
        print(f"Confidence: {result['confidence']:.2%}")
        print(f"Probability: {result['prediction_probability']:.4f}")
        print(f"Current VTHO Price: ${result['current_vtho_price']:.6f}")
        print("\nRecent Prices:")
        for crypto, price in result['recent_prices'].items():
            print(f"  {crypto}: ${price:.2f}")
    
    # Option 2: Run bot continuously (uncomment to use)
    # bot.run_bot(interval_hours=1, confidence_threshold=0.7)


if __name__ == "__main__":
    main() 