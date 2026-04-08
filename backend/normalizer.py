"""Text normalization: abbreviation replacement + regex unit conversion. Sync version."""
import re
import unicodedata


class Normalizer:
    def __init__(self):
        self.normalize_rules: list[tuple[str, str]] = []
        self.regex_rules: list[tuple[re.Pattern, float, str]] = []
        self._brand_names: list[str] = []

    def load_rules(self, conn):
        """Load rules from database (sync)."""
        with conn.cursor() as cur:
            cur.execute("SELECT from_text, to_text FROM normalize_rules ORDER BY length(from_text) DESC")
            self.normalize_rules = [(r[0].lower(), r[1]) for r in cur.fetchall()]

            cur.execute("SELECT DISTINCT brand_name FROM products WHERE brand_name IS NOT NULL")
            self._brand_names = [r[0] for r in cur.fetchall()]

            cur.execute("SELECT regex_pattern, multiplier, to_unit FROM regex_rules")
            seen = set()
            self.regex_rules = []
            for row in cur.fetchall():
                key = (row[0], float(row[1]))
                if key not in seen:
                    seen.add(key)
                    try:
                        pattern = re.compile(row[0], re.IGNORECASE)
                        self.regex_rules.append((pattern, float(row[1]), row[2]))
                    except re.error:
                        pass

    def normalize(self, text: str) -> str:
        if not text:
            return ""
        text = unicodedata.normalize("NFC", text)
        text = text.lower().strip()

        for from_text, to_text in self.normalize_rules:
            if " " in from_text:
                text = text.replace(from_text, to_text)
            else:
                text = re.sub(r'\b' + re.escape(from_text) + r'\b', to_text, text)

        for pattern, multiplier, to_unit in self.regex_rules:
            if multiplier == 1.0:
                continue
            text = self._apply_unit_conversion(text, pattern, multiplier, to_unit)

        return text.strip()

    def _apply_unit_conversion(self, text, pattern, multiplier, to_unit):
        brand_tokens = {b.lower() for b in self._brand_names} if self._brand_names else set()

        def replacer(m):
            matched = m.group(0).strip()
            if matched.lower() in brand_tokens:
                return m.group(0)
            val = float(m.group(1))
            converted = val * multiplier
            if converted == int(converted):
                return f"{int(converted)}{to_unit}"
            return f"{converted:.1f}{to_unit}"

        return pattern.sub(replacer, text)
