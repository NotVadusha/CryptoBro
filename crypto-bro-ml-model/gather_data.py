import pandas as pd

# SNo,Name,Symbol,Date,High,Low,Open,Close,Volume,Marketcap

ethereum_data = pd.read_csv("kaggle_datasets/coin_Ethereum.csv")
bitcoin_data = pd.read_csv("kaggle_datasets/coin_Bitcoin.csv")



def addBitcoinPriceToRow(row: pd.Series) -> pd.Series:
    """
    Add the Bitcoin price to the row.
    """
    bitcoin_price = bitcoin_data[bitcoin_data["Date"] == row["Date"]]["Close"].values[0]
    row["BitcoinPrice"] = bitcoin_price
    return row

aggregated_data = ethereum_data.map(addBitcoinPriceToRow)

aggregated_data.to_csv("aggregated_data.csv", index=False)