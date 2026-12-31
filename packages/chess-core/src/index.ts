export {
  createGame,
  legalMoves,
  applyUci,
  status,
  isSquareAttacked,
  evaluateDrawPolicy,
} from "./game";
export type {
  Game,
  InvalidFenError,
  InvalidMoveError,
  CreateGameResult,
  ApplyUciResult,
  LegalMove,
  DrawPolicyKind,
  DrawPolicyResult,
} from "./game";
export type { RuleStatus } from "./rules";
