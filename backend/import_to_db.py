"""Import bearing parts from Excel files into PostgreSQL products table.

Reads bearing_part.xlsx and matching-part.xlsx, extracts brand_name and brand_code,
inserts into products table (skips existing part_ids and part_numbers).
"""
import re
import sys
import asyncio

import pandas as pd
import asyncpg

DB_CONFIG = {
    "host": "localhost",
    "port": 5433,
    "database": "product_search",
    "user": "minio",
    "password": "Minio2024",
}

# Map part_number prefix -> brand_name
PREFIX_TO_BRAND = {
    "SKF": "SKF",
    "NTN": "NTN",
    "KOY": "KOYO",
    "NSK": "NSK",
    "FAG": "FAG",
    "INA": "INA",
    "IKO": "IKO",
    "THK": "THK",
    "ASH": "ASAHI",
    "NAC": "NACHI",
    "EZO": "EZO",
    "FYH": "FYH",
    "MNB": "NMB",
    "NAS": "NASIHA",
    "KAT": "KATO",
    "MSM": "MISUMI",
    "KSU": "KSU",
    "IWA": "IWA",
    "KBCB": "KBC",
}

# Known brand names to detect in description
BRAND_KEYWORDS = [
    "SKF", "NTN", "KOYO", "NSK", "FAG", "INA", "TIMKEN", "NACHI",
    "IKO", "THK", "ASAHI", "FYH", "NMB", "EZO", "MISUMI",
]


def extract_brand(part_number, part_description):
    """Extract brand_name from part_number prefix or description."""
    pn = str(part_number).strip()

    # Try prefix mapping
    prefix = pn.split("-")[0].upper()
    if prefix in PREFIX_TO_BRAND:
        return PREFIX_TO_BRAND[prefix]

    # Try description keywords
    desc_upper = str(part_description).upper()
    for brand in BRAND_KEYWORDS:
        if brand in desc_upper:
            return brand

    return None


def extract_brand_code(part_number, brand_name):
    """Extract brand_code (the model/spec part) from part_number.

    Examples:
        SKF-6202-2Z -> 6202-2Z
        KOY-6205-ZZ -> 6205-ZZ
        NTN-NU315 -> NU315
        ASH-UCP206 -> UCP206
    """
    pn = str(part_number).strip()

    # Remove brand prefix (first segment before -)
    parts = pn.split("-", 1)
    if len(parts) > 1:
        code = parts[1]
        return code.strip("-").strip()

    return None


def load_excel_data():
    """Load and merge data from both Excel files."""
    sys.stdout.reconfigure(encoding="utf-8")

    # bearing_part.xlsx
    bp = pd.read_excel("../Bearing_part.xlsx")
    bp_unique = bp.drop_duplicates(subset="part_id")[
        ["part_id", "part_number", "part_description"]
    ].copy()
    print(f"bearing_part.xlsx: {len(bp_unique)} unique parts")

    # matching-part.xlsx
    mp = pd.read_excel("../CatSonNTN_Checking/matching-part.xlsx")
    mp = mp.rename(
        columns={"Part ID": "part_id", "Part #": "part_number", "Description": "part_description"}
    )
    mp_unique = mp.drop_duplicates(subset="part_id")[
        ["part_id", "part_number", "part_description"]
    ].copy()
    print(f"matching-part.xlsx: {len(mp_unique)} unique parts")

    # Combine and deduplicate by part_id
    combined = pd.concat([bp_unique, mp_unique]).drop_duplicates(subset="part_id")
    print(f"Combined: {len(combined)} unique parts")

    # Clean NaN and invalid part_ids
    combined = combined.dropna(subset=["part_id", "part_number"])
    combined["part_id"] = pd.to_numeric(combined["part_id"], errors="coerce")
    combined = combined.dropna(subset=["part_id"])
    combined["part_id"] = combined["part_id"].astype(int)
    combined["part_number"] = combined["part_number"].astype(str).str.strip()
    combined["part_description"] = combined["part_description"].fillna("").astype(str).str.strip()

    # Extract brand info
    combined["brand_name"] = combined.apply(
        lambda r: extract_brand(r["part_number"], r["part_description"]), axis=1
    )
    combined["brand_code"] = combined.apply(
        lambda r: extract_brand_code(r["part_number"], r["brand_name"]) if r["brand_name"] else None,
        axis=1,
    )

    # Stats
    has_brand = combined["brand_name"].notna().sum()
    print(f"With brand: {has_brand}/{len(combined)} ({100*has_brand/len(combined):.1f}%)")
    print("\nBrand distribution:")
    print(combined["brand_name"].value_counts().head(15).to_string())

    return combined


async def import_to_db(df):
    """Insert new parts into PostgreSQL, skip existing part_ids and part_numbers."""
    conn = await asyncpg.connect(**DB_CONFIG)

    # Get existing part_ids and part_numbers
    existing_ids = set(
        row["part_id"] for row in await conn.fetch("SELECT part_id FROM products")
    )
    existing_pns = set(
        row["part_number"].lower()
        for row in await conn.fetch("SELECT part_number FROM products")
    )
    print(f"\nExisting in DB: {len(existing_ids)} part_ids, {len(existing_pns)} part_numbers")

    # Filter new records (skip if part_id OR part_number already exists)
    new_records = []
    skipped_id = 0
    skipped_pn = 0
    for _, row in df.iterrows():
        if int(row["part_id"]) in existing_ids:
            skipped_id += 1
            continue
        if str(row["part_number"]).lower() in existing_pns:
            skipped_pn += 1
            continue
        new_records.append(row)

    print(f"Skipped (ID exists): {skipped_id}")
    print(f"Skipped (PN exists): {skipped_pn}")
    print(f"New to insert: {len(new_records)}")

    if not new_records:
        print("Nothing to insert!")
        await conn.close()
        return

    # Insert in batches
    inserted = 0
    errors = 0
    batch_size = 500

    for i in range(0, len(new_records), batch_size):
        batch = new_records[i : i + batch_size]
        values = []
        for row in batch:
            values.append((
                int(row["part_id"]),
                str(row["part_number"]).strip(),
                str(row["part_description"]).strip(),
                row["brand_name"] if pd.notna(row["brand_name"]) else None,
                row["brand_code"] if pd.notna(row["brand_code"]) else None,
            ))

        try:
            await conn.executemany(
                """INSERT INTO products (part_id, part_number, part_description, brand_name, brand_code)
                   VALUES ($1, $2, $3, $4, $5)
                   ON CONFLICT (part_id) DO NOTHING""",
                values,
            )
            inserted += len(batch)
            print(f"  Inserted batch {i//batch_size + 1}: {len(batch)} records")
        except Exception as e:
            # Fallback: insert one by one to skip individual conflicts
            for v in values:
                try:
                    await conn.execute(
                        """INSERT INTO products (part_id, part_number, part_description, brand_name, brand_code)
                           VALUES ($1, $2, $3, $4, $5)
                           ON CONFLICT DO NOTHING""",
                        *v,
                    )
                    inserted += 1
                except Exception as e2:
                    errors += 1

    # Verify
    total = await conn.fetchval("SELECT COUNT(*) FROM products")
    print(f"\nDone! Inserted: {inserted}, Errors: {errors}")
    print(f"Total products in DB: {total}")

    await conn.close()


if __name__ == "__main__":
    df = load_excel_data()
    asyncio.run(import_to_db(df))
