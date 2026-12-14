import {
  ThemePreferenceSchema,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/schemas/theme";

export const THEME_STORAGE_KEY = "plain_theme";

type StorageReader = Pick<Storage, "getItem">;
type StorageWriter = Pick<Storage, "setItem">;

/**
 * Membaca preferensi tema dari storage dengan validasi batas Zod.
 * Mengembalikan "system" jika kosong atau tidak valid.
 */
export function readThemePreference(storage?: StorageReader | null): ThemePreference {
  if (!storage) {
    return "system";
  }

  try {
    const raw = storage.getItem(THEME_STORAGE_KEY);
    const parsed = ThemePreferenceSchema.safeParse(raw);
    return parsed.success ? parsed.data : "system";
  } catch {
    return "system";
  }
}

/**
 * Menyimpan preferensi tema tervalidasi ke storage.
 */
export function saveThemePreference(
  preference: ThemePreference,
  storage?: StorageWriter | null,
): void {
  const parsed = ThemePreferenceSchema.safeParse(preference);
  if (!parsed.success || !storage) {
    return;
  }

  try {
    storage.setItem(THEME_STORAGE_KEY, parsed.data);
  } catch {
    // Abaikan kegagalan akses storage (mis. private browsing mode)
  }
}

/**
 * Menerapkan atribut data-theme pada root element <html>.
 * Saat "system", atribut dihapus agar mengikuti prefers-color-scheme.
 */
export function applyThemeToDocument(
  preference: ThemePreference,
  root: HTMLElement | null = typeof document !== "undefined" ? document.documentElement : null,
): void {
  if (!root) {
    return;
  }

  if (preference === "system") {
    root.removeAttribute("data-theme");
    return;
  }

  root.setAttribute("data-theme", preference);
}

/**
 * Menghitung tema efektif ("light" | "dark") berdasarkan preferensi dan status OS.
 */
export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === "system") {
    return prefersDark ? "dark" : "light";
  }
  return preference;
}
