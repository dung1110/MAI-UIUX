"""CatSon NTN bearing checker - offline Excel lookup.

Flow: matching-part.xlsx -> get price code + stock code -> lookup in local Excel.
Run catson_scraper.py first to download today's data.

Column mapping (catson column names are misleading):
- DEALER & EU rows: Code = price code, Price = unit price, Customer = "IN HOUSE"
- HCM STOCK rows:   Code = stock code, Customer = stock range (e.g. G_401-500)
"""
import glob
import os
import re

import pandas as pd

DIR = os.path.dirname(os.path.abspath(__file__))
MATCHING_FILE = os.path.join(DIR, "matching-part.xlsx")

STOCK_RANGE_MAP = {
    "CHECK_1-5": "1-5",
    "Aa_CHECK 06-10": "6-10",
    "Ab_11-20": "11-20",
    "A_21-30": "21-30",
    "B_31-50": "31-50",
    "C_51-100": "51-100",
    "D_101-200": "101-200",
    "E_201-300": "201-300",
    "F_301-400": "301-400",
    "G_401-500": "401-500",
    "H_501-1K": "501-1000",
    "ABOVE_1K": "1000+",
}

# Cached DataFrames
_matching_df = None
_catson_df = None
_catson_file = None


def _find_latest_excel():
    """Find the most recent *_catson_products*.xlsx file."""
    patterns = [
        os.path.join(DIR, "*_catson_products.xlsx"),
        os.path.join(DIR, "*_catson_products_clean.xlsx"),
    ]
    files = []
    for p in patterns:
        files.extend(glob.glob(p))
    if not files:
        return None
    # Sort by filename (date prefix) descending
    files.sort(reverse=True)
    return files[0]


def _get_matching_df():
    global _matching_df
    if _matching_df is not None:
        return _matching_df
    _matching_df = pd.read_excel(MATCHING_FILE)
    return _matching_df


def _get_catson_df():
    """Load the latest CatSon Excel file."""
    global _catson_df, _catson_file
    if _catson_df is not None:
        return _catson_df

    excel_path = _find_latest_excel()
    if not excel_path:
        raise FileNotFoundError(
            "Khong tim thay file CatSon Excel. Chay catson_scraper.py truoc."
        )

    _catson_df = pd.read_excel(excel_path)
    _catson_file = os.path.basename(excel_path)

    # Normalize column names (handle both raw and clean formats)
    col_map = {}
    for col in _catson_df.columns:
        low = col.lower()
        if low == "code" or low == "productcode":
            col_map[col] = "code"
        elif low == "name" or "typename" in low:
            col_map[col] = "name"
        elif low == "customer":
            col_map[col] = "customer"
        elif low == "items" or low == "productname":
            col_map[col] = "items"
        elif low == "price" and "vat" not in low:
            col_map[col] = "price"
        elif "pricevat" in low.replace(" ", "").replace("(", "").replace(")", "") or "w/vat" in low.lower() or "price_vat" in low:
            col_map[col] = "price_vat"
        elif low == "remark":
            col_map[col] = "remark"
    _catson_df.rename(columns=col_map, inplace=True)

    print(f"Loaded {_catson_file}: {len(_catson_df)} rows")
    return _catson_df


def _lookup_by_code(code):
    df = _get_catson_df()
    mask = df["code"].astype(str).str.strip() == str(code).strip()
    matches = df[mask]
    return matches if not matches.empty else None


def _parse_stock_range(customer_value):
    if not customer_value or pd.isna(customer_value):
        return "N/A"
    return STOCK_RANGE_MAP.get(str(customer_value).strip(), str(customer_value))


def _find_matching_part(query):
    df = _get_matching_df()
    q = query.strip().upper()

    col = df["Part #"].astype(str).str.strip().str.upper()

    # Exact match
    mask = col == q
    if mask.any():
        return df[mask].iloc[0]

    # Without NTN- prefix
    q_no_prefix = re.sub(r"^NTN-", "", q)
    mask = col.str.replace("NTN-", "", regex=False) == q_no_prefix
    if mask.any():
        return df[mask].iloc[0]

    # Partial match
    mask = col.str.contains(re.escape(q), na=False)
    if mask.any():
        return df[mask].iloc[0]

    return None


def get_data_file():
    """Return name of the loaded Excel file."""
    return _catson_file


def check_part(query):
    """Look up part number -> price + stock from local Excel."""
    match = _find_matching_part(query)
    if match is None:
        return {"error": f"Khong tim thay ma: {query}", "query": query}

    part_number = str(match["Part #"])
    description = str(match["Description"]) if pd.notna(match["Description"]) else ""
    price_code = str(match.get("Cát Sơn - Code giá", "")) if pd.notna(match.get("Cát Sơn - Code giá")) else ""
    stock_code = str(match.get("Cát Sơn - Code tồn", "")) if pd.notna(match.get("Cát Sơn - Code tồn")) else ""

    result = {
        "partNumber": part_number,
        "partId": str(match["Part ID"]),
        "description": description,
        "priceCode": price_code,
        "stockCode": stock_code,
        "price": None,
        "priceVAT": None,
        "stockRange": "N/A",
        "itemName": "",
        "remark": "",
        "source": "catson",
        "dataFile": _catson_file,
    }

    # Lookup price
    if price_code and price_code != "0":
        price_rows = _lookup_by_code(price_code)
        if price_rows is not None:
            dealer = price_rows[price_rows["name"].isin(["DEALER & EU", "DEALER /OTHERS"])]
            if not dealer.empty:
                row = dealer.iloc[0]
                result["price"] = row["price"] if row["price"] else None
                result["priceVAT"] = row.get("price_vat") if row.get("price_vat") else None
                result["itemName"] = row["items"]
                result["remark"] = row.get("remark", "")

    # Lookup stock
    if stock_code:
        stock_rows = _lookup_by_code(stock_code)
        if stock_rows is not None:
            hcm = stock_rows[stock_rows["name"] == "HCM STOCK"]
            if not hcm.empty:
                row = hcm.iloc[0]
                result["stockRange"] = _parse_stock_range(row["customer"])

    return result
