import { createContext, useContext } from "react";
import type { LocalizedLang } from "./localeRoutes";

export interface LocaleSeo { lang: LocalizedLang; suffix: string; title?: string; description?: string }
export const LocaleSeoContext = createContext<LocaleSeo | null>(null);
export const useLocaleSeo = () => useContext(LocaleSeoContext);
