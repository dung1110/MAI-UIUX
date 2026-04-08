"""Full flow: 2-step bearing search with New_Normalize search logic.

Step 1: 3-branch DB search (same as New_Normalize) -> JSON for user selection
Step 2: Vendor check -> SSE stream for selected parts only
"""
import os
import re
import logging
from concurrent.futures import ThreadPoolExecutor, as_completed

import numpy as np
import pandas as pd
import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

from normalizer import Normalizer
from brand_detector import BrandDetector

import catson_api
import misumi_api
import tst_api

load_dotenv()
logger = logging.getLogger(__name__)

# --- DB ---
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", "5433")),
    "dbname": os.getenv("DB_NAME", "product_search"),
    "user": os.getenv("DB_USER", "minio"),
    "password": os.getenv("DB_PASS", "Minio2024"),
}

_conn = None


def _get_conn():
    global _conn
    if _conn is None or _conn.closed:
        _conn = psycopg2.connect(**DB_CONFIG)
        _conn.autocommit = True
    return _conn


def _fetchall(sql, params=None):
    conn = _get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(sql, params)
        return cur.fetchall()


def _fetchone(sql, params=None):
    conn = _get_conn()
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute(sql, params)
        return cur.fetchone()


# --- Init normalizer + brand detector ---
_normalizer = Normalizer()
_brand_detector = BrandDetector()

_init_conn = psycopg2.connect(**DB_CONFIG)
_init_conn.autocommit = True
_normalizer.load_rules(_init_conn)
_brand_detector.load_brands(_init_conn)
_init_conn.close()

logger.info(
    "Search init: %d brands, %d normalize rules, %d regex rules",
    len(_brand_detector.brands),
    len(_normalizer.normalize_rules),
    len(_normalizer.regex_rules),
)

# --- Vendor mapping from Excel ---
EXCEL_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "..", "Bearing_part.xlsx"
)

_vendor_df = pd.read_excel(EXCEL_PATH)
_vendor_df["_pn_upper"] = _vendor_df["part_number"].astype(str).str.strip().str.upper()

_pn_vendor_groups = {}
for pn, group in _vendor_df.groupby("_pn_upper"):
    _pn_vendor_groups[pn] = group

VENDOR_NAMES = {258: "Cat Son", 491: "Misumi", 3353: "TST"}


# --- Query parsing ---
def parse_queries(text):
    queries = []
    seen = set()
    for line in re.split(r"[\n,;]+", text):
        q = line.strip()
        if q and q.upper() not in seen:
            seen.add(q.upper())
            queries.append(q)
    return queries[:50]


# ============================================================
# STEP 1: Search (3-branch, same logic as New_Normalize)
# ============================================================

def _search_single(raw):
    """Search a single query using 3 branches, return deduped results."""
    raw = raw.strip()
    if not raw:
        return []

    normalized = _normalizer.normalize(raw)

    # Run 3 branches (sync - sequential, but each is fast DB query)
    r1 = _branch_normalized_sequential(raw, normalized)
    r2 = _branch_raw_exact(raw, normalized)
    r3 = _branch_brand_direct(raw, normalized)

    # Merge all
    all_results = []
    for branch in [r1, r2, r3]:
        if branch:
            all_results.extend(branch)

    if not all_results:
        return []

    # Dedup by part_id
    seen = set()
    deduped = []
    for r in all_results:
        pid = r["part_id"]
        if pid in seen:
            continue
        seen.add(pid)
        deduped.append(r)
    return deduped


def _make_result(row):
    return {
        "part_id": row["part_id"],
        "part_number": row["part_number"],
        "part_description": row.get("part_description", ""),
        "brand_name": row.get("brand_name"),
        "brand_code": row.get("brand_code"),
    }


