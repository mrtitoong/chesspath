"""Validate data/examples/*.example.json and data/content/** against data/schemas
(prototype of validate-content, card A7; schema v1.2).
- Examples: file name prefix selects the schema (exercise-place.example.json -> exercise.schema.json).
- Content: the parent folder selects the schema (levels/, lessons/, exercises/, puzzles/).
- Negative cases prove the schemas reject bad content.
Usage: python -I tools/check_schemas.py <repo-root>"""
import json, sys
from pathlib import Path
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

root = Path(sys.argv[1])
schemas = {p.name: json.loads(p.read_text(encoding="utf-8")) for p in (root / "data/schemas").glob("*.json")}
registry = Registry()
for s in schemas.values():
    registry = registry.with_resource(s["$id"], Resource.from_contents(s))
for s in schemas.values():
    Draft202012Validator.check_schema(s)

def validator(kind):
    return Draft202012Validator(schemas[f"{kind}.schema.json"], registry=registry)

def load(name):
    return json.loads((root / f"data/examples/{name}.example.json").read_text(encoding="utf-8"))

fails = 0
for p in sorted((root / "data/examples").glob("*.example.json")):
    name = p.name[: -len(".example.json")]
    kind = name.split("-")[0] if name.split("-")[0] in ("level", "lesson", "exercise", "puzzle") else name
    errs = list(validator(kind).iter_errors(load(name)))
    print(f"POS {name}: {'OK' if not errs else 'FAIL ' + '; '.join(e.message for e in errs)}")
    fails += bool(errs)

def neg(name, mutate, label):
    global fails
    kind = name.split("-")[0] if name.split("-")[0] in ("level", "lesson", "exercise", "puzzle") else name
    doc = load(name)
    mutate(doc)
    rejected = any(True for _ in validator(kind).iter_errors(doc))
    print(f"NEG {name} {label}: {'rejected OK' if rejected else 'NOT rejected (FAIL)'}")
    fails += not rejected

# schema v1.2 relaxations must stay accepted
def pos(name, mutate, label):
    global fails
    kind = name.split("-")[0] if name.split("-")[0] in ("level", "lesson", "exercise", "puzzle") else name
    doc = load(name)
    mutate(doc)
    errs = list(validator(kind).iter_errors(doc))
    print(f"POS {name} {label}: {'OK' if not errs else 'FAIL ' + '; '.join(e.message for e in errs)}")
    fails += bool(errs)

pos("level", lambda d: d.pop("unlock"), "level 0 without unlock")
pos("level", lambda d: d.update(order=9, eloRange={"min": 2000, "max": None}, unlock={"requiresLevelId": "level-8", "passPercent": 80}), "top level open-ended eloRange.max")
pos("lesson", lambda d: d["explanation"][1].update(fen="8/8/8/8/8/8/8/8 w - - 0 1", boardMode="teaching"), "teaching empty board (TDD 15.1.1)")

