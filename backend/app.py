"""Full Flow Bearing Search - Chat UI with OpenAI + 2-Step vendor check."""
import json
import os
import sys
import tempfile

import numpy as np
from flask import Flask, Response, render_template, request, stream_with_context, jsonify
from flask.json.provider import DefaultJSONProvider
from openai import OpenAI

_backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(_backend_dir, "vendor"))

import full_flow_search  # noqa: E402
import file_parser  # noqa: E402
import chat_tools  # noqa: E402


class NumpyJSONProvider(DefaultJSONProvider):
    def default(self, o):
        if isinstance(o, (np.integer,)):
            return int(o)
        if isinstance(o, (np.floating,)):
            return float(o)
        if isinstance(o, np.ndarray):
            return o.tolist()
        if isinstance(o, (np.bool_,)):
            return bool(o)
        return super().default(o)


app = Flask(__name__)
app.json_provider_class = NumpyJSONProvider
app.json = NumpyJSONProvider(app)


@app.route("/")
def index():
    return render_template("index.html")


# --- Step 1: Search (returns JSON) ---
@app.route("/search", methods=["POST"])
def search():
    """Search products by text queries. Returns JSON with matches per query."""
    data = request.get_json(silent=True)
    if data and "queries" in data:
        text = "\n".join(data["queries"])
    else:
        text = request.form.get("queries", "")

    if not text.strip():
        return jsonify({"results": []})

    results = full_flow_search.search_products(text)
    return jsonify({"results": results})


@app.route("/upload", methods=["POST"])
def upload():
    """Upload file, extract queries via LLM, return JSON search results."""
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    f = request.files["file"]
    if not f.filename:
        return jsonify({"error": "Empty filename"}), 400

    ext = f.filename.rsplit(".", 1)[-1].lower() if "." in f.filename else ""
    if ext not in file_parser.SUPPORTED_EXTENSIONS:
        return jsonify({"error": f"Unsupported: .{ext}"}), 400

    content = f.read()
    if len(content) > file_parser.MAX_FILE_SIZE:
        return jsonify({"error": "File too large (max 10MB)"}), 413

    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}")
    try:
        tmp.write(content)
        tmp.close()
        queries = file_parser.parse_file(tmp.name, ext)
    finally:
        try:
            os.unlink(tmp.name)
        except OSError:
            pass

    if not queries:
        return jsonify({"results": [], "extracted": 0})

    # Try LLM extraction for structured products + quantities
    text = "\n".join(queries)
    try:
        client = _get_openai_client()
        extracted = chat_tools.llm_extract_products(client, text)
    except Exception:
        extracted = None

    if extracted:
        results = []
        quantities = {}
        for item in extracted:
            q, qty = item["query"], item.get("quantity", 1)
            raw = full_flow_search.search_products(q)
            for r in raw:
                for m in r.get("matches") or []:
                    if m.get("part_number") and m["part_number"] not in quantities:
                        quantities[m["part_number"]] = qty
            results.extend(raw)
        return jsonify({"results": results, "extracted": len(extracted), "quantities": quantities})

    # Fallback: raw search without quantities
    results = full_flow_search.search_products(text)
    return jsonify({"results": results, "extracted": len(queries)})


@app.route("/upload-images", methods=["POST"])
def upload_images():
    """Upload images for LLM vision extraction, return JSON search results."""
    files = request.files.getlist("files")
    if not files:
        return jsonify({"error": "No files"}), 400
    if len(files) > file_parser.MAX_IMAGES:
        return jsonify({"error": f"Max {file_parser.MAX_IMAGES} images"}), 400

    all_extracted = []
    fallback_queries = []

    for f in files:
        ext = f.filename.rsplit(".", 1)[-1].lower() if f.filename and "." in f.filename else ""
        if ext not in file_parser.IMAGE_EXTENSIONS:
            return jsonify({"error": f"Unsupported image: .{ext}"}), 400
        img_content = f.read()
        if len(img_content) > file_parser.MAX_IMAGE_SIZE:
            return jsonify({"error": f"Image too large: {f.filename}"}), 413

        # Try LLM vision extraction
        mime_map = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "bmp": "image/bmp", "tiff": "image/tiff"}
        mime_type = mime_map.get(ext, "image/png")
        try:
            client = _get_openai_client()
            extracted = chat_tools.llm_extract_from_image(client, img_content, mime_type)
        except Exception:
            extracted = None

        if extracted:
            all_extracted.extend(extracted)
        else:
            # Fallback: RapidOCR via file_parser
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}")
            try:
                tmp.write(img_content)
                tmp.close()
                fallback_queries.extend(file_parser.parse_image(tmp.name))
            finally:
                try:
                    os.unlink(tmp.name)
                except OSError:
                    pass

    # Search extracted products
    all_results = []
    quantities = {}

    for item in all_extracted:
        q, qty = item["query"], item.get("quantity", 1)
        raw = full_flow_search.search_products(q)
        for r in raw:
            for m in r.get("matches") or []:
                if m.get("part_number") and m["part_number"] not in quantities:
                    quantities[m["part_number"]] = qty
        all_results.extend(raw)

    # Fallback results (no quantities)
    if fallback_queries:
        text = "\n".join(fallback_queries)
        all_results.extend(full_flow_search.search_products(text))

    total = len(all_extracted) + len(fallback_queries)
    if not all_results:
        return jsonify({"results": [], "extracted": 0})
    return jsonify({"results": all_results, "extracted": total, "quantities": quantities})