# --- Branch 1: Normalized Sequential ---
def _branch_normalized_sequential(raw, normalized):
    # 1a: Exact by part_id
    if normalized.isdigit():
        val = int(normalized)
        if val <= 2147483647:
            row = _fetchone("SELECT * FROM products WHERE part_id = %s", (val,))
            if row:
                return [_make_result(row)]

    # 1b: Exact by part_number (normalized)
    row = _fetchone("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (normalized,))
    if row:
        return [_make_result(row)]

    # 1c: Exact by part_description
    for q in dict.fromkeys([raw, normalized]):
        row = _fetchone("SELECT * FROM products WHERE LOWER(part_description) = LOWER(%s)", (q,))
        if row:
            return [_make_result(row)]

    # 1d: Try raw as part_number if different
    if raw.lower() != normalized.lower():
        row = _fetchone("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (raw.strip(),))
        if row:
            return [_make_result(row)]

    # 1e: Try tokens joined with dash
    tokens = normalized.split()
    if len(tokens) > 1:
        dashed = "-".join(tokens)
        row = _fetchone("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (dashed,))
        if row:
            return [_make_result(row)]

    # 1f: Try each token as part_number or part_id
    if len(tokens) > 1:
        for token in tokens:
            t = token.strip(" -,;:.")
            if not t or len(t) < 2:
                continue
            if t.isdigit() and 5 <= len(t) <= 9:
                val = int(t)
                if val <= 2147483647:
                    row = _fetchone("SELECT * FROM products WHERE part_id = %s", (val,))
                    if row:
                        return [_make_result(row)]
            row = _fetchone("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (t,))
            if row:
                return [_make_result(row)]

    # 2: Customer matching table (exact then LIKE)
    for mq in dict.fromkeys([normalized, raw]):
        row = _fetchone(
            """SELECT p.* FROM customer_product_matches m
               JOIN products p ON p.part_number = m.matched_part_number
               WHERE LOWER(m.customer_description) = LOWER(%s)
               ORDER BY m.confidence_score DESC LIMIT 1""",
            (mq,),
        )
        if row:
            return [_make_result(row)]

    for mq in dict.fromkeys([normalized, raw]):
        if len(mq) < 8:
            continue
        row = _fetchone(
            """SELECT p.* FROM customer_product_matches m
               JOIN products p ON p.part_number = m.matched_part_number
               WHERE LOWER(m.customer_description) LIKE LOWER(%s)
               ORDER BY m.confidence_score DESC LIMIT 1""",
            (f"%{mq}%",),
        )
        if row:
            return [_make_result(row)]

    # 3: Brand detection + code search on normalized
    brand = _brand_detector.detect_brand(normalized)
    if not brand:
        brand = _brand_detector.detect_brand(raw)

    if brand:
        results = _search_brand_codes(raw, normalized, brand, normalized)
        if not results:
            results = _search_brand_codes(raw, normalized, brand, raw)
        if results:
            return results

    # 4: LIKE fallback on part_number
    if len(normalized) >= 3:
        for q in dict.fromkeys([normalized.replace(" ", "-"), normalized]):
            rows = _fetchall(
                "SELECT * FROM products WHERE LOWER(part_number) LIKE LOWER(%s) LIMIT 20",
                (f"%{q}%",),
            )
            if rows:
                return [_make_result(r) for r in rows]

    # 5: LIKE fallback on description
    if len(normalized) >= 5:
        rows = _fetchall(
            "SELECT * FROM products WHERE LOWER(part_description) LIKE LOWER(%s) LIMIT 20",
            (f"%{normalized}%",),
        )
        if rows:
            return [_make_result(r) for r in rows]

    return None


# --- Branch 2: Raw Exact Match ---
def _branch_raw_exact(raw, normalized):
    if raw.isdigit():
        val = int(raw)
        if val <= 2147483647:
            row = _fetchone("SELECT * FROM products WHERE part_id = %s", (val,))
            if row:
                return [_make_result(row)]

    row = _fetchone("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (raw,))
    if row:
        return [_make_result(row)]

    row = _fetchone("SELECT * FROM products WHERE LOWER(part_description) = LOWER(%s)", (raw,))
    if row:
        return [_make_result(row)]

    raw_tokens = raw.split()
    if len(raw_tokens) > 1:
        dashed = "-".join(raw_tokens)
        row = _fetchone("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (dashed,))
        if row:
            return [_make_result(row)]

        for token in raw_tokens:
            t = token.strip(" -,;:.")
            if not t or len(t) < 2:
                continue
            if t.isdigit() and 5 <= len(t) <= 9:
                val = int(t)
                if val <= 2147483647:
                    row = _fetchone("SELECT * FROM products WHERE part_id = %s", (val,))
                    if row:
                        return [_make_result(row)]
            row = _fetchone("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (t,))
            if row:
                return [_make_result(row)]

    # Customer matching on raw
    row = _fetchone(
        """SELECT p.* FROM customer_product_matches m
           JOIN products p ON p.part_number = m.matched_part_number
           WHERE LOWER(m.customer_description) = LOWER(%s)
           ORDER BY m.confidence_score DESC LIMIT 1""",
        (raw,),
    )
    if row:
        return [_make_result(row)]

    return None


# --- Branch 3: Brand Direct ---
def _branch_brand_direct(raw, normalized):
    brand = _brand_detector.detect_brand(raw)
    if not brand:
        return None
    return _search_brand_codes(raw, normalized, brand, raw)


# --- Shared: Brand + Code Search ---
def _search_brand_codes(raw, normalized, brand, text):
    candidates = _brand_detector.extract_code_candidates(text, brand)
    if not candidates:
        return None

    # Separate combined codes (with dash/concat) from individual tokens
    individual = [c for c in candidates if "-" not in c and not any(
        c == "".join(candidates[i:j]) for i in range(len(candidates)) for j in range(i+2, len(candidates)+1)
    )]
    combined = [c for c in candidates if c not in individual]

    # Strategy 1: try combined codes first (exact brand_code match)
    for code in sorted(set(combined), key=len, reverse=True):
        rows = _fetchall(
            """SELECT * FROM products
               WHERE LOWER(brand_name) = LOWER(%s)
                 AND LOWER(brand_code) = LOWER(%s)""",
            (brand, code),
        )
        if rows:
            return _dedup_results(rows)

    # Strategy 2: if multiple individual tokens, find products matching ALL tokens
    # in part_number (exact substring). E.g. brand=KOYO, tokens=['6000','2RS']
    # → part_number must contain '6000' AND '2rs' → KOY-6000-2RS
    if len(individual) >= 2:
        conditions = " AND ".join(
            "LOWER(part_number) LIKE %s" for _ in individual
        )
        params = [brand] + [f"%{t.lower()}%" for t in individual]
        rows = _fetchall(
            f"""SELECT * FROM products
                WHERE LOWER(brand_name) = LOWER(%s) AND {conditions}
                LIMIT 20""",
            params,
        )
        if rows:
            return _dedup_results(rows)

    # Strategy 3: try each individual token as exact brand_code, longest first
    for code in sorted(set(individual), key=len, reverse=True):
        rows = _fetchall(
            """SELECT * FROM products
               WHERE LOWER(brand_name) = LOWER(%s)
                 AND LOWER(brand_code) = LOWER(%s)""",
            (brand, code),
        )
        if rows:
            return _dedup_results(rows)

    return None


def _dedup_results(rows):
    seen = set()
    results = []
    for row in rows:
        if row["part_id"] not in seen:
            seen.add(row["part_id"])
            results.append(_make_result(row))
    return results or None


# ============================================================
# STEP 1 PUBLIC API
# ============================================================

def search_products(text):
    """Step 1: Search DB for each query. Returns JSON-serializable results.

    Deduplicates by part_id across all queries.
    """
    queries = parse_queries(text)
    results = []
    global_seen_ids = set()

    for query in queries:
        all_matches = _search_single(query)
        matches = []
        for m in all_matches:
            if m["part_id"] in global_seen_ids:
                continue
            global_seen_ids.add(m["part_id"])
            matches.append(m)
        results.append({"query": query, "matches": matches})

    return results


# ============================================================
# STEP 2: Vendor Check (SSE stream)
# ============================================================

def _find_vendors(part_number):
    pn_upper = str(part_number).strip().upper()
    group = _pn_vendor_groups.get(pn_upper)
    if group is None:
        return []

    vendors = []
    for _, row in group.iterrows():
        vid = row["vendor_id"]
        if pd.isna(vid):
            continue
        vid = int(vid)
        vpn = row["vendor_part_number"]
        if pd.isna(vpn) or str(vpn).strip() == "":
            continue
        vendors.append({
            "vendor_id": vid,
            "vendor_name": VENDOR_NAMES.get(vid, str(row["name"])),
            "vendor_part_number": str(vpn).strip(),
        })
    return vendors


def _extract_brand(part_description):
    known_brands = [
        "SKF", "NTN", "KOYO", "NSK", "FAG", "INA", "TIMKEN", "NACHI",
        "IKO", "THK", "ASAHI", "FYH", "NMB", "EZO",
    ]
    desc_upper = str(part_description).upper()
    for brand in known_brands:
        if brand in desc_upper:
            return brand
    return None


def _call_catson(part_number, vendor_part_number):
    try:
        result = catson_api.check_part(part_number)
        if isinstance(result, dict) and "error" not in result:
            return {
                "price": result.get("price"),
                "stock": None,
                "stock_range": result.get("stockRange"),
                "days_to_ship": None,
                "product_name": result.get("itemName", ""),
                "url": None,
                "error": None,
            }
        error_msg = result.get("error", "Khong tim thay") if isinstance(result, dict) else "Khong tim thay"
        return {"error": error_msg}
    except Exception:
        logger.exception("CatSon error for %s", part_number)
        return {"error": "Loi ket noi Cat Son"}


def _call_misumi(vendor_part_number, brand):
    try:
        results = misumi_api.check_part(vendor_part_number, 1)
        if not results:
            return {"error": "Khong tim thay"}
        if isinstance(results, dict) and "error" in results:
            return {"error": results["error"]}

        if brand:
            branded = [r for r in results if brand.upper() in str(r.get("brandName", "")).upper()]
            if branded:
                results = branded

        r = results[0] if isinstance(results, list) else results
        return {
            "price": r.get("unitPrice") or r.get("standardUnitPrice"),
            "stock": None,
            "stock_range": None,
            "days_to_ship": r.get("minDaysToShip") or r.get("daysToShip"),
            "product_name": r.get("seriesName", ""),
            "brand_name": r.get("brandName", ""),
            "url": None,
            "error": None,
        }
    except Exception:
        logger.exception("Misumi error for %s", vendor_part_number)
        return {"error": "Loi ket noi Misumi"}


def _call_tst(vendor_part_number):
    try:
        results = tst_api.check_product(vendor_part_number)
        if not results:
            return {"error": "Khong tim thay"}
        if isinstance(results, dict) and "error" in results:
            return {"error": results["error"]}
        if isinstance(results, list) and results and "error" in results[0]:
            return {"error": results[0]["error"]}

        r = results[0] if isinstance(results, list) else results
        return {
            "price": r.get("price"),
            "stock": r.get("stock"),
            "stock_range": None,
            "days_to_ship": None,
            "product_name": r.get("name", ""),
            "url": r.get("url"),
            "error": None,
        }
    except Exception:
        logger.exception("TST error for %s", vendor_part_number)
        return {"error": "Loi ket noi TST"}


VENDOR_DISPATCH = {
    258: {"fn": _call_catson, "needs_brand": False},
    491: {"fn": _call_misumi, "needs_brand": True},
    3353: {"fn": _call_tst, "needs_brand": False},
}


def vendor_check_stream(part_numbers):
    """Step 2: SSE generator for vendor lookup on selected part_numbers."""
    if not part_numbers:
        yield {"type": "done"}
        return

    vendor_tasks = []

    for idx, pn in enumerate(part_numbers):
        rows = _fetchall("SELECT * FROM products WHERE LOWER(part_number) = LOWER(%s)", (pn,))
        if not rows:
            yield {
                "type": "part_info",
                "idx": idx,
                "part_number": pn,
                "part_description": "",
                "vendors": [],
                "vendor_count": 0,
            }
            continue

        row = rows[0]
        part_desc = row.get("part_description", "")
        part_id = row["part_id"]
        brand = row.get("brand_name") or _extract_brand(part_desc)
        vendors = _find_vendors(pn)

        yield {
            "type": "part_info",
            "idx": idx,
            "part_id": part_id,
            "part_number": pn,
            "part_description": part_desc,
            "brand_name": brand,
            "vendors": [
                {"vendor_id": v["vendor_id"], "vendor_name": v["vendor_name"]}
                for v in vendors
            ],
            "vendor_count": len(vendors),
        }

        for vendor in vendors:
            vendor_tasks.append({
                "idx": idx,
                "part_number": pn,
                "brand": brand,
                **vendor,
            })

    if not vendor_tasks:
        yield {"type": "done"}
        return

    futures = {}
    with ThreadPoolExecutor(max_workers=9) as executor:
        for task in vendor_tasks:
            vid = task["vendor_id"]
            vpn = task["vendor_part_number"]
            config = VENDOR_DISPATCH.get(vid)
            if not config:
                continue

            if vid == 258:
                future = executor.submit(config["fn"], task["part_number"], vpn)
            elif config["needs_brand"]:
                future = executor.submit(config["fn"], vpn, task["brand"])
            else:
                future = executor.submit(config["fn"], vpn)

            futures[future] = {
                "idx": task["idx"],
                "vendor_id": vid,
                "vendor_name": task["vendor_name"],
                "part_number": task["part_number"],
            }

        try:
            for future in as_completed(futures, timeout=30):
                meta = futures[future]
                try:
                    result = future.result(timeout=0)
                    yield {
                        "type": "vendor_result",
                        "idx": meta["idx"],
                        "vendor_id": meta["vendor_id"],
                        "vendor_name": meta["vendor_name"],
                        "part_number": meta["part_number"],
                        **(result if result else {"error": "Empty response"}),
                    }
                except Exception:
                    yield {
                        "type": "vendor_result",
                        "idx": meta["idx"],
                        "vendor_id": meta["vendor_id"],
                        "vendor_name": meta["vendor_name"],
                        "part_number": meta["part_number"],
                        "error": "Timeout hoac loi ket noi",
                    }
        except TimeoutError:
            for future, meta in futures.items():
                if not future.done():
                    future.cancel()
                    yield {
                        "type": "vendor_result",
                        "idx": meta["idx"],
                        "vendor_id": meta["vendor_id"],
                        "vendor_name": meta["vendor_name"],
                        "part_number": meta["part_number"],
                        "error": "Timeout (>30s)",
                    }

    yield {"type": "done"}
