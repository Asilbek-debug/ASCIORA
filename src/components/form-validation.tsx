"use client";

import { useEffect } from "react";

function isField(element: EventTarget | null): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  return element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement;
}

export function FormValidation() {
  useEffect(() => {
    function validate(event: Event) {
      const field = event.target;
      if (!isField(field)) return;
      const validity = field.validity;
      if (validity.customError) return;
      let message = "Kiritilgan qiymatni tekshiring.";
      if (validity.valueMissing) message = "Bu maydonni to‘ldiring.";
      else if (validity.typeMismatch && field instanceof HTMLInputElement) {
        if (field.type === "email") message = "Elektron pochta manzilini to‘liq kiriting, masalan, nom@misol.uz.";
        else if (field.type === "url") message = "Havolani to‘liq kiriting, masalan, https://misol.uz/rasm.jpg.";
      } else if (validity.tooShort && "minLength" in field) message = `Kamida ${field.minLength} ta belgi kiriting.`;
      else if (validity.tooLong && "maxLength" in field) message = `Ko‘pi bilan ${field.maxLength} ta belgi kiriting.`;
      else if (validity.rangeUnderflow && field instanceof HTMLInputElement) message = `Qiymat ${field.min} dan kichik bo‘lmasin.`;
      else if (validity.rangeOverflow && field instanceof HTMLInputElement) message = `Qiymat ${field.max} dan oshmasin.`;
      else if (validity.patternMismatch) message = field.dataset.validationMessage ?? "Maydon yonidagi ko‘rsatmaga amal qiling.";
      else if (validity.badInput) message = "Raqam kiriting.";
      field.setCustomValidity(message);
    }
    function clear(event: Event) {
      if (isField(event.target)) event.target.setCustomValidity("");
      else if (event.type === "reset" && event.target instanceof HTMLFormElement) {
        for (const field of event.target.elements) if (isField(field)) field.setCustomValidity("");
      }
    }
    document.addEventListener("invalid", validate, true);
    document.addEventListener("input", clear);
    document.addEventListener("change", clear);
    document.addEventListener("reset", clear);
    return () => {
      document.removeEventListener("invalid", validate, true);
      document.removeEventListener("input", clear);
      document.removeEventListener("change", clear);
      document.removeEventListener("reset", clear);
    };
  }, []);
  return null;
}