# --- Step 2: Vendor Check (returns SSE stream) ---
@app.route("/vendor-check", methods=["POST"])
def vendor_check():
    """Check vendors for selected part_numbers. Returns SSE stream."""
    data = request.get_json(silent=True)
    if not data or not data.get("part_numbers"):
        return Response('data: {"type":"done"}\n\n', mimetype="text/event-stream")

    part_numbers = data["part_numbers"]
    if not isinstance(part_numbers, list) or len(part_numbers) > 100:
        return Response('data: {"type":"done"}\n\n', mimetype="text/event-stream")
    part_numbers = [str(pn)[:50] for pn in part_numbers]

    def generate():
        for event in full_flow_search.vendor_check_stream(part_numbers):
            line = json.dumps(event, ensure_ascii=False, default=str)
            yield f"data: {line}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )


_openai_client = None


def _get_openai_client():
    global _openai_client
    if _openai_client is None:
        api_key = os.getenv("OPENAI_API_KEY", "")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY not set in .env")
        _openai_client = OpenAI(api_key=api_key)
    return _openai_client


@app.route("/chat", methods=["POST"])
def chat():
    """Chat endpoint with OpenAI streaming + tool calling. Returns SSE."""
    data = request.get_json(silent=True) or {}
    user_messages = data.get("messages", [])
    product_context = data.get("product_context", "")

    if not isinstance(user_messages, list) or len(user_messages) > 50:
        return Response("Too many messages", status=400)
    total_len = sum(len(str(m.get("content", ""))) for m in user_messages)
    if total_len > 100000:
        return Response("Message content too large", status=400)

    import logging
    _log = logging.getLogger(__name__)
    _log.info("CHAT: %d messages, product_context=%d chars", len(user_messages), len(product_context))
    if user_messages:
        _log.info("LAST MSG: %s", str(user_messages[-1].get("content", ""))[:100])
    _log.info("PRODUCT_CTX: %s", product_context[:200] if product_context else "(empty)")

    messages = [{"role": "system", "content": chat_tools.CHAT_SYSTEM_PROMPT}]
    if product_context:
        messages.append({"role": "system", "content": f"Current product context:\n{product_context}"})
    for m in user_messages:
        role = m.get("role", "user")
        if role not in ("user", "assistant"):
            role = "user"
        messages.append({"role": role, "content": str(m.get("content", ""))[:10000]})

    def generate():
        try:
            client = _get_openai_client()
            yield from _stream_chat_with_tools(client, messages)
            yield f'data: {json.dumps({"type": "done"})}\n\n'
        except Exception as e:
            import logging
            logging.getLogger(__name__).exception("Chat error")
            error_msg = str(e)
            if "401" in error_msg or "Incorrect API key" in error_msg:
                error_msg = "Invalid API key - check OPENAI_API_KEY in .env"
            elif "429" in error_msg:
                error_msg = "Rate limited. Please wait and try again."
            else:
                error_msg = "An error occurred while processing your request."
            yield f'data: {json.dumps({"type": "error", "message": error_msg})}\n\n'

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )


def _stream_chat_with_tools(client, messages, max_rounds=2):
    """Stream chat with up to max_rounds of tool calling."""
    for _ in range(max_rounds):
        stream = client.chat.completions.create(
            model="gpt-4o-mini", messages=messages,
            tools=chat_tools.ALL_TOOLS, stream=True, timeout=60,
        )
        tool_calls_acc = {}
        for chunk in stream:
            choice = chunk.choices[0] if chunk.choices else None
            if not choice:
                continue
            delta = choice.delta

            if delta and delta.content:
                yield f'data: {json.dumps({"type": "text", "content": delta.content})}\n\n'

            if delta and delta.tool_calls:
                for tc in delta.tool_calls:
                    idx = tc.index
                    if idx not in tool_calls_acc:
                        tool_calls_acc[idx] = {"id": tc.id, "name": "", "args": ""}
                    if tc.id:
                        tool_calls_acc[idx]["id"] = tc.id
                    if tc.function and tc.function.name:
                        tool_calls_acc[idx]["name"] = tc.function.name
                    if tc.function and tc.function.arguments:
                        tool_calls_acc[idx]["args"] += tc.function.arguments

            if choice.finish_reason == "tool_calls":
                assistant_tool_calls = []
                tool_results_msgs = []

                for _idx, tc_data in sorted(tool_calls_acc.items()):
                    sse_events, content = chat_tools.handle_tool_call(
                        tc_data, full_flow_search.search_products,
                    )
                    for evt in sse_events:
                        yield f'data: {json.dumps(evt, default=str)}\n\n'

                    assistant_tool_calls.append({
                        "id": tc_data["id"], "type": "function",
                        "function": {"name": tc_data["name"], "arguments": tc_data["args"]},
                    })
                    tool_results_msgs.append({
                        "role": "tool", "tool_call_id": tc_data["id"], "content": content,
                    })

                messages.append({"role": "assistant", "tool_calls": assistant_tool_calls})
                messages.extend(tool_results_msgs)
                break  # Continue to next round

            if choice.finish_reason == "stop":
                return
        else:
            # Loop completed without break = no tool calls, done
            return

    # Final round: no tools, just text
    stream = client.chat.completions.create(
        model="gpt-4o-mini", messages=messages, stream=True, timeout=60,
    )
    for chunk in stream:
        choice = chunk.choices[0] if chunk.choices else None
        if choice and choice.delta and choice.delta.content:
            yield f'data: {json.dumps({"type": "text", "content": choice.delta.content})}\n\n'


if __name__ == "__main__":
    print(f"\n  Full Flow Bearing Search - http://localhost:5566")
    print(f"  Loaded {len(full_flow_search._vendor_df)} vendor mappings\n")
    app.run(debug=os.getenv("FLASK_DEBUG", "0") == "1", port=5566)
