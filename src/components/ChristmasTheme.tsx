import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import ChristmasGiftGame from './ChristmasGiftGame';

const SETTINGS_POLL_MS = 30000;
const DISPLAY_SETTING_KEYS = [
  'christmas_santa_size',
  'christmas_reindeer_size',
  'christmas_gift_size',
  'christmas_snowflake_size',
  'christmas_snow_density',
  'christmas_flight_speed',
];

type ChristmasDisplaySettings = {
  santaSize: number;
  reindeerSize: number;
  giftSize: number;
  snowflakeSize: number;
  snowDensity: number;
  flightSpeed: number;
};

const DEFAULT_DISPLAY_SETTINGS: ChristmasDisplaySettings = {
  santaSize: 150,
  reindeerSize: 144,
  giftSize: 15,
  snowflakeSize: 10,
  snowDensity: 34,
  flightSpeed: 22,
};

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function applyDisplaySetting(
  settings: ChristmasDisplaySettings,
  key: string,
  rawValue: string,
): ChristmasDisplaySettings {
  const value = Number(rawValue);
  if (!Number.isFinite(value)) return settings;

  switch (key) {
    case 'christmas_santa_size': return { ...settings, santaSize: clamp(value, 80, 260) };
    case 'christmas_reindeer_size': return { ...settings, reindeerSize: clamp(value, 80, 240) };
    case 'christmas_gift_size': return { ...settings, giftSize: clamp(value, 8, 32) };
    case 'christmas_snowflake_size': return { ...settings, snowflakeSize: clamp(value, 4, 20) };
    case 'christmas_snow_density': return { ...settings, snowDensity: clamp(Math.round(value), 10, 70) };
    case 'christmas_flight_speed': return { ...settings, flightSpeed: clamp(value, 10, 40) };
    default: return settings;
  }
}

function ReindeerSleigh({ width }: { width: number }) {
  return (
    <svg viewBox="0 0 150 78" style={{ width }} className="h-auto drop-shadow-md" aria-hidden="true">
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
  const [displaySettings, setDisplaySettings] = useState(DEFAULT_DISPLAY_SETTINGS);

  const flakes = useMemo(
    () => Array.from({ length: displaySettings.snowDensity }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: displaySettings.snowflakeSize * (0.65 + Math.random() * 0.7),
      duration: 8 + Math.random() * 10,
      delay: -Math.random() * 18,
      opacity: 0.45 + Math.random() * 0.45,
      drift: Math.random() > 0.5 ? 1 : -1,
      char: ['\u2744', '\u2745', '\u2746'][i % 3],
    })),
    [displaySettings.snowDensity, displaySettings.snowflakeSize],
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data } = await supabase
        .from('site_settings')
        .select('setting_key, setting_value')
        .in('setting_key', ['christmas_theme_enabled', 'christmas_theme_snow', ...DISPLAY_SETTING_KEYS]);
      if (cancelled || !data) return;
      setDisplaySettings((current) => data.reduce(
        (settings, row) => applyDisplaySetting(settings, row.setting_key, row.setting_value),
        current,
      ));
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
          setDisplaySettings((current) => applyDisplaySetting(current, row.setting_key, row.setting_value));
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
    <>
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
      <div className="xmas-fly fixed top-14 sm:top-16 left-0 z-[70]" style={{ animationDuration: `${displaySettings.flightSpeed}s` }}>
        <span className="xmas-gift xmas-gift-1" style={{ left: `${displaySettings.reindeerSize * 0.45}px`, fontSize: `${displaySettings.giftSize}px` }}>🎁</span>
        <span className="xmas-gift xmas-gift-2" style={{ left: `${displaySettings.reindeerSize * 0.72}px`, fontSize: `${displaySettings.giftSize}px` }}>🎁</span>
        <span className="xmas-bob block">
          <ReindeerSleigh width={displaySettings.reindeerSize} />
        </span>
      </div>

      {/* Gift Catch mini game: clickable gifts + leaderboard (interactive, so it lives outside the pointer-events-none wrapper) */}
      </div>
      <ChristmasGiftGame giftSize={displaySettings.giftSize} />
      <div className="pointer-events-none select-none" aria-hidden="true">

      <div className="xmas-santa-journey fixed bottom-1 left-1 sm:bottom-3 sm:left-3 z-40 flex flex-col items-center" style={{ width: `${displaySettings.santaSize}px` }}>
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
    </>
  );
}
