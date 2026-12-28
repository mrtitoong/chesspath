// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import "../i18n";
import { RoadmapScreen } from "./RoadmapScreen";

afterEach(cleanup);

const LESSONS = [
  { id: "l0-board-01", title: "Bàn cờ vua", completed: true },
  { id: "l0-setup-02", title: "Xếp quân", completed: false },
];
it("lists every lesson and selects it on click (C9, scope item 1)", () => {
  const onSelectLesson = vi.fn();
  render(
    <RoadmapScreen
      levelTitle="Cấp 0 — Làm quen"
      lessons={LESSONS}
      onSelectLesson={onSelectLesson}
      onPracticeMatch={vi.fn()}
    />,
  );
  expect(screen.getByText("Cấp 0 — Làm quen")).toBeTruthy();
  fireEvent.click(screen.getByTestId("lesson-select-l0-setup-02"));
  expect(onSelectLesson).toHaveBeenCalledWith("l0-setup-02");
});

it("always has an enabled practice-match button (GWT-R009-01 nhánh b)", () => {
  const onPracticeMatch = vi.fn();
  render(
    <RoadmapScreen
      levelTitle="Cấp 0 — Làm quen"
      lessons={LESSONS}
      onSelectLesson={vi.fn()}
      onPracticeMatch={onPracticeMatch}
    />,
  );
  const button = screen.getByTestId("practice-match-button");
  expect((button as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(button);
  expect(onPracticeMatch).toHaveBeenCalledTimes(1);
});
