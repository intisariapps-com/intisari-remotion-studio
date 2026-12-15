#!/usr/bin/env python3
"""
Packager resmi Preset Bundle ZIP untuk `remotion-effects-director` v1.8.0.
Digunakan oleh Gemini Web / Claude Web (di dalam Python sandbox) untuk memvalidasi
preset.meta.json + audit Import Sandbox Guard berkas .tsx, lalu mengemasnya bersama
storyboard_effects.json menjadi 1 berkas `<Episode>_remotion_bundle.zip` siap pasang
oleh `npm run install:preset` di `D:\\REMOTIONAPPS`.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

VALID_CATEGORIES = {
    "hook",
    "split-screen",
    "editorial",
    "data-viz",
    "map-callout",
    "clock-time",
}
KEBAB_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
PASCAL_RE = re.compile(r"^[A-Z][A-Za-z0-9]*$")
IMPORT_RE = re.compile(r"""(?:import\s+(?:type\s+)?[\s\S]*?\s+from\s+|import\s+)['"]([^'"]+)['"]""")

FORBIDDEN_PATTERNS: List[Tuple[str, re.Pattern[str]]] = [
    ("eval()", re.compile(r"\beval\s*\(")),
    ("new Function()", re.compile(r"\bnew\s+Function\s*\(")),
    ("fetch()", re.compile(r"\bfetch\s*\(")),
    ("XMLHttpRequest", re.compile(r"\bXMLHttpRequest\b")),
    ("process.env", re.compile(r"\bprocess\.env\b")),
    ("require()", re.compile(r"\brequire\s*\(")),
    ("dangerouslySetInnerHTML", re.compile(r"\bdangerouslySetInnerHTML\b")),
]


def _is_allowed_import(spec: str) -> bool:
    if spec in ("react", "remotion", "lucide-react"):
        return True
    if spec.startswith("@remotion/"):
        return True
    if spec in ("../../presets/sdk", "../../presets/sdk.tsx", "../common/SceneIcon"):
        return True
    if spec.startswith("../../utils/"):
        return True
    return False


def audit_tsx_source(source: str, component_name: str) -> List[str]:
    errors: List[str] = []
    if not source.strip():
        return ["Kode sumber .tsx kosong."]

    for m in IMPORT_RE.finditer(source):
        spec = m.group(1).strip()
        if not _is_allowed_import(spec):
            errors.append(
                f"Import terlarang '{spec}'. Hanya izinkan react, remotion, @remotion/*, ../../presets/sdk, ../common/SceneIcon, ../../utils/*."
            )

    for label, pat in FORBIDDEN_PATTERNS:
        if pat.search(source):
            errors.append(f"Pola runtime terlarang terdeteksi: {label}.")

    escaped = re.escape(component_name)
    export_re = re.compile(
        rf"export\s+(?:const|function|class)\s+{escaped}\b|export\s*\{{[^}}]*\b{escaped}\b[^}}]*\}}"
    )
    if not export_re.search(source):
        errors.append(f"Named export 'export const {component_name}' tidak ditemukan di file .tsx.")

    return errors


def validate_meta(meta: Dict[str, Any]) -> Tuple[List[str], Dict[str, Any]]:
    errors: List[str] = []
    pid = str(meta.get("id", "")).strip()
    name = str(meta.get("name", "")).strip()
    category = str(meta.get("category", "")).strip()
    description = str(meta.get("description", "")).strip()
    best_for = str(meta.get("bestFor", "")).strip()
    comp_name = str(meta.get("componentName", "")).strip()
    sample_props = meta.get("sampleProps")

    if not pid or not KEBAB_RE.match(pid):
        errors.append(f"id harus kebab-case valid, ditemukan '{pid}'.")
    if not name:
        errors.append("name wajib diisi.")
    if category not in VALID_CATEGORIES:
        errors.append(f"category tidak valid: '{category}'.")
    if not description:
        errors.append("description wajib diisi.")
    if not best_for:
        errors.append("bestFor wajib diisi.")
    if not comp_name or not PASCAL_RE.match(comp_name):
        errors.append(f"componentName harus PascalCase valid, ditemukan '{comp_name}'.")
    if not isinstance(sample_props, dict):
        errors.append("sampleProps wajib berupa object JSON.")

    file_name = str(meta.get("fileName") or f"{comp_name}.tsx").strip()
    if not file_name.endswith(".tsx"):
        file_name += ".tsx"

    normalized = {
        "id": pid,
        "name": name,
        "category": category,
        "description": description,
        "bestFor": best_for,
        "componentName": comp_name,
        "fileName": file_name,
        "durationInFrames": int(meta.get("durationInFrames") or 150),
        "thumbnailFrame": int(meta.get("thumbnailFrame") or 105),
        "sampleProps": sample_props if isinstance(sample_props, dict) else {},
    }
    return errors, normalized


def pack_bundle(
    staging_dir: Path,
    output_zip: Path,
    effects_path: Optional[Path] = None,
) -> Dict[str, Any]:
    errors: List[str] = []
    packaged_presets: List[str] = []

    if not staging_dir.exists():
        return {"ok": False, "errors": [f"Folder staging tidak ditemukan: {staging_dir}"], "presets": []}

    meta_files = sorted(staging_dir.rglob("preset.meta.json"))
    if not meta_files:
        return {"ok": False, "errors": ["Tidak ada preset.meta.json di folder staging."], "presets": []}

    entries_to_zip: List[Tuple[str, bytes]] = []
    seen_ids = set()

    for mf in meta_files:
        folder = mf.parent
        try:
            raw = json.loads(mf.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"[{folder.name}] JSON rusak di preset.meta.json: {exc}")
            continue

        m_errs, norm = validate_meta(raw)
        if m_errs:
            errors.extend(f"[{folder.name}] {e}" for e in m_errs)
            continue

        pid = norm["id"]
        if pid in seen_ids:
            errors.append(f"[{pid}] Duplikasi ID preset dalam bundle.")
            continue
        seen_ids.add(pid)

        tsx_path = folder / norm["fileName"]
        if not tsx_path.exists():
            tsx_files = list(folder.glob("*.tsx"))
            if len(tsx_files) == 1:
                tsx_path = tsx_files[0]
                norm["fileName"] = f"{norm['componentName']}.tsx"
            else:
                errors.append(f"[{pid}] File komponen '{norm['fileName']}' tidak ditemukan.")
                continue

        tsx_src = tsx_path.read_text(encoding="utf-8")
        tsx_errs = audit_tsx_source(tsx_src, norm["componentName"])
        if tsx_errs:
            errors.extend(f"[{pid}] {e}" for e in tsx_errs)
            continue

        entries_to_zip.append((f"presets/{pid}/preset.meta.json", json.dumps(norm, ensure_ascii=False, indent=2).encode("utf-8")))
        entries_to_zip.append((f"presets/{pid}/{norm['fileName']}", tsx_src.encode("utf-8")))
        packaged_presets.append(pid)

    if effects_path is not None:
        if not effects_path.exists():
            errors.append(f"File storyboard_effects.json tidak ditemukan: {effects_path}")
        else:
            try:
                fx_bytes = effects_path.read_bytes()
                json.loads(fx_bytes.decode("utf-8"))
                entries_to_zip.insert(0, ("storyboard_effects.json", fx_bytes))
            except Exception as exc:
                errors.append(f"storyboard_effects.json tidak valid: {exc}")

    if errors:
        return {"ok": False, "errors": errors, "presets": []}

    output_zip.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for arc_name, payload in entries_to_zip:
            zf.writestr(arc_name, payload)

    return {
        "ok": True,
        "errors": [],
        "output_zip": str(output_zip),
        "presets": packaged_presets,
        "includes_effects": effects_path is not None,
    }


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Kemas preset .tsx + storyboard_effects.json menjadi 1 ZIP bundle siap pasang.")
    parser.add_argument("--staging", required=True, help="Folder staging berisi subfolder preset (preset.meta.json + *.tsx)")
    parser.add_argument("--output", required=True, help="Path file output .zip (mis. Episode_remotion_bundle.zip)")
    parser.add_argument("--effects", help="Opsional: path storyboard_effects.json untuk disertakan di root ZIP")
    args = parser.parse_args(argv)

    res = pack_bundle(Path(args.staging), Path(args.output), Path(args.effects) if args.effects else None)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
