"""Shared token filtering utilities for search and brand detection."""
import re

# Vietnamese words/specs that are NOT part numbers
VIET_WORDS = {
    'màu', 'trắng', 'đỏ', 'xanh', 'vàng', 'đen', 'nâu', 'hồng', 'tím', 'xám', 'cam',
    'dương', 'lá', 'đậm', 'nhạt', 'nước', 'biển', 'lục', 'bạc',
    'inox', 'thép', 'đồng', 'nhựa', 'nhôm', 'cao', 'su', 'gỗ', 'sắt', 'kẽm',
    'mạ', 'trơn', 'crom',
    'loại', 'kiểu', 'dạng', 'cái', 'bộ', 'hộp', 'bịch', 'cuộn', 'thanh', 'cây',
    'sợi', 'tấm', 'miếng', 'chiếc', 'đôi', 'thùng', 'chai', 'túi', 'gói',
    'ren', 'lửng', 'ngoài', 'trong', 'trái', 'phải',
    'hai', 'một', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười',
    'không', 'nắp', 'chắn', 'tiếp', 'xúc', 'góc', 'rãnh', 'sâu',
    'cố', 'định', 'xoay', 'có', 'khóa', 'phanh',
    'vành', 'rộng', 'dài', 'ngắn', 'lớn', 'nhỏ', 'mỏng', 'dày',
    'độ', 'nhám', 'mềm', 'cứng',
    'bước', 'mét', 'inch', 'type', 'plate', 'stem',
    'solo', 'set', 'kit', 'pro', 'max', 'plus', 'mini', 'super',
    'dn', 'od', 'id', 'dia', 'mm', 'cm',
    'nitrile',
    'hiệu', 'hàn', 'que', 'máy', 'size',
    'dòng', 'số', 'mặt', 'bích', 'hình', 'thoi',
    'base', 'contact', 'cleaner', 'clear', 'smoke',
    'malaysia',
    # Common Vietnamese product words
    'keo', 'dán', 'băng', 'khẩu', 'trang', 'mũi', 'khoan', 'lưỡi', 'cắt',
    'đĩa', 'mài', 'máy', 'bắn', 'vít', 'ốc', 'đai', 'bulong',
    'bu', 'lông', 'vòng', 'bi', 'lục', 'giác', 'chìm',
    # Vietnamese stop words for search context (no diacritics)
    'tui', 'can', 'tim', 'cai', 'nay', 'cho', 'muon', 'xin', 'hay', 'duoc',
    'ban', 'mua', 'dat', 'hang', 'san', 'pham', 'bao', 'nhieu', 'gia',
}

DIM_PATTERN = re.compile(
    r'^\d+(\.\d+)?x\d+(\.\d+)?(x\d+(\.\d+)?)?(mm|cm|m)?$', re.IGNORECASE)

SPEC_WITH_UNIT = re.compile(
    r'^\d+(\.\d+|,\d+)?(mm|cm|m|kg|g|ml|l|w|v|a|kva|ah|inch|kw|mpa)$', re.IGNORECASE)

SHORT_NUMBER = re.compile(r'^\d{1,4}$')

VIET_CHAR_PATTERN = re.compile(
    r'[àáảãạăắằẵặâấầẩẫậđéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ]'
)


def tokenize(text: str) -> list[str]:
    """Split text into tokens by whitespace and punctuation."""
    if not text:
        return []
    # Split by whitespace, then strip punctuation from each token
    raw_tokens = text.split()
    tokens = []
    for t in raw_tokens:
        t = t.strip(" -,;:./\\()[]{}\"'")
        if t:
            tokens.append(t)
    return tokens


def filter_tokens(tokens: list[str]) -> list[str]:
    """Filter out noise tokens: Vietnamese words, short numbers, dimensions, specs."""
    filtered = []
    for t in tokens:
        if not t or len(t) < 2:
            continue
        if t.lower() in VIET_WORDS:
            continue
        if DIM_PATTERN.match(t):
            continue
        if SPEC_WITH_UNIT.match(t):
            continue
        if SHORT_NUMBER.match(t):
            continue
        if VIET_CHAR_PATTERN.search(t.lower()):
            continue
        # Skip pure alphabetic short words (likely Vietnamese without diacritics)
        if t.isalpha() and len(t) <= 4:
            continue
        filtered.append(t)
    return filtered
