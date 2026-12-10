# Tái tạo: python tools/generate_c12_content.py && pnpm exec prettier --write data/content
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")


def write(path, obj):
    full = os.path.join(DATA, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")


def vi(text):
    return {"vi": text}


def ex_click(id_, fen, prompt, squares, hint, fc, fw, board_mode="standard"):
    return {
        "schemaVersion": 1,
        "id": id_,
        "fen": fen,
        "boardMode": board_mode,
        "prompt": vi(prompt),
        "type": "click_square",
        "correct": {"squares": squares},
        "hint": vi(hint),
        "hintAfterWrongAttempts": 2,
        "feedback": {"correct": vi(fc), "wrong": vi(fw)},
    }


def ex_move(id_, fen, prompt, accepted, hint, fc, fw, place_piece=None, squares=None, board_mode="standard"):
    obj = {
        "schemaVersion": 1,
        "id": id_,
        "fen": fen,
        "boardMode": board_mode,
        "prompt": vi(prompt),
        "type": "move",
        "hint": vi(hint),
        "hintAfterWrongAttempts": 2,
        "feedback": {"correct": vi(fc), "wrong": vi(fw)},
    }
    if place_piece is not None:
        obj["placePiece"] = place_piece
        obj["correct"] = {"squares": squares}
    else:
        obj["correct"] = {"steps": [{"accepted": accepted}]}
    return obj


def ex_tf(id_, fen, prompt, answer, hint, fc, fw, labels=("Sáng", "Tối"), board_mode="standard"):
    return {
        "schemaVersion": 1,
        "id": id_,
        "fen": fen,
        "boardMode": board_mode,
        "prompt": vi(prompt),
        "type": "true_false",
        "options": {"true": vi(labels[0]), "false": vi(labels[1])},
        "correct": {"answer": answer},
        "hint": vi(hint),
        "hintAfterWrongAttempts": 2,
        "feedback": {"correct": vi(fc), "wrong": vi(fw)},
    }


# ---------------------------------------------------------------------------
# LEVELS (level-0 available + level-1..9 coming-soon)
# ---------------------------------------------------------------------------

LEVELS = [
    dict(id="level-0", order=0, title="Cấp 0 — Làm quen", elo=(0, 350),
         tier="free", audience="kids7plus", status="available",
         planned=12, lessonIds=["l0-board-01", "l0-setup-02", "l0-king-03"]),
    dict(id="level-1", order=1, title="Cấp 1 — Nước đi an toàn", elo=(350, 600),
         tier="free", audience="kids7plus", status="coming-soon", planned=10, lessonIds=[]),
    dict(id="level-2", order=2, title="Cấp 2 — Chiến thuật cơ bản", elo=(600, 850),
         tier="free", audience="kids7plus", status="coming-soon", planned=11, lessonIds=[]),
    dict(id="level-3", order=3, title="Cấp 3 — Khai cuộc & kế hoạch", elo=(850, 1050),
         tier="free", audience="kids7plus", status="coming-soon", planned=12, lessonIds=[]),
    dict(id="level-4", order=4, title="Cấp 4 — Chiến thuật trung cấp", elo=(1050, 1250),
         tier="premium", audience="all", status="coming-soon", planned=12, lessonIds=[]),
    dict(id="level-5", order=5, title="Cấp 5 — Chiến thuật nâng cao & vị trí", elo=(1250, 1450),
         tier="premium", audience="all", status="coming-soon", planned=12, lessonIds=[]),
    dict(id="level-6", order=6, title="Cấp 6 — Tiền trung cấp cao", elo=(1450, 1700),
         tier="premium", audience="all", status="coming-soon", planned=12, lessonIds=[]),
    dict(id="level-7", order=7, title="Cấp 7 — Nền tảng nâng cao", elo=(1700, 1850),
         tier="premium", audience="all", status="coming-soon", planned=10, lessonIds=[]),
    dict(id="level-8", order=8, title="Cấp 8 — Mở rộng", elo=(1850, 2000),
         tier="premium", audience="all", status="coming-soon", planned=10, lessonIds=[]),
    # eloRange.max: null = open-ended (schema v1.2, only highest-order level).
    dict(id="level-9", order=9, title="Cấp 9 — 2000+", elo=(2000, None),
         tier="premium", audience="all", status="coming-soon", planned=10, lessonIds=[]),
]

CHECKPOINT_EXERCISE_IDS = [
    "l0-board-01-ex1", "l0-board-01-ex3", "l0-board-01-ex6",
    "l0-setup-02-ex1", "l0-setup-02-ex3", "l0-setup-02-ex5",
    "l0-king-03-ex1", "l0-king-03-ex2", "l0-king-03-ex5", "l0-king-03-ex6",
]

for lv in LEVELS:
    obj = {
        "schemaVersion": 1,
        "id": lv["id"],
        "order": lv["order"],
        "title": vi(lv["title"]),
        "eloRange": {"min": lv["elo"][0], "max": lv["elo"][1]},
        "tier": lv["tier"],
        "audience": lv["audience"],
        "contentStatus": lv["status"],
        "plannedLessonCount": lv["planned"],
        "lessonIds": lv["lessonIds"],
    }
    if lv["id"] != "level-0":
        prev_order = lv["order"] - 1
        obj["unlock"] = {"requiresLevelId": f"level-{prev_order}", "passPercent": 80}
    else:
        obj["unlock"] = {"requiresLevelId": None, "passPercent": 80}
    if lv["id"] == "level-0":
        obj["checkpoints"] = [{
            "id": "level-0-checkpoint-1",
            "afterLessonIds": ["l0-board-01", "l0-setup-02", "l0-king-03"],
            "exerciseIds": CHECKPOINT_EXERCISE_IDS,
            "passPercent": 80,
            "hintsAllowed": False,
            "onPass": "show-message",
        }]
        obj["practice"] = {"aiLevelId": "ai-level-1", "drawPolicy": "casual", "timeControl": "none"}
    write(f"content/levels/{lv['id']}.json", obj)

# ---------------------------------------------------------------------------
# LESSON 1 — "Bàn cờ: hàng, cột, ô sáng/ô tối"
# ---------------------------------------------------------------------------

FEN_L1 = "8/8/8/8/8/8/8/8 w - - 0 1"  # boardMode teaching — bàn trống, không cần Vua (TDD v1.2 §15.1.1)

l1_exercises = [
    ex_click("l0-board-01-ex1", FEN_L1, "Chạm vào ô e4.", ["e4"],
             "Cột e là cột thứ 5 tính từ bên trái. Hàng 4 là hàng thứ 4 tính từ dưới lên.",
             "Đúng rồi! Đây là ô e4.", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
    ex_click("l0-board-01-ex2", FEN_L1, "Chạm vào ô a1.", ["a1"],
             "Ô a1 ở góc dưới bên trái của bàn cờ.",
             "Chính xác, góc dưới trái là a1!", "Gần rồi, thử lại xem!", board_mode="teaching"),
    ex_click("l0-board-01-ex3", FEN_L1, "Chạm vào ô h8.", ["h8"],
             "Cột h là cột cuối bên phải. Hàng 8 là hàng trên cùng.",
             "Tuyệt vời, đúng ô h8!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
    ex_click("l0-board-01-ex4", FEN_L1, "Chạm vào ô d4.", ["d4"],
             "d4 nằm ngay giữa bàn cờ, lệch một chút sang trái.",
             "Giỏi lắm, đúng d4!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
    ex_click("l0-board-01-ex5", FEN_L1, "Chạm vào ô c6.", ["c6"],
             "Cột c là cột thứ 3. Hàng 6 gần phía trên.",
             "Đúng rồi, đó là c6!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
    ex_tf("l0-board-01-ex6", FEN_L1, "Ô e4 có màu sáng hay màu tối? Chạm vào đáp án đúng.", True,
          "Đếm từ góc a1 (màu tối), các ô đổi màu xen kẽ mỗi ô một bên.",
          "Đúng, e4 là ô sáng!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
]

l1_test = [
    ex_click("l0-board-01-test1", FEN_L1, "Chạm vào ô f3.", ["f3"],
             "Cột f là cột thứ 6 tính từ bên trái. Hàng 3 gần phía dưới.",
             "Đúng rồi, đó là f3!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
    ex_click("l0-board-01-test2", FEN_L1, "Chạm vào ô b7.", ["b7"],
             "Cột b là cột thứ 2. Hàng 7 gần phía trên.",
             "Chính xác, đó là b7!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
    ex_tf("l0-board-01-test3", FEN_L1, "Ô g5 có màu sáng hay màu tối? Chạm vào đáp án đúng.", False,
          "Tổng vị trí cột+hàng chẵn thì ô tối, lẻ thì ô sáng. Cột g là số 7, hàng 5, tổng 12 (chẵn) → tối.",
          "Đúng rồi, g5 là ô tối!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
]

for e in l1_exercises + l1_test:
    write(f"content/level-0/exercises/{e['id']}.json", e)

write("content/level-0/lessons/l0-board-01.json", {
    "schemaVersion": 1,
    "id": "l0-board-01",
    "levelId": "level-0",
    "order": 1,
    "contentVersion": 1,
    "title": vi("Bàn cờ: hàng, cột, ô sáng/ô tối"),
    "estimatedMinutes": 8,
    "explanation": [
        {"type": "text", "text": vi(
            "Bàn cờ vua có 64 ô vuông nhỏ. Có 8 hàng ngang và 8 cột dọc. "
            "Ô có hai màu, sáng và tối, xếp xen nhau như ô vuông caro. "
            "Mỗi ô có một cái tên. Chữ cái (a đến h) chỉ cột. Số (1 đến 8) chỉ hàng. "
            "Ví dụ ô \"e4\" là cột e, hàng 4."
        )},
        {"type": "board", "fen": FEN_L1, "boardMode": "teaching"},
    ],
    "exerciseIds": [e["id"] for e in l1_exercises],
    "test": {
        "exerciseIds": [e["id"] for e in l1_test],
        "blocking": False,
        "hintsAllowed": False,
    },
    "review": {"status": "draft", "reviewer": "Hà"},
    "references": ["docs/gdd/first-playable.md#bài-1", "docs/gdd/curriculum.md#cấp-0"],
})

# ---------------------------------------------------------------------------
# LESSON 2 — "Cách đặt quân cờ ban đầu"
# ---------------------------------------------------------------------------

# FEN_L2_EX1: không có Vua Trắng trên bàn (Vua lấy từ khay qua placePiece) — sửa theo TDD v1.7 §15.1.1
# sau khi Khoa phát hiện bản cũ (move h1->e1, boardMode standard) không giải được: Vua chỉ đi 1 ô,
# chess-core từ chối nước h1e1 (phát hiện khi review PR #5).
FEN_L2_EX1 = "4k3/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1"
FEN_L2_AMBIENT = "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1"
FEN_L2_ILLUSTRATION = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

l2_exercises = [
    ex_move("l0-setup-02-ex1", FEN_L2_EX1, "Đặt Vua Trắng vào đúng ô ban đầu.", None,
            "Vua Trắng luôn đứng ở hàng 1, ngay giữa, cạnh Hậu, tại ô e1.",
            "Đúng rồi, Vua Trắng ở đúng ô e1!", "Chưa đúng, thử lại nhé!",
            place_piece="K", squares=["e1"], board_mode="teaching"),
    ex_move("l0-setup-02-ex2", FEN_L2_AMBIENT, "Đặt Hậu Trắng vào đúng ô ban đầu.", None,
            "Hậu đứng cạnh Vua, về phía cột d.",
            "Chính xác, Hậu Trắng ở d1!", "Chưa đúng, thử lại nhé!",
            place_piece="Q", squares=["d1"], board_mode="teaching"),
    ex_move("l0-setup-02-ex3", FEN_L2_AMBIENT, "Đặt Xe Trắng (bên trái) vào đúng ô ban đầu.", None,
            "Xe luôn đứng ở 2 góc của hàng 1.",
            "Đúng rồi, Xe ở a1!", "Chưa đúng, thử lại nhé!",
            place_piece="R", squares=["a1"], board_mode="teaching"),
    ex_move("l0-setup-02-ex4", FEN_L2_AMBIENT, "Đặt Mã Đen (gần Hậu) vào đúng ô ban đầu.", None,
            "Mã đứng cạnh Xe, phía trong một chút.",
            "Giỏi lắm, Mã Đen ở b8!", "Chưa đúng, thử lại nhé!",
            place_piece="n", squares=["b8"], board_mode="teaching"),
    ex_move("l0-setup-02-ex5", FEN_L2_AMBIENT, "Đặt Tượng Đen (gần Vua) vào đúng ô ban đầu.", None,
            "Tượng đứng giữa Mã và Vua.",
            "Đúng rồi, Tượng Đen ở f8!", "Chưa đúng, thử lại nhé!",
            place_piece="b", squares=["f8"], board_mode="teaching"),
    ex_click("l0-setup-02-ex6", FEN_L2_AMBIENT, "Hàng nào toàn quân Tốt của Trắng? Chạm vào hàng đó.",
             ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"],
             "Tốt đứng ngay phía trước hàng quân to.",
             "Đúng rồi, hàng 2!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
]

l2_test = [
    ex_move("l0-setup-02-test1", FEN_L2_AMBIENT, "Đặt Xe Trắng (bên phải) vào đúng ô ban đầu của nó.", None,
            "Xe Trắng (bên phải) đứng ở góc phải của hàng 1.",
            "Đúng rồi, Xe Trắng (bên phải) ở h1!", "Chưa đúng, thử lại nhé!",
            place_piece="R", squares=["h1"], board_mode="teaching"),
    ex_move("l0-setup-02-test2", FEN_L2_AMBIENT, "Đặt Mã Trắng (gần Vua) vào đúng ô ban đầu.", None,
            "Mã gần Vua đứng cạnh Tượng, về phía cột g.",
            "Đúng rồi, Mã Trắng (gần Vua) ở g1!", "Chưa đúng, thử lại nhé!",
            place_piece="N", squares=["g1"], board_mode="teaching"),
    ex_click("l0-setup-02-test3", FEN_L2_AMBIENT, "Hàng nào toàn quân Tốt của Đen? Chạm vào hàng đó.",
             ["a7", "b7", "c7", "d7", "e7", "f7", "g7", "h7"],
             "Tốt Đen đứng ngay phía trước hàng quân to của Đen (hàng 8).",
             "Đúng rồi, hàng 7!", "Chưa đúng, thử lại nhé!", board_mode="teaching"),
]

for e in l2_exercises + l2_test:
    write(f"content/level-0/exercises/{e['id']}.json", e)

write("content/level-0/lessons/l0-setup-02.json", {
    "schemaVersion": 1,
    "id": "l0-setup-02",
    "levelId": "level-0",
    "order": 2,
    "contentVersion": 1,
    "title": vi("Cách đặt quân cờ ban đầu"),
    "estimatedMinutes": 10,
    "explanation": [
        {"type": "text", "text": vi(
            "Trước khi chơi, mỗi bên xếp 16 quân vào 2 hàng gần mình. "
            "Hàng quân to (Xe, Mã, Tượng, Hậu, Vua) đứng ở hàng 1 (Trắng) và hàng 8 (Đen), "
            "theo đúng thứ tự: Xe - Mã - Tượng - Hậu - Vua - Tượng - Mã - Xe. "
            "Hàng Tốt đứng ở hàng 2 (Trắng) và hàng 7 (Đen)."
        )},
        {"type": "board", "fen": FEN_L2_ILLUSTRATION},
    ],
    "exerciseIds": [e["id"] for e in l2_exercises],
    "test": {
        "exerciseIds": [e["id"] for e in l2_test],
        "blocking": False,
        "hintsAllowed": False,
    },
    "review": {"status": "draft", "reviewer": "Hà"},
    "references": ["docs/gdd/first-playable.md#bài-2", "docs/gdd/curriculum.md#cấp-0"],
})

# ---------------------------------------------------------------------------
# LESSON 3 — "Quân Vua đi như thế nào"
# ---------------------------------------------------------------------------

FEN_L3A = "k7/8/8/8/4K3/8/8/8 w - - 0 1"
FEN_L3_EX4 = "k4r2/8/8/8/4K3/8/8/8 w - - 0 1"
FEN_L3_TEST = "k7/8/8/3K4/8/8/8/8 w - - 0 1"  # Vua Trắng ở d5 (sửa bug Khoa phát hiện: bản trước đặt Vua ở d4, lệch văn bản "d5")

l3_exercises = [
    ex_move("l0-king-03-ex1", FEN_L3A, "Đưa Vua từ e4 đến f5.", ["e4f5"],
            "Vua đi 1 ô theo đường chéo lên bên phải.",
            "Đúng rồi, nước đi hợp lệ!", "Chưa đúng, Vua chỉ đi được 1 ô — thử lại nhé!"),
    ex_move("l0-king-03-ex2", FEN_L3A, "Đưa Vua từ e4 đến e5.", ["e4e5"],
            "Vua đi thẳng lên 1 ô.",
            "Chính xác!", "Chưa đúng, thử lại nhé!"),
    ex_move("l0-king-03-ex3", FEN_L3A, "Đưa Vua từ e4 đến d3.", ["e4d3"],
            "Vua đi 1 ô theo đường chéo xuống bên trái.",
            "Đúng rồi!", "Chưa đúng, thử lại nhé!"),
    ex_move("l0-king-03-ex4", FEN_L3_EX4,
            "Vua không thể đi đến f3, f4 hay f5 vì cả cột f đang bị Xe Đen kiểm soát. "
            "Hãy đưa Vua đến một ô an toàn khác: e5.",
            ["e4e5"],
            "Xe Đen kiểm soát toàn bộ cột f — Vua phải tránh các ô trên cột đó, "
            "nhưng Vua hiện chưa bị Xe này đe dọa trực tiếp.",
            "Đúng rồi, e5 an toàn!", "Ô đó vẫn chưa an toàn hoặc chưa đúng nước đi, thử lại nhé!"),
    ex_tf("l0-king-03-ex5", FEN_L3A, "Vua có đi xa được 2 ô trong 1 lượt không?", False,
          "Vua chỉ đi đúng 1 ô mỗi lượt.",
          "Đúng, Vua chỉ đi 1 ô!", "Chưa đúng, nhớ lại luật nhé!", labels=("Đúng", "Sai")),
    ex_tf("l0-king-03-ex6", FEN_L3A, "Nước đi 'Vua từ e4 đến e6' có hợp lệ không?", False,
          "e4 đến e6 là xa 2 ô — vượt quá 1 ô cho phép.",
          "Đúng, nước đó không hợp lệ!", "Chưa đúng, thử lại nhé!", labels=("Đúng", "Sai")),
]

l3_test = [
    ex_move("l0-king-03-test1", FEN_L3_TEST, "Đưa Vua từ d5 đến c6.", ["d5c6"],
            "Vua đi 1 ô theo đường chéo lên bên trái.",
            "Đúng rồi!", "Chưa đúng, thử lại nhé!"),
    ex_move("l0-king-03-test2", FEN_L3_TEST, "Đưa Vua từ d5 đến e4.", ["d5e4"],
            "Vua đi 1 ô theo đường chéo xuống bên phải.",
            "Chính xác!", "Chưa đúng, thử lại nhé!"),
    ex_tf("l0-king-03-test3", FEN_L3_TEST, "Nước đi 'Vua từ d5 đến d7' có hợp lệ không?", False,
          "d5 đến d7 là xa 2 ô — vượt quá 1 ô cho phép.",
          "Đúng, nước đó không hợp lệ!", "Chưa đúng, thử lại nhé!", labels=("Đúng", "Sai")),
]

for e in l3_exercises + l3_test:
    write(f"content/level-0/exercises/{e['id']}.json", e)

write("content/level-0/lessons/l0-king-03.json", {
    "schemaVersion": 1,
    "id": "l0-king-03",
    "levelId": "level-0",
    "order": 3,
    "contentVersion": 1,
    "title": vi("Quân Vua đi như thế nào"),
    "estimatedMinutes": 10,
    "explanation": [
        {"type": "text", "text": vi(
            "Vua là quân quan trọng nhất. Mất Vua là thua cả ván! "
            "Vua đi được 1 ô, theo mọi hướng: ngang, dọc, hoặc chéo. "
            "Vua không được đi vào ô đang bị quân đối phương kiểm soát."
        )},
        {"type": "board", "fen": FEN_L3A},
    ],
    "exerciseIds": [e["id"] for e in l3_exercises],
    "test": {
        "exerciseIds": [e["id"] for e in l3_test],
        "blocking": False,
        "hintsAllowed": False,
    },
    "review": {"status": "draft", "reviewer": "Hà"},
    "references": ["docs/gdd/first-playable.md#bài-3", "docs/gdd/curriculum.md#cấp-0"],
})

print("Done. Files written under:", os.path.join(DATA, "content"))
