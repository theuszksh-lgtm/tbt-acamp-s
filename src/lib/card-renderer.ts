import {
  CARD_HEIGHT,
  CARD_WIDTH,
  DEFAULT_FONT_FAMILY,
  type CarouselCard,
} from "@/lib/carousel";

export const BRAND_COLORS = {
  cyan: "#009ca6",
  cyanDark: "#006f78",
  yellow: "#ffdf77",
  orange: "#ff6500",
  cream: "#f7f2e8",
  ink: "#073b3e",
} as const;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TextOptions {
  size: number;
  minSize?: number;
  maxHeight: number;
  color: string;
  weight?: number;
  align?: CanvasTextAlign;
  lineHeight?: number;
  uppercase?: boolean;
  fontFamily: string;
}

interface PhotoOptions {
  rotation?: number;
  shape?: "rect" | "arch" | "circle";
  radius?: number;
  borderColor?: string;
  borderWidth?: number;
  emptyFill?: string;
  emptyInk?: string;
}

function fontStack(fontFamily: string) {
  return fontFamily === DEFAULT_FONT_FAMILY ? `"Arial Black", Arial, sans-serif` : `"${fontFamily.replaceAll('"', "")}", "Arial Black", Arial, sans-serif`;
}

function wrapParagraph(
  ctx: CanvasRenderingContext2D,
  paragraph: string,
  maxWidth: number,
): string[] {
  if (!paragraph.trim()) return [""];
  const words = paragraph.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(attempt).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = attempt;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  options: TextOptions,
) {
  const content = options.uppercase === false ? text : text.toUpperCase();
  const minSize = options.minSize ?? 24;
  const lineRatio = options.lineHeight ?? 0.88;
  let size = options.size;
  let lines: string[] = [];

  while (size >= minSize) {
    ctx.font = `${options.weight ?? 900} ${size}px ${fontStack(options.fontFamily)}`;
    lines = content
      .split("\n")
      .flatMap((paragraph) => wrapParagraph(ctx, paragraph, maxWidth));
    if (lines.length * size * lineRatio <= options.maxHeight) break;
    size -= 2;
  }

  const lineHeight = size * lineRatio;
  ctx.fillStyle = options.color;
  ctx.textAlign = options.align ?? "left";
  ctx.textBaseline = "alphabetic";
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + size + index * lineHeight, maxWidth);
  });

  return y + size + Math.max(0, lines.length - 1) * lineHeight;
}

