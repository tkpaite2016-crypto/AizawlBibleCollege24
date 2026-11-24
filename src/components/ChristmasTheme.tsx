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

      <div className="xmas-santa-journey fixed bottom-1 left-1 sm:bottom-3 sm:left-3 z-40 flex flex-col items-center">
        <div className="xmas-santa-caption rounded-2xl bg-white/95 border-2 border-red-500 px-3 py-1.5 shadow-lg">
          <p className="text-[11px] sm:text-xs font-bold text-red-600 whitespace-nowrap">Merry Christmas!</p>
        </div>
        <img
          src="/images/santa-claus.png"
          alt="Santa waving and carrying Christmas gifts"
          className="xmas-santa-image drop-shadow-lg"
        />
      </div>
    </div>
  );
}
