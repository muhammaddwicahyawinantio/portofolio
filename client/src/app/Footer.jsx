import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function formatWitaTime(date) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Makassar',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return '--:--';
  }
}

const FOOTER_LINK_CLASS =
  'text-sm font-medium text-bg hover:bg-bg hover:text-ink px-1.5 py-0.5 -ml-1.5 rounded-sm transition-colors duration-150 ease-[var(--ease-ui)] inline-block';

export function Footer() {
  const [witaTime, setWitaTime] = useState(() => formatWitaTime(new Date()));

  useEffect(() => {
    const interval = window.setInterval(() => {
      setWitaTime(formatWitaTime(new Date()));
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <footer className="dark-surface bg-ink text-bg pt-gutter-xl overflow-hidden border-t border-dark-outline">
      <div className="px-page-margin-mobile lg:px-page-margin pb-gutter-xl grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          <span className="type-mono-sm uppercase text-gray-500">Sitemap</span>
          <ul className="flex flex-col gap-2">
            <li>
              <Link to="/works" className={FOOTER_LINK_CLASS}>
                Works
              </Link>
            </li>
            <li>
              <Link to="/about" className={FOOTER_LINK_CLASS}>
                About
              </Link>
            </li>
            <li>
              <Link to="/creative/3d" className={FOOTER_LINK_CLASS}>
                Creative 3D
              </Link>
            </li>
            <li>
              <Link to="/creative/game" className={FOOTER_LINK_CLASS}>
                Creative Game
              </Link>
            </li>
            <li>
              <Link to="/contact" className={FOOTER_LINK_CLASS}>
                Contact
              </Link>
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="type-mono-sm uppercase text-gray-500">Social</span>
          <ul className="flex flex-col gap-2">
            <li>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className={FOOTER_LINK_CLASS}
              >
                GitHub ↗
              </a>
            </li>
            <li>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className={FOOTER_LINK_CLASS}
              >
                LinkedIn ↗
              </a>
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="type-mono-sm uppercase text-gray-500">Contact</span>
          <ul className="flex flex-col gap-2">
            <li>
              <a href="mailto:hello@dwiscript.my.id" className={FOOTER_LINK_CLASS}>
                hello@dwiscript.my.id
              </a>
            </li>
            <li>
              <span className="text-base text-gray-500">Banjarmasin, South Kalimantan</span>
            </li>
            <li>
              <span className="type-mono-sm uppercase text-gray-500">
                © {new Date().getFullYear()} M. DWI CAHYA W.
              </span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="type-mono-sm uppercase text-gray-500">Local Time</span>
          <div className="flex flex-col gap-1">
            <span className="font-mono text-2xl font-medium text-bg tabular-nums">
              WITA {witaTime}
            </span>
            <span className="type-mono-sm uppercase text-gray-500">UTC+8 · INDONESIA</span>
          </div>
        </div>
      </div>

      <div className="px-page-margin-mobile lg:px-page-margin border-t border-dark-outline pt-gutter-md overflow-hidden">
        <div
          aria-hidden="true"
          className="type-display-xl uppercase text-bg select-none pointer-events-none leading-none -mb-3 lg:-mb-8"
        >
          DWI
        </div>
      </div>
    </footer>
  );
}
