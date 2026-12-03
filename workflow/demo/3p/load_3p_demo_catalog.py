#!/usr/bin/env python3
"""LOCAL DEMO ONLY (2026-12-03). Reads <SPARTA_DATA_ROOT_3P>/catalogue.json (the third-party brand photos folder, 3Pimages) and writes the compact list the
no-login build reads (NEXT_PUBLIC_THIRD_PARTY_DEMO_ITEMS) to the git-ignored workflow/demo/3p/out/3p-demo.json.

One row per item whose photo file exists: [slug, brand, name, colour, category, subType, hex, price, currency, productUrl].
Exits non-zero with a message when the folder, the catalogue or every photo is missing. Nothing from the folder is copied into the repository.
"""
import json
import os
import re
import sys
from pathlib import Path

SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,119}$")
OUT = Path(__file__).resolve().parent / "out" / "3p-demo.json"


def main() -> int:
    root = os.environ.get("SPARTA_DATA_ROOT_3P", "")
    if not root or not Path(root).is_dir():
        print("load_3p_demo_catalog: SPARTA_DATA_ROOT_3P does not name a folder.", file=sys.stderr)
        return 2
    try:
        items = json.loads((Path(root) / "catalogue.json").read_text(encoding="utf-8"))["items"]
    except (OSError, ValueError, KeyError, TypeError) as e:
        print(f"load_3p_demo_catalog: catalogue.json could not be read ({type(e).__name__}).", file=sys.stderr)
        return 2
    rows, skipped = [], 0
    for it in items:
        slug = it.get("id", "")
        if not isinstance(slug, str) or not SLUG.match(slug) or it.get("image") != f"{slug}.jpg" or not (Path(root) / f"{slug}.jpg").is_file():
            skipped += 1
            continue
        rows.append([slug, it.get("brand"), it.get("name"), it.get("colour"), it.get("category"), it.get("subType"), it.get("hex"), it.get("price"), it.get("currency"), it.get("productUrl", "")])
    if not rows:
        print("load_3p_demo_catalog: no item has its photo file.", file=sys.stderr)
        return 1
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"load_3p_demo_catalog: {len(rows)} items written, {skipped} skipped.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
