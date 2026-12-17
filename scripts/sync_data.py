#!/usr/bin/env python3
"""
Mirror all MidwayWiki JSON datasets and local icons from
https://midway-of-madness-wiki.pages.dev/ into public/.
"""

import argparse
import concurrent.futures
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

BASE_URL = "https://midway-of-madness-wiki.pages.dev/"
ROOT_DIR = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT_DIR / "public"

DATA_FILES = [
    "data/heroes.json",
    "data/items.json",
    "data/souvenirs.json",
    "data/affixes.json",
    "data/run_data.json",
    "data/game_mode.json",
    "data/blessings_tree.json",
    "data/winrates.json",
    "data/item_winrates.json",
    "data/icons_manifest.json",
]

EXTRA_ASSETS = [
    "icons/ui/bg_banner.webp",
    "icons/ui/logo_dark_carnival.png",
    "favicon-32.png",
]


def download_file(rel_path: str, force: bool = False) -> tuple[str, str]:
    dest = PUBLIC_DIR / rel_path
    if dest.exists() and dest.stat().st_size > 0 and not force:
        return ("skipped", rel_path)

    dest.parent.mkdir(parents=True, exist_ok=True)
    url = BASE_URL + rel_path.lstrip("/")
    req = urllib.request.Request(url, headers={"User-Agent": "MidwayWikiLocal/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = resp.read()
        tmp = dest.with_suffix(dest.suffix + ".tmp")
        tmp.write_bytes(data)
        tmp.replace(dest)
        return ("downloaded", rel_path)
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        return ("failed", f"{rel_path} ({exc})")


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync MidwayWiki data and icons locally.")
    parser.add_argument("--force", action="store_true", help="Re-download existing files.")
    parser.add_argument("--workers", type=int, default=24, help="Concurrent download threads.")
    args = parser.parse_args()

    print(f"Syncing JSON data into {PUBLIC_DIR / 'data'} ...")
    for rel in DATA_FILES:
        status, info = download_file(rel, force=args.force or rel == "data/icons_manifest.json")
        if status == "failed":
            print(f"  [FAIL] {info}", file=sys.stderr)
            return 1
        print(f"  [{status.upper()}] {info}")

    manifest_path = PUBLIC_DIR / "data/icons_manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    asset_paths: set[str] = set(EXTRA_ASSETS)
    for section, entries in manifest.items():
        if isinstance(entries, dict):
            for val in entries.values():
                if isinstance(val, str) and val:
                    asset_paths.add(val.lstrip("/"))
        elif isinstance(entries, list):
            for val in entries:
                if isinstance(val, str) and val:
                    asset_paths.add(val.lstrip("/"))

    print(f"Syncing {len(asset_paths)} icons/assets with {args.workers} workers ...")
    counts = {"downloaded": 0, "skipped": 0, "failed": 0}
    failed_list: list[str] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(download_file, p, args.force) for p in sorted(asset_paths)]
        for fut in concurrent.futures.as_completed(futures):
            status, info = fut.result()
            counts[status] += 1
            if status == "failed":
                failed_list.append(info)

    print(
        f"Done! Downloaded: {counts['downloaded']}, "
        f"Skipped: {counts['skipped']}, Failed: {counts['failed']}"
    )
    if failed_list:
        print("Failed assets (first 15):", file=sys.stderr)
        for item in failed_list[:15]:
            print(f"  - {item}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
