import os
import time
import requests
from dotenv import load_dotenv

load_dotenv()

API_BASE = "https://api.vn.misumi-ec.com/api/v1"
APP_ID = "6083a03d-34a3-4c9e-a19a-aa0f29aaa291"
LANG = "ENG"
SITE_URL = "https://vn.misumi-ec.com"

SESSION = requests.Session()
SESSION.headers.update({
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "application/json, text/plain, */*",
    "Referer": SITE_URL + "/",
    "Origin": SITE_URL,
})

# Playwright fallback (lazy init)
_pw_page = None
_pw_browser = None
_pw_instance = None


def _get_api_params():
    return {"applicationId": APP_ID, "lang": LANG}


def _parse_series(series, currency_code="VND"):
    """Parse a single series entry into a result dict."""
    return {
        "partNumber": series.get("partNumber", ""),
        "seriesName": series.get("seriesName", ""),
        "brandName": series.get("brandName", ""),
        "standardUnitPrice": series.get("minStandardUnitPrice"),
        "campaignUnitPrice": series.get("minCampaignUnitPrice"),
        "campaignEndDate": series.get("campaignEndDate"),
        "minDaysToShip": series.get("minStandardDaysToShip"),
        "maxDaysToShip": series.get("maxStandardDaysToShip"),
        "currencyCode": currency_code,
        "volumeDiscount": series.get("volumeDiscountFlag") == "1",
        "innerCode": series.get("innerCode", ""),
        "seriesCode": series.get("seriesCode", ""),
    }


def search_part_number(part_number):
    """Fast API call to get part number info. Returns list of matches."""
    try:
        r = SESSION.get(
            f"{API_BASE}/type/search",
            params={"partNumber": part_number, **_get_api_params()},
            timeout=15,
        )
        r.raise_for_status()
        data = r.json()

        if not data.get("seriesList"):
            return None

        currency = data.get("currencyCode", "VND")
        results = []
        for series in data["seriesList"]:
            # Skip entries with no seriesCode (placeholder/invalid)
            if not series.get("seriesCode"):
                continue
            results.append(_parse_series(series, currency))
        return results or None
    except Exception as e:
        return {"error": str(e)}


def check_price(part_number, inner_code, quantity=1):
    """Get price for specific quantity via price/check API."""
    try:
        r = SESSION.post(
            f"{API_BASE}/price/check",
            params=_get_api_params(),
            json={
                "productList": [{
                    "partNumber": part_number,
                    "innerCode": inner_code,
                    "quantity": quantity,
                }]
            },
            timeout=15,
        )
        r.raise_for_status()
        data = r.json()

        if data.get("priceList"):
            pl = data["priceList"][0]
            return {
                "unitPrice": pl.get("unitPrice"),
                "standardUnitPrice": pl.get("standardUnitPrice"),
                "totalPrice": pl.get("totalPrice"),
                "daysToShip": pl.get("daysToShip"),
                "shipDate": pl.get("shipDate"),
                "deliveryDate": pl.get("deliveryDate"),
                "shipType": pl.get("shipTypeDisp"),
                "volumeDiscountList": pl.get("volumeDiscountList", []),
                "quantity": quantity,
            }
        return None
    except Exception as e:
        return {"error": str(e)}


def _init_playwright():
    """Lazy init Playwright for fallback login-required checks."""
    global _pw_page, _pw_browser, _pw_instance

    if _pw_page is not None:
        return _pw_page

    from playwright.sync_api import sync_playwright
    from playwright_stealth import Stealth

    _pw_instance = sync_playwright().start()
    _pw_browser = _pw_instance.chromium.launch(headless=False)
    context = _pw_browser.new_context(
        viewport={"width": 1280, "height": 720},
        user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        locale="vi-VN",
    )
    _pw_page = context.new_page()
    Stealth().apply_stealth_sync(_pw_page)

    _pw_page.goto(SITE_URL, wait_until="domcontentloaded", timeout=60000)
    time.sleep(3)

    email = os.getenv("MISUMI_EMAIL")
    password = os.getenv("MISUMI_PASSWORD")
    if email and password:
        _pw_page.goto(
            "https://www.misumi-ec.com/vn/common/EC002SingleLoginCmd.do?lang=vi",
            wait_until="domcontentloaded",
            timeout=60000,
        )
        time.sleep(3)
        try:
            _pw_page.fill("input[name='loginId'], input[type='email']", email)
            _pw_page.fill("input[type='password']", password)
            _pw_page.click("button[type='submit'], input[type='submit']")
            time.sleep(5)
        except Exception:
            pass

    return _pw_page


