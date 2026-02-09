import pandas as pd
import numpy as np
from pycoingecko import CoinGeckoAPI
from datetime import datetime, timedelta
import time
import ta

cg = CoinGeckoAPI()

def iso_to_unix(iso_str: str) -> int:
    """Convert ISO 8601 string to UNIX timestamp (in seconds)"""
    return int(time.mktime(datetime.fromisoformat(iso_str).timetuple()))

def fetch_multi_crypto_data(
    cryptos: list[str],
    time_range: list[str],
    save_path: str = "multi_crypto_data.csv"
):
    """
    Fetch data for multiple cryptocurrencies in a specific time range.
    
    Args:
        cryptos: List of cryptocurrency IDs (e.g., ['bitcoin', 'vechain', 'vethor-token'])
        time_range: List of two ISO date strings [start, end]
        save_path: Where to save CSV
    """
    if len(time_range) != 2:
        raise ValueError("time_range must be a list of [start_iso, end_iso]")

    from_ts = iso_to_unix(time_range[0])
    to_ts = iso_to_unix(time_range[1])

    print(f"Fetching data from {time_range[0]} to {time_range[1]}...")

    all_data = {}
    
    for crypto_id in cryptos:
        print(f"Fetching {crypto_id} data...")
        result = cg.get_coin_market_chart_range_by_id(
            id=crypto_id,
            vs_currency="usd",
            from_timestamp=from_ts,
            to_timestamp=to_ts
        )

        prices = result.get("prices", [])
        volumes = result.get("total_volumes", [])

        df = pd.DataFrame({
            "timestamp": [datetime.utcfromtimestamp(p[0] // 1000) for p in prices],
            f"{crypto_id}_price": [p[1] for p in prices],
            f"{crypto_id}_volume": [v[1] for v in volumes],
        })

        # Drop duplicates and sort
        df = df.drop_duplicates(subset="timestamp").sort_values("timestamp").reset_index(drop=True)
        all_data[crypto_id] = df

    # Merge all dataframes on timestamp
    merged_df = all_data[cryptos[0]]
    for crypto_id in cryptos[1:]:
        merged_df = pd.merge(merged_df, all_data[crypto_id], on="timestamp", how="outer")

    # Sort by timestamp and forward fill missing values
    merged_df = merged_df.sort_values("timestamp").reset_index(drop=True)
    merged_df = merged_df.fillna(method='ffill').dropna()

    # Add technical indicators for each crypto
    for crypto_id in cryptos:
        price_col = f"{crypto_id}_price"
        
        # Log returns
        merged_df[f"{crypto_id}_log_return"] = merged_df[price_col].apply(
            lambda x: pd.NA if x <= 0 else np.log(x)
        ).diff()
        
        # Moving averages
        merged_df[f"{crypto_id}_ma_7"] = merged_df[price_col].rolling(window=7).mean()
        merged_df[f"{crypto_id}_ma_30"] = merged_df[price_col].rolling(window=30).mean()
        
        # Exponential moving averages
        merged_df[f"{crypto_id}_ema_7"] = merged_df[price_col].ewm(span=7, adjust=False).mean()
        merged_df[f"{crypto_id}_ema_30"] = merged_df[price_col].ewm(span=30, adjust=False).mean()
        
        # Volatility
        merged_df[f"{crypto_id}_volatility_7"] = merged_df[f"{crypto_id}_log_return"].rolling(window=7).std()
        
        # RSI
        rsi = ta.momentum.RSIIndicator(close=merged_df[price_col], window=14)
        merged_df[f"{crypto_id}_rsi"] = rsi.rsi()
        
        # MACD
        macd = ta.trend.MACD(close=merged_df[price_col])
        merged_df[f"{crypto_id}_macd"] = macd.macd()
        merged_df[f"{crypto_id}_macd_signal"] = macd.macd_signal()
        merged_df[f"{crypto_id}_macd_diff"] = macd.macd_diff()

    # Drop rows with NaN values
    merged_df = merged_df.dropna().reset_index(drop=True)
    
    merged_df.to_csv(save_path, index=False)
    print(f"Saved to {save_path}. Rows: {len(merged_df)}")
    
    return merged_df


# Example usage:
if __name__ == "__main__":
    # Calculate date range for past 365 days
    end_date = datetime.now()
    start_date = end_date - timedelta(days=365)
    
    # Format dates as ISO strings
    start_iso = start_date.strftime("%Y-%m-%dT%H:%M:%S")
    end_iso = end_date.strftime("%Y-%m-%dT%H:%M:%S")
    
    # Fetch data for BTC, VET, and VTHO
    cryptos = ["bitcoin", "vechain", "vethor-token"]
    
    fetch_multi_crypto_data(
        cryptos=cryptos,
        time_range=[start_iso, end_iso],
        save_path="multi_crypto_365_days.csv"
    ) 