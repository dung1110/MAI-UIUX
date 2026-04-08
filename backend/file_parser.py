"""Parse uploaded Excel, PDF, and image files to extract product codes for search.

Adapted from New_Normalize for Flask (sync).
"""
import os
import re
import tempfile

import openpyxl
import pdfplumber

IMAGE_EXTENSIONS = {"png", "jpg", "jpeg", "bmp", "tiff"}
SUPPORTED_EXTENSIONS = {"xlsx", "pdf"} | IMAGE_EXTENSIONS
MAX_IMAGES = 5
MAX_IMAGE_SIZE = 5 * 1024 * 1024
MAX_FILE_SIZE = 10 * 1024 * 1024

HEADER_KEYWORDS = {
    "part_number": [
        "part#", "part no", "part number", "pn", "mã", "code", "item code",
        "item no", "sku", "mã sp", "mã sản phẩm", "product code", "mã hàng",
        "part", "item#", "sản phẩm",
    ],
    "description": [
        "description", "tên", "product", "item description",
        "tên sản phẩm", "mô tả", "chi tiết", "tên sp", "tên hàng",
        "item name", "product name", "nội dung",
    ],
    "brand": [
        "brand", "hãng", "thương hiệu", "nhà sản xuất", "manufacturer",
        "nsx", "nhãn hiệu",
    ],
    "noise": [
        "price", "giá", "đơn giá", "qty", "quantity", "sl", "số lượng",
        "total", "thành tiền", "tax", "tax%", "disc", "disc%", "vat",
        "uom", "đvt", "đơn vị", "đơn vị tính",
        "availability", "ship", "ship via", "shipping",
        "date", "ngày", "rev", "img", "image", "hình",
        "est", "required", "stt", "no", "#", "no.",
        "amount", "f.o.b", "fob", "currency", "status", "term",
        "followup", "sale person", "shipping account",
        "customer", "customer r.f.q",
    ],
}

NOISE_PATTERNS = [
    re.compile(r"^\d{1,3}(,\d{3})*(\.\d+)?$"),
    re.compile(r"^\d+(\.\d+)?%$"),
    re.compile(r"^\d{1,2}/\d{1,2}/\d{2,4}$"),
    re.compile(r"^\d+\s*day\(?s?\)?$", re.IGNORECASE),
    re.compile(r"^\d{1,2}$"),
    re.compile(r"^0+\.?0*$"),
]


def parse_file(filepath, ext):
    """Parse a file and return list of query strings."""
    if ext == "xlsx":
        return parse_excel(filepath)
    elif ext == "pdf":
        return parse_pdf(filepath)
    elif ext in IMAGE_EXTENSIONS:
        return parse_image(filepath)
    return []


def parse_excel(filepath):
    """Extract product queries from Excel with smart column detection."""
    wb = openpyxl.load_workbook(filepath, read_only=False)
    queries = []
    for ws in wb.worksheets:
        rows = [list(row) for row in ws.iter_rows(values_only=True)]
        queries.extend(_extract_from_rows(rows))
    wb.close()
    return _clean_queries(queries)


def parse_pdf(filepath):
    """Extract product queries from PDF with table detection."""
    queries = []
    with pdfplumber.open(filepath) as pdf:
        for page in pdf.pages:
            tables = page.extract_tables()
            if tables:
                product_tables = []
                for table in tables:
                    if len(table) < 2:
                        continue
                    rows = [[cell.strip() if cell else "" for cell in row] for row in table]
                    _, col_map = _detect_header_row(rows)
                    has_product = any(
                        r in ("part_number", "description", "brand")
                        for r in col_map.values()
                    ) if col_map else False
                    if has_product:
                        product_tables.append(rows)

                if product_tables:
                    for rows in product_tables:
                        queries.extend(_extract_from_rows(rows))
                else:
                    largest = max(tables, key=len)
                    rows = [[cell.strip() if cell else "" for cell in row] for row in largest]
                    queries.extend(_extract_from_rows(rows))
            else:
                text = page.extract_text()
                if text:
                    for line in text.split("\n"):
                        line = line.strip()
                        if line and len(line) >= 3:
                            queries.append(line)
    return _clean_queries(queries)


def parse_image(filepath):
    """Extract text from image using RapidOCR."""
    try:
        from rapidocr_onnxruntime import RapidOCR
        ocr = RapidOCR()
        result, _ = ocr(filepath)
        if not result:
            return []
        lines = _group_ocr_by_rows(result)
        return _clean_queries(lines)
    except ImportError:
        return ["[OCR not available - install rapidocr_onnxruntime]"]