def check_with_login(part_number, quantity=1):
    """Fallback: use Playwright browser with login session."""
    try:
        page = _init_playwright()
        result = page.evaluate('''async (args) => {
            const { partNumber, quantity, apiBase, appId, lang } = args;
            const params = `applicationId=${appId}&lang=${lang}`;
            try {
                const typeRes = await fetch(
                    `${apiBase}/type/search?partNumber=${encodeURIComponent(partNumber)}&${params}`
                );
                const typeData = await typeRes.json();
                if (!typeData.seriesList || !typeData.seriesList.length) {
                    return { error: "Khong tim thay part number" };
                }
                const series = typeData.seriesList[0];

                const priceRes = await fetch(`${apiBase}/price/check?${params}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        productList: [{
                            partNumber: partNumber,
                            innerCode: series.innerCode || "",
                            quantity: quantity
                        }]
                    })
                });
                const priceData = await priceRes.json();
                const pl = priceData.priceList ? priceData.priceList[0] : {};

                return {
                    partNumber: series.partNumber || partNumber,
                    seriesName: series.seriesName || "",
                    brandName: series.brandName || "",
                    standardUnitPrice: pl.standardUnitPrice || series.minStandardUnitPrice,
                    campaignUnitPrice: series.minCampaignUnitPrice || null,
                    campaignEndDate: series.campaignEndDate || null,
                    unitPrice: pl.unitPrice || null,
                    totalPrice: pl.totalPrice || null,
                    daysToShip: pl.daysToShip,
                    shipDate: pl.shipDate || null,
                    deliveryDate: pl.deliveryDate || null,
                    volumeDiscount: series.volumeDiscountFlag === "1",
                    volumeDiscountList: pl.volumeDiscountList || [],
                    quantity: quantity,
                };
            } catch (e) {
                return { error: e.message };
            }
        }''', {
            "partNumber": part_number,
            "quantity": quantity,
            "apiBase": API_BASE,
            "appId": APP_ID,
            "lang": LANG,
        })
        return result
    except Exception as e:
        return {"error": str(e)}


def cleanup():
    """Clean up Playwright resources."""
    global _pw_page, _pw_browser, _pw_instance
    try:
        if _pw_browser:
            _pw_browser.close()
        if _pw_instance:
            _pw_instance.stop()
    except Exception:
        pass
    _pw_page = None
    _pw_browser = None
    _pw_instance = None


def _has_valid_volume_list(vd_list):
    """Check if volumeDiscountList has real prices (not all zeros)."""
    if not vd_list:
        return False
    return any(v.get("unitPrice", 0) > 0 for v in vd_list)


def _enrich_with_price(info, part_number, quantity):
    """Enrich a single search result with price data."""
    inner_code = info.get("innerCode", "")
    result = {**info, "quantity": quantity, "source": "api"}

    # Always get qty=1 first for reliable volumeDiscountList
    base_price = None
    if inner_code:
        base_price = check_price(part_number, inner_code, 1)

    # Get price for actual quantity if qty > 1
    qty_price = None
    if quantity > 1 and inner_code:
        qty_price = check_price(part_number, inner_code, quantity)

    # Merge base (qty=1) data - always has good volumeDiscountList
    if base_price and "error" not in base_price:
        result["unitPrice"] = base_price.get("unitPrice")
        result["daysToShip"] = base_price.get("daysToShip")
        result["shipDate"] = base_price.get("shipDate")
        result["deliveryDate"] = base_price.get("deliveryDate")
        result["shipType"] = base_price.get("shipType")
        if _has_valid_volume_list(base_price.get("volumeDiscountList")):
            result["volumeDiscountList"] = base_price["volumeDiscountList"]

    # Override with actual qty data where valid
    if qty_price and "error" not in qty_price:
        if qty_price.get("unitPrice"):
            result["unitPrice"] = qty_price["unitPrice"]
        if qty_price.get("totalPrice"):
            result["totalPrice"] = qty_price["totalPrice"]
        if qty_price.get("daysToShip") is not None:
            result["daysToShip"] = qty_price["daysToShip"]
        if qty_price.get("shipDate"):
            result["shipDate"] = qty_price["shipDate"]
        if qty_price.get("deliveryDate"):
            result["deliveryDate"] = qty_price["deliveryDate"]
        if _has_valid_volume_list(qty_price.get("volumeDiscountList")):
            result["volumeDiscountList"] = qty_price["volumeDiscountList"]
    elif quantity == 1 and base_price and "error" not in base_price:
        result["totalPrice"] = base_price.get("totalPrice")

    # Fallback to Playwright if no price at all
    has_price = result.get("standardUnitPrice") or result.get("unitPrice")
    if not has_price:
        fallback = check_with_login(part_number, quantity)
        if fallback and "error" not in fallback:
            result.update(fallback)
            result["source"] = "browser"

    return result


def check_part(part_number, quantity=1):
    """Hybrid check: returns list of all matching products with prices."""
    # Step 1: Fast search - returns list of matches
    matches = search_part_number(part_number)
    if matches is None:
        return [{"error": f"Khong tim thay part number: {part_number}", "partNumber": part_number}]
    if isinstance(matches, dict) and "error" in matches:
        return [matches]

    # Step 2: Enrich each match with price data
    results = []
    for info in matches:
        pn = info.get("partNumber", part_number)
        result = _enrich_with_price(info, pn, quantity)
        results.append(result)

    return results
