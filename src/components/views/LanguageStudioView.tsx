import { useState } from 'react';
import { CheckCircle2, Globe2, Lock, MapPin, Volume2 } from 'lucide-react';
import { ASSET_IMAGES, LANGUAGE_TRACKS } from '../../data/pingalData';

interface LanguageStudioViewProps {
  completedDrillIds: string[];
  isPro: boolean;
  onToggleDrill: (drillId: string) => void;
  onOpenPricing: (context: string) => void;
  onNotify: (msg: string) => void;
}

const LANG_BCP47: Record<string, string> = {
  'lang-de': 'de-DE',
  'lang-ja': 'ja-JP',
  'lang-fr': 'fr-FR',
  'lang-es': 'es-ES',
  'lang-en': 'en-GB',
};

export function LanguageStudioView({
  completedDrillIds,
  isPro,
  onToggleDrill,
  onOpenPricing,
  onNotify,
}: LanguageStudioViewProps) {
  const [selectedLangId, setSelectedLangId] = useState(LANGUAGE_TRACKS[0].id);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const activeTrack =
    LANGUAGE_TRACKS.find((l) => l.id === selectedLangId) ?? LANGUAGE_TRACKS[0];

  const playPronunciation = (drillId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Audio preview played (speech synthesis not supported in this browser).');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = LANG_BCP47[activeTrack.id] || 'en-US';
    utter.rate = 0.92;
    setSpeakingId(drillId);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-8">
      {/* Header + Language Selector Bar */}
      <section className="space-y-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-300">
            Step 7 · Global Career Language Studio & International Hiring Markets
          </p>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-50">
            Qualify for European, Japanese & Global Remote Placements
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Practice executive pronunciation drills, workplace etiquette, and certification prep
            (Goethe, JLPT, DELF, DELE, CEFR C1) aligned to high-demand hiring corridors.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#0D111A] border border-white/[0.08]">
          {LANGUAGE_TRACKS.map((track) => (
            <button
              key={track.id}
              type="button"
              onClick={() => setSelectedLangId(track.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTrack.id === track.id
                  ? 'bg-indigo-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {track.id === 'lang-en' ? 'Business English' : track.language}
            </button>
          ))}
        </div>
      </section>

      {/* Global Hiring Markets Visual + Market Intelligence Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-white/[0.08] bg-[#111622] min-h-[280px]">
          <img
            src={ASSET_IMAGES.featureGlobal}
            alt={`${activeTrack.language} international hiring business district skyline`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-[#07090E]/35 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 space-y-2">
            <p className="text-[11px] font-medium text-cyan-300">
              Active International Corridors · {activeTrack.language}
            </p>
            <div className="flex flex-wrap gap-2">
              {activeTrack.globeCoords.map((hub) => (
                <span
                  key={hub.hub}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0D111A]/90 border border-white/10 px-2.5 py-1 text-xs text-slate-100"
                >
                  <MapPin className="w-3 h-3 text-emerald-400" />
                  {hub.hub}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-cyan-300 font-medium">{activeTrack.certification}</p>
                <h2 className="text-2xl font-bold text-slate-50 mt-1">
                  {activeTrack.language}{' '}
                  <span className="text-slate-400 font-normal text-lg">
                    ({activeTrack.nativeName})
                  </span>
                </h2>
              </div>
              <Globe2 className="w-6 h-6 text-indigo-400 shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-white/[0.08] py-4 text-xs">
              <div>
                <p className="text-slate-400">Target Hiring Markets</p>
                <p className="text-slate-100 font-medium mt-1">
                  {activeTrack.targetMarkets.join(' · ')}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Early-Career Global Package</p>
                <p className="font-mono-num text-emerald-300 font-semibold mt-1">
                  {activeTrack.salaryPremium}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Track Completion ({activeTrack.levelLabel})</span>
                <span className="font-mono-num text-cyan-300">
                  {activeTrack.drills.filter((d) => completedDrillIds.includes(d.id)).length} /{' '}
                  {activeTrack.drills.length} drills completed
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                  style={{
                    width: `${Math.round(
                      (activeTrack.drills.filter((d) => completedDrillIds.includes(d.id)).length /
                        Math.max(1, activeTrack.drills.length)) *
                        100,
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Note: Targeting domestic Indian placements only? You can hide Global Language Studio
            anytime from Workspace Settings for a distraction-free sidebar.
          </p>
        </div>
      </section>

      {/* Interactive Pronunciation & Workplace Etiquette Drills */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {activeTrack.language} Interview Pronunciation & Etiquette Drills
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Listen, rehearse aloud, review cultural nuance, and mark drills mastered.
            </p>
          </div>
          {!isPro && (
            <button
              type="button"
              onClick={() => onOpenPricing('Full CEFR / JLPT Global Language Tracks')}
              className="text-xs text-indigo-300 hover:text-indigo-200"
            >
              Unlock Full CEFR/JLPT Tracks with Pro →
            </button>
          )}
        </div>

        <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
          {activeTrack.drills.map((drill) => {
            const locked = Boolean(drill.isPro && !isPro);
            const done = completedDrillIds.includes(drill.id);
            return (
              <div key={drill.id} className="py-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-3xl">
                    <p className="text-xs text-cyan-300 font-medium">
                      {drill.workplaceContext}
                      {drill.isPro && (
                        <>
                          <span className="mx-1.5 text-slate-600">·</span>
                          <span className="text-amber-300">Pro Certification Track</span>
                        </>
                      )}
                    </p>
                    <p className="text-base font-semibold text-slate-100 leading-snug">
                      {locked ? 'Upgrade to Pingal Pro to unlock this B1/N3 workplace drill.' : drill.phrase}
                    </p>
                    {!locked && drill.transliteration && (
                      <p className="text-xs font-mono text-slate-400">{drill.transliteration}</p>
                    )}
                    {!locked && (
                      <p className="text-xs text-slate-300">
                        <span className="text-slate-400">Meaning: </span>
                        {drill.meaning}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {locked ? (
                      <button
                        type="button"
                        onClick={() => onOpenPricing(`Full ${activeTrack.language} Speaking Drills`)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Unlock Pro
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => playPronunciation(drill.id, drill.phrase)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 hover:border-cyan-400/50 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
                          {speakingId === drill.id ? 'Playing...' : 'Listen'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleDrill(drill.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                            done
                              ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                              : 'bg-white/[0.05] hover:bg-indigo-500 text-slate-200 hover:text-white border border-white/[0.08]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {done ? 'Mastered' : 'Mark Practiced'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {!locked && (
                  <p className="text-xs text-slate-400 bg-[#07090E] border border-white/[0.06] rounded-lg px-3.5 py-2.5">
                    <span className="text-emerald-300 font-medium mr-1.5">Workplace Etiquette:</span>
                    {drill.etiquetteTip}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
