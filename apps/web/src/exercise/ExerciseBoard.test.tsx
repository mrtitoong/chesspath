// @vitest-environment jsdom
// Tests ExerciseBoard's dispatch to lesson-engine evaluators (§4.3); BoardView is mocked out.
import { act } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import i18next from "../i18n";
import type { Square } from "../board/types";
import type { DisplayExercise } from "./ExerciseBoard";

const { capturedProps } = vi.hoisted(() => ({
  capturedProps: [] as Record<string, unknown>[],
}));

vi.mock("../board/BoardView", () => ({
  BoardView: (props: Record<string, unknown>) => {
    capturedProps.push(props);
    return null;
  },
}));

const { ExerciseBoard } = await import("./ExerciseBoard");

afterEach(() => {
  cleanup();
  capturedProps.length = 0;
  void i18next.changeLanguage("vi");
});

function latestBoardProps() {
  return capturedProps[capturedProps.length - 1];
}

function tap(square: Square) {
  act(() => {
    (latestBoardProps().onSquareTap as (s: Square) => void)(square);
  });
}

function move(uci: string) {
  act(() => {
    (latestBoardProps().onMoveAttempt as (u: string) => void)(uci);
  });
}

const PLACE_PIECE_EXERCISE: DisplayExercise = {
  id: "l0-setup-02-ex1",
  type: "move",
  fen: "4k3/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1",
  placePiece: "K",
  correct: { squares: ["e1"] },
  hintAfterWrongAttempts: 2,
  prompt: { vi: "Đặt Vua Trắng vào đúng ô ban đầu." },
  hint: { vi: "Vua Trắng luôn đứng ở hàng 1, ngay giữa." },
  feedback: {
    correct: { vi: "Đúng rồi, Vua Trắng ở đúng ô e1!" },
    wrong: { vi: "Chưa đúng, thử lại nhé!" },
  },
};

const CLICK_SQUARE_EXERCISE: DisplayExercise = {
  id: "l0-board-01-ex1",
  type: "click_square",
  fen: "8/8/8/8/8/8/8/8 w - - 0 1",
  correct: { squares: ["e4"] },
  hintAfterWrongAttempts: 2,
  prompt: { vi: "Chạm vào ô e4." },
  feedback: {
    correct: { vi: "Đúng rồi! Đây là ô e4." },
    wrong: { vi: "Chưa đúng, thử lại nhé!" },
  },
};

const TRUE_FALSE_EXERCISE: DisplayExercise = {
  id: "l0-board-01-ex6",
  type: "true_false",
  fen: "8/8/8/8/8/8/8/8 w - - 0 1",
  correct: { answer: true },
  hintAfterWrongAttempts: 2,
  options: { true: { vi: "Sáng" }, false: { vi: "Tối" } },
  feedback: {
    correct: { vi: "Đúng, e4 là ô sáng!" },
    wrong: { vi: "Chưa đúng, thử lại nhé!" },
  },
};

const MOVE_EXERCISE: DisplayExercise = {
  id: "l0-king-03-ex1",
  type: "move",
  fen: "k7/8/8/8/4K3/8/8/8 w - - 0 1",
  correct: { steps: [{ accepted: ["e4f5"] }] },
  hintAfterWrongAttempts: 2,
  prompt: { vi: "Đưa Vua từ e4 đến f5." },
  hint: { vi: "Vua đi 1 ô theo đường chéo lên bên phải." },
  feedback: {
    correct: { vi: "Đúng rồi, nước đi hợp lệ!" },
    wrong: { vi: "Chưa đúng, Vua chỉ đi được 1 ô — thử lại nhé!" },
  },
};

it("move: uses drag input (not tap) so cm-chessboard accepts drag-drop and tap-to-tap", () => {
  render(<ExerciseBoard exercise={MOVE_EXERCISE} />);
  expect(latestBoardProps().inputMode).toBe("drag");
});

it("move: the accepted uci marks correct and updates the board to the resulting fen", () => {
  render(<ExerciseBoard exercise={MOVE_EXERCISE} />);
  move("e4f5");
  expect(latestBoardProps().fen).toBe("k7/8/8/5K2/8/8/8/8 b - - 1 1");
  expect(screen.getByTestId("exercise-feedback").textContent).toBe(
    "Đúng rồi, nước đi hợp lệ!",
  );
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("correct");
});

it("move: a different legal uci counts a wrong attempt, board stays on the original fen", () => {
  render(<ExerciseBoard exercise={MOVE_EXERCISE} />);
  move("e4d3");
  expect(latestBoardProps().fen).toBe(MOVE_EXERCISE.fen);
  expect(screen.getByTestId("exercise-feedback").textContent).toBe(
    "Chưa đúng, Vua chỉ đi được 1 ô — thử lại nhé!",
  );
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("wrong");
});

it("move: a chess-illegal uci is rejected, not a wrong attempt (core-loop.md §4.3)", () => {
  render(<ExerciseBoard exercise={MOVE_EXERCISE} />);
  move("e4e9");
  expect(screen.queryByTestId("exercise-feedback")).toBeNull();
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("pending");
  expect(latestBoardProps().fen).toBe(MOVE_EXERCISE.fen);
});

