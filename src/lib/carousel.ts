export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const DEFAULT_FONT_FAMILY = "Barlow Condensed";

export type CardTextField = "kicker" | "title" | "subtitle";

export interface CarouselCard {
  id: number;
  kicker: string;
  title: string;
  subtitle: string;
  imageId: string | null;
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export interface PhotoAsset {
  id: string;
  name: string;
  url: string;
}

export interface FontAsset {
  id: string;
  name: string;
  family: string;
}

export interface ReferenceAsset {
  id: string;
  name: string;
  url: string;
}

export const BUILTIN_PHOTOS: PhotoAsset[] = [8771,8772,8768,8769,8770,8767,8773].map(n => ({id: "original-"+n, name: "IMG_"+n+".JPG.jpeg", url: "/IMG_"+n+".JPG.jpeg"}));

const CARD_CONTENT: ReadonlyArray<
  Pick<CarouselCard, "id" | "kicker" | "title" | "subtitle">
> = [
  {
    id: 1,
    kicker: "ARQUIVO DE MEMÓRIAS",
    title: "TBT DO ACAMP'S",
    subtitle: "Tem coisa que o tempo não apaga.",
  },
  {
    id: 2,
    kicker: "PRA GUARDAR NO CORAÇÃO",
    title: "A alegria que contagia",
    subtitle: "Quando a gente se encontra, tudo fica mais leve.",
  },
  {
    id: 3,
    kicker: "LADO A LADO",
    title: "Amizades que se tornam família",
    subtitle: "Gente que chega de mansinho e fica para sempre.",
  },
  {
    id: 4,
    kicker: "O EXTRAORDINÁRIO NO SIMPLES",
    title: "A felicidade dos pequenos momentos",
    subtitle: "Um riso, um abraço, uma conversa: tudo vira lembrança boa.",
  },
  {
    id: 5,
    kicker: "ESSA ENERGIA NÃO CABE EM UM CARD",
    title: "Uma juventude que transborda alegria",
    subtitle: "É vida acontecendo de verdade, em cada detalhe.",
  },
  {
    id: 6,
    kicker: "NOSSO MAIOR ENCONTRO",
    title: "Um encontro com Deus",
    subtitle: "Presença que acolhe, transforma e fica.",
  },
  {
    id: 7,
    kicker: "ATÉ O PRÓXIMO ENCONTRO",
    title: "O que você tá esperando pra viver as melhores férias da sua vida?",
    subtitle: "",
  },
];

export function createDefaultCards(): CarouselCard[] {
  return CARD_CONTENT.map((card) => ({
    ...card,
    imageId: BUILTIN_PHOTOS[card.id - 1]?.id ?? null,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function numberInRange(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

export function restoreCards(value: unknown): CarouselCard[] {
  const stored = Array.isArray(value) ? value : [];

  return createDefaultCards().map((fallback, index) => {
    const candidate: unknown = stored[index];
    if (!isRecord(candidate)) return fallback;

    return {
      ...fallback,
      kicker: typeof candidate["kicker"] === "string" ? candidate["kicker"] : fallback.kicker,
      title: typeof candidate["title"] === "string" ? candidate["title"] : fallback.title,
      subtitle:
        typeof candidate["subtitle"] === "string" ? candidate["subtitle"] : fallback.subtitle,
      zoom: numberInRange(candidate["zoom"], 1, 1, 2.5),
      offsetX: numberInRange(candidate["offsetX"], 0, -100, 100),
      offsetY: numberInRange(candidate["offsetY"], 0, -100, 100),
      imageId: typeof candidate["imageId"] === "string" && BUILTIN_PHOTOS.some(p => p.id === candidate["imageId"]) ? String(candidate["imageId"]) : fallback.imageId,
    };
  });
}

export function getCardFileName(card: CarouselCard, index: number): string {
  const slug = card.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${String(index + 1).padStart(2, "0")}-${slug || "card"}.png`;
}
