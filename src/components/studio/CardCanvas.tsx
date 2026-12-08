import { useEffect, useRef, useState } from "react";
import { renderCard, loadBrandAssets, type BrandAssets } from "@/lib/card-renderer";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  type CarouselCard,
  type PhotoAsset,
} from "@/lib/carousel";

interface CardCanvasProps {
  card: CarouselCard;
  photo: PhotoAsset | null;
  fontFamily: string;
  className?: string;
}

export function CardCanvas({ card, photo, fontFamily, className }: CardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [brand, setBrand] = useState<BrandAssets>();
  useEffect(() => { let active=true; void loadBrandAssets().then(value=>{if(active)setBrand(value);}).catch(console.error); return ()=>{active=false;}; }, []);
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let active = true;
    if (!photo) {
      setImage(null);
      return () => {
        active = false;
      };
    }

    const nextImage = new Image();
    nextImage.onload = () => {
      if (active) setImage(nextImage);
    };
    nextImage.onerror = () => {
      if (active) setImage(null);
    };
    nextImage.src = photo.url;

    return () => {
      active = false;
    };
  }, [photo]);

  useEffect(() => {
    let active = true;
    const draw = () => {
      if (!active || !canvasRef.current) return;
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) renderCard(ctx, card, image, fontFamily, brand);
    };

    draw();
    void document.fonts.ready.then(draw);
    return () => {
      active = false;
    };
  }, [card, fontFamily, image, brand]);

  return (
    <canvas
      ref={canvasRef}
      width={CARD_WIDTH}
      height={CARD_HEIGHT}
      className={className}
      role="img"
      aria-label={`Card ${card.id}: ${card.title}`}
    />
  );
}
