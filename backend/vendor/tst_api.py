import requests
from bs4 import BeautifulSoup
import json
import re

BASE_URL = "https://vongbicongnghiep.vn"
SEARCH_URL = f"{BASE_URL}/?s={{query}}&post_type=product"

SESSION = requests.Session()
SESSION.headers.update({
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8",
})


def _normalize(text):
    """Normalize text for comparison: lowercase, strip non-alphanumeric."""
    return re.sub(r"[^a-z0-9]", "", text.lower())


def _is_relevant(product_name, query):
    """Check if a product name is relevant to the search query.

    WooCommerce full-text search matches individual words, so searching
    '100X120X10 HMSA10 RG' can return '6X16X7 HMS5 RG'. We extract the
    dimension pattern (e.g. '100X120X10') from the query and require
    the product name to contain it.
    """
    q_norm = _normalize(query)
    name_norm = _normalize(product_name)

    # Extract dimension-like tokens from query (e.g. "100x120x10")
    dim_tokens = re.findall(r"\d+x\d+x\d+", q_norm)
    if dim_tokens:
        return any(tok in name_norm for tok in dim_tokens)

    # Fallback: check that all alphanumeric tokens from query appear in name
    q_tokens = re.findall(r"[a-z0-9]+", q_norm)
    return all(tok in name_norm for tok in q_tokens)


def _do_search(query):
    """Execute a single search request and return parsed products."""
    url = SEARCH_URL.format(query=requests.utils.quote(query))
    r = SESSION.get(url, timeout=15)
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "html.parser")

    products = []
    for item in soup.select("li.product"):
        product = _parse_search_item(item)
        if product:
            products.append(product)
    return products


def _query_to_slug(query):
    """Convert query to TST URL slug.

    Pattern: strip -SKF suffix, replace spaces/slashes with dashes, lowercase.
    E.g. '1202 ETN9-SKF' -> '1202-etn9'
         '100X120X10 HMSA10 V' -> '100x120x10-hmsa10-v'
    """
    slug = re.sub(r"-SKF$", "", query.strip(), flags=re.IGNORECASE)
    slug = slug.replace(" ", "-").replace("/", "-").lower()
    # Collapse multiple dashes
    slug = re.sub(r"-+", "-", slug).strip("-")
    return slug


def _try_direct_url(query):
    """Try to access product page directly via URL slug. Returns detail or None."""
    slug = _query_to_slug(query)
    url = f"{BASE_URL}/san-pham/{slug}/"
    try:
        r = SESSION.get(url, timeout=15)
        if r.status_code == 200 and "/san-pham/" in r.url:
            soup = BeautifulSoup(r.text, "html.parser")
            # Verify it's a product page (has product title)
            if soup.select_one(".product_title, h1.entry-title"):
                return _parse_product_page(soup, url)
    except Exception:
        pass
    return None


def search_products(query):
    """Search TST website. Tries direct URL first, then WooCommerce search."""
    try:
        # Strategy 1: direct URL access (fastest)
        direct = _try_direct_url(query)
        if direct and "error" not in direct:
            return [direct]

        # Strip -SKF suffix for search
        clean_query = re.sub(r"-SKF$", "", query.strip(), flags=re.IGNORECASE)
        # Normalize dashes to spaces for WooCommerce search
        search_query = clean_query.replace("-", " ")

        # Strategy 2: WooCommerce search with full query
        products = _do_search(search_query)
        relevant = [p for p in products if _is_relevant(p.get("name", ""), clean_query)]

        # Strategy 3: search with just the dimension part
        if not relevant:
            dim_match = re.search(r"\d+[Xx]\d+[Xx]\d+", clean_query)
            if dim_match:
                products = _do_search(dim_match.group(0))
                relevant = [p for p in products if _is_relevant(p.get("name", ""), clean_query)]

        # Strategy 4: return unfiltered as last resort
        if not relevant and products:
            relevant = products

        return relevant or None
    except Exception as e:
        return {"error": str(e)}


def _parse_search_item(item):
    """Parse a single product item from search results."""
    link_tag = item.select_one("a.woocommerce-LoopProduct-link, a[href*='/san-pham/']")
    if not link_tag:
        link_tag = item.find("a", href=True)
    product_url = link_tag["href"] if link_tag else None

    title_tag = item.select_one(".woocommerce-loop-product__title")
    name = title_tag.get_text(strip=True) if title_tag else ""

    img_tag = item.select_one("img")
    image = ""
    if img_tag:
        # Prefer lazy-load src over placeholder SVG
        image = (
            img_tag.get("data-lazy-src", "")
            or img_tag.get("data-src", "")
            or img_tag.get("src", "")
        )
        if image.startswith("data:"):
            image = ""

    price_tag = item.select_one(".price")
    price = _extract_price(price_tag) if price_tag else None

    stock = _extract_stock_from_item(item)

    return {
        "name": name,
        "url": product_url,
        "image": image,
        "price": price,
        "stock": stock,
        "source": "tst",
    }


def get_product_detail(product_url):
    """Fetch full product detail page for SKU, stock, price, images."""
    try:
        r = SESSION.get(product_url, timeout=15)
        r.raise_for_status()
        soup = BeautifulSoup(r.text, "html.parser")
        return _parse_product_page(soup, product_url)
    except Exception as e:
        return {"error": str(e), "url": product_url}


