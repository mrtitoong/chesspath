export type ContentKind = "level" | "lesson" | "exercise";

const MESSAGE_KEY_BY_KIND: Record<ContentKind, string> = {
  level: "content.error.level_not_found",
  lesson: "content.error.lesson_not_found",
  exercise: "content.error.exercise_not_found",
};

// Thrown by ContentLoader when an id has no matching file. `messageKey`
// points at locales/vi/translation.json (TDD §10) so the UI never has to
// hard-code an error string per content kind.
export class ContentNotFoundError extends Error {
  readonly kind: ContentKind;
  readonly id: string;
  readonly messageKey: string;

  constructor(kind: ContentKind, id: string) {
    super(`${kind} not found: ${id}`);
    this.name = "ContentNotFoundError";
    this.kind = kind;
    this.id = id;
    this.messageKey = MESSAGE_KEY_BY_KIND[kind];
  }
}
