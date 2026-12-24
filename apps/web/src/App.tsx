import { ExerciseScreen } from "./exercise/ExerciseScreen";
import type { DisplayExercise } from "./exercise/ExerciseBoard";
import ex1 from "../../../data/content/level-0/exercises/l0-board-01-ex1.json";
import ex2 from "../../../data/content/level-0/exercises/l0-board-01-ex2.json";
import ex3 from "../../../data/content/level-0/exercises/l0-board-01-ex3.json";
import ex4 from "../../../data/content/level-0/exercises/l0-board-01-ex4.json";
import ex5 from "../../../data/content/level-0/exercises/l0-board-01-ex5.json";
import ex6 from "../../../data/content/level-0/exercises/l0-board-01-ex6.json";

// Temporary: ContentSource/loadLesson(id) for the browser is Tuấn's work
// in progress (preprod-backlog.md C5); until it lands, wire a real lesson's
// exercises in directly so this mounts something more than a placeholder.
const exercises = [ex1, ex2, ex3, ex4, ex5, ex6] as DisplayExercise[];

export default function App() {
  return (
    <div id="app">
      <ExerciseScreen exercises={exercises} />
    </div>
  );
}
