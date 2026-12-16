import { beforeEach, describe, expect, it } from "vitest";
import { ThemePreferenceSchema } from "@/lib/schemas/theme";
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  readThemePreference,
  resolveTheme,
  saveThemePreference,
} from "@/lib/theme";

describe("ThemePreferenceSchema", () => {
  it("menerima nilai valid system, light, dan dark", () => {
    expect(ThemePreferenceSchema.safeParse("system").success).toBe(true);
    expect(ThemePreferenceSchema.safeParse("light").success).toBe(true);
    expect(ThemePreferenceSchema.safeParse("dark").success).toBe(true);
  });

  it("menolak nilai di luar enum baku", () => {
    expect(ThemePreferenceSchema.safeParse("sepia").success).toBe(false);
    expect(ThemePreferenceSchema.safeParse(null).success).toBe(false);
    expect(ThemePreferenceSchema.safeParse(123).success).toBe(false);
  });
});

describe("Theme storage & document utilities", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("mengembalikan 'system' jika storage kosong atau berisi data tidak valid", () => {
    expect(readThemePreference(localStorage)).toBe("system");

    localStorage.setItem(THEME_STORAGE_KEY, "invalid-mode");
    expect(readThemePreference(localStorage)).toBe("system");
  });

  it("menyimpan dan membaca kembali preferensi tema valid", () => {
    saveThemePreference("dark", localStorage);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(readThemePreference(localStorage)).toBe("dark");

    saveThemePreference("light", localStorage);
    expect(readThemePreference(localStorage)).toBe("light");
  });

  it("mengatur dan menghapus atribut data-theme pada documentElement", () => {
    applyThemeToDocument("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    applyThemeToDocument("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    applyThemeToDocument("system");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("menghitung tema efektif dengan tepat", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});
