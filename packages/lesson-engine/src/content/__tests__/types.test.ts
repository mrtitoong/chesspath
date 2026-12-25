import { expectTypeOf, it } from "vitest";
import type { Exercise, ResolvedLesson, ResolvedLessonTest } from "../types";

// Khoa review (PR #41 follow-up, việc 2): ResolvedLesson/ResolvedLessonTest
// used to extend Omit<Lesson | LessonTest, ...>, which widened id/levelId to
// `unknown` because of Lesson's `[key: string]: unknown` index signature.
// Explicit fields must keep their own declared type.
it("ResolvedLesson's named fields keep their own type, not unknown", () => {
  expectTypeOf<ResolvedLesson["id"]>().toEqualTypeOf<string>();
  expectTypeOf<ResolvedLesson["levelId"]>().toEqualTypeOf<string>();
  expectTypeOf<ResolvedLesson["exercises"]>().toEqualTypeOf<Exercise[]>();
  expectTypeOf<ResolvedLesson["test"]>().toEqualTypeOf<
    ResolvedLessonTest | undefined
  >();
});

it("ResolvedLessonTest's named fields keep their own type, not unknown", () => {
  expectTypeOf<ResolvedLessonTest["blocking"]>().toEqualTypeOf<boolean>();
  expectTypeOf<ResolvedLessonTest["exercises"]>().toEqualTypeOf<Exercise[]>();
});
