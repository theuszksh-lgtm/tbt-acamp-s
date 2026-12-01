import { ImagePlus, RotateCcw, SlidersHorizontal, Trash2, Type } from "lucide-react";
import type { CarouselCard, FontAsset, PhotoAsset } from "@/lib/carousel";
import { DEFAULT_FONT_FAMILY } from "@/lib/carousel";

interface EditorPanelProps {
  card: CarouselCard;
  photo: PhotoAsset | null;
  fonts: FontAsset[];
  fontFamily: string;
  onUpdate: (patch: Partial<CarouselCard>) => void;
  onFontChange: (family: string) => void;
  onOpenAssets: () => void;
  onResetText: () => void;
}

export function EditorPanel({
  card,
  photo,
  fonts,
  fontFamily,
  onUpdate,
  onFontChange,
  onOpenAssets,
  onResetText,
}: EditorPanelProps) {
  return (
    <div className="space-y-7 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-primary">CARD {String(card.id).padStart(2, "0")} DE 07</p>
          <h2 className="mt-1 font-display text-3xl font-bold leading-none text-foreground">
            Editar conteúdo
          </h2>
        </div>
        <button
          type="button"
          onClick={onResetText}
          className="icon-button"
          title="Restaurar textos deste card"
          aria-label="Restaurar textos deste card"
        >
          <RotateCcw className="size-4" />
        </button>
      </div>

      <section className="space-y-4" aria-labelledby="text-section">
        <div className="section-label" id="text-section">
          <Type className="size-4" />
          Textos do card
        </div>
        <label className="block space-y-1.5">
          <span className="field-label">Chamada superior</span>
          <input
            className="studio-input"
            value={card.kicker}
            maxLength={70}
            onChange={(event) => onUpdate({ kicker: event.target.value })}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="field-label">Título</span>
          <textarea
            className="studio-input min-h-24 resize-none font-display text-lg font-semibold"
            value={card.title}
            maxLength={100}
            rows={3}
            onChange={(event) => onUpdate({ title: event.target.value })}
          />
          <span className="block text-right text-[11px] text-muted-foreground">
            {card.title.length}/100
          </span>
        </label>
        <label className="block space-y-1.5">
          <span className="field-label">Texto de apoio</span>
          <textarea
            className="studio-input min-h-20 resize-none"
            value={card.subtitle}
            maxLength={140}
            rows={3}
            onChange={(event) => onUpdate({ subtitle: event.target.value })}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="field-label">Tipografia condensada</span>
          <select
            className="studio-input cursor-pointer"
            value={fontFamily}
            onChange={(event) => onFontChange(event.target.value)}
          >
            <option value={DEFAULT_FONT_FAMILY}>Barlow Condensed — apoio local</option>
            {fonts.map((font) => (
              <option key={font.id} value={font.family}>
                {font.name}
              </option>
            ))}
          </select>
        </label>
      </section>

      <div className="border-t border-border" />

      <section className="space-y-4" aria-labelledby="photo-section">
        <div className="section-label" id="photo-section">
          <ImagePlus className="size-4" />
          Foto deste card
        </div>
        {photo ? (
          <div className="overflow-hidden rounded-2xl border border-border bg-muted">
            <div className="aspect-[16/9] overflow-hidden">
              <img src={photo.url} alt={photo.name} className="size-full object-cover" />
            </div>
            <div className="flex items-center gap-2 p-3">
              <p className="min-w-0 flex-1 truncate text-xs font-medium" title={photo.name}>
                {photo.name}
              </p>
              <button type="button" className="small-button" onClick={onOpenAssets}>
                Trocar
              </button>
              <button
                type="button"
                className="icon-button size-8"
                onClick={() => onUpdate({ imageId: null })}
                aria-label="Remover foto deste card"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={onOpenAssets} className="empty-photo-button">
            <ImagePlus className="size-6" />
            <span>
              <strong>Escolher uma foto original</strong>
              <small>WEBP, JPG ou PNG</small>
            </span>
          </button>
        )}

        <div className="space-y-4 rounded-2xl bg-muted/70 p-4">
          <div className="section-label">
            <SlidersHorizontal className="size-4" />
            Enquadramento
          </div>
          <label className="range-field">
            <span>Zoom</span>
            <input
              type="range"
              min="100"
              max="250"
              step="1"
              value={Math.round(card.zoom * 100)}
              onChange={(event) => onUpdate({ zoom: Number(event.target.value) / 100 })}
            />
            <output>{Math.round(card.zoom * 100)}%</output>
          </label>
          <label className="range-field">
            <span>Horizontal</span>
            <input
              type="range"
              min="-100"
              max="100"
              value={card.offsetX}
              onChange={(event) => onUpdate({ offsetX: Number(event.target.value) })}
            />
            <output>{card.offsetX}</output>
          </label>
          <label className="range-field">
            <span>Vertical</span>
            <input
              type="range"
              min="-100"
              max="100"
              value={card.offsetY}
              onChange={(event) => onUpdate({ offsetY: Number(event.target.value) })}
            />
            <output>{card.offsetY}</output>
          </label>
          <button
            type="button"
            className="w-full text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            onClick={() => onUpdate({ zoom: 1, offsetX: 0, offsetY: 0 })}
          >
            Centralizar novamente
          </button>
        </div>
      </section>
    </div>
  );
}
