#!/usr/bin/env python3
import json
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"


def safe_name(name: str) -> str:
    invalid = '<>:"/\\|?*'
    return "".join("_" if ch in invalid else ch for ch in name).strip(" .") or "plugin"


def main() -> None:
    manifest_path = DIST / "manifest.json"
    if not manifest_path.exists():
        raise SystemExit("dist/manifest.json not found. Run npm run build first.")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    output = DIST / f"{safe_name(manifest.get('name', 'plugin'))}.abp"

    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for path in DIST.rglob("*"):
            if not path.is_file() or path.resolve() == output.resolve():
                continue
            if path.suffix == ".map" or path.suffix == ".abp":
                continue
            archive.write(path, path.relative_to(DIST))

    print(f"ABP: {output}")


if __name__ == "__main__":
    main()