def _group_ocr_by_rows(items, y_threshold=15.0):
    """Group OCR fragments into lines by Y-coordinate proximity."""
    if not items:
        return []

    fragments = []
    for item in items:
        bbox = item[0]
        text = item[1].strip() if len(item) >= 2 else ""
        if not text:
            continue
        y_center = (bbox[0][1] + bbox[2][1]) / 2
        x_left = bbox[0][0]
        height = bbox[2][1] - bbox[0][1]
        fragments.append((y_center, x_left, height, text))

    fragments.sort(key=lambda f: (f[0], f[1]))

    rows = []
    current_row = [fragments[0]]
    for frag in fragments[1:]:
        avg_y = sum(f[0] for f in current_row) / len(current_row)
        avg_h = sum(f[2] for f in current_row) / len(current_row)
        threshold = max(y_threshold, avg_h * 0.6)
        if abs(frag[0] - avg_y) <= threshold:
            current_row.append(frag)
        else:
            rows.append(current_row)
            current_row = [frag]
    rows.append(current_row)

    lines = []
    for row in rows:
        row.sort(key=lambda f: f[1])
        line = " ".join(f[3] for f in row).strip()
        if line and len(line) >= 3:
            lines.append(line)
    return lines


# --- Smart extraction helpers ---

def _extract_from_rows(rows):
    if not rows:
        return []
    header_idx, col_map = _detect_header_row(rows)
    if header_idx is not None and col_map:
        return _extract_by_columns(rows, header_idx, col_map)
    return _extract_all_cells(rows)


def _detect_header_row(rows):
    scan_limit = min(10, len(rows))
    for row_idx in range(scan_limit):
        row = rows[row_idx]
        non_empty = [c for c in row if c is not None and str(c).strip()]
        if len(non_empty) < 2:
            continue
        col_map = {}
        match_count = 0
        for col_idx, cell in enumerate(row):
            if cell is None:
                continue
            val = str(cell).strip().lower()
            # Skip cells that are too long to be a header (likely title/merged)
            if len(val) > 30:
                continue
            val_clean = re.sub(r"[#.\-_/\\()]", " ", val).strip()
            role = _classify_header(val, val_clean)
            if role:
                col_map[col_idx] = role
                if role != "noise":
                    match_count += 1
        # Need at least 1 product-related header + at least 2 total column matches
        if match_count >= 1 and len(col_map) >= 2:
            return row_idx, col_map
    return None, {}


def _classify_header(val, val_clean):
    for role, keywords in HEADER_KEYWORDS.items():
        for kw in keywords:
            # Exact match or cleaned exact match
            if val == kw or val_clean == kw:
                return role
            # Substring match only if cell is short (actual header, not title)
            if len(kw) >= 3 and kw in val and len(val) <= len(kw) + 8:
                return role
    return None


def _extract_by_columns(rows, header_idx, col_map):
    queries = []
    pn_cols = [i for i, r in col_map.items() if r == "part_number"]
    desc_cols = [i for i, r in col_map.items() if r == "description"]
    brand_cols = [i for i, r in col_map.items() if r == "brand"]
    noise_cols = set(i for i, r in col_map.items() if r == "noise")

    for row_idx in range(header_idx + 1, len(rows)):
        row = rows[row_idx]

        def get_val(col_idx):
            if col_idx < len(row) and row[col_idx] is not None:
                v = str(row[col_idx]).strip()
                v = re.sub(r"\s+", " ", v)
                return v if v else None
            return None

        brand_val = None
        for bi in brand_cols:
            brand_val = get_val(bi)
            if brand_val:
                break

        for pi in pn_cols:
            pn_val = get_val(pi)
            if pn_val and len(pn_val) >= 2:
                queries.append(f"{brand_val} {pn_val}" if brand_val else pn_val)

        for di in desc_cols:
            desc_val = get_val(di)
            if desc_val and len(desc_val) >= 3:
                queries.append(desc_val)

        if not pn_cols and not desc_cols and brand_val:
            for col_idx, cell in enumerate(row):
                if col_idx in noise_cols or col_idx in brand_cols:
                    continue
                val = get_val(col_idx)
                if val and len(val) >= 2:
                    queries.append(f"{brand_val} {val}")

    return queries


def _extract_all_cells(rows):
    queries = []
    for row in rows:
        for cell in row:
            if cell is None:
                continue
            val = str(cell).strip()
            val = re.sub(r"\s+", " ", val)
            if not val or len(val) < 3:
                continue
            if _is_noise_value(val):
                continue
            queries.append(val)
    return queries


def _is_noise_value(val):
    v = val.strip()
    if not v:
        return True
    if v.lower() in _all_noise_keywords():
        return True
    for pattern in NOISE_PATTERNS:
        if pattern.match(v):
            return True
    return False


_noise_kw_cache = None


def _all_noise_keywords():
    global _noise_kw_cache
    if _noise_kw_cache is None:
        _noise_kw_cache = set()
        for role, keywords in HEADER_KEYWORDS.items():
            if role == "noise":
                _noise_kw_cache.update(keywords)
    return _noise_kw_cache


def _clean_queries(queries):
    seen = set()
    cleaned = []
    for q in queries:
        q = q.strip()
        q = re.sub(r"\s+", " ", q)
        if not q or len(q) < 2:
            continue
        if _is_noise_value(q):
            continue
        key = q.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(q)
    return cleaned
