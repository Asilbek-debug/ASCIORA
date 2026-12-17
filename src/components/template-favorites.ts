"use client";
import { useState } from "react";
import type { PresetId } from "@/lib/config";
import { api } from "@/lib/projects";

export function useTemplateFavorites(initial: PresetId[], enabled: boolean) {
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
      setFeedback({ error: false, text: value ? "Shablon sevimlilarga qo‘shildi." : "Shablon sevimlilardan olib tashlandi." });
    } catch {
      setFeedback({ error: true, text: "Sevimlilar ro‘yxatini yangilab bo‘lmadi." });
    } finally { setPending(null); }
  }
  return { favorites, favorite: enabled ? favorite : undefined, pending, feedback };
}
