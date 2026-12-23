#!/usr/bin/env python3
"""
Automated WCAG 2.2 SC 1.4.4 Resize Text regression test for Dugout Value.

Verifies all routes under:
  1. 200% desktop browser zoom (1280x800 baseline -> 640x400 CSS viewport)
     Every visible text element must achieve >= 2.0x visual scaling.
  2. 200% browser default root font size (html { font-size: 32px })
     100% of visible text elements must scale to >= 2.0x.
  3. Zero document-level horizontal overflow at 200% zoom and 200% root font size.

Usage:
  /opt/jules/playwright/bin/python scripts/verify-resize-text.py [--base-url http://127.0.0.1:3456] [--screenshots-dir /tmp]
"""

import argparse
import json
import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROUTES = [
    "/",
    "/analysis",
    "/analysis/what-a-new-ballpark-changes",
    "/tools",
    "/tools/trade",
    "/tools/finder",
    "/tools/projections",
    "/tools/rankings",
    "/tools/free-agents",
    "/tools/depth-chart",
    "/tools/gm",
    "/tools/dv-war",
    "/tools/park-fit",
    "/methods",
    "/methods/surplus-value",
    "/about",
    "/research",
    "/ledger",
    "/players",
    "/teams",
    "/teams/boston-red-sox",
    "/privacy",
]

SCREENSHOT_ROUTES = {
    "/": "home",
    "/tools/park-fit": "park-fit",
    "/tools/gm": "gm",
    "/tools/trade": "trade",
}

COLLECT_TEXT_SIZES_JS = """
() => {
  const results = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    // Exclude SVG text nodes (which scale with SVG viewBox container width)
    if (el.closest('svg')) continue;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    // Skip visually hidden / sr-only elements
    if (rect.width <= 2 && rect.height <= 2) continue;
    if (el.classList.contains('skip-link') || el.classList.contains('gm-sr') || el.classList.contains('dc-sr') || el.classList.contains('tab-long')) continue;

    // Build a stable selector key for matching across viewports
    const path = [];
    let cur = el;
    while (cur && cur !== document.body && path.length < 6) {
      let part = cur.tagName.toLowerCase();
      if (cur.id) {
        part += '#' + cur.id;
        path.unshift(part);
        break;
      }
      const cls = typeof cur.className === 'string'
        ? cur.className.trim().split(/\\s+/).filter(Boolean).slice(0, 2).join('.')
        : '';
      if (cls) part += '.' + cls;
      const siblings = cur.parentElement ? Array.from(cur.parentElement.children).filter(c => c.tagName === cur.tagName) : [];
      if (siblings.length > 1) {
        part += `:nth(${siblings.indexOf(cur)})`;
      }
      path.unshift(part);
      cur = cur.parentElement;
    }

    results.push({
      key: path.join(' > '),
      tag: el.tagName.toLowerCase(),
      text: el.textContent.trim().slice(0, 48),
      fontSize: parseFloat(style.fontSize),
    });
  }
  const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  return {
    elements: results,
    docOverflow,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  };
}
"""