function addGrain(ctx: CanvasRenderingContext2D, seed: number, light = false) {
  let state = seed * 998244353 + 17;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  ctx.save();
  ctx.fillStyle = light ? BRAND_COLORS.cream : BRAND_COLORS.ink;
  for (let index = 0; index < 2600; index += 1) {
    ctx.globalAlpha = 0.015 + random() * 0.055;
    const size = 0.6 + random() * 2.2;
    ctx.fillRect(random() * CARD_WIDTH, random() * CARD_HEIGHT, size, size);
  }
  ctx.globalAlpha = 0.035;
  ctx.lineWidth = 1;
  ctx.strokeStyle = light ? BRAND_COLORS.cream : BRAND_COLORS.ink;
  for (let index = 0; index < 26; index += 1) {
    const x = random() * CARD_WIDTH;
    const y = random() * CARD_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 70 + random() * 150, y - 12 - random() * 35);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  points: number,
  color: string,
  rotation = 0,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (Math.PI * index) / points;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  width: number,
  color: string,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function createPhotoPath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: PhotoOptions,
) {
  const left = -width / 2;
  const top = -height / 2;
  const right = width / 2;
  const bottom = height / 2;
  ctx.beginPath();

  if (options.shape === "circle") {
    ctx.arc(0, 0, Math.min(width, height) / 2, 0, Math.PI * 2);
    return;
  }

  if (options.shape === "arch") {
    const radius = width / 2;
    ctx.moveTo(left, bottom);
    ctx.lineTo(left, top + radius);
    ctx.arc(0, top + radius, radius, Math.PI, 0);
    ctx.lineTo(right, bottom);
    ctx.closePath();
    return;
  }

  const radius = Math.min(options.radius ?? 0, width / 2, height / 2);
  ctx.moveTo(left + radius, top);
  ctx.lineTo(right - radius, top);
  ctx.quadraticCurveTo(right, top, right, top + radius);
  ctx.lineTo(right, bottom - radius);
  ctx.quadraticCurveTo(right, bottom, right - radius, bottom);
  ctx.lineTo(left + radius, bottom);
  ctx.quadraticCurveTo(left, bottom, left, bottom - radius);
  ctx.lineTo(left, top + radius);
  ctx.quadraticCurveTo(left, top, left + radius, top);
  ctx.closePath();
}

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  box: Box,
  fontFamily: string,
  options: PhotoOptions = {},
) {
  ctx.save();
  ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
  ctx.rotate(((options.rotation ?? 0) * Math.PI) / 180);
  createPhotoPath(ctx, box.w, box.h, options);
  ctx.save();
  ctx.clip();

  if (image) {
    const imageWidth = image.naturalWidth || image.width;
    const imageHeight = image.naturalHeight || image.height;
    const coverScale = Math.max(box.w / imageWidth, box.h / imageHeight) * card.zoom;
    const drawWidth = imageWidth * coverScale;
    const drawHeight = imageHeight * coverScale;
    const maxOffsetX = Math.max(0, (drawWidth - box.w) / 2);
    const maxOffsetY = Math.max(0, (drawHeight - box.h) / 2);
    const offsetX = (card.offsetX / 100) * maxOffsetX;
    const offsetY = (card.offsetY / 100) * maxOffsetY;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      image,
      -drawWidth / 2 + offsetX,
      -drawHeight / 2 + offsetY,
      drawWidth,
      drawHeight,
    );
  } else {
    ctx.fillStyle = options.emptyFill ?? BRAND_COLORS.cream;
    ctx.fillRect(-box.w / 2, -box.h / 2, box.w, box.h);
    ctx.fillStyle = options.emptyInk ?? BRAND_COLORS.ink;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(-1.5, -44, 3, 88);
    ctx.fillRect(-44, -1.5, 88, 3);
    ctx.globalAlpha = 0.62;
    drawFittedText(ctx, "SUA FOTO ORIGINAL AQUI", 0, 72, box.w * 0.72, {
      size: 25,
      minSize: 18,
      maxHeight: 40,
      color: options.emptyInk ?? BRAND_COLORS.ink,
      weight: 700,
      align: "center",
      fontFamily,
    });
  }
  ctx.restore();

  createPhotoPath(ctx, box.w, box.h, options);
  ctx.strokeStyle = options.borderColor ?? BRAND_COLORS.cream;
  ctx.lineWidth = options.borderWidth ?? 0;
  if ((options.borderWidth ?? 0) > 0) ctx.stroke();
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  color: string,
  fontFamily: string,
  align: CanvasTextAlign = "left",
) {
  const x = align === "center" ? CARD_WIDTH / 2 : align === "right" ? 1010 : 70;
  drawFittedText(ctx, `TBT DO ACAMP'S   •   ${String(card.id).padStart(2, "0")} / 07`, x, 1300, 940, {
    size: 23,
    minSize: 20,
    maxHeight: 30,
    color,
    weight: 700,
    align,
    fontFamily,
  });
}

function renderCover(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  fontFamily: string,
) {
  ctx.fillStyle = BRAND_COLORS.cyan;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.fillStyle = BRAND_COLORS.orange;
  ctx.beginPath();
  ctx.arc(1010, 90, 290, 0, Math.PI * 2);
  ctx.fill();
  drawRing(ctx, 90, 900, 170, 52, BRAND_COLORS.yellow);
  ctx.fillStyle = BRAND_COLORS.yellow;
  ctx.fillRect(425, 620, 595, 650);
  drawPhoto(ctx, card, image, { x: 450, y: 585, w: 565, h: 655 }, fontFamily, {
    rotation: -2.5,
    radius: 12,
    borderColor: BRAND_COLORS.cream,
    borderWidth: 9,
  });
  drawFittedText(ctx, card.kicker, 70, 64, 660, {
    size: 30,
    maxHeight: 44,
    color: BRAND_COLORS.cream,
    weight: 700,
    fontFamily,
  });
  drawFittedText(ctx, card.title, 62, 165, 930, {
    size: 186,
    minSize: 74,
    maxHeight: 365,
    color: BRAND_COLORS.yellow,
    lineHeight: 0.82,
    fontFamily,
  });
  drawFittedText(ctx, card.subtitle, 72, 552, 330, {
    size: 38,
    maxHeight: 160,
    color: BRAND_COLORS.cream,
    weight: 500,
    lineHeight: 1.05,
    uppercase: false,
    fontFamily,
  });
  drawFooter(ctx, card, BRAND_COLORS.cream, fontFamily);
  addGrain(ctx, 1, true);
}

