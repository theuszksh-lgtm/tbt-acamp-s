import { describe, expect, it } from "vitest";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  createDefaultCards,
  getCardFileName,
  restoreCards,
} from "@/lib/carousel";

describe("Carrossel TBT Acamp's", () => {
  it("usa exatamente o formato vertical 1080×1350", () => {
    expect(CARD_WIDTH).toBe(1080);
    expect(CARD_HEIGHT).toBe(1350);
  });

  it("contém os sete títulos solicitados, sem datas inventadas", () => {
    expect(createDefaultCards().map((card) => card.title)).toEqual([
      "TBT DO ACAMP'S",
      "A alegria que contagia",
      "Amizades que se tornam família",
      "A felicidade dos pequenos momentos",
      "Uma juventude que transborda alegria",
      "Um encontro com Deus",
      "Já estamos com saudades!",
    ]);
  });

  it("nomeia os PNGs pela posição e pelo título", () => {
    const card = createDefaultCards()[0];
    expect(card).toBeDefined();
    if (card) expect(getCardFileName(card, 0)).toBe("01-tbt-do-acamp-s.png");
  });

  it("restaura textos e enquadramentos sem associar fotos antigas", () => {
    const stored = createDefaultCards().map((card) => ({
      ...card,
      imageId: "foto-da-sessao-anterior",
      zoom: 1.4,
    }));
    const restored = restoreCards(stored);
    expect(restored[0]?.zoom).toBe(1.4);
    expect(restored.every((card) => card.imageId === null)).toBe(true);
  });
});
