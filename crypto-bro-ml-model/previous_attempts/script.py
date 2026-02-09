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

def fetch_eth_data_by_range(
    time_range: list[str],
    save_path: str = "eth_custom_range.csv",
    interval: str = "hourly"  # CoinGecko only allows hourly for <= 90 days
):
    """
    Fetch Ethereum data in a specific time range (ISO date strings).
    
    Args:
        time_range: List of two ISO date strings [start, end]
        save_path: Where to save CSV
        interval: Only affects granularity of chart data (CoinGecko handles this automatically)
    """
    if len(time_range) != 2:
        raise ValueError("time_range must be a list of [start_iso, end_iso]")

    from_ts = iso_to_unix(time_range[0])
    to_ts = iso_to_unix(time_range[1])

    print(f"Fetching Ethereum data from {time_range[0]} to {time_range[1]}...")

    result = cg.get_coin_market_chart_range_by_id(
        id="ethereum",
        vs_currency="usd",
        from_timestamp=from_ts,
        to_timestamp=to_ts
    )

    prices = result.get("prices", [])
    market_caps = result.get("market_caps", [])
    volumes = result.get("total_volumes", [])

    df = pd.DataFrame({
        "timestamp": [datetime.utcfromtimestamp(p[0] // 1000) for p in prices],
        "price": [p[1] for p in prices],
        "market_cap": [m[1] for m in market_caps],
        "volume": [v[1] for v in volumes],
    })

    # Drop duplicates just in case
    df = df.drop_duplicates(subset="timestamp").sort_values("timestamp").reset_index(drop=True)

    # === Add technical indicators ===
    df["log_return"] = df["price"].apply(lambda x: pd.NA if x <= 0 else x).apply(lambda x: np.log(x)).diff()
    df["ma_7"] = df["price"].rolling(window=7).mean()
    df["ma_30"] = df["price"].rolling(window=30).mean()
    df["ema_7"] = df["price"].ewm(span=7, adjust=False).mean()
    df["ema_30"] = df["price"].ewm(span=30, adjust=False).mean()
    df["volatility_7"] = df["log_return"].rolling(window=7).std()

    rsi = ta.momentum.RSIIndicator(close=df["price"], window=14)
    df["rsi"] = rsi.rsi()

    macd = ta.trend.MACD(close=df["price"])
    df["macd"] = macd.macd()
    df["macd_signal"] = macd.macd_signal()
    df["macd_diff"] = macd.macd_diff()

    df = df.dropna().reset_index(drop=True)
    df.to_csv(save_path, index=False)

    print(f"Saved to {save_path}. Rows: {len(df)}")


# Example usage:
if __name__ == "__main__":
    # Calculate date range for past 365 days
    end_date = datetime.now()
    start_date = end_date - timedelta(days=365)
    
    # Format dates as ISO strings
    start_iso = start_date.strftime("%Y-%m-%dT%H:%M:%S")
    end_iso = end_date.strftime("%Y-%m-%dT%H:%M:%S")
    
    fetch_eth_data_by_range(
        time_range=[start_iso, end_iso],
        save_path="eth_past_365_days.csv",
        interval="hourly"  # CoinGecko auto-chooses granularity based on range
    )