function renderJoy(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  fontFamily: string,
) {
  ctx.fillStyle = BRAND_COLORS.cream;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.fillStyle = BRAND_COLORS.orange;
  ctx.fillRect(0, 0, CARD_WIDTH, 112);
  drawStarburst(ctx, 180, 560, 150, 280, 18, BRAND_COLORS.yellow, 0.1);
  drawPhoto(ctx, card, image, { x: 445, y: 155, w: 570, h: 920 }, fontFamily, {
    rotation: 2,
    radius: 285,
    borderColor: BRAND_COLORS.cyan,
    borderWidth: 12,
    emptyFill: BRAND_COLORS.yellow,
  });
  drawFittedText(ctx, card.kicker, 62, 35, 900, {
    size: 28,
    maxHeight: 45,
    color: BRAND_COLORS.cream,
    weight: 700,
    fontFamily,
  });
  drawFittedText(ctx, card.title, 58, 220, 510, {
    size: 134,
    minSize: 72,
    maxHeight: 400,
    color: BRAND_COLORS.cyanDark,
    lineHeight: 0.85,
    fontFamily,
  });
  drawFittedText(ctx, card.subtitle, 65, 885, 330, {
    size: 36,
    maxHeight: 160,
    color: BRAND_COLORS.ink,
    weight: 500,
    lineHeight: 1.08,
    uppercase: false,
    fontFamily,
  });
  ctx.fillStyle = BRAND_COLORS.cyan;
  ctx.fillRect(0, 1120, 1080, 230);
  drawFooter(ctx, card, BRAND_COLORS.cream, fontFamily);
  addGrain(ctx, 2);
}

function renderFriends(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  fontFamily: string,
) {
  ctx.fillStyle = BRAND_COLORS.cyan;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawStarburst(ctx, 910, 170, 120, 245, 20, BRAND_COLORS.orange, 0.2);
  ctx.fillStyle = BRAND_COLORS.yellow;
  ctx.fillRect(0, 905, CARD_WIDTH, 18);
  drawPhoto(ctx, card, image, { x: 135, y: 175, w: 810, h: 650 }, fontFamily, {
    rotation: -3.5,
    radius: 8,
    borderColor: BRAND_COLORS.cream,
    borderWidth: 24,
  });
  drawFittedText(ctx, card.kicker, 65, 65, 710, {
    size: 29,
    maxHeight: 42,
    color: BRAND_COLORS.cream,
    weight: 700,
    fontFamily,
  });
  drawFittedText(ctx, card.title, 58, 952, 960, {
    size: 121,
    minSize: 64,
    maxHeight: 245,
    color: BRAND_COLORS.yellow,
    lineHeight: 0.85,
    fontFamily,
  });
  drawFittedText(ctx, card.subtitle, 65, 1212, 850, {
    size: 31,
    maxHeight: 58,
    color: BRAND_COLORS.cream,
    weight: 500,
    uppercase: false,
    fontFamily,
  });
  drawFooter(ctx, card, BRAND_COLORS.cream, fontFamily, "right");
  addGrain(ctx, 3, true);
}

function renderMoments(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  fontFamily: string,
) {
  ctx.fillStyle = BRAND_COLORS.yellow;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawRing(ctx, 120, 360, 250, 42, BRAND_COLORS.orange);
  drawRing(ctx, 990, 710, 190, 28, BRAND_COLORS.cyan);
  drawPhoto(ctx, card, image, { x: 245, y: 145, w: 590, h: 665 }, fontFamily, {
    shape: "arch",
    borderColor: BRAND_COLORS.cyanDark,
    borderWidth: 12,
  });
  drawFittedText(ctx, card.kicker, 65, 60, 900, {
    size: 28,
    maxHeight: 42,
    color: BRAND_COLORS.ink,
    weight: 700,
    fontFamily,
  });
  drawFittedText(ctx, card.title, 60, 850, 960, {
    size: 120,
    minSize: 62,
    maxHeight: 275,
    color: BRAND_COLORS.orange,
    lineHeight: 0.85,
    fontFamily,
  });
  drawFittedText(ctx, card.subtitle, 65, 1165, 850, {
    size: 33,
    maxHeight: 80,
    color: BRAND_COLORS.ink,
    weight: 500,
    lineHeight: 1.05,
    uppercase: false,
    fontFamily,
  });
  drawFooter(ctx, card, BRAND_COLORS.ink, fontFamily);
  addGrain(ctx, 4);
}