def wait_for_server(url: str, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    last_err = None
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status < 500:
                    return
        except Exception as exc:
            last_err = exc
            time.sleep(0.3)
    raise RuntimeError(f"Server at {url} did not become ready within {timeout}s: {last_err}")


def start_local_server(port: int, repo_dir: Path) -> subprocess.Popen:
    env = os.environ.copy()
    env["WRANGLER_LOG_PATH"] = "/tmp/wrangler.log"
    proc = subprocess.Popen(
        ["node", "./node_modules/.bin/vinext", "start", "--port", str(port), "--hostname", "127.0.0.1"],
        cwd=str(repo_dir),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        preexec_fn=os.setsid,
    )
    wait_for_server(f"http://127.0.0.1:{port}/", timeout=15.0)
    return proc


def stop_local_server(proc: subprocess.Popen) -> None:
    try:
        os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        proc.wait(timeout=5)
    except Exception:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
        except Exception:
            pass


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify WCAG 1.4.4 Resize Text across all routes.")
    parser.add_argument("--base-url", default="", help="Base URL of running server; if omitted, starts vinext start.")
    parser.add_argument("--port", type=int, default=3456, help="Port when starting local server.")
    parser.add_argument("--screenshots-dir", default="", help="Optional directory to save verification screenshots.")
    parser.add_argument("--json-out", default="", help="Optional path to write JSON report.")
    args = parser.parse_args()

    repo_dir = Path(__file__).resolve().parent.parent
    proc = None
    base_url = args.base_url.rstrip("/")

    if not base_url:
        proc = start_local_server(args.port, repo_dir)
        base_url = f"http://127.0.0.1:{args.port}"

    report = {
        "routes_checked": len(ROUTES),
        "zoom_failures": [],
        "root_font_failures": [],
        "overflow_failures": [],
        "route_summaries": [],
    }

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=["--no-sandbox"])
            context = browser.new_context(viewport={"width": 1280, "height": 800})
            page = context.new_page()

            for route in ROUTES:
                url = f"{base_url}{route}"
                # 1. Baseline 1280x800 at 100% zoom, 16px root font
                page.set_viewport_size({"width": 1280, "height": 800})
                resp = page.goto(url, wait_until="networkidle", timeout=30000)
                if not resp or resp.status >= 400:
                    report["zoom_failures"].append({"route": route, "error": f"HTTP {resp.status if resp else 'none'}"})
                    continue
                page.wait_for_timeout(150)

                if args.screenshots_dir and route in SCREENSHOT_ROUTES:
                    slug = SCREENSHOT_ROUTES[route]
                    page.screenshot(path=os.path.join(args.screenshots_dir, f"resize-{slug}-100.png"))

                base_data = page.evaluate(COLLECT_TEXT_SIZES_JS)
                base_map = {item["key"]: item for item in base_data["elements"]}

                # 2. 200% desktop browser zoom (640x400 CSS viewport)
                page.set_viewport_size({"width": 640, "height": 400})
                page.wait_for_timeout(150)

                if args.screenshots_dir and route in SCREENSHOT_ROUTES:
                    slug = SCREENSHOT_ROUTES[route]
                    page.screenshot(path=os.path.join(args.screenshots_dir, f"resize-{slug}-200-zoom.png"))

                zoom_data = page.evaluate(COLLECT_TEXT_SIZES_JS)
                zoom_route_fails = []
                for item in zoom_data["elements"]:
                    base_item = base_map.get(item["key"])
                    if not base_item or base_item["fontSize"] <= 0:
                        continue
                    visual_ratio = (item["fontSize"] * 2.0) / base_item["fontSize"]
                    if visual_ratio < 1.99:
                        fail = {
                            "route": route,
                            "key": item["key"],
                            "text": item["text"],
                            "base_px": round(base_item["fontSize"], 2),
                            "zoom_css_px": round(item["fontSize"], 2),
                            "visual_ratio": round(visual_ratio, 3),
                        }
                        zoom_route_fails.append(fail)
                        report["zoom_failures"].append(fail)

                if zoom_data["docOverflow"] > 2:
                    report["overflow_failures"].append({
                        "route": route,
                        "mode": "200%-zoom-640x400",
                        "overflow_px": zoom_data["docOverflow"],
                        "scrollWidth": zoom_data["scrollWidth"],
                        "clientWidth": zoom_data["clientWidth"],
                    })

                # 3. 200% root font size (html { font-size: 32px }) at 1280x800
                page.set_viewport_size({"width": 1280, "height": 800})
                page.add_style_tag(content="html { font-size: 32px !important; }")
                page.wait_for_timeout(150)

                if args.screenshots_dir and route in SCREENSHOT_ROUTES:
                    slug = SCREENSHOT_ROUTES[route]
                    page.screenshot(path=os.path.join(args.screenshots_dir, f"resize-{slug}-200-root.png"))

                root_data = page.evaluate(COLLECT_TEXT_SIZES_JS)
                root_route_fails = []
                root_scaled = 0
                root_checked = 0
                for item in root_data["elements"]:
                    base_item = base_map.get(item["key"])
                    if not base_item or base_item["fontSize"] <= 0:
                        continue
                    root_checked += 1
                    ratio = item["fontSize"] / base_item["fontSize"]
                    if ratio >= 1.99:
                        root_scaled += 1
                    else:
                        fail = {
                            "route": route,
                            "key": item["key"],
                            "text": item["text"],
                            "base_px": round(base_item["fontSize"], 2),
                            "root32_px": round(item["fontSize"], 2),
                            "ratio": round(ratio, 3),
                        }
                        root_route_fails.append(fail)
                        report["root_font_failures"].append(fail)

                if root_data["docOverflow"] > 2:
                    report["overflow_failures"].append({
                        "route": route,
                        "mode": "200%-root-font-1280x800",
                        "overflow_px": root_data["docOverflow"],
                        "scrollWidth": root_data["scrollWidth"],
                        "clientWidth": root_data["clientWidth"],
                    })

                report["route_summaries"].append({
                    "route": route,
                    "elements": len(base_map),
                    "zoom_fails": len(zoom_route_fails),
                    "root_fails": len(root_route_fails),
                    "root_scaled_pct": round((root_scaled / root_checked * 100) if root_checked else 100.0, 1),
                    "zoom_overflow_px": zoom_data["docOverflow"],
                    "root_overflow_px": root_data["docOverflow"],
                })

            browser.close()
    finally:
        if proc is not None:
            stop_local_server(proc)

    if args.json_out:
        with open(args.json_out, "w") as f:
            json.dump(report, f, indent=2)

    print(f"Checked {report['routes_checked']} routes:")
    for s in report["route_summaries"]:
        status = "PASS" if (s["zoom_fails"] == 0 and s["root_fails"] == 0 and s["zoom_overflow_px"] <= 2 and s["root_overflow_px"] <= 2) else "FAIL"
        print(
            f"  [{status}] {s['route']:<40} elems={s['elements']:<4} "
            f"zoom_fails={s['zoom_fails']:<3} root_fails={s['root_fails']:<3} "
            f"root_scaled={s['root_scaled_pct']:>5.1f}% "
            f"overflow(zoom={s['zoom_overflow_px']}px, root={s['root_overflow_px']}px)"
        )

    if report["zoom_failures"]:
        print(f"\n200% Zoom Failures ({len(report['zoom_failures'])}):")
        for f in report["zoom_failures"][:25]:
            print(" ", f)

    if report["root_font_failures"]:
        print(f"\n200% Root Font Failures ({len(report['root_font_failures'])}):")
        for f in report["root_font_failures"][:25]:
            print(" ", f)

    if report["overflow_failures"]:
        print(f"\nHorizontal Overflow Failures ({len(report['overflow_failures'])}):")
        for f in report["overflow_failures"]:
            print(" ", f)

    total_fails = len(report["zoom_failures"]) + len(report["root_font_failures"]) + len(report["overflow_failures"])
    print(f"\nTOTAL FAILURES: {total_fails}")
    return 1 if total_fails > 0 else 0


if __name__ == "__main__":
    sys.exit(main())
