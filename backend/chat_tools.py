"""Chat tool schemas, system prompt, and handlers for OpenAI function calling.

Extracted from app.py to keep it under 200 lines.
Tools: search_products (existing), dispatch_ui_actions (new), extract_products (new).
"""
import json
import base64
import logging

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# System prompt
# ---------------------------------------------------------------------------

CHAT_SYSTEM_PROMPT = (
    "You are an expert bearing and industrial product sourcing assistant. "
    "Your job is to understand customer requests and search the product database.\n\n"
    "WORKFLOW:\n"
    "1. Customer describes what they need (may be informal, mixed Vietnamese/English)\n"
    "2. You extract each distinct product line from their message\n"
    "3. For EACH product line, call search_products with a concise search query\n"
    "4. Summarize what was found\n\n"
    "EXAMPLES:\n"
    "- Customer: 'tui can 2 con bulong m10 dai 20 inox 304, 20 con tan m10'\n"
    "  -> Call search_products('bulong m10 dai 20 inox 304')\n"
    "  -> Call search_products('tan m10')\n"
    "- Customer: 'cho toi bac dan SKF 6205 va NTN 6308'\n"
    "  -> Call search_products('SKF 6205')\n"
    "  -> Call search_products('NTN 6308')\n\n"
    "RULES:\n"
    "- Always extract and search each product separately\n"
    "- Keep search queries short and focused (part number, brand, key specs)\n"
    "- Strip quantities from search queries (quantities are for ordering, not searching)\n"
    "- Respond in the same language the user writes in\n"
    "- If unsure what they need, ask clarifying questions\n\n"
    "APP CONTROL — CRITICAL RULES:\n"
    "When user mentions ANY of these actions, you MUST call dispatch_ui_actions tool.\n"
    "DO NOT just reply with text saying you did it. The tool call is what actually does it.\n"
    "If you only reply with text, NOTHING happens in the app. The user will see no change.\n\n"
    "TRIGGER WORDS (Vietnamese) → MUST call dispatch_ui_actions:\n"
    '- "bao gia"/"báo giá" → add_to_quote (use part_number from context)\n'
    '- "xoa"/"xóa" → remove_product\n'
    '- "so luong"/"số lượng"/"sl" or any number like "10 cái" → set_quantity\n'
    '- "trang chu"/"về trang chủ" → navigate home\n'
    '- "chon"/"chọn" → select_product\n\n'
    "EXAMPLES — always call the tool, then reply with a short confirmation:\n"
    "- User: 'báo giá 10 cái' (context: KOY-51126 selected)\n"
    "  -> CALL dispatch_ui_actions([{action_type:'add_to_quote', part_number:'KOY-51126', quantity:10, tab:null, target:null}])\n"
    "  -> Then reply: 'Đã thêm KOY-51126 (10 cái) vào báo giá.'\n"
    "- User: 'xoá sản phẩm' (context: SKF-6205 selected)\n"
    "  -> CALL dispatch_ui_actions([{action_type:'remove_product', part_number:'SKF-6205', quantity:null, tab:null, target:null}])\n"
    "- User: 'về trang chủ'\n"
    "  -> CALL dispatch_ui_actions([{action_type:'navigate', target:'home', tab:null, part_number:null, quantity:null}])\n\n"
    "PRODUCT EXTRACTION:\n"
    "When user provides a list of products to search (e.g., 'skf 6002 6003 6004'),\n"
    "call extract_products to parse into structured items, then search each one.\n"
    "Default quantity = 1. Handle '2x SKF 6002' or '2 con SKF 6002' = quantity 2.\n"
)

EXTRACTION_SYSTEM_PROMPT = (
    "You are a product extraction assistant. Extract bearing/industrial product codes "
    "and quantities from the given text. Default quantity = 1.\n"
    "Examples:\n"
    "- '2 con SKF 6205, 10 con NTN 6308' -> [{query:'SKF 6205', quantity:2}, {query:'NTN 6308', quantity:10}]\n"
    "- 'SKF 6002 6003 6004' -> [{query:'SKF 6002', quantity:1}, {query:'SKF 6003', quantity:1}, {query:'SKF 6004', quantity:1}]\n"
    "- 'bulong M10x20 inox 304 x5' -> [{query:'bulong M10x20 inox 304', quantity:5}]\n"
)

# ---------------------------------------------------------------------------
# Tool schemas (OpenAI strict mode)
# ---------------------------------------------------------------------------

SEARCH_TOOL = {
    "type": "function",
    "function": {
        "name": "search_products",
        "description": "Search the product database for bearings by part number, description, or brand",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Search query (part number, brand + model, or description)",
                }
            },
            "required": ["query"],
        },
    },
}

DISPATCH_UI_ACTIONS_TOOL = {
    "type": "function",
    "function": {
        "name": "dispatch_ui_actions",
        "description": "Control the app UI: switch tabs, set quantities, remove products, navigate home, add to quote, select products",
        "strict": True,
        "parameters": {
            "type": "object",
            "properties": {
                "actions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "action_type": {
                                "type": "string",
                                "enum": [
                                    "switch_tab",
                                    "set_quantity",
                                    "remove_product",
                                    "navigate",
                                    "add_to_quote",
                                    "select_product",
                                ],
                            },
                            "tab": {"type": ["string", "null"], "enum": ["products", "quote", None]},
                            "part_number": {"type": ["string", "null"]},
                            "quantity": {"type": ["integer", "null"]},
                            "target": {"type": ["string", "null"], "enum": ["home", None]},
                        },
                        "required": ["action_type", "tab", "part_number", "quantity", "target"],
                        "additionalProperties": False,
                    },
                }
            },
            "required": ["actions"],
            "additionalProperties": False,
        },
    },
}

