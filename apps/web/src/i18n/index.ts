import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import vi from "../../../../locales/vi/translation.json";
import en from "../../../../locales/en/translation.json";

// R-053: vi is the required, fully-populated locale; en is a partial
// fallback skeleton (TDD §10) -- so fallbackLng points at vi, not en, the
// reverse of the usual default-language setup.
void i18next.use(initReactI18next).init({
  lng: "vi",
  fallbackLng: "vi",
  resources: {
    vi: { translation: vi },
    en: { translation: en },
  },
  interpolation: {
    escapeValue: false,
  },
});

export default i18next;