function renderYouth(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  fontFamily: string,
) {
  ctx.fillStyle = BRAND_COLORS.orange;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawPhoto(ctx, card, image, { x: 0, y: 0, w: 1080, h: 700 }, fontFamily, {
    emptyFill: BRAND_COLORS.yellow,
  });
  ctx.fillStyle = BRAND_COLORS.cyan;
  ctx.beginPath();
  ctx.moveTo(0, 635);
  ctx.bezierCurveTo(230, 565, 390, 750, 650, 660);
  ctx.bezierCurveTo(850, 590, 960, 650, 1080, 610);
  ctx.lineTo(1080, 1350);
  ctx.lineTo(0, 1350);
  ctx.closePath();
  ctx.fill();
  drawStarburst(ctx, 950, 755, 65, 135, 16, BRAND_COLORS.yellow, 0.2);
  drawFittedText(ctx, card.kicker, 65, 735, 760, {
    size: 28,
    maxHeight: 42,
    color: BRAND_COLORS.yellow,
    weight: 700,
    fontFamily,
  });
  drawFittedText(ctx, card.title, 58, 830, 940, {
    size: 121,
    minSize: 64,
    maxHeight: 260,
    color: BRAND_COLORS.cream,
    lineHeight: 0.84,
    fontFamily,
  });
  drawFittedText(ctx, card.subtitle, 65, 1160, 820, {
    size: 34,
    maxHeight: 78,
    color: BRAND_COLORS.cream,
    weight: 500,
    uppercase: false,
    fontFamily,
  });
  drawFooter(ctx, card, BRAND_COLORS.yellow, fontFamily);
  addGrain(ctx, 5, true);
}

function renderGod(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  fontFamily: string,
) {
  ctx.fillStyle = BRAND_COLORS.cyanDark;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawStarburst(ctx, 540, 440, 285, 510, 32, BRAND_COLORS.yellow, 0.05);
  drawRing(ctx, 540, 440, 390, 5, BRAND_COLORS.orange);
  drawPhoto(ctx, card, image, { x: 235, y: 165, w: 610, h: 680 }, fontFamily, {
    shape: "arch",
    borderColor: BRAND_COLORS.cream,
    borderWidth: 12,
  });
  drawFittedText(ctx, card.kicker, 540, 58, 900, {
    size: 28,
    maxHeight: 42,
    color: BRAND_COLORS.cyanDark,
    weight: 700,
    align: "center",
    fontFamily,
  });
  drawFittedText(ctx, card.title, 540, 920, 900, {
    size: 125,
    minSize: 68,
    maxHeight: 240,
    color: BRAND_COLORS.yellow,
    align: "center",
    lineHeight: 0.85,
    fontFamily,
  });
  drawFittedText(ctx, card.subtitle, 540, 1180, 780, {
    size: 34,
    maxHeight: 60,
    color: BRAND_COLORS.cream,
    weight: 500,
    align: "center",
    uppercase: false,
    fontFamily,
  });
  drawFooter(ctx, card, BRAND_COLORS.cream, fontFamily, "center");
  addGrain(ctx, 6, true);
}

function renderMissing(
  ctx: CanvasRenderingContext2D,
  card: CarouselCard,
  image: HTMLImageElement | null,
  fontFamily: string,
) {
  ctx.fillStyle = BRAND_COLORS.cream;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.fillStyle = BRAND_COLORS.yellow;
  ctx.fillRect(0, 0, CARD_WIDTH, 28);
  drawPhoto(ctx, card, image, { x: 55, y: 85, w: 970, h: 595 }, fontFamily, {
    rotation: -1,
    radius: 28,
    borderColor: BRAND_COLORS.cyan,
    borderWidth: 10,
    emptyFill: BRAND_COLORS.yellow,
  });
  drawStarburst(ctx, 945, 745, 65, 135, 18, BRAND_COLORS.orange, 0.1);
  drawFittedText(ctx, card.kicker, 62, 735, 730, {
    size: 29,
    maxHeight: 44,
    color: BRAND_COLORS.cyanDark,
    weight: 700,
    fontFamily,
  });
  drawFittedText(ctx, card.title, 55, 825, 970, {
    size: 139,
    minSize: 70,
    maxHeight: 300,
    color: BRAND_COLORS.orange,
    lineHeight: 0.82,
    fontFamily,
  });
  drawFittedText(ctx, card.subtitle, 65, 1170, 850, {
    size: 34,
    maxHeight: 76,
    color: BRAND_COLORS.cyanDark,
    weight: 500,
    uppercase: false,
    fontFamily,
  });
  ctx.fillStyle = BRAND_COLORS.yellow;
  ctx.fillRect(0, 1280, 1080, 70);
  drawFooter(ctx, card, BRAND_COLORS.ink, fontFamily);
  addGrain(ctx, 7);
}