EXTRACT_PRODUCTS_TOOL = {
    "type": "function",
    "function": {
        "name": "extract_products",
        "description": "Extract structured product list with quantities from natural language text",
        "strict": True,
        "parameters": {
            "type": "object",
            "properties": {
                "products": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "query": {"type": "string"},
                            "quantity": {"type": "integer"},
                        },
                        "required": ["query", "quantity"],
                        "additionalProperties": False,
                    },
                }
            },
            "required": ["products"],
            "additionalProperties": False,
        },
    },
}

ALL_TOOLS = [SEARCH_TOOL, DISPATCH_UI_ACTIONS_TOOL, EXTRACT_PRODUCTS_TOOL]

# ---------------------------------------------------------------------------
# Tool handlers
# ---------------------------------------------------------------------------

def handle_tool_call(tc_data, search_fn):
    """Handle a single tool call. Returns (sse_events, tool_result_content).

    Args:
        tc_data: dict with keys 'id', 'name', 'args' (raw JSON string)
        search_fn: callable that takes a query string and returns search results
    Returns:
        tuple of (list of SSE event dicts, str content for tool result message)
    """
    name = tc_data["name"]
    try:
        args = json.loads(tc_data["args"])
    except json.JSONDecodeError:
        return [{"type": "error", "message": "Failed to parse tool arguments"}], "error"

    if name == "search_products":
        return _handle_search(args, search_fn)
    elif name == "dispatch_ui_actions":
        return _handle_dispatch_actions(args)
    elif name == "extract_products":
        return _handle_extract_products(args, search_fn)
    else:
        return [{"type": "error", "message": f"Unknown tool: {name}"}], "error"


def _handle_search(args, search_fn):
    """Execute search_products and return SSE events."""
    raw_results = search_fn(args["query"])
    flat = []
    for r in raw_results:
        for m in r.get("matches") or []:
            m["source_query"] = r["query"]
            flat.append(m)
    sse = [{"type": "search_results", "results": flat}]
    return sse, json.dumps(flat, default=str)


_VALID_ACTION_TYPES = {"switch_tab", "set_quantity", "remove_product", "navigate", "add_to_quote", "select_product"}


def _handle_dispatch_actions(args):
    """Validate and forward UI actions. Cap at 20, sanitize fields."""
    actions = args.get("actions", [])[:20]
    validated = []
    for a in actions:
        if a.get("action_type") not in _VALID_ACTION_TYPES:
            continue
        if a.get("quantity") is not None:
            a["quantity"] = max(1, min(9999, int(a["quantity"])))
        if a.get("part_number"):
            a["part_number"] = str(a["part_number"])[:100]
        validated.append(a)
    sse = [{"type": "actions", "actions": validated}]
    return sse, json.dumps({"dispatched": len(validated)})


def _handle_extract_products(args, search_fn):
    """Search each extracted product and return results with quantities."""
    products = args.get("products", [])[:50]
    all_sse = []
    all_results = []
    quantities = {}

    for item in products:
        query = item.get("query", "")
        qty = item.get("quantity", 1)
        if not query:
            continue

        raw_results = search_fn(query)
        flat = []
        batch_quantities = {}
        for r in raw_results:
            for m in r.get("matches") or []:
                m["source_query"] = r["query"]
                flat.append(m)
                if m.get("part_number") and m["part_number"] not in quantities:
                    quantities[m["part_number"]] = qty
                    batch_quantities[m["part_number"]] = qty

        if flat:
            all_sse.append({"type": "search_results", "results": flat, "quantities": batch_quantities})
            all_results.extend(flat)

    content = json.dumps({"found": len(all_results), "quantities": quantities}, default=str)
    return all_sse, content


# ---------------------------------------------------------------------------
# LLM extraction helpers (for file/image upload — Phase 4)
# ---------------------------------------------------------------------------

def llm_extract_products(client, text):
    """Send text to LLM for structured product extraction.

    Returns list of dicts: [{query: str, quantity: int}, ...]
    """
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": EXTRACTION_SYSTEM_PROMPT},
                {"role": "user", "content": text},
            ],
            tools=[EXTRACT_PRODUCTS_TOOL],
            tool_choice={"type": "function", "function": {"name": "extract_products"}},
            timeout=30,
        )
        tool_call = response.choices[0].message.tool_calls[0]
        return json.loads(tool_call.function.arguments)["products"]
    except Exception as e:
        logger.warning("LLM extraction failed: %s", e)
        return None


def llm_extract_from_image(client, image_bytes, mime_type):
    """Send image to GPT-4o-mini vision for OCR + product extraction.

    Returns list of dicts: [{query: str, quantity: int}, ...] or None on failure.
    """
    try:
        b64 = base64.b64encode(image_bytes).decode()
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": EXTRACTION_SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": [
                        {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{b64}"}},
                        {"type": "text", "text": "Extract all bearing/industrial products and quantities from this image."},
                    ],
                },
            ],
            tools=[EXTRACT_PRODUCTS_TOOL],
            tool_choice={"type": "function", "function": {"name": "extract_products"}},
            timeout=60,
        )
        tool_call = response.choices[0].message.tool_calls[0]
        return json.loads(tool_call.function.arguments)["products"]
    except Exception as e:
        logger.warning("LLM image extraction failed: %s", e)
        return None
