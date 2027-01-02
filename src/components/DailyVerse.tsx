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

  // Generate a branded verse image with a random scenic background
  const generateImage = useCallback(async () => {
    if (!verse || !canvasRef.current) return null;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const W = 1600;
    const H = 900;
    canvas.width = W;
    canvas.height = H;

    const backgroundSources = [
      '/images/image%20copy%203.png',
      '/images/image%20copy%204.png',
    ];
    const backgroundSource = backgroundSources[Math.floor(Math.random() * backgroundSources.length)];

    try {
      const background = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = backgroundSource;
      });
      const scale = Math.max(W / background.width, H / background.height);
      const imageWidth = background.width * scale;
      const imageHeight = background.height * scale;
      ctx.drawImage(background, (W - imageWidth) / 2, (H - imageHeight) / 2, imageWidth, imageHeight);
    } catch {
      const fallback = ctx.createLinearGradient(0, 0, W, H);
      fallback.addColorStop(0, '#08234A');
      fallback.addColorStop(1, '#D68B3A');
      ctx.fillStyle = fallback;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.fillStyle = 'rgba(3, 17, 45, 0.2)';
    ctx.fillRect(0, 0, W, H);

    const topShade = ctx.createLinearGradient(0, 0, 0, 300);
    topShade.addColorStop(0, 'rgba(1, 22, 57, 0.95)');
    topShade.addColorStop(1, 'rgba(1, 22, 57, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, W, 320);

    const bottomShade = ctx.createLinearGradient(0, 650, 0, H);
    bottomShade.addColorStop(0, 'rgba(1, 22, 57, 0)');
    bottomShade.addColorStop(1, 'rgba(1, 22, 57, 0.98)');
    ctx.fillStyle = bottomShade;
    ctx.fillRect(0, 620, W, 280);

    const border = 22;
    ctx.strokeStyle = '#E8B33F';
    ctx.lineWidth = 4;
    ctx.strokeRect(border, border, W - border * 2, H - border * 2);
    ctx.strokeStyle = 'rgba(255, 224, 145, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(border + 10, border + 10, W - (border + 10) * 2, H - (border + 10) * 2);

    const drawHRule = (x: number, y: number, width: number, color = 'rgba(232,179,63,0.9)') => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + width, y);
      ctx.stroke();
    };

    const headerCenterX = 880;
    const headerDividerX = 590;
    try {
      const logo = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = '/logo.png';
      });
      const logoSize = 148;
      ctx.drawImage(logo, 390, 46, logoSize, logoSize * (logo.height / logo.width));
    } catch {
      // The wordmark remains visible if the logo cannot be loaded.
    }

    ctx.strokeStyle = '#E8B33F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(headerDividerX, 54);
    ctx.lineTo(headerDividerX, 184);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('AIZAWL BIBLE COLLEGE', headerCenterX, 92);
    ctx.fillStyle = '#E8B33F';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.fillText('VERSE OF THE DAY', headerCenterX, 142);
    drawHRule(620, 143, 120);
    drawHRule(1020, 143, 120);

    const date = new Date();
    const dateText = date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.font = 'italic 25px Georgia, serif';
    ctx.fillText(dateText, headerCenterX, 184);
    if (verse.occasion) {
      ctx.fillStyle = '#F6D27B';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(verse.occasion.toUpperCase(), headerCenterX, 212);
    }

    const quoteAreaTop = 270;
    const quoteAreaBottom = 550;
    const maxTextWidth = 1230;
    let fontSize = 58;
    let verseLines: string[] = [];
    while (fontSize >= 30) {
      ctx.font = `italic ${fontSize}px Georgia, serif`;
      verseLines = wrapText(ctx, verse.verse, maxTextWidth);
      if (verseLines.length * fontSize * 1.22 <= quoteAreaBottom - quoteAreaTop) break;
      fontSize -= 2;
    }

    const lineHeight = fontSize * 1.22;
    const verseHeight = verseLines.length * lineHeight;
    const verseStartY = quoteAreaTop + (quoteAreaBottom - quoteAreaTop - verseHeight) / 2 + fontSize;
    ctx.textAlign = 'center';
    ctx.font = `bold 112px Georgia, serif`;
    ctx.fillStyle = '#E8B33F';
    ctx.fillText('\u201C', 245, verseStartY - 8);
    ctx.fillText('\u201D', W - 245, verseStartY + verseHeight - 20);

    ctx.font = `italic ${fontSize}px Georgia, serif`;
    ctx.fillStyle = '#102B56';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.78)';
    ctx.shadowBlur = 5;
    verseLines.forEach((line, index) => {
      ctx.fillText(line, W / 2, verseStartY + index * lineHeight);
    });
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    const referenceY = 620;
    ctx.font = `bold ${Math.min(39, fontSize + 4)}px Georgia, serif`;
    const referenceWidth = Math.min(590, Math.max(430, ctx.measureText(`— ${verse.reference}`).width + 150));
    ctx.fillStyle = 'rgba(2, 25, 62, 0.94)';
    ctx.strokeStyle = '#E8B33F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect((W - referenceWidth) / 2, referenceY - 50, referenceWidth, 94, 47);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`— ${verse.reference}`, W / 2, referenceY - 3);
    ctx.fillStyle = '#F6D27B';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText('(New International Version)', W / 2, referenceY + 29);

    ctx.fillStyle = 'rgba(2, 25, 62, 0.92)';
    ctx.fillRect(0, 780, W, 120);
    drawHRule(320, 846, 230, '#E8B33F');
    drawHRule(1050, 846, 230, '#E8B33F');
    ctx.fillStyle = '#F6D27B';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('https://aizawlbiblecollege.in', W / 2, 860);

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
