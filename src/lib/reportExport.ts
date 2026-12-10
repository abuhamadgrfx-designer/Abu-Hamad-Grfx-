import { jsPDF } from 'jspdf';
import type { Language, TranslationStrings } from './i18n';
import type {
  MarlaStandard,
  TotalAreaBreakdown,
  TriangleCalculation,
  UnitScale,
} from './units';

export interface ReportPayload {
  lang: Language;
  t: TranslationStrings;
  unit: UnitScale;
  marlaStandard: MarlaStandard;
  calculations: TriangleCalculation[];
  breakdown: TotalAreaBreakdown;
  plotTitle?: string;
}

function loadLogoImage(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = '/pwa-192x192.png';
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderReportCanvas(payload: ReportPayload): Promise<HTMLCanvasElement> {
  const { lang, t, unit, marlaStandard, calculations, breakdown, plotTitle } = payload;
  const isRtl = lang === 'ur';
  const validRows = calculations
    .map((calc, idx) => ({ calc, index: idx + 1 }))
    .filter((item) => item.calc.status === 'valid');

  const width = 1800; // Crisp HD width
  const pad = 72;
  const contentW = width - pad * 2;
  const rowH = 74;
  const tableHeaderH = 70;
  const tableH = tableHeaderH + Math.max(1, validRows.length) * rowH;

  const headerH = 230;
  const metaH = 110;
  const heroResultH = 190;
  const cardsH = 260;
  const footerH = 90;
  const totalHeight =
    pad + headerH + 36 + metaH + 36 + tableH + 40 + heroResultH + 28 + cardsH + 40 + footerH + pad;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const fontSans =
    lang === 'ur'
      ? "'Noto Naskh Arabic', 'Plus Jakarta Sans', sans-serif"
      : "'Plus Jakarta Sans', 'Noto Naskh Arabic', sans-serif";
  const fontMono = "'JetBrains Mono', monospace";

  // Page Background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, width, totalHeight);

  // Outer card surface
  drawRoundedRect(ctx, 28, 28, width - 56, totalHeight - 56, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  // Top Emerald Header Banner
  let cursorY = pad;
  drawRoundedRect(ctx, pad, cursorY, contentW, headerH, 28);
  ctx.fillStyle = '#064E3B';
  ctx.fill();

  const logoImg = await loadLogoImage();
  const logoSize = 148;
  const logoX = isRtl ? width - pad - 40 - logoSize : pad + 40;
  const logoY = cursorY + (headerH - logoSize) / 2;

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 26);
    ctx.clip();
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
    ctx.restore();
  }

  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = isRtl ? 'right' : 'left';
  const textX = isRtl ? width - pad - 40 - logoSize - 36 : pad + 40 + logoSize + 36;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 48px ${fontSans}`;
  ctx.fillText('Abu-Hamad Grfx', textX, cursorY + 86);

  ctx.fillStyle = '#A7F3D0';
  ctx.font = `600 32px ${fontSans}`;
  ctx.fillText(
    lang === 'ur' ? 'ایریا کیلکولیٹر · پیمائشی رپورٹ' : 'Area Calculator · Land Survey Report',
    textX,
    cursorY + 140
  );

  ctx.fillStyle = '#6EE7B7';
  ctx.font = `500 24px ${fontSans}`;
  const dateStr = new Date().toLocaleString(lang === 'ur' ? 'ur-PK' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.fillText(dateStr, textX, cursorY + 188);

  cursorY += headerH + 36;

  // Survey Info Strip
  drawRoundedRect(ctx, pad, cursorY, contentW, metaH, 20);
  ctx.fillStyle = '#F1F5F9';
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = `600 26px ${fontSans}`;
  const infoTitle = plotTitle?.trim()
    ? `${plotTitle.trim()} · ${t.unitNames[unit]}`
    : `${t.scaleLabel}: ${t.unitNames[unit]}`;
  ctx.fillText(infoTitle, isRtl ? width - pad - 32 : pad + 32, cursorY + 46);

  ctx.fillStyle = '#475569';
  ctx.font = `500 22px ${fontSans}`;
  const stdText = `${t.marlaStandardLabel}: ${marlaStandard === 272.25 ? t.marlaStd272 : t.marlaStd225}`;
  ctx.fillText(stdText, isRtl ? width - pad - 32 : pad + 32, cursorY + 84);

  cursorY += metaH + 36;

  // Triangles Breakdown Table
  drawRoundedRect(ctx, pad, cursorY, contentW, tableH, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  // Table Header
  ctx.save();
  drawRoundedRect(ctx, pad, cursorY, contentW, tableH, 22);
  ctx.clip();

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(pad, cursorY, contentW, tableHeaderH);

  const cols = [0.16, 0.16, 0.16, 0.16, 0.14, 0.22];
  const colPositions: number[] = [];
  let accX = pad;
  for (const frac of cols) {
    colPositions.push(accX + (contentW * frac) / 2);
    accX += contentW * frac;
  }
  if (isRtl) colPositions.reverse();

  const headers = [
    t.triangleLabel,
    `${t.side1} (${t.unitShort[unit]})`,
    `${t.side2} (${t.unitShort[unit]})`,
    `${t.side3} (${t.unitShort[unit]})`,
    t.semiPerimeter,
    `${t.areaCol} (${t.sqftUnit})`,
  ];

  ctx.textAlign = 'center';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `600 23px ${fontSans}`;
  headers.forEach((h, i) => {
    ctx.fillText(h, colPositions[i], cursorY + 44);
  });

  // Table Rows
  validRows.forEach((item, rIdx) => {
    const ry = cursorY + tableHeaderH + rIdx * rowH;
    if (rIdx % 2 === 1) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(pad, ry, contentW, rowH);
    }
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, ry);
    ctx.lineTo(pad + contentW, ry);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = `600 24px ${fontMono}`;
    const c = item.calc;
    const vals = [
      `#${item.index}`,
      c.aUnit.toFixed(2),
      c.bUnit.toFixed(2),
      c.cUnit.toFixed(2),
      c.semiPerimeterUnit.toFixed(2),
      c.areaSqFt.toFixed(2),
    ];
    vals.forEach((val, ci) => {
      ctx.fillStyle = ci === 5 ? '#065F46' : '#0F172A';
      ctx.fillText(val, colPositions[ci], ry + 46);
    });
  });

  ctx.restore();
  cursorY += tableH + 40;

  // Hero Combined Breakdown Card
  drawRoundedRect(ctx, pad, cursorY, contentW, heroResultH, 24);
  ctx.fillStyle = '#065F46';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.fillStyle = '#A7F3D0';
  ctx.font = `600 26px ${fontSans}`;
  ctx.fillText(t.combinedBreakdownLabel, width / 2, cursorY + 52);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 54px ${fontSans}`;
  const combinedLine = `${breakdown.kanalPart} ${t.kanalUnit}  ·  ${breakdown.marlaPart} ${t.marlaUnit}  ·  ${breakdown.sarsaiPart.toFixed(1)} ${t.sarsaiUnit}`;
  ctx.fillText(combinedLine, width / 2, cursorY + 118);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = `600 30px ${fontMono}`;
  ctx.fillText(
    `${breakdown.totalSqFt.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${t.sqftUnit}`,
    width / 2,
    cursorY + 166
  );

  cursorY += heroResultH + 28;

  // 2x3 Detailed Breakdown Cards Grid
  const gridCols = 3;
  const gap = 22;
  const cardW = (contentW - gap * (gridCols - 1)) / gridCols;
  const cardH = 118;

  const statCards = [
    {
      label: t.totalSqFt,
      value: `${breakdown.totalSqFt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${t.sqftUnit}`,
    },
    {
      label: t.totalKanal,
      value: `${breakdown.kanalPart} ${t.kanalUnit} (${breakdown.totalKanalDecimal.toFixed(3)})`,
    },
    {
      label: t.totalMarla,
      value: `${breakdown.marlaPart} ${t.marlaUnit} (${breakdown.totalMarlaDecimal.toFixed(2)})`,
    },
    {
      label: t.totalSarsai,
      value: `${breakdown.sarsaiPart.toFixed(1)} ${t.sarsaiUnit} (${breakdown.totalSarsaiDecimal.toFixed(2)})`,
    },
    {
      label: t.sqMeters,
      value: `${breakdown.totalSqMeters.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${t.sqmUnit}`,
    },
    {
      label: `${t.sqYards} / ${t.acres}`,
      value: `${breakdown.totalSqYards.toFixed(1)} ${t.sqydUnit} · ${breakdown.totalAcres.toFixed(4)} ${t.acreUnit}`,
    },
  ];

  statCards.forEach((card, i) => {
    const row = Math.floor(i / gridCols);
    const col = i % gridCols;
    const cx = isRtl
      ? pad + (gridCols - 1 - col) * (cardW + gap)
      : pad + col * (cardW + gap);
    const cy = cursorY + row * (cardH + gap);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 18);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();

    ctx.textAlign = isRtl ? 'right' : 'left';
    const tx = isRtl ? cx + cardW - 24 : cx + 24;
    ctx.fillStyle = '#475569';
    ctx.font = `600 21px ${fontSans}`;
    ctx.fillText(card.label, tx, cy + 44);

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 28px ${fontMono}`;
    ctx.fillText(card.value, tx, cy + 88);
  });

  cursorY += cardsH + 40;

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = `500 22px ${fontSans}`;
  ctx.fillText(
    'Abu-Hamad Grfx Area Calculator · Offline Survey Report',
    width / 2,
    cursorY + 46
  );

  return canvas;
}