// Full-bleed photographic carousel with a torn-paper seam and outlined display type.
function paperEdge(ctx:CanvasRenderingContext2D,side:"left"|"right",seed:number){
 const edge=side==="left"?0:1080,dir=side==="left"?1:-1;
 ctx.beginPath();ctx.moveTo(edge,0);
 for(let y=0;y<=1350;y+=9){const wave=7+Math.abs(Math.sin(y*.027+seed)*Math.sin(y*.19+seed))*19+Math.sin(y*.006+seed)*5;ctx.lineTo(edge+dir*wave,y);}
 ctx.lineTo(edge,1350);ctx.closePath();ctx.fillStyle="#f7f2e8";ctx.fill();
}
function compactTitle(ctx:CanvasRenderingContext2D,text:string,top:number,width:number,initial:number,maxHeight:number,fontFamily:string,right=false){
 let size=initial,lines:string[]=[];
 for(;size>=32;size-=2){
  ctx.font="900 "+size+"px "+fontStack(fontFamily);
  lines=text.toUpperCase().split("\n").flatMap(p=>wrapParagraph(ctx,p,width));
  if(size+(lines.length-1)*size*.80<=maxHeight && lines.every(l=>ctx.measureText(l).width<=width))break;
 }
 ctx.save();
 ctx.font="900 "+Math.max(32,size)+"px "+fontStack(fontFamily);
 ctx.textAlign=right?"right":"left";ctx.textBaseline="alphabetic";
 ctx.fillStyle=BRAND_COLORS.yellow;ctx.shadowColor="rgba(0,0,0,.34)";ctx.shadowBlur=5;ctx.shadowOffsetY=2;
 if("letterSpacing" in ctx)ctx.letterSpacing="-2px";
 lines.forEach((line,i)=>ctx.fillText(line,right?1004:76,top+size+i*size*.80,width));
 ctx.restore();
}
export interface BrandAssets { cabin: HTMLImageElement; logo: HTMLImageElement }
let brandPromise: Promise<BrandAssets> | undefined;
function loadBrandImage(src:string):Promise<HTMLImageElement>{
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("Não foi possível carregar o elemento oficial: "+src));img.src=src;});
}
export function loadBrandAssets():Promise<BrandAssets>{
 if(!brandPromise)brandPromise=Promise.all([loadBrandImage("/Cabana%20branca.png"),loadBrandImage("/Acamps.png")]).then(([cabin,logo])=>({cabin,logo})).catch(err=>{brandPromise=undefined;throw err;});
 return brandPromise;
}
function drawBrand(ctx:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number){
 const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
 const dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
 ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
export function renderCard(ctx:CanvasRenderingContext2D,card:CarouselCard,image:HTMLImageElement|null,fontFamily:string=DEFAULT_FONT_FAMILY,brand?:BrandAssets){
 ctx.clearRect(0,0,1080,1350);ctx.save();
 const cover=card.id===1,last=card.id===7;
 ctx.fillStyle=BRAND_COLORS.cyanDark;ctx.fillRect(0,0,1080,1350);
 drawPhoto(ctx,card,image,{x:0,y:0,w:1080,h:1350},fontFamily,{});
 const grade=ctx.createLinearGradient(0,0,0,1350);
 grade.addColorStop(0,cover?"rgba(0,24,30,.45)":"rgba(0,37,46,.12)");grade.addColorStop(.38,"rgba(0,0,0,0)");grade.addColorStop(.62,"rgba(0,0,0,.04)");grade.addColorStop(1,last?"rgba(0,24,35,.90)":"rgba(0,24,35,.72)");
 ctx.fillStyle=grade;ctx.fillRect(0,0,1080,1350);
 if(card.id>1)paperEdge(ctx,"left",card.id-1);
 if(card.id<7)paperEdge(ctx,"right",card.id);
 if(brand)drawBrand(ctx,brand.cabin,76,32,105,90);
 const right=card.id%2===0;
 const titleText=cover&&card.title==="TBT DO ACAMP’S"?"TBT DO\nACAMP’S":cover&&card.title==="TBT DO ACAMP\'S"?"TBT DO\nACAMP\'S":card.title;
 compactTitle(ctx,titleText,cover?135:last?750:920,cover?850:last?920:870,cover?162:last?110:118,cover?340:last?410:220,fontFamily,right);
 if(card.subtitle)drawFittedText(ctx,card.subtitle,540,1155,880,{size:31,minSize:20,maxHeight:65,color:"#fff9ed",weight:500,align:"center",uppercase:false,fontFamily});
 if(brand)drawBrand(ctx,brand.logo,365,1235,350,85);
 ctx.restore();
}
