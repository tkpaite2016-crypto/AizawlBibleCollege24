import { useState, useEffect, useCallback, useRef } from 'react';
import { BookOpen, Share2, Download, Loader, Copy, CheckCircle } from 'lucide-react';
import { getVerseForDate, type DailyVerse as DailyVerseData } from '../data/dailyVerses';

// Verse of the day: one verse per day, no repeats within a year,
// with special-occasion verses on fixed dates and Easter-based feasts
function getVerseOfTheDay(): DailyVerseData {
  return getVerseForDate(new Date());
}

// Generate safe filename from reference
function getSafeFileName(reference: string) {
  return reference.replace(/[:\s/-]/g, '_') + '.png';
}

export default function DailyVerse() {
  const [verse, setVerse] = useState<DailyVerseData | null>(null);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    const todayVerse = getVerseOfTheDay();
    setVerse(todayVerse);
  }, []);

  // Wrap text and return lines
  function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';
    for (const word of words) {
      const testLine = currentLine ? currentLine + ' ' + word : word;
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  }

  // Generate image with logo and watermark
  const generateImage = useCallback(async () => {
    if (!verse || !canvasRef.current) return null;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // === BACKGROUND: deep navy gradient ===
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070F25');
    bg.addColorStop(0.45, '#0F1B3D');
    bg.addColorStop(1, '#040A1A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle radial glow at center
    const glow = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 520);
    glow.addColorStop(0, 'rgba(201,162,39,0.07)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // === BORDER FRAMES ===
    const p = 30;
    ctx.strokeStyle = '#C9A227';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(p, p, W - p * 2, H - p * 2);
    ctx.strokeStyle = 'rgba(201,162,39,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(p + 10, p + 10, W - (p + 10) * 2, H - (p + 10) * 2);

    // Corner ornaments
    const cornerSize = 24;
    const cp = p + 2;
    ctx.strokeStyle = '#C9A227';
    ctx.lineWidth = 2;
    for (const [cx, cy, sx, sy] of [[cp, cp, 1, 1], [W - cp, cp, -1, 1], [cp, H - cp, 1, -1], [W - cp, H - cp, -1, -1]] as [number,number,number,number][]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * cornerSize, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * cornerSize);
      ctx.stroke();
    }

    // === LOGO ===
    let logoBottom = 60;
    try {
      const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = '/logo.png';
      });
      const logoSize = 110;
      const logoH = logoSize * (logoImg.height / logoImg.width);
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, logoBottom + logoH / 2, logoH / 2 + 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(201,162,39,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      ctx.drawImage(logoImg, (W - logoSize) / 2, logoBottom, logoSize, logoH);
      logoBottom += logoH + 16;
    } catch {
      // no logo
    }

    // College name
    ctx.fillStyle = '#E8D48B';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('AIZAWL BIBLE COLLEGE', W / 2, logoBottom + 4);
    logoBottom += 34;

    // Gold line divider
    const drawHRule = (y: number, halfW: number, alpha = 1) => {
      ctx.strokeStyle = `rgba(201,162,39,${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - halfW, y);
      ctx.lineTo(W / 2 + halfW, y);
      ctx.stroke();
    };
    drawHRule(logoBottom, 200);
    logoBottom += 22;

    // "VERSE OF THE DAY" label
    ctx.fillStyle = '#C9A227';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.letterSpacing = '3px';
    ctx.fillText('VERSE  OF  THE  DAY', W / 2, logoBottom);
    logoBottom += 24;

    // Date
    ctx.fillStyle = 'rgba(232,212,139,0.8)';
    ctx.font = 'italic 20px Georgia, serif';
    const dateStr = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    ctx.fillText(dateStr, W / 2, logoBottom);
    logoBottom += 24;

    drawHRule(logoBottom, 260, 0.4);
    logoBottom += 18;

    // === VERSE TEXT — auto-size to fill available space ===
    const textPad = 80; // horizontal padding from edges
    const maxTextW = W - textPad * 2;
    const bottomReserved = 120; // space for reference + footer
    const availableH = H - logoBottom - bottomReserved;

    // Try font sizes from large to small until content fits
    let fontSize = 46;
    let verseLines: string[] = [];
    while (fontSize >= 22) {
      ctx.font = `italic ${fontSize}px Georgia, serif`;
      verseLines = wrapText(ctx, `\u201C${verse.verse}\u201D`, maxTextW);
      const lineH = fontSize * 1.42;
      const totalH = verseLines.length * lineH;
      if (totalH <= availableH * 0.82) break;
      fontSize -= 2;
    }

    const lineH = fontSize * 1.42;
    const totalVerseH = verseLines.length * lineH;
    const verseStartY = logoBottom + (availableH - totalVerseH) / 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `italic ${fontSize}px Georgia, serif`;
    ctx.textAlign = 'center';
    verseLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, verseStartY + i * lineH);
    });

    const afterVerseY = verseStartY + totalVerseH + 28;

    // Thin divider above reference
    drawHRule(afterVerseY, 180, 0.45);

    // Reference
    ctx.fillStyle = '#C9A227';
    ctx.font = `bold ${Math.min(36, fontSize + 2)}px Georgia, serif`;
    ctx.fillText(`\u2014 ${verse.reference}`, W / 2, afterVerseY + 40);

    // NIV label
    ctx.fillStyle = 'rgba(201,162,39,0.7)';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('(New International Version)', W / 2, afterVerseY + 68);

    // === FOOTER ===
    drawHRule(H - 62, 140, 0.35);
    ctx.fillStyle = 'rgba(232,212,139,0.65)';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('https://aizawlbiblecollege.in', W / 2, H - 38);

    // Convert to blob URL
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png');
    });

    if (blob) {
      const url = URL.createObjectURL(blob);
      setImageUrl(url);
      return url;
    }
    return null;
  }, [verse]);

  const handleShareAsImage = useCallback(async () => {
    if (!verse) return;

    setGenerating(true);
    try {
      const url = await generateImage();
      if (!url) return;

      const fileName = getSafeFileName(verse.reference);

      // Try Web Share API with file
      if (navigator.share && navigator.canShare) {
        try {
          const response = await fetch(url);
          const blob = await response.blob();
          const file = new File([blob], fileName, { type: 'image/png' });

          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Daily Bible Verse',
              text: `"${verse.verse}" - ${verse.reference}`,
              files: [file],
            });
            setGenerating(false);
            return;
          }
        } catch {
          // Fallback to download
        }
      }

      // Fallback: Download the image
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error sharing:', err);
    }
    setGenerating(false);
  }, [verse, generateImage]);

  const handleDownload = useCallback(async () => {
    if (!verse) return;

    setGenerating(true);
    try {
      const url = await generateImage();
      if (!url) return;

      const fileName = getSafeFileName(verse.reference);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error downloading:', err);
    }
    setGenerating(false);
  }, [verse, generateImage]);

  const handleCopyText = useCallback(() => {
    if (!verse) return;
    const shareText = `"${verse.verse}" - ${verse.reference} (NIV)\n\nShared from Aizawl Bible College\nhttps://aizawlbiblecollege.in`;
    navigator.clipboard.writeText(shareText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, [verse]);

  if (!verse) return null;

  return (
    <>
      {/* Hidden canvas for image generation */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <section className="py-8 md:py-10 bg-white border-y border-slate-200">
        <div className="page-container max-w-4xl">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 shadow-xl">
            {/* Decorative elements */}
            <div className="absolute top-0 left-0 w-32 h-32 bg-gold-500/10 rounded-full -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 right-0 w-48 h-48 bg-gold-500/5 rounded-full translate-x-1/3 translate-y-1/3" />

            <div className="relative px-6 py-8 md:px-10 md:py-10">
              {/* Header */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-gold-500 flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg md:text-xl font-serif font-bold text-white">Verse of the Day</h2>
                    <p className="text-gold-400 text-xs">
                      {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      {verse.occasion ? ` · ${verse.occasion}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              {/* Verse */}
              <div className="relative">
                <p className="text-white/95 text-lg md:text-xl leading-relaxed font-serif italic mb-4">
                  "{verse.verse}"
                </p>
                <p className="text-gold-400 font-semibold text-sm md:text-base">
                  — {verse.reference} <span className="text-gold-400/70">(NIV)</span>
                </p>
              </div>

              {/* Share buttons */}
              <div className="flex items-center gap-2 mt-6 pt-5 border-t border-white/10">
                <button
                  onClick={handleShareAsImage}
                  disabled={generating}
                  className="p-2.5 bg-gold-500 hover:bg-gold-400 text-navy-900 rounded-xl transition-colors disabled:opacity-70"
                  title="Share as Image"
                >
                  {generating ? (
                    <Loader className="w-5 h-5 animate-spin" />
                  ) : (
                    <Share2 className="w-5 h-5" />
                  )}
                </button>
                <button
                  onClick={handleDownload}
                  disabled={generating}
                  className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors disabled:opacity-70"
                  title="Download Image"
                >
                  <Download className="w-5 h-5" />
                </button>
                <button
                  onClick={handleCopyText}
                  className={`p-2.5 rounded-xl transition-all ${
                    copied
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                  title={copied ? 'Copied!' : 'Copy Text'}
                >
                  {copied ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <Copy className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
