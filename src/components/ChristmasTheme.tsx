import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';

const SETTINGS_POLL_MS = 30000;

function ReindeerSleigh() {
  return (
    <svg viewBox="0 0 150 78" className="w-28 sm:w-36 h-auto drop-shadow-md" aria-hidden="true">
      {/* Sleigh */}
      <path d="M6 34 q-4 20 16 20 h30 v-9 h-27 q-10 0 -9 -11 z" fill="#C0392B" />
      <path d="M10 32 q16 5 34 2 l5 12 q-22 5 -40 -2 z" fill="#D6403A" />
      <path d="M8 52 q20 7 44 2" stroke="#E8B04B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="22" cy="26" r="4" fill="#E8B04B" />
      <circle cx="36" cy="26" r="4" fill="#2E7D32" />
      {/* Reindeer */}
      <g transform="translate(62,6)">
        <ellipse cx="30" cy="32" rx="23" ry="13" fill="#8B5A33" />
        <ellipse cx="26" cy="36" rx="14" ry="7" fill="#A9764B" />
        <path d="M48 28 l14 -13" stroke="#8B5A33" strokeWidth="9" strokeLinecap="round" />
        <circle cx="65" cy="12" r="7.5" fill="#8B5A33" />
        <circle cx="71.5" cy="12.5" r="3.2" fill="#E23B3B" />
        <circle cx="66" cy="10.5" r="1.4" fill="#2b2b2b" />
        <path d="M61 5 l-5 -8 m6 8 l1 -10 m-7 5 l-5 -3 m9 3 l5 -3" stroke="#5A3A22" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M14 41 l-9 11 M23 44 l-3 13 M39 44 l5 13 M48 39 l11 9" stroke="#7A4A28" strokeWidth="4.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function SantaFigure() {
  return (
    <svg viewBox="0 0 108 118" className="w-[clamp(76px,13vw,116px)] h-auto drop-shadow-lg" aria-hidden="true">
      {/* Sack of gifts */}
      <ellipse cx="15" cy="102" rx="13" ry="12" fill="#8A5A33" />
      <path d="M8 94 q7 -8 14 0" stroke="#5F3D20" strokeWidth="2.5" fill="none" />
      <rect x="8" y="100" width="8" height="7" rx="1" fill="#D6403A" />
      <rect x="18" y="96" width="7" height="6" rx="1" fill="#2E7D32" />
      {/* Ground arm (holding sack) */}
      <rect x="24" y="66" width="9" height="26" rx="4.5" fill="#C2372F" />
      {/* Body */}
      <ellipse cx="55" cy="84" rx="30" ry="27" fill="#D6403A" />
      <rect x="27" y="88" width="56" height="9" rx="4.5" fill="#4A2F1B" />
      <rect x="51" y="88" width="8" height="9" fill="#E8B04B" />
      {/* Head */}
      <circle cx="55" cy="40" r="19" fill="#F8C9A4" />
      <ellipse cx="55" cy="54" rx="17" ry="13" fill="#F7F5F0" />
      <ellipse cx="48" cy="49" rx="6.5" ry="3.2" fill="#ffffff" />
      <ellipse cx="62" cy="49" rx="6.5" ry="3.2" fill="#ffffff" />
      <circle cx="55" cy="46" r="3.6" fill="#E8A284" />
      <circle cx="47.5" cy="38" r="2.2" fill="#333333" />
      <circle cx="62.5" cy="38" r="2.2" fill="#333333" />
      <circle cx="42.5" cy="44" r="3.2" fill="#F3A18E" opacity="0.65" />
      <circle cx="67.5" cy="44" r="3.2" fill="#F3A18E" opacity="0.65" />
      {/* Hat */}
      <path d="M36 32 Q38 12 55 12 Q72 12 74 27 L74 32 Z" fill="#D6403A" />
      <rect x="34" y="28" width="42" height="8" rx="4" fill="#ffffff" />
      <circle cx="55" cy="12" r="5.5" fill="#ffffff" />
      {/* Waving arm (hangs down while walking, raises to wave) */}
      <g className="xmas-santa-arm">
        <rect x="76.5" y="64" width="9" height="26" rx="4.5" fill="#C2372F" />
        <circle cx="81" cy="92" r="7" fill="#F7F5F0" />
      </g>
      {/* Boots */}
      <ellipse cx="43" cy="109" rx="9" ry="5" fill="#333" />
      <ellipse cx="67" cy="109" rx="9" ry="5" fill="#333" />
    </svg>
  );
}

export default function ChristmasTheme() {
  const [enabled, setEnabled] = useState(false);
  const [snow, setSnow] = useState(true);

  const flakes = useMemo(() =>
    Array.from({ length: 34 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: 7 + Math.random() * 9,
      duration: 8 + Math.random() * 10,
      delay: -Math.random() * 18,
      opacity: 0.45 + Math.random() * 0.45,
      drift: Math.random() > 0.5 ? 1 : -1,
      char: ['\u2744', '\u2745', '\u2746'][i % 3],
    })),
  []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data } = await supabase
        .from('site_settings')
        .select('setting_key, setting_value')
        .in('setting_key', ['christmas_theme_enabled', 'christmas_theme_snow']);
      if (cancelled || !data) return;
      for (const row of data) {
        if (row.setting_key === 'christmas_theme_enabled') setEnabled(row.setting_value === 'true');
        if (row.setting_key === 'christmas_theme_snow') setSnow(row.setting_value !== 'false');
      }
    }

    load();

    const channel = supabase
      .channel('christmas-theme-settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        (payload) => {
          const row = (payload.new ?? null) as { setting_key: string; setting_value: string } | null;
          if (!row) return;
          if (row.setting_key === 'christmas_theme_enabled') setEnabled(row.setting_value === 'true');
          if (row.setting_key === 'christmas_theme_snow') setSnow(row.setting_value !== 'false');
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

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none select-none">
      {/* Falling snowflakes */}
      {snow && (
        <div className="fixed inset-0 z-30 overflow-hidden">
          {flakes.map((f) => (
            <span
              key={f.id}
              className="xmas-flake absolute top-0 text-white"
              style={{
                left: `${f.left}%`,
                fontSize: `${f.size}px`,
                opacity: f.opacity,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                ['--xmas-drift' as string]: `${f.drift * 6}vw`,
              }}
            >
              {f.char}
            </span>
          ))}
        </div>
      )}

      {/* Reindeer & sleigh flying across, dropping gifts */}
      <div className="xmas-fly fixed top-14 sm:top-16 left-0 z-[70]">
        <span className="xmas-gift xmas-gift-1" style={{ left: '64px' }}>🎁</span>
        <span className="xmas-gift xmas-gift-2" style={{ left: '104px' }}>🎁</span>
        <span className="xmas-bob block">
          <ReindeerSleigh />
        </span>
      </div>

      {/* Santa walks in from the left, crosses the screen, turns and waves at the far edge */}
      <div className="xmas-santa-journey fixed bottom-1 left-1 sm:bottom-3 sm:left-3 z-40 flex flex-col items-center">
        <div className="xmas-bob mb-1 rounded-2xl bg-white/95 border-2 border-red-500 px-3 py-1.5 shadow-lg">
          <p className="text-[11px] sm:text-xs font-bold text-red-600 whitespace-nowrap">Merry Christmas!</p>
        </div>
        <div className="xmas-bob">
          <SantaFigure />
        </div>
      </div>
    </div>
  );
}
