import { z } from "zod";

export const ThemePreferenceSchema = z.enum(["system", "light", "dark"]);

export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

export type ResolvedTheme = "light" | "dark";
