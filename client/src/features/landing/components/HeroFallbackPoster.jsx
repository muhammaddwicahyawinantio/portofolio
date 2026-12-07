export function HeroFallbackPoster() {
  return (
    <div
      aria-label="MacBook Pro preview displaying portofoliodwi.app"
      className="w-full max-w-2xl mx-auto flex flex-col items-center"
    >
      {/* Lid Bezel */}
      <div className="w-full aspect-[16/10] bg-ink rounded-t-lg p-2.5 sm:p-3 border border-dark-outline flex flex-col">
        <div className="flex-1 bg-bg rounded-sm overflow-hidden flex flex-col border border-dark-outline">
          <div className="h-6 bg-surface border-b border-line px-3 flex items-center justify-between">
            <span className="type-mono-sm text-[10px] text-ink">DC · portofoliodwi.app</span>
            <span className="type-mono-sm text-[10px] text-gray-700">WITA</span>
          </div>
          <div className="flex-1 p-4 sm:p-6 flex flex-col justify-between">
            <div className="flex items-end justify-between border-b border-line pb-3">
              <span className="font-display text-xl sm:text-3xl font-semibold tracking-tight text-ink">
                Selected work →
              </span>
              <span className="type-mono-sm text-[10px] text-gray-700">01 — 03 / (2026)</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 pt-3">
              {['01', '02', '03'].map((num, idx) => (
                <div
                  key={num}
                  className="border border-line bg-surface rounded-sm overflow-hidden flex flex-col"
                >
                  <div
                    className={`aspect-[4/3] border-b border-line ${
                      idx === 1 ? 'bg-ink-soft' : 'bg-bg'
                    }`}
                  />
                  <div className="p-1.5 flex items-center justify-between">
                    <span className="type-mono-sm text-[9px] text-gray-700">{num} / 06</span>
                    <span className="type-mono-sm text-[9px] text-ink">↗</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Aluminum Base Lip */}
      <div className="w-[108%] h-3 bg-line border border-gray-300 rounded-b-md" />
    </div>
  );
}
