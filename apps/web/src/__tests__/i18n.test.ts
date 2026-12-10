import i18next from "i18next";
import { describe, expect, it } from "vitest";
import vi from "../../../../locales/vi/translation.json";
import en from "../../../../locales/en/translation.json";

type Tree = { [key: string]: string | Tree };

function flattenKeys(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [path] : flattenKeys(value, path);
  });
}

function findMissingKeys(from: Tree, in_: Tree): string[] {
  const inKeys = new Set(flattenKeys(in_));
  return flattenKeys(from).filter((key) => !inKeys.has(key));
}

describe("i18n key parity (R-053)", () => {
  // AC1: a key present in en but missing in vi must fail (vi is the
  // required, canonical locale -- the reverse of the usual "fallback
  // language has every key" check).
  it("flags a key that exists in en but not in vi", () => {
    const missing = findMissingKeys({ a: { b: "english only" } }, { a: {} });
    expect(missing).toEqual(["a.b"]);
  });

  it("has no en key missing from vi in the real locale files", () => {
    expect(findMissingKeys(en, vi)).toEqual([]);
  });
});

describe("i18n fallback (R-053)", () => {
  const instance = i18next.createInstance();
  void instance.init({
    lng: "en",
    fallbackLng: "vi",
    resources: {
      vi: { translation: vi },
      en: { translation: en },
    },
    interpolation: { escapeValue: false },
  });

  // AC2: a key missing from en must show the vi text, never the raw key.
  it("falls back to the vi string for a key missing from en", () => {
    const value = instance.t("lesson1.name");
    expect(value).toBe("Bàn cờ: hàng, cột, ô sáng/ô tối");
    expect(value).not.toBe("lesson1.name");
  });

  // AC3: interpolated progress label renders with the given values.
  it("interpolates roadmap.level.progress_label", () => {
    const value = instance.t("roadmap.level.progress_label", {
      current: 3,
      total: 12,
    });
    expect(value).toBe("3/12 bài (bản thử)");
  });
});
