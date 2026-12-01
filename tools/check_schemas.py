"""Validate data/*.json files against data/schemas/*.schema.json.

Minimal stdlib-only checker (no third-party deps, safe to run with `python -I`):
- every *.json file under data/ (excluding data/schemas/) must parse as valid JSON.
- if a schema file matches by naming convention (<name>.schema.json <-> data file
  whose filename starts with <name>), check that the schema's "required" top-level
  keys are present in the data file.

This is a placeholder for the real Ajv-based validator (see backlog card A7);
it only needs to be correct for an empty/near-empty data set at this stage.
"""

import json
import sys
from pathlib import Path


def load_schemas(schemas_dir: Path) -> dict[str, dict]:
    schemas = {}
    if not schemas_dir.is_dir():
        return schemas
    for schema_path in schemas_dir.glob("*.schema.json"):
        name = schema_path.name.removesuffix(".schema.json")
        with schema_path.open("r", encoding="utf-8") as f:
            schemas[name] = json.load(f)
    return schemas


def find_schema_for(data_path: Path, schemas: dict[str, dict]) -> dict | None:
    for name, schema in schemas.items():
        if data_path.stem.startswith(name):
            return schema
    return None


def main(root: str) -> int:
    root_path = Path(root)
    data_dir = root_path / "data"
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
                with json_path.open("r", encoding="utf-8") as f:
                    content = json.load(f)
            except json.JSONDecodeError as exc:
                errors.append(f"{json_path}: invalid JSON ({exc})")
                continue

            schema = find_schema_for(json_path, schemas)
            if schema and isinstance(content, dict):
                for required_key in schema.get("required", []):
                    if required_key not in content:
                        errors.append(
                            f"{json_path}: missing required key '{required_key}' "
                            f"(schema: {schema.get('$id', '?')})"
                        )

    if errors:
        for err in errors:
            print(f"SCHEMA ERROR: {err}", file=sys.stderr)
        print(f"{len(errors)} schema error(s) across {checked} file(s) checked.")
        return 1

    print(f"OK: {checked} data file(s) checked, 0 errors.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