export async function generateReportJpgBlob(payload: ReportPayload): Promise<Blob> {
  const canvas = await renderReportCanvas(payload);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to generate JPG'));
      },
      'image/jpeg',
      0.95
    );
  });
}

export async function generateReportPdfBlob(payload: ReportPayload): Promise<Blob> {
  const canvas = await renderReportCanvas(payload);
  const imgData = canvas.toDataURL('image/jpeg', 0.96);

  // Use A4 portrait with custom fit or exact aspect-matched PDF page for crisp HD zoom
  const pdfW = 210; // mm (A4 width)
  const pdfH = Math.max(140, (canvas.height * pdfW) / canvas.width);

  const pdf = new jsPDF({
    orientation: pdfH > pdfW ? 'portrait' : 'landscape',
    unit: 'mm',
    format: [pdfW, pdfH],
    compress: true,
  });

  pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH, undefined, 'FAST');
  return pdf.output('blob');
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function buildWhatsAppTextSummary(payload: ReportPayload): string {
  const { t, unit, calculations, breakdown, plotTitle } = payload;
  const lines = calculations
    .map((c, idx) =>
      c.status === 'valid'
        ? `${t.triangleLabel} ${idx + 1}: (${c.aUnit.toFixed(2)}, ${c.bUnit.toFixed(2)}, ${c.cUnit.toFixed(2)} ${t.unitShort[unit]}) = ${c.areaSqFt.toFixed(2)} ${t.sqftUnit}`
        : null
    )
    .filter(Boolean)
    .join('\n');

  return [
    `*Abu-Hamad Grfx Area Calculator*`,
    plotTitle ? `*${plotTitle}*` : null,
    `${t.scaleLabel}: ${t.unitNames[unit]}`,
    '',
    lines,
    '',
    `*${t.combinedBreakdownLabel}:* ${breakdown.kanalPart} ${t.kanalUnit} · ${breakdown.marlaPart} ${t.marlaUnit} · ${breakdown.sarsaiPart.toFixed(1)} ${t.sarsaiUnit}`,
    `${t.totalSqFt}: ${breakdown.totalSqFt.toFixed(2)} ${t.sqftUnit}`,
    `${t.sqMeters}: ${breakdown.totalSqMeters.toFixed(2)} ${t.sqmUnit}`,
  ]
    .filter((x) => x !== null)
    .join('\n');
}
