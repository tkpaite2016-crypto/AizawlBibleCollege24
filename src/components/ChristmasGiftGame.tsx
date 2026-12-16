import { useCallback, useEffect, useRef, useState } from 'react';
import { Trophy, X, Loader, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';

const SETTINGS_POLL_MS = 30000;
const FLIGHT_MS = 22000;
const FALL_MS = 4500;
const MAX_FLOATERS = 6;
const LEADERBOARD_SIZE = 10;
const PLAYER_NAME_STORAGE_KEY = 'christmas-gift-game-player-name';

type LeaderboardRow = {
  id: string;
  player_name: string;
  score: number;
  created_at: string;
};

type Floater = {
  id: number;
  emoji: string;
  leftPct: number;
  size: number;
  drift: number;
};

const GIFT_EMOJIS = ['🎁', '🎄', '🍬', '⭐', '🔔'];

export default function ChristmasGiftGame({ giftSize }: { giftSize: number }) {
  const [gameEnabled, setGameEnabled] = useState(true);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [score, setScore] = useState(0);
  const [savedTotal, setSavedTotal] = useState<number | null>(null);
  const [collected, setCollected] = useState<Floater[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [scores, setScores] = useState<LeaderboardRow[]>([]);
  const [scoresLoading, setScoresLoading] = useState(false);
  const [scoresError, setScoresError] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<'idle' | 'done' | 'error'>('idle');
  const [submitError, setSubmitError] = useState('');
  const nextId = useRef(1);
  const scoreRef = useRef(0);

  // Follow the admin theme/game toggle from the database (realtime + polling).
  useEffect(() => {
    const savedName = window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
    if (savedName) setName(savedName.slice(0, 24));
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data } = await supabase
        .from('site_settings')
        .select('setting_key, setting_value')
        .eq('setting_key', 'christmas_game_enabled');
      if (cancelled || !data) return;
      const row = data[0];
      setGameEnabled(row ? row.setting_value !== 'false' : true);
    }

    load();

    const channel = supabase
      .channel('christmas-game-settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        (payload) => {
          const row = (payload.new ?? null) as { setting_key: string; setting_value: string } | null;
          if (!row || row.setting_key !== 'christmas_game_enabled') return;
          setGameEnabled(row.setting_value !== 'false');
        },
      )
      .subscribe();

    const poll = setInterval(load, SETTINGS_POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, []);

  const spawnFloater = useCallback((leftPct: number) => {
    setFloaters((current) => {
      if (current.length >= MAX_FLOATERS) return current;
      const id = nextId.current++;
      const drift = Math.random() > 0.5 ? 1 : -1;
      const floater: Floater = {
        id,
        emoji: GIFT_EMOJIS[(id - 1) % GIFT_EMOJIS.length],
        leftPct,
        size: giftSize * (1.9 + Math.random() * 0.6),
        drift,
      };
      // Auto-remove after the fall animation finishes.
      window.setTimeout(() => {
        setFloaters((c) => c.filter((f) => f.id !== id));
        setCollected((c) => c.filter((f) => f.id !== id));
      }, FALL_MS + 300);
      return [...current, floater];
    });
  }, [giftSize]);

  // Spawn a catchable gift whenever the reindeer drops its decorative gifts.
  useEffect(() => {
    if (!gameEnabled) return;
    const interval = FLIGHT_MS / 2; // two decorative drops per flight
    const timer = setInterval(() => {
      spawnFloater(12 + Math.random() * 76);
    }, interval);
    return () => clearInterval(timer);
  }, [gameEnabled, spawnFloater]);

  function collect(floater: Floater) {
    setFloaters((current) => current.filter((f) => f.id !== floater.id));
    setCollected((current) => [...current.slice(-7), floater]);
    scoreRef.current += 10;
    setScore(scoreRef.current);
    setSubmitState('idle');
  }

  const loadScores = useCallback(async () => {
    setScoresLoading(true);
    setScoresError('');
    const { data, error } = await supabase
      .from('christmas_game_scores')
      .select('id, player_name, score, created_at')
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(LEADERBOARD_SIZE);
    if (error) {
      setScoresError('Could not load the leaderboard right now.');
      setScores([]);
    } else {
      setScores(data ?? []);
    }
    setScoresLoading(false);
  }, []);

  useEffect(() => {
    if (panelOpen) loadScores();
  }, [panelOpen, loadScores]);

  async function submitScore(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim().slice(0, 24);
    if (!trimmed || scoreRef.current < 1) return;
    setSubmitting(true);
    setSubmitError('');
    const { data, error } = await supabase.rpc('submit_christmas_game_score', {
      p_player_name: trimmed,
      p_score: scoreRef.current,
    });
    if (error) {
      setSubmitState('error');
      setSubmitError('Could not save your score. Please try again.');
    } else {
      const updatedTotal = Array.isArray(data) ? Number(data[0]?.score) : 0;
      if (Number.isFinite(updatedTotal) && updatedTotal > 0) setSavedTotal(updatedTotal);
      window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, trimmed);
      setName(trimmed);
      setSubmitState('done');
      scoreRef.current = 0;
      setScore(0);
      loadScores();
    }
    setSubmitting(false);
  }

  if (!gameEnabled) return null;

  const totalScore = (savedTotal ?? 0) + score;

  return (
    <>
      {/* Score badge */}
      {totalScore > 0 && (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="xmas-game-pop fixed top-24 right-3 sm:top-28 sm:right-4 z-[80] flex items-center gap-2 rounded-full bg-white/95 border-2 border-red-500 px-3 py-1.5 shadow-lg transition-transform hover:scale-105"
          aria-label={`You have ${totalScore} holiday points. Open the leaderboard.`}
        >
          <span aria-hidden="true">🎁</span>
          <span className="text-sm font-bold text-navy-900">{totalScore}</span>
        </button>
      )}

      {/* Catchable falling gifts */}
      {floaters.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => collect(f)}
          className="xmas-game-drop fixed top-0 z-[75] cursor-pointer select-none"
          style={{
            left: `${f.leftPct}%`,
            fontSize: `${f.size}px`,
            ['--xmas-drift' as string]: `${f.drift * 5}vw`,
            ['--xmas-fall-ms' as string]: `${FALL_MS}ms`,
          }}
          aria-label={`Catch the ${f.emoji === '🎁' ? 'gift' : 'treat'}`}
        >
          <span aria-hidden="true">{f.emoji}</span>
        </button>
      ))}

      {/* Collected-gift trail near the score badge */}
      {collected.map((f, i) => (
        <span
          key={`c-${f.id}`}
          className="xmas-game-pop fixed top-24 right-3 sm:top-28 sm:right-4 z-[79] pointer-events-none text-lg"
          style={{ transform: `translate(${(i % 4) * 18 - 27}px, ${28 + Math.floor(i / 4) * 20}px)`, opacity: 0.85 }}
          aria-hidden="true"
        >
          {f.emoji}
        </span>
      ))}

      {/* Leaderboard panel */}
      {panelOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setPanelOpen(false)}>
          <div
            className="xmas-game-pop w-full max-w-md bg-white rounded-2xl shadow-2xl border-2 border-red-500 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-navy-950 px-5 py-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-gold-400" />
                <div>
                  <h2 className="font-serif font-bold text-white leading-tight">Holiday Gift Catch</h2>
                  <p className="text-xs text-slate-300">Click the falling gifts to collect points</p>
                </div>
              </div>
              <button type="button" onClick={() => setPanelOpen(false)} className="text-slate-300 hover:text-white transition-colors" aria-label="Close leaderboard">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-gold-50 border border-gold-200 px-4 py-3">
                <span className="text-sm font-medium text-navy-800">Your total points</span>
                <span className="text-lg font-bold text-navy-900">{totalScore}</span>
              </div>

              {score > 0 && submitState !== 'done' && (
                <form onSubmit={submitScore} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={24}
                      placeholder="Your name"
                      className="input-field flex-1"
                      aria-label="Your name"
                      required
                    />
                    <button type="submit" disabled={submitting} className="btn-primary flex items-center gap-2 whitespace-nowrap">
                      {submitting ? <Loader className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      Save
                    </button>
                  </div>
                  {submitError && <p className="text-xs text-red-600">{submitError}</p>}
                </form>
              )}
              {submitState === 'done' && (
                <p className="text-sm text-green-700 font-medium flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Points added to your leaderboard total!
                </p>
              )}

              <div>
                <h3 className="text-sm font-semibold text-navy-900 mb-2 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-gold-500" /> Top collectors
                </h3>
                {scoresLoading ? (
                  <div className="flex items-center justify-center py-6 text-slate-400">
                    <Loader className="w-5 h-5 animate-spin" />
                  </div>
                ) : scoresError ? (
                  <p className="text-sm text-red-600 py-4 text-center">{scoresError}</p>
                ) : scores.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4 text-center">No scores yet — be the first!</p>
                ) : (
                  <ol className="space-y-1.5">
                    {scores.map((row, i) => (
                      <li
                        key={row.id}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                          i === 0 ? 'bg-gold-50 border border-gold-200' : 'bg-slate-50'
                        }`}
                      >
                        <span className={`w-6 text-center font-bold ${i === 0 ? 'text-gold-600' : 'text-slate-500'}`}>
                          {i + 1}
                        </span>
                        <span className="flex-1 font-medium text-navy-900 truncate">{row.player_name}</span>
                        <span className="font-bold text-navy-800">{row.score}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <p className="text-xs text-slate-400 text-center pt-2 border-t border-slate-100">
                Every gift is worth 10 points. Your name is remembered on this device, and each saved round adds to your leaderboard total.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
