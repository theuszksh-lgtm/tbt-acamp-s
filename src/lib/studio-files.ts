import JSZip from "jszip";
import type { FontAsset, PhotoAsset, ReferenceAsset } from "@/lib/carousel";

const PHOTO_EXTENSION = /\.(webp|jpe?g|png)$/i;

export function createPhotoAssets(files: File[]): PhotoAsset[] {
  const accepted = files.filter(
    (file) => PHOTO_EXTENSION.test(file.name) || /^image\/(webp|jpeg|png)$/i.test(file.type),
  );

  if (!accepted.length && files.length) {
    throw new Error("Escolha arquivos WEBP, JPG ou PNG.");
  }

  return accepted.map((file) => ({
    id: crypto.randomUUID(),
    name: file.name,
    url: URL.createObjectURL(file),
  }));
}

function baseName(path: string) {
  return path.split("/").pop() ?? path;
}

export async function importFontZip(file: File): Promise<FontAsset[]> {
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter(
    (entry) => !entry.dir && /\.otf$/i.test(entry.name),
  );

  if (!entries.length) throw new Error("Nenhuma fonte OTF foi encontrada neste ZIP.");

  const fonts: FontAsset[] = [];
  for (const entry of entries) {
    const name = baseName(entry.name).replace(/\.otf$/i, "");
    const family = `Acamp ${name} ${crypto.randomUUID().slice(0, 8)}`;
    const data = await entry.async("arraybuffer");
    const font = new FontFace(family, data);
    await font.load();
    document.fonts.add(font);
    fonts.push({ id: crypto.randomUUID(), name, family });
  }
  return fonts;
}

export async function importIdvZip(file: File): Promise<{
  references: ReferenceAsset[];
  psdNames: string[];
}> {
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter((entry) => !entry.dir);
  const pngEntries = entries.filter((entry) => /\.png$/i.test(entry.name));
  const psdNames = entries
    .filter((entry) => /\.psd$/i.test(entry.name))
    .map((entry) => baseName(entry.name));

  if (!pngEntries.length && !psdNames.length) {
    throw new Error("Nenhum PNG de referência ou PSD foi encontrado neste ZIP.");
  }

  const references: ReferenceAsset[] = [];
  for (const entry of pngEntries) {
    const blob = await entry.async("blob");
    references.push({
      id: crypto.randomUUID(),
      name: baseName(entry.name),
      url: URL.createObjectURL(new Blob([blob], { type: "image/png" })),
    });
  }

  return { references, psdNames };
}
