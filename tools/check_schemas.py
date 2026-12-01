# Minimal stdlib-only validator: data/*.json vs data/schemas/*.schema.json.
# Placeholder for the real Ajv validator (card A7); matches by filename prefix
# and checks "required" top-level keys only. Safe to run with `python -I`.
import json
import sys
from pathlib import Path


def load_schemas(schemas_dir: Path) -> dict[str, dict]:
    if not schemas_dir.is_dir():
        return {}
    schemas = {}
    for schema_path in schemas_dir.glob("*.schema.json"):
        name = schema_path.name.removesuffix(".schema.json")
        schemas[name] = json.loads(schema_path.read_text(encoding="utf-8"))
    return schemas


def find_schema_for(data_path: Path, schemas: dict[str, dict]) -> dict | None:
    for name, schema in schemas.items():
        if data_path.stem.startswith(name):
            return schema
    return None


def main(root: str) -> int:
    data_dir = Path(root) / "data"
    schemas_dir = data_dir / "schemas"
    schemas = load_schemas(schemas_dir)
    errors: list[str] = []
    checked = 0

    if data_dir.is_dir():
        for json_path in data_dir.rglob("*.json"):
            if schemas_dir in json_path.parents:
                continue
            checked += 1
            try:
                content = json.loads(json_path.read_text(encoding="utf-8"))
            except json.JSONDecodeError as exc:
                errors.append(f"{json_path}: invalid JSON ({exc})")
                continue
            schema = find_schema_for(json_path, schemas)
            if schema and isinstance(content, dict):
                for key in schema.get("required", []):
                    if key not in content:
                        errors.append(f"{json_path}: missing required key '{key}'")

    if errors:
        for err in errors:
            print(f"SCHEMA ERROR: {err}", file=sys.stderr)
        print(f"{len(errors)} error(s) across {checked} file(s) checked.")
        return 1
    print(f"OK: {checked} data file(s) checked, 0 errors.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
