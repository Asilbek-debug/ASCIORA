"use client";
import { useState } from "react";
import type { PresetId } from "@/lib/config";
import { api } from "@/lib/projects";
import { usePreferences } from "./preferences";

export function useTemplateFavorites(initial: PresetId[], enabled: boolean) {
  const { t } = usePreferences();
  const [favorites, setFavorites] = useState(initial);
  const [pending, setPending] = useState<PresetId | null>(null);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>();
  async function favorite(id: PresetId) {
    if (pending) return;
    const value = !favorites.includes(id);
    setPending(id);
    setFeedback(undefined);
    try {
      await api({ op: "favorite-preset", preset: id, value });
      setFavorites(list => value ? [...list, id] : list.filter(item => item !== id));
      setFeedback({ error: false, text: value ? t("Template added to favorites.", "Shablon saralanganlarga qo‘shildi.") : t("Template removed from favorites.", "Shablon saralanganlardan olindi.") });
    } catch {
      setFeedback({ error: true, text: t("Favorite could not be updated.", "Saralanganlar yangilanmadi.") });
    } finally { setPending(null); }
  }
  return { favorites, favorite: enabled ? favorite : undefined, pending, feedback };
}