def _parse_product_page(soup, product_url):
    """Parse product detail page."""
    result = {"url": product_url, "source": "tst"}

    # Name
    title = soup.select_one(".product_title, h1.entry-title")
    result["name"] = title.get_text(strip=True) if title else ""

    # SKU
    sku_tag = soup.select_one(".sku_wrapper .sku, .sku")
    result["sku"] = sku_tag.get_text(strip=True) if sku_tag else ""

    # Price
    price_tag = soup.select_one(".summary .price, p.price")
    result["price"] = _extract_price(price_tag) if price_tag else None

    # Stock from page text
    result["stock"] = _extract_stock_from_page(soup)

    # Category
    cat_tag = soup.select_one(".posted_in")
    result["category"] = cat_tag.get_text(strip=True) if cat_tag else ""

    # Images
    result["images"] = _extract_images(soup)
    result["image"] = result["images"][0] if result["images"] else ""

    # Try JSON-LD for extra data
    _enrich_from_jsonld(soup, result)

    return result


def _extract_price(tag):
    """Extract numeric price from a price element."""
    if not tag:
        return None
    text = tag.get_text(strip=True)
    # Remove currency symbols, dots as thousands separator, spaces
    numbers = re.findall(r"[\d.]+", text.replace(".", "").replace(",", "."))
    if not numbers:
        # Try with dot as thousands sep: "313.000"
        numbers = re.findall(r"[\d]+", text)
    if numbers:
        try:
            return int(numbers[0])
        except ValueError:
            try:
                return int(float(numbers[0]))
            except ValueError:
                pass
    return None


def _extract_stock_from_item(item):
    """Extract stock quantity from search result item."""
    text = item.get_text()
    match = re.search(r"[Tt][oồ]n\s*kho[:\s]*(\d+)", text)
    if match:
        return int(match.group(1))
    return None


def _extract_stock_from_page(soup):
    """Extract stock quantity from product detail page."""
    # Look for "Tồn kho: X" pattern anywhere
    full_text = soup.get_text()
    match = re.search(r"[Tt][oồ]n\s*kho[:\s]*(\d+)", full_text)
    if match:
        return int(match.group(1))

    # Check stock status from WooCommerce class
    stock_tag = soup.select_one(".stock")
    if stock_tag:
        stock_text = stock_tag.get_text(strip=True)
        num = re.search(r"(\d+)", stock_text)
        if num:
            return int(num.group(1))
        if "in stock" in stock_text.lower() or "còn hàng" in stock_text.lower():
            return -1  # In stock but unknown qty

    return None


def _extract_images(soup):
    """Extract product images from detail page."""
    images = []

    # WooCommerce gallery images
    gallery = soup.select(
        ".woocommerce-product-gallery__image img, "
        ".woocommerce-product-gallery img"
    )
    for img in gallery:
        src = (
            img.get("data-large_image")
            or img.get("data-lazy-src")
            or img.get("data-src")
            or img.get("src")
        )
        if src and src not in images and "placeholder" not in src and not src.startswith("data:"):
            images.append(src)

    # Fallback: main product image
    if not images:
        main_img = soup.select_one(".wp-post-image, .product img")
        if main_img:
            src = main_img.get("data-lazy-src") or main_img.get("data-src") or main_img.get("src")
            if src and "placeholder" not in src and not src.startswith("data:"):
                images.append(src)

    return images


def _find_product_in_jsonld(data):
    """Recursively find Product type in JSON-LD data."""
    if isinstance(data, dict):
        if data.get("@type") == "Product":
            return data
        # Check @graph array
        if "@graph" in data:
            for item in data["@graph"]:
                found = _find_product_in_jsonld(item)
                if found:
                    return found
    elif isinstance(data, list):
        for item in data:
            found = _find_product_in_jsonld(item)
            if found:
                return found
    return None


def _enrich_from_jsonld(soup, result):
    """Try to extract extra info from JSON-LD structured data."""
    for script in soup.select('script[type="application/ld+json"]'):
        try:
            data = json.loads(script.string)
            product = _find_product_in_jsonld(data)
            if not product:
                continue

            if not result.get("sku"):
                result["sku"] = product.get("sku", "")
            if not result.get("name"):
                result["name"] = product.get("name", "")

            offers = product.get("offers", {})
            if isinstance(offers, list):
                offers = offers[0] if offers else {}
            if not result.get("price") and offers.get("price"):
                try:
                    result["price"] = int(float(offers["price"]))
                except (ValueError, TypeError):
                    pass

            if not result.get("images") and product.get("image"):
                imgs = product["image"]
                if isinstance(imgs, str):
                    imgs = [imgs]
                result["images"] = imgs
                if not result.get("image") and imgs:
                    result["image"] = imgs[0]

            # Category from breadcrumb in @graph
            if not result.get("category") and "@graph" in (data if isinstance(data, dict) else {}):
                for item in data["@graph"]:
                    if item.get("@type") == "BreadcrumbList":
                        items = item.get("itemListElement", [])
                        cats = [i.get("name", "") for i in items if i.get("name")]
                        if cats:
                            result["category"] = " > ".join(cats[1:])  # skip "Trang chủ"
                        break

            break
        except (json.JSONDecodeError, TypeError):
            continue


def check_product(query):
    """Main entry: search and return detailed results for a query."""
    matches = search_products(query)
    if matches is None:
        return [{"error": f"Khong tim thay san pham: {query}", "query": query}]
    if isinstance(matches, dict) and "error" in matches:
        return [matches]

    results = []
    for match in matches:
        # Skip detail fetch if already came from direct URL (has sku field)
        if match.get("sku"):
            results.append(match)
            continue
        product_url = match.get("url")
        if product_url:
            detail = get_product_detail(product_url)
            merged = {**match, **{k: v for k, v in detail.items() if v}}
            results.append(merged)
        else:
            results.append(match)

    return results
