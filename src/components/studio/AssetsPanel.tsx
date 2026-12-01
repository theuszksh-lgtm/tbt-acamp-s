import {
  Check,
  FileArchive,
  FileImage,
  FolderOpen,
  ImagePlus,
  Trash2,
  Type,
} from "lucide-react";
import type { FontAsset, PhotoAsset, ReferenceAsset } from "@/lib/carousel";

interface AssetsPanelProps {
  photos: PhotoAsset[];
  fonts: FontAsset[];
  references: ReferenceAsset[];
  psdNames: string[];
  activePhotoId: string | null;
  onPhotos: (files: File[]) => void;
  onFontZip: (file: File) => void;
  onIdvZip: (file: File) => void;
  onAssignPhoto: (id: string) => void;
  onDeletePhoto: (id: string) => void;
}

export function AssetsPanel({
  photos,
  fonts,
  references,
  psdNames,
  activePhotoId,
  onPhotos,
  onFontZip,
  onIdvZip,
  onAssignPhoto,
  onDeletePhoto,
}: AssetsPanelProps) {
  return (
    <div className="space-y-7 p-5 sm:p-6">
      <div>
        <p className="eyebrow text-primary">BIBLIOTECA LOCAL</p>
        <h2 className="mt-1 font-display text-3xl font-bold leading-none text-foreground">
          Seus arquivos
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Nada é enviado para servidores. Os arquivos ficam disponíveis nesta sessão.
        </p>
      </div>

      <section className="space-y-3" aria-labelledby="library-photos">
        <div className="section-label" id="library-photos">
          <ImagePlus className="size-4" />
          Fotos originais
          <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px]">
            {photos.length}
          </span>
        </div>
        <label
          className="upload-zone"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            onPhotos(Array.from(event.dataTransfer.files));
          }}
        >
          <input
            type="file"
            className="sr-only"
            accept=".webp,.jpg,.jpeg,.png,image/webp,image/jpeg,image/png"
            multiple
            onChange={(event) => {
              onPhotos(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
          <ImagePlus className="size-5" />
          <span>
            <strong>Adicionar fotos</strong>
            <small>ou arraste WEBP, JPG e PNG</small>
          </span>
        </label>

        {photos.length ? (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((photo) => {
              const active = activePhotoId === photo.id;
              return (
                <div
                  key={photo.id}
                  className={`group relative aspect-square overflow-hidden rounded-xl border-2 bg-muted ${
                    active ? "border-primary" : "border-transparent"
                  }`}
                >
                  <button
                    type="button"
                    className="size-full"
                    onClick={() => onAssignPhoto(photo.id)}
                    title={`${active ? "Associada. " : ""}Usar ${photo.name} no card atual`}
                  >
                    <img src={photo.url} alt={photo.name} className="size-full object-cover" />
                    {active && (
                      <span className="absolute bottom-1.5 left-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-background/90 text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus:opacity-100"
                    onClick={() => onDeletePhoto(photo.id)}
                    aria-label={`Excluir ${photo.name}`}
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="empty-note">Suas fotos aparecerão aqui para associar a cada card.</p>
        )}
      </section>

      <div className="border-t border-border" />

      <section className="space-y-3" aria-labelledby="library-fonts">
        <div className="section-label" id="library-fonts">
          <Type className="size-4" />
          Fontes oficiais OTF
        </div>
        <label className="upload-zone compact">
          <input
            type="file"
            className="sr-only"
            accept=".zip,application/zip"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onFontZip(file);
              event.target.value = "";
            }}
          />
          <FileArchive className="size-5" />
          <span>
            <strong>Importar ZIP de fontes</strong>
            <small>Obviously, Fuse ou Primate em OTF</small>
          </span>
        </label>
        {fonts.length > 0 && (
          <ul className="space-y-1.5">
            {fonts.map((font) => (
              <li key={font.id} className="file-row">
                <Type className="size-3.5 shrink-0" />
                <span className="truncate">{font.name}</span>
                <Check className="ml-auto size-3.5 shrink-0 text-primary" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="border-t border-border" />

      <section className="space-y-3" aria-labelledby="library-idv">
        <div className="section-label" id="library-idv">
          <FolderOpen className="size-4" />
          Base de identidade visual
        </div>
        <label className="upload-zone compact">
          <input
            type="file"
            className="sr-only"
            accept=".zip,application/zip"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onIdvZip(file);
              event.target.value = "";
            }}
          />
          <FileArchive className="size-5" />
          <span>
            <strong>Importar ZIP da IDV</strong>
            <small>PNGs de referência e arquivos PSD</small>
          </span>
        </label>

        {references.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {references.map((reference) => (
              <a
                key={reference.id}
                href={reference.url}
                target="_blank"
                rel="noreferrer"
                className="group overflow-hidden rounded-xl border border-border bg-muted"
                title={`Abrir referência ${reference.name}`}
              >
                <div className="aspect-square overflow-hidden">
                  <img
                    src={reference.url}
                    alt={`Referência visual ${reference.name}`}
                    className="size-full object-cover transition-transform group-hover:scale-105"
                  />
                </div>
                <span className="block truncate px-2 py-1.5 text-[10px]">{reference.name}</span>
              </a>
            ))}
          </div>
        )}

        {psdNames.map((name) => (
          <div className="file-row" key={name}>
            <FileImage className="size-3.5 shrink-0" />
            <span className="truncate">{name}</span>
            <span className="ml-auto text-[9px] text-muted-foreground">CATALOGADO</span>
          </div>
        ))}
        {!references.length && !psdNames.length && (
          <p className="empty-note">Os PNGs poderão ser consultados aqui; PSDs serão catalogados.</p>
        )}
      </section>
    </div>
  );
}
