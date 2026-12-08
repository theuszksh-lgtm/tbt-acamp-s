import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Download,
  FileArchive,
  Images,
  LoaderCircle,
  Minus,
  PencilLine,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { AssetsPanel } from "@/components/studio/AssetsPanel";
import { CardCanvas } from "@/components/studio/CardCanvas";
import { EditorPanel } from "@/components/studio/EditorPanel";
import {
  createDefaultCards,
  BUILTIN_PHOTOS,
  DEFAULT_FONT_FAMILY,
  restoreCards,
  type CarouselCard,
  type FontAsset,
  type PhotoAsset,
  type ReferenceAsset,
} from "@/lib/carousel";
import { downloadCarouselZip, downloadCurrentCard } from "@/lib/export-cards";
import { createPhotoAssets, importFontZip, importIdvZip } from "@/lib/studio-files";

const STORAGE_KEY = "tbt-acamps-studio-v3";
const CARD_LABELS = ["CAPA", "ALEGRIA", "AMIZADES", "MOMENTOS", "JUVENTUDE", "ENCONTRO", "SAUDADES"];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TBT Acamp's — Estúdio de Carrossel" },
      {
        name: "description",
        content:
          "Crie e exporte o carrossel TBT do Acamp's com sete cards editáveis, fotos originais e identidade visual oficial.",
      },
      { property: "og:title", content: "TBT Acamp's — Estúdio de Carrossel" },
      {
        property: "og:description",
        content: "Sete cards 1080×1350, prévia contínua e exportação fiel em PNG e ZIP.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});

function StudioPage() {
  const [cards, setCards] = useState<CarouselCard[]>(createDefaultCards);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [photos, setPhotos] = useState<PhotoAsset[]>(() => [...BUILTIN_PHOTOS]);
  const [fonts, setFonts] = useState<FontAsset[]>([]);
  const [references, setReferences] = useState<ReferenceAsset[]>([{id:"official-idv",name:"CARD 1 - Acamps 2027.png",url:"/CARD%201%20-%20Acamps%202027.png"}]);
  const [psdNames, setPsdNames] = useState<string[]>([]);
  const [fontFamily, setFontFamily] = useState(DEFAULT_FONT_FAMILY);
  const [panel, setPanel] = useState<"edit" | "assets">("edit");
  const [previewZoom, setPreviewZoom] = useState(1);
  const [restored, setRestored] = useState(false);
  const [exporting, setExporting] = useState<"png" | "zip" | null>(null);
  const [progress, setProgress] = useState(0);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/FONTES-20261207T183619Z-1-001.zip");
        if (!response.ok) throw new Error("ZIP indisponível");
        const blob = await response.blob();
        const imported = await importFontZip(new File([blob], "fontes.zip"));
        if (!active) return;
        setFonts(current => [...current, ...imported]);
        const ranked = imported.filter(f => /obviously/i.test(f.name) && /black|heavy|bold/i.test(f.name) && !/italic|oblique|condensed|narrow|wide|extended/i.test(f.name)).sort((a,b) => Number(/black|heavy/i.test(b.name)) - Number(/black|heavy/i.test(a.name)));
        const display = ranked[0] ?? imported.find(f => /fuse/i.test(f.name) && /black|heavy|bold/i.test(f.name) && !/italic|oblique/i.test(f.name));
        if (display) setFontFamily(current => current === DEFAULT_FONT_FAMILY ? display.family : current);
      } catch {
        if (active) toast.error("Não foi possível carregar as fontes oficiais. Importe o ZIP pela aba Arquivos.");
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  const selectedCard = cards[selectedIndex] ?? cards[0];
  const selectedPhoto = photos.find((photo) => photo.id === selectedCard?.imageId) ?? null;
  const previewWidth = Math.round(252 * previewZoom);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (typeof parsed === "object" && parsed !== null && "cards" in parsed) {
          setCards(restoreCards(parsed.cards));
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setRestored(true);
    }
  }, []);

  useEffect(() => {
    if (restored) localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards }));
  }, [cards, restored]);

  useEffect(() => {
    const container = scrollRef.current;
    const card = cardRefs.current[selectedIndex];
    if (!container || !card) return;
    const containerRect = container.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    container.scrollTo({
      left:
        container.scrollLeft +
        (cardRect.left - containerRect.left) -
        (container.clientWidth - card.clientWidth) / 2,
      behavior: "smooth",
    });
  }, [selectedIndex]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select")) return;
      if (event.key === "ArrowRight") {
        setSelectedIndex((index) => Math.min(cards.length - 1, index + 1));
      }
      if (event.key === "ArrowLeft") setSelectedIndex((index) => Math.max(0, index - 1));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cards.length]);

  if (!selectedCard) return null;

  const updateSelectedCard = (patch: Partial<CarouselCard>) => {
    setCards((current) =>
      current.map((card, index) => (index === selectedIndex ? { ...card, ...patch } : card)),
    );
  };

  const handlePhotos = (files: File[]) => {
    if (!files.length) return;
    try {
      const assets = createPhotoAssets(files);
      setPhotos((current) => [...current, ...assets]);
      toast.success(
        assets.length === 1 ? "Foto adicionada à biblioteca." : `${assets.length} fotos adicionadas.`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível importar as fotos.");
    }
  };

  const handleFontZip = async (file: File) => {
    const toastId = toast.loading("Carregando fontes localmente…");
    try {
      const imported = await importFontZip(file);
      setFonts((current) => [...current, ...imported]);
      const first = imported[0];
      if (first) setFontFamily(first.family);
      toast.success(
        imported.length === 1
          ? "Fonte carregada e aplicada ao carrossel."
          : `${imported.length} fontes carregadas. A primeira foi aplicada.`,
        { id: toastId },
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível importar as fontes.", {
        id: toastId,
      });
    }
  };

  const handleIdvZip = async (file: File) => {
    const toastId = toast.loading("Lendo a base de identidade visual…");
    try {
      const imported = await importIdvZip(file);
      setReferences((current) => [...current, ...imported.references]);
      setPsdNames((current) => [...new Set([...current, ...imported.psdNames])]);
      toast.success(
        `${imported.references.length} PNG(s) e ${imported.psdNames.length} PSD(s) catalogados.`,
        { id: toastId },
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível importar a IDV.", {
        id: toastId,
      });
    }
  };

  const handleDeletePhoto = (id: string) => {
    setPhotos((current) => {
      const photo = current.find((item) => item.id === id);
      if (photo) URL.revokeObjectURL(photo.url);
      return current.filter((item) => item.id !== id);
    });
    setCards((current) =>
      current.map((card) => (card.imageId === id ? { ...card, imageId: null } : card)),
    );
  };

  const handleResetText = () => {
    const original = createDefaultCards()[selectedIndex];
    if (!original) return;
    updateSelectedCard({
      kicker: original.kicker,
      title: original.title,
      subtitle: original.subtitle,
    });
    toast.success("Textos originais restaurados neste card.");
  };

  const handlePngExport = async () => {
    setExporting("png");
    try {
      await downloadCurrentCard(selectedCard, selectedIndex, photos, fontFamily);
      toast.success(`Card ${String(selectedIndex + 1).padStart(2, "0")} exportado em 1080×1350.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível exportar o card.");
    } finally {
      setExporting(null);
    }
  };

  const handleZipExport = async () => {
    setExporting("zip");
    setProgress(0);
    try {
      await downloadCarouselZip(cards, photos, fontFamily, setProgress);
      toast.success("Carrossel completo exportado: 7 PNGs em 1080×1350.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível exportar o ZIP.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
      <header className="relative z-20 flex min-h-[76px] flex-wrap items-center gap-4 border-b border-border bg-background px-4 py-3 sm:px-6 lg:h-[76px] lg:flex-nowrap lg:py-0">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="border-l-4 border-primary pl-3">
            <h1 className="font-display text-[28px] font-black leading-[0.85] tracking-tight text-cyan-dark">
              TBT ACAMP'S
            </h1>
            <p className="mt-1.5 text-[9px] font-bold tracking-[0.24em] text-muted-foreground">
              ESTÚDIO DE CARROSSEL
            </p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-[11px] font-semibold text-muted-foreground xl:inline-flex">
            <ShieldCheck className="size-3.5 text-primary" />
            100% local
          </span>
        </div>

        <div className="hidden items-center gap-2 rounded-full bg-brand-yellow/45 px-3 py-1.5 text-[11px] font-bold text-cyan-dark md:flex">
          <Images className="size-3.5" />
          7 cards · 1080 × 1350
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="export-button-secondary"
            onClick={() => void handlePngExport()}
            disabled={exporting !== null}
          >
            {exporting === "png" ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            <span>Baixar card PNG</span>
          </button>
          <button
            type="button"
            className="export-button-primary"
            onClick={() => void handleZipExport()}
            disabled={exporting !== null}
          >
            {exporting === "zip" ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <FileArchive className="size-4" />
            )}
            {exporting === "zip" ? `Baixando ${progress}%` : "Baixar todos (ZIP)"}
          </button>
        </div>
      </header>

      <div className="flex flex-col lg:grid lg:h-[calc(100vh-76px)] lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="order-2 border-t border-border bg-card lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-t-0">
          <div className="sticky top-0 z-10 grid grid-cols-2 border-b border-border bg-card/95 p-3 backdrop-blur-md">
            <button
              type="button"
              className={`panel-tab ${panel === "edit" ? "panel-tab-active" : ""}`}
              onClick={() => setPanel("edit")}
            >
              <PencilLine className="size-4" />
              Editar card
            </button>
            <button
              type="button"
              className={`panel-tab ${panel === "assets" ? "panel-tab-active" : ""}`}
              onClick={() => setPanel("assets")}
            >
              <Images className="size-4" />
              Arquivos
              {photos.length > 0 && <span className="tab-count">{photos.length}</span>}
            </button>
          </div>

          {panel === "edit" ? (
            <EditorPanel
              card={selectedCard}
              photo={selectedPhoto}
              fonts={fonts}
              fontFamily={fontFamily}
              onUpdate={updateSelectedCard}
              onFontChange={setFontFamily}
              onOpenAssets={() => setPanel("assets")}
              onResetText={handleResetText}
            />
          ) : (
            <AssetsPanel
              photos={photos}
              fonts={fonts}
              references={references}
              psdNames={psdNames}
              activePhotoId={selectedCard.imageId}
              onPhotos={handlePhotos}
              onFontZip={(file) => void handleFontZip(file)}
              onIdvZip={(file) => void handleIdvZip(file)}
              onAssignPhoto={(imageId) => {
                updateSelectedCard({ imageId });
                toast.success(`Foto associada ao card ${String(selectedCard.id).padStart(2, "0")}.`);
              }}
              onDeletePhoto={handleDeletePhoto}
            />
          )}
        </aside>

        <main className="order-1 flex min-w-0 flex-col bg-workspace lg:order-2 lg:min-h-0 lg:overflow-hidden">
          <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-4 pt-6 sm:px-8 sm:pt-8">
            <div>
              <p className="eyebrow text-primary">PRÉVIA HORIZONTAL CONTÍNUA</p>
              <h2 className="mt-1 font-display text-4xl font-bold leading-none tracking-tight text-cyan-dark sm:text-[42px]">
                Seu carrossel, de ponta a ponta.
              </h2>
              <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                Clique em um card para editar. Use as setas do teclado para navegar.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-full border border-border bg-card p-1 shadow-sm">
                <button
                  type="button"
                  className="icon-button border-0"
                  onClick={() => setPreviewZoom((zoom) => Math.max(0.75, zoom - 0.25))}
                  disabled={previewZoom <= 0.75}
                  aria-label="Diminuir prévia"
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-12 text-center text-xs font-bold tabular-nums">
                  {Math.round(previewZoom * 100)}%
                </span>
                <button
                  type="button"
                  className="icon-button border-0"
                  onClick={() => setPreviewZoom((zoom) => Math.min(1.5, zoom + 0.25))}
                  disabled={previewZoom >= 1.5}
                  aria-label="Aumentar prévia"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <div className="hidden rounded-full border border-border bg-card p-1 shadow-sm sm:flex">
                <button
                  type="button"
                  className="icon-button border-0"
                  onClick={() => setSelectedIndex((index) => Math.max(0, index - 1))}
                  disabled={selectedIndex === 0}
                  aria-label="Card anterior"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <button
                  type="button"
                  className="icon-button border-0"
                  onClick={() => setSelectedIndex((index) => Math.min(cards.length - 1, index + 1))}
                  disabled={selectedIndex === cards.length - 1}
                  aria-label="Próximo card"
                >
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 px-5 pb-4 sm:px-8">
            <button type="button" disabled={exporting !== null} onClick={() => void handlePngExport()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087e96] px-5 py-3 font-bold text-white shadow-sm hover:bg-[#006f78] disabled:opacity-50">
              <Download className="size-5" /> {exporting === "png" ? "Preparando PNG..." : `Baixar card ${String(selectedIndex + 1).padStart(2, "0")} (PNG)`}
            </button>
            <button type="button" disabled={exporting !== null} onClick={() => void handleZipExport()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ffdf77] px-5 py-3 font-bold text-[#073b3e] shadow-sm hover:brightness-95 disabled:opacity-50">
              <FileArchive className="size-5" /> {exporting === "zip" ? `Preparando ${progress}%` : "Baixar carrossel completo (ZIP)"}
            </button>
          </div>
          <div className="workspace-texture mx-3 flex min-h-[460px] flex-1 items-center overflow-hidden rounded-[28px] border border-border/70 sm:mx-6 lg:min-h-0">
            <div
              ref={scrollRef}
              className="carousel-scroll flex w-full items-start gap-5 overflow-x-auto px-7 py-9 sm:gap-7 sm:px-10"
            >
              {cards.map((card, index) => {
                const selected = index === selectedIndex;
                return (
                  <button
                    key={card.id}
                    ref={(element) => {
                      cardRefs.current[index] = element;
                    }}
                    type="button"
                    className="group shrink-0 text-left outline-none"
                    style={{ width: previewWidth }}
                    onClick={() => setSelectedIndex(index)}
                    aria-label={`Selecionar card ${index + 1}: ${card.title}`}
                    aria-pressed={selected}
                  >
                    <span className="mb-3 flex items-center gap-2 px-0.5">
                      <span
                        className={`font-display text-lg font-bold ${
                          selected ? "text-primary" : "text-muted-foreground"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`text-[9px] font-bold tracking-[0.18em] ${
                          selected ? "text-cyan-dark" : "text-muted-foreground"
                        }`}
                      >
                        {CARD_LABELS[index]}
                      </span>
                      {selected && <span className="ml-auto size-2 rounded-full bg-primary" />}
                    </span>
                    <span
                      className={`block aspect-[4/5] overflow-hidden rounded-[4px] bg-card shadow-card transition-all duration-200 group-hover:-translate-y-1 ${
                        selected
                          ? "ring-4 ring-primary ring-offset-4 ring-offset-workspace"
                          : "ring-1 ring-foreground/10"
                      }`}
                    >
                      <CardCanvas
                        card={card}
                        photo={photos.find((photo) => photo.id === card.imageId) ?? null}
                        fontFamily={fontFamily}
                        className="block size-full"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="grid size-8 place-items-center rounded-full bg-brand-yellow text-cyan-dark">
                <ArrowLeftRight className="size-4" />
              </span>
              Arraste a prévia para explorar
            </div>
            <nav className="flex items-center gap-1.5" aria-label="Selecionar card">
              {cards.map((card, index) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  className={`grid size-8 place-items-center rounded-full font-display text-sm font-bold transition-colors ${
                    index === selectedIndex
                      ? "bg-cyan-dark text-primary-foreground"
                      : "bg-card text-muted-foreground hover:bg-brand-yellow hover:text-cyan-dark"
                  }`}
                  aria-label={`Ir para card ${index + 1}`}
                  aria-current={index === selectedIndex ? "step" : undefined}
                >
                  {index + 1}
                </button>
              ))}
            </nav>
            <p className="hidden text-[10px] font-semibold tracking-wide text-muted-foreground 2xl:block">
              TEXTOS SALVOS NESTE NAVEGADOR · ARQUIVOS NESTA SESSÃO
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
