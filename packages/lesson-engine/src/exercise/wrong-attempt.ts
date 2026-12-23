export type WrongAttemptResult = {
  status: "wrong";
  wrongAttempts: number;
  hintAvailable: boolean;
};

const DEFAULT_HINT_AFTER_WRONG_ATTEMPTS = 2;

// Shared by click_square and true_false: same "N wrong attempts crosses the
// hint threshold" rule as piece-placement's evaluateSquareTap
// (docs/gdd/first-playable.md, core-loop.md §4.3), threshold read from data.
export function evaluateWrongAttempt(
  wrongAttemptsBefore: number,
  hintAfterWrongAttempts?: number,
): WrongAttemptResult {
  const wrongAttempts = wrongAttemptsBefore + 1;
  const threshold = hintAfterWrongAttempts ?? DEFAULT_HINT_AFTER_WRONG_ATTEMPTS;
  return {
    status: "wrong",
    wrongAttempts,
    hintAvailable: wrongAttempts >= threshold,
  };
}
