"""Brand detection and code extraction. Sync version."""
from token_filter import VIET_WORDS, DIM_PATTERN, SPEC_WITH_UNIT, VIET_CHAR_PATTERN


class BrandDetector:
    def __init__(self):
        self.brands: list[str] = []

    def load_brands(self, conn):
        """Load brands from DB (sync)."""
        with conn.cursor() as cur:
            cur.execute("SELECT DISTINCT brand_name FROM products WHERE brand_name IS NOT NULL")
            self.brands = sorted([r[0] for r in cur.fetchall()], key=len, reverse=True)

    def detect_brand(self, text: str) -> str | None:
        text_lower = text.lower()
        for brand in self.brands:
            if brand.lower() in text_lower:
                return brand
        return None

    def extract_code_candidates(self, text: str, brand: str) -> list[str]:
        """Extract potential product codes after removing brand and noise."""
        text_lower = text.lower()
        brand_lower = brand.lower()

        idx = text_lower.find(brand_lower)
        if idx >= 0:
            remaining = text[:idx] + text[idx + len(brand):]
        else:
            remaining = text

        remaining = remaining.strip(" -,.")
        if not remaining:
            return []

        tokens = remaining.split()
        candidates = []

        for token in tokens:
            t = token.strip(" -,;:.")
            if not t or len(t) < 2:
                continue
            if t.lower() in VIET_WORDS:
                continue
            if DIM_PATTERN.match(t):
                continue
            if SPEC_WITH_UNIT.match(t):
                continue
            if VIET_CHAR_PATTERN.search(t.lower()):
                continue
            if t.isalpha() and len(t) <= 4:
                continue
            candidates.append(t)

        if not candidates:
            return []

        code_like = [c for c in candidates if any(ch.isdigit() for ch in c)]
        result = code_like if code_like else candidates

        # When multiple tokens, include combined forms + individual tokens
        # The search function handles filtering via part_number AND conditions
        if len(result) >= 2:
            dashed = "-".join(result)
            concat = "".join(result)
            return [dashed, concat] + result

        return result