it("placePiece: tapping the correct square shows the piece and the correct feedback", () => {
  render(<ExerciseBoard exercise={PLACE_PIECE_EXERCISE} />);
  tap("e1");
  expect(latestBoardProps().fen).toBe(
    "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1",
  );
  expect(screen.getByTestId("exercise-feedback").textContent).toBe(
    "Đúng rồi, Vua Trắng ở đúng ô e1!",
  );
  expect(latestBoardProps().interactive).toBe(false);
});

it("placePiece: an empty wrong square counts a wrong attempt and surfaces the hint at the threshold", () => {
  render(<ExerciseBoard exercise={PLACE_PIECE_EXERCISE} />);
  tap("a1"); // rank 1 is empty in this fen except the correct square e1
  expect(latestBoardProps().fen).toBe(PLACE_PIECE_EXERCISE.fen);
  expect(screen.getByTestId("exercise-feedback").textContent).toBe(
    "Chưa đúng, thử lại nhé!",
  );
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("wrong");
  expect(screen.queryByTestId("exercise-hint")).toBeNull();
  tap("a1");
  expect(screen.getByTestId("exercise-hint").textContent).toBe(
    "Vua Trắng luôn đứng ở hàng 1, ngay giữa.",
  );
});

it("placePiece: tapping a square that already has a piece is rejected, not a wrong attempt (core-loop.md §4.3)", () => {
  render(<ExerciseBoard exercise={PLACE_PIECE_EXERCISE} />);
  tap("a2"); // occupied by a White pawn in this exercise's fen
  expect(screen.queryByTestId("exercise-feedback")).toBeNull();
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("pending");
  expect(latestBoardProps().fen).toBe(PLACE_PIECE_EXERCISE.fen);
});

it("click_square: correct square marks correct, wrong square counts a wrong attempt", () => {
  render(<ExerciseBoard exercise={CLICK_SQUARE_EXERCISE} />);
  tap("a1");
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("wrong");
  tap("e4");
  expect(screen.getByTestId("exercise-feedback").textContent).toBe(
    "Đúng rồi! Đây là ô e4.",
  );
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("correct");
});

it("true_false: board is read-only; wrong option is a wrong attempt, correct option finishes it", () => {
  render(<ExerciseBoard exercise={{ ...TRUE_FALSE_EXERCISE, feedback: {} }} />);
  expect(latestBoardProps().interactive).toBe(false);
  fireEvent.click(screen.getByText("Tối"));
  expect(screen.getByTestId("exercise-feedback").textContent).toBe(
    "Chưa đúng, thử lại nhé!",
  );
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("wrong");
  fireEvent.click(screen.getByText("Sáng"));
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("correct");
});

it("localizes via i18n.language: en when present, vi fallback when missing", async () => {
  await i18next.changeLanguage("en");
  const exercise: DisplayExercise = {
    ...CLICK_SQUARE_EXERCISE,
    prompt: { vi: "Chạm vào ô e4.", en: "Tap square e4." },
  };
  render(<ExerciseBoard exercise={exercise} />);
  expect(screen.getByTestId("exercise-prompt").textContent).toBe(
    "Tap square e4.",
  );
  tap("a1"); // feedback.wrong has no en, falls back to vi
  expect(screen.getByTestId("exercise-feedback").textContent).toBe(
    "Chưa đúng, thử lại nhé!",
  );
});

it("remounting via key={exercise.id} resets wrong-attempt/hint/phase state (C5: caller owns the reset)", () => {
  function Wrapper({ exercise }: { exercise: DisplayExercise }) {
    return <ExerciseBoard key={exercise.id} exercise={exercise} />;
  }
  const { rerender } = render(<Wrapper exercise={CLICK_SQUARE_EXERCISE} />);
  tap("a1");
  tap("a1");
  expect(screen.getByTestId("exercise-hint")).not.toBeNull();
  rerender(<Wrapper exercise={PLACE_PIECE_EXERCISE} />);
  expect(screen.getByTestId("exercise-board").dataset.phase).toBe("pending");
  expect(screen.queryByTestId("exercise-hint")).toBeNull();
});

it("calls onCorrect when the exercise is answered correctly", () => {
  const onCorrect = vi.fn();
  render(
    <ExerciseBoard exercise={CLICK_SQUARE_EXERCISE} onCorrect={onCorrect} />,
  );
  tap("e4");
  expect(onCorrect).toHaveBeenCalledOnce();
});

it("falls back to an empty board fen when exercise.fen is missing or malformed", () => {
  render(
    <ExerciseBoard exercise={{ ...CLICK_SQUARE_EXERCISE, fen: "bogus" }} />,
  );
  expect(latestBoardProps().fen).toBe("8/8/8/8/8/8/8/8");
});

it("the hint button only appears at the wrong-attempt threshold and focuses the hint", () => {
  render(<ExerciseBoard exercise={CLICK_SQUARE_EXERCISE} />);
  tap("a1");
  expect(screen.queryByTestId("hint-button")).toBeNull();
  tap("a1");
  const hintButton = screen.getByTestId("hint-button");
  fireEvent.click(hintButton);
  expect(document.activeElement).toBe(screen.getByTestId("exercise-hint"));
});
