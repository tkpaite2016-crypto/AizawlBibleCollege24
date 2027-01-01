import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Share2, Download, Loader, Copy, CheckCircle, Heart, X, Share } from 'lucide-react';
import { getVerseForDate, type DailyVerse as DailyVerseData } from '../data/dailyVerses';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface FavoriteRow {
  id: string;
  reference: string;
  verse_text: string;
  occasion: string | null;
  created_at: string;
}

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
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteRow[]>([]);
  const [favLoading, setFavLoading] = useState(false);
  const [favSaving, setFavSaving] = useState(false);
  const [favPanelOpen, setFavPanelOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!favPanelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFavPanelOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [favPanelOpen]);

  const copyFavorite = useCallback((f: FavoriteRow) => {
    const shareText = `"${f.verse_text}" - ${f.reference} (NIV)\n\nShared from Aizawl Bible College\nhttps://aizawlbiblecollege.in`;
    navigator.clipboard.writeText(shareText).then(() => {
      setCopiedId(f.id);
      setTimeout(() => setCopiedId(null), 2500);
    });
  }, []);

  const shareFavorite = useCallback(async (f: FavoriteRow) => {
    const shareText = `"${f.verse_text}" - ${f.reference} (NIV)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Bible Verse', text: shareText });
        return;
      } catch {
        // user dismissed the share sheet — fall through to copy
      }
    }
    copyFavorite(f);
  }, [copyFavorite]);

  const loadFavorites = useCallback(async () => {
    if (!user) {
      setFavorites([]);
      return;
    }
    setFavLoading(true);
    const { data, error } = await supabase
      .from('verse_favorites')
      .select('id, reference, verse_text, occasion, created_at')
      .order('created_at', { ascending: false });
    if (!error) setFavorites(data ?? []);
    setFavLoading(false);
  }, [user]);

  useEffect(() => {
    const todayVerse = getVerseOfTheDay();
    setVerse(todayVerse);
  }, []);

  useEffect(() => {
    if (user) loadFavorites();
  }, [user, loadFavorites]);

  const isFavorite = favorites.some((f) => f.reference === verse?.reference);

  const toggleFavorite = useCallback(async () => {
    if (!user || !verse || favSaving) return;
    setFavSaving(true);
    if (isFavorite) {
      const existing = favorites.find((f) => f.reference === verse.reference);
      if (existing) {
        const { error } = await supabase
          .from('verse_favorites')
          .delete()
          .eq('id', existing.id);
        if (!error) setFavorites((prev) => prev.filter((f) => f.id !== existing.id));
      }
    } else {
      const { data, error } = await supabase
        .from('verse_favorites')
        .insert({ reference: verse.reference, verse_text: verse.verse, occasion: verse.occasion ?? null })
        .select('id, reference, verse_text, occasion, created_at')
        .maybeSingle();
      if (!error && data) setFavorites((prev) => [data, ...prev]);
    }
    setFavSaving(false);
  }, [user, verse, favSaving, isFavorite, favorites]);

  const removeFavorite = useCallback(async (id: string) => {
    const { error } = await supabase
      .from('verse_favorites')
      .delete()
      .eq('id', id);
    if (!error) setFavorites((prev) => prev.filter((f) => f.id !== id));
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
                {user ? (
                  <button
                    onClick={toggleFavorite}
                    disabled={favSaving}
                    className={`p-2.5 rounded-xl transition-all ${
                      isFavorite
                        ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    } disabled:opacity-70`}
                    title={isFavorite ? 'Remove from Favorites' : 'Save to Favorites'}
                  >
                    <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                ) : (
                  <button
                    onClick={() => setFavPanelOpen(true)}
                    className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors"
                    title="Save to Favorites"
                  >
                    <Heart className="w-5 h-5" />
                  </button>
                )}
                <button
                  onClick={() => setFavPanelOpen(true)}
                  className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors relative"
                  title="My Favorite Verses"
                >
                  <BookOpen className="w-5 h-5" />
                  {user && favorites.length > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-gold-500 text-navy-900 text-[10px] font-bold rounded-full flex items-center justify-center">
                      {favorites.length}
                    </span>
                  )}
                </button>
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

      {favPanelOpen && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setFavPanelOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="My Favorite Verses"
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl max-h-[85vh] md:max-h-[80vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-navy-900 to-navy-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gold-500 flex items-center justify-center">
                  <Heart className="w-4.5 h-4.5 text-white fill-current" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-white text-lg leading-tight">My Favorite Verses</h3>
                  {user && favorites.length > 0 && (
                    <p className="text-gold-400 text-xs">{favorites.length} saved</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setFavPanelOpen(false)}
                className="p-2 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 sm:p-5 flex-1">
              {!user ? (
                <p className="text-slate-600 text-sm text-center py-8 px-4">
                  Please <a href="/login" className="text-gold-600 font-semibold hover:underline">sign in</a> to save and view your favorite verses.
                </p>
              ) : favLoading ? (
                <div className="flex justify-center py-10">
                  <Loader className="w-6 h-6 animate-spin text-gold-500" />
                </div>
              ) : favorites.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-10 px-4">
                  No favorites yet. Tap the heart on the Verse of the Day to save it here.
                </p>
              ) : (
                <ul className="space-y-3">
                  {favorites.map((f) => (
                    <li key={f.id} className="rounded-xl border border-slate-200 p-4 hover:border-gold-400 transition-colors">
                      <p className="text-slate-700 text-sm leading-relaxed font-serif italic">"{f.verse_text}"</p>
                      <div className="flex items-start justify-between gap-3 mt-3">
                        <div className="min-w-0">
                          <p className="text-gold-600 font-semibold text-sm">— {f.reference} <span className="text-slate-400 font-normal">(NIV)</span></p>
                          {f.occasion && <p className="text-slate-400 text-xs mt-0.5">{f.occasion}</p>}
                          <p className="text-slate-400 text-xs mt-0.5">
                            {new Date(f.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => shareFavorite(f)}
                            className="p-2 bg-gold-500 hover:bg-gold-400 text-navy-900 rounded-lg transition-colors"
                            title="Share"
                          >
                            <Share className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => copyFavorite(f)}
                            className={`p-2 rounded-lg transition-all ${
                              copiedId === f.id
                                ? 'bg-green-500/20 text-green-600'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            title={copiedId === f.id ? 'Copied!' : 'Copy Text'}
                          >
                            {copiedId === f.id ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => removeFavorite(f.id)}
                            className="p-2 bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors"
                            title="Remove from Favorites"
                          >
                            <Heart className="w-4 h-4 fill-current" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
