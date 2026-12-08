import JSZip from "jszip";
import { renderCard, loadBrandAssets } from "@/lib/card-renderer";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  getCardFileName,
  type CarouselCard,
  type PhotoAsset,
} from "@/lib/carousel";

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível carregar uma das fotos."));
    image.src = url;
  });
}

async function getCardImage(card: CarouselCard, photos: PhotoAsset[]) {
  const photo = photos.find((item) => item.id === card.imageId);
  return photo ? loadImage(photo.url) : null;
}

async function waitForFont(fontFamily: string) {
  await document.fonts.load(`900 100px "${fontFamily}"`);
  await document.fonts.ready;
}

export async function createCardPng(
  card: CarouselCard,
  photos: PhotoAsset[],
  fontFamily: string,
): Promise<Blob> {
  const [image, brand] = await Promise.all([getCardImage(card, photos), loadBrandAssets(), waitForFont(fontFamily)]);
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu preparar a exportação.");
  renderCard(ctx, card, image, fontFamily, brand);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Não foi possível gerar o PNG."));
    }, "image/png");
  });
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadCurrentCard(
  card: CarouselCard,
  index: number,
  photos: PhotoAsset[],
  fontFamily: string,
) {
  const blob = await createCardPng(card, photos, fontFamily);
  saveBlob(blob, getCardFileName(card, index));
}

export async function downloadCarouselZip(
  cards: CarouselCard[],
  photos: PhotoAsset[],
  fontFamily: string,
  onProgress: (progress: number) => void,
) {
  const zip = new JSZip();
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    if (!card) continue;
    const blob = await createCardPng(card, photos, fontFamily);
    zip.file(getCardFileName(card, index), blob);
    onProgress(Math.round(((index + 1) / cards.length) * 70));
  }

  const blob = await zip.generateAsync(
    { type: "blob", compression: "STORE" },
    (metadata) => onProgress(70 + Math.round(metadata.percent * 0.3)),
  );
  saveBlob(blob, "tbt-acamps-carrossel-1080x1350.zip");
  onProgress(100);
}
