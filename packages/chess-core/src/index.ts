export {
  createGame,
  legalMoves,
  applyUci,
  status,
  isSquareAttacked,
} from "./game";
export type {
  Game,
  InvalidFenError,
  InvalidMoveError,
  CreateGameResult,
  ApplyUciResult,
  LegalMove,
} from "./game";
export type { RuleStatus } from "./rules";
