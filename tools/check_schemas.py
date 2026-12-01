"""Validate data/examples/*.example.json against data/schemas (prototype of tools/validate-content, card A7).
Example file name prefix selects the schema: exercise-place.example.json -> exercise.schema.json.
Also runs negative cases to prove the schemas reject bad content.
Usage: python tools/check_schemas.py <repo-root>"""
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

# lesson / level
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
print("RESULT:", "PASS" if fails == 0 else f"{fails} FAIL")
sys.exit(1 if fails else 0)