# lesson / level
neg("level", lambda d: d.update(order=1, unlock=None) or d.pop("unlock"), "level >= 1 without unlock")
neg("lesson", lambda d: d["explanation"][1].update(boardMode="loose"), "unknown boardMode on explanation board")
neg("lesson", lambda d: d["explanation"][1].update(boardMode="teaching", moves=["e4e5"]), "explanation board with moves in teaching mode")
neg("lesson", lambda d: d.update(exerciseIds=d["exerciseIds"][:4]), "<5 exercises (R-002)")
neg("lesson", lambda d: d["title"].pop("vi"), "missing vi text (R-053)")
neg("lesson", lambda d: d["test"].update(blocking=True), "blocking test without passPercent")
neg("level", lambda d: d.update(order=10), "order > 9")
neg("level", lambda d: d.update(tier="gold"), "unknown tier")
neg("level", lambda d: d.update(lessonIds=[]), "available level with 0 lessons")
neg("level", lambda d: d["checkpoints"][0].update(onPass="unlock-everything"), "unknown checkpoint onPass")
# exercise (GDD first-playable frame)
neg("exercise", lambda d: d.update(fen="not a fen"), "bad FEN")
neg("exercise", lambda d: d["correct"]["steps"][0].update(accepted=["a1a9"]), "bad UCI move")
neg("exercise", lambda d: d.pop("correct"), "missing correct")
neg("exercise", lambda d: d.pop("hint"), "missing hint")
neg("exercise", lambda d: d.update(boardMode="teaching"), "move check in teaching mode (needs legal FEN)")
neg("exercise", lambda d: d.update(type="quiz"), "unknown type")
neg("exercise-click-square", lambda d: d.update(correct={"squares": ["i9"]}), "bad square")
neg("exercise-click-square", lambda d: d.update(correct={"answer": True}), "click_square with boolean answer")
neg("exercise-true-false", lambda d: d.pop("options"), "true_false without options")
neg("exercise-place", lambda d: d.update(placePiece="X"), "bad piece letter")
neg("exercise-place", lambda d: d.update(correct={"steps": [{"accepted": ["e1e2"]}]}), "placement with move steps")
# puzzle
neg("puzzle", lambda d: d["source"].update(license="CC-BY"), "non-CC0 puzzle (R-059)")
neg("puzzle", lambda d: d.update(extra=1), "unknown field")
# tie-break config (R-042)
neg("tiebreak-config", lambda d: d.update(tournamentType="round-robin"), "BH in round-robin (GWT-TB-03)")
neg("tiebreak-config", lambda d: d["tieBreaks"].append({"code": "ARO"}), "code outside R-042 / >5 items")
neg("tiebreak-config", lambda d: d["tieBreaks"][2].update(cut=1), "cut on DE")
neg("tiebreak-config", lambda d: d["regulation"].update(appliedFrom="2024-08-01"), "old C.07 version")
# AI level config, mức 1 (R-020, R-009, GWT-R009-07)
neg("ai-level", lambda d: d.update(tier="limitStrength"), "tier != weakened (B3b, not built yet)")
neg("ai-level", lambda d: d["weakened"].update(multiPv=2), "MultiPV < 4 (TDD §4.3)")
neg("ai-level", lambda d: d["weakened"].update(blunderProbability=1.5), "blunderProbability > 1")
neg("ai-level", lambda d: d.pop("alwaysAcceptDraw"), "missing alwaysAcceptDraw (GWT-R009-07)")
# authored content (C12 and later); folder name selects the schema
CONTENT_KINDS = {"levels": "level", "lessons": "lesson", "exercises": "exercise", "puzzles": "puzzle"}
content_root = root / "data/content"
if content_root.is_dir():
    checked = 0
    # Duplicate id across all of data/content (PR #42 review, Khoa note 3),
    # same id string can collide across levels/lessons/exercises/puzzles too,
    # since lesson-engine's loaders index every kind into one lookup.
    seen_content_ids: dict[str, str] = {}
    for p in sorted(content_root.rglob("*.json")):
        rel = p.relative_to(root).as_posix()
        kind = CONTENT_KINDS.get(p.parent.name)
        if kind is None:
            print(f"CONTENT {rel}: FAIL no schema for folder '{p.parent.name}'")
            fails += 1
            continue
        try:
            doc = json.loads(p.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            print(f"CONTENT {rel}: FAIL invalid JSON ({exc})")
            fails += 1
            continue
        errs = sorted(validator(kind).iter_errors(doc), key=lambda e: list(e.absolute_path))
        checked += 1
        if errs:
            fails += 1
            for e in errs:
                where = "/".join(map(str, e.absolute_path)) or "<root>"
                print(f"CONTENT {rel}: FAIL {where}: {e.message}")
        content_id = doc.get("id")
        if content_id is not None:
            if content_id in seen_content_ids:
                fails += 1
                print(f"CONTENT {rel}: FAIL duplicate id '{content_id}' (also in {seen_content_ids[content_id]})")
            else:
                seen_content_ids[content_id] = rel
    print(f"CONTENT checked {checked} file(s)")

# data/ai-levels.json is the real, deployed array (not an .example.json) - PR #34 review
# (Khoa) requires validating every element against ai-level.schema.json and rejecting
# duplicate ids, same as content under data/content/ above.
ai_levels_path = root / "data/ai-levels.json"
if ai_levels_path.is_file():
    levels = json.loads(ai_levels_path.read_text(encoding="utf-8"))
    seen_ids = set()
    for i, level in enumerate(levels):
        errs = sorted(
            validator("ai-level").iter_errors(level),
            key=lambda e: list(e.absolute_path),
        )
        if errs:
            fails += 1
            for e in errs:
                where = "/".join(map(str, e.absolute_path)) or "<root>"
                print(f"AI-LEVELS [{i}]: FAIL {where}: {e.message}")
        level_id = level.get("id")
        if level_id in seen_ids:
            fails += 1
            print(f"AI-LEVELS [{i}]: FAIL duplicate id '{level_id}'")
        seen_ids.add(level_id)
    print(f"AI-LEVELS checked {len(levels)} entries")

print("RESULT:", "PASS" if fails == 0 else f"{fails} FAIL")
sys.exit(1 if fails else 0)
