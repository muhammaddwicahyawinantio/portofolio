export default function App() {
  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col justify-between px-page-margin-mobile lg:px-page-margin py-gutter-lg">
      <header className="flex items-center justify-between pb-gutter-md border-b border-line">
        <span className="font-display text-2xl font-semibold tracking-tight">DC</span>
        <span className="font-mono text-xs uppercase tracking-widest text-gray-700">
          BANJARMASIN, ID · (2026)
        </span>
      </header>

      <main className="py-gutter-xl flex flex-col gap-gutter-md max-w-4xl">
        <span className="font-mono text-xs uppercase tracking-widest text-gray-700">
          00 / ENVIRONMENT SCAFFOLD READY
        </span>
        <h1 className="font-display text-[clamp(2.25rem,8vw,6rem)] font-bold leading-[0.95] tracking-[-0.03em] uppercase">
          M. DWI CAHYA WINANTIO
        </h1>
        <p className="font-body text-lg text-gray-700 max-w-prose">
          Full Stack Developer — Swiss Monochrome Editorial design tokens active. Ready for Phase 0
          foundation.
        </p>
      </main>

      <footer className="pt-gutter-md border-t border-line flex items-center justify-between font-mono text-xs uppercase tracking-widest text-gray-500">
        <span>PORTFOLIODWI</span>
        <span>WITA (UTC+8)</span>
      </footer>
    </div>
  );
}
