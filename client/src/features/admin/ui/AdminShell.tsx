import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Bot,
  Box,
  Calendar,
  ChevronDown,
  ExternalLink,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Inbox,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Music,
  Settings,
  Sparkles,
  Sun,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { CALM, EXPO } from './motion.js';
import { Avatar, BrandMark, RiseTitle } from './primitives.js';
import { PillTabs, type PillItem } from './controls.js';
import type { AdminPalette, AdminTheme } from './theme.js';

export type AdminSectionId =
  | 'overview'
  | 'projects'
  | 'resume'
  | 'creative'
  | 'inbox'
  | 'chatbot'
  | 'media'
  | 'settings';

interface AdminRouteMeta {
  path: string;
  label: string;
  section: AdminSectionId;
  icon: LucideIcon;
  badgeKey?: 'pendingBookings';
}

const ADMIN_ROUTES: AdminRouteMeta[] = [
  { path: '/admin', label: 'Overview', section: 'overview', icon: LayoutGrid },
  { path: '/admin/projects', label: 'Projects / Works', section: 'projects', icon: FileText },
  { path: '/admin/experience', label: 'Experience', section: 'resume', icon: Wrench },
  { path: '/admin/education', label: 'Education', section: 'resume', icon: GraduationCap },
  { path: '/admin/skills', label: 'Skills', section: 'resume', icon: Sparkles },
  { path: '/admin/music', label: 'Work Music', section: 'resume', icon: Music },
  { path: '/admin/creative', label: 'Creative', section: 'creative', icon: Sparkles },
  { path: '/admin/3d-assets', label: '3D Assets', section: 'creative', icon: Box },
  {
    path: '/admin/bookings',
    label: 'Bookings',
    section: 'inbox',
    icon: Calendar,
    badgeKey: 'pendingBookings',
  },
  { path: '/admin/availability', label: 'Availability', section: 'inbox', icon: Calendar },
  { path: '/admin/chatbot', label: 'Chatbot', section: 'chatbot', icon: Bot },
  { path: '/admin/media', label: 'Media', section: 'media', icon: ImageIcon },
  { path: '/admin/settings', label: 'Settings', section: 'settings', icon: Settings },
];

interface TopSectionDef {
  id: Exclude<AdminSectionId, 'settings'>;
  label: string;
  defaultPath: string;
  icon: LucideIcon;
}

const TOP_SECTIONS: TopSectionDef[] = [
  { id: 'overview', label: 'Overview', defaultPath: '/admin', icon: LayoutGrid },
  { id: 'projects', label: 'Projects', defaultPath: '/admin/projects', icon: FileText },
  { id: 'resume', label: 'Resume', defaultPath: '/admin/experience', icon: Wrench },
  { id: 'creative', label: 'Creative', defaultPath: '/admin/creative', icon: Sparkles },
  { id: 'inbox', label: 'Bookings', defaultPath: '/admin/bookings', icon: Calendar },
  { id: 'chatbot', label: 'Chatbot', defaultPath: '/admin/chatbot', icon: Bot },
  { id: 'media', label: 'Media', defaultPath: '/admin/media', icon: ImageIcon },
];

const NARROW_TAB_COUNT = 4;

function useMedia(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const sync = () => setMatches(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [query]);
  return matches;
}

function MoreMenu({
  sections,
  activeSection,
  badges,
  onNavigate,
  onClose,
  triggerRef,
}: {
  sections: TopSectionDef[];
  activeSection: AdminSectionId;
  badges: Record<string, number>;
  onNavigate: (path: string) => void;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !triggerRef.current?.contains(target)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [onClose, triggerRef]);

  return (
    <motion.div
      ref={ref}
      id="adm-more-menu"
      className="adm-float absolute right-0 top-[calc(100%+10px)] z-50 w-[240px] rounded-[20px] p-1.5"
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.14 } }}
      transition={{ duration: 0.28, ease: CALM }}
      style={{ transformOrigin: 'top right' }}
    >
      <ul className="m-0 grid list-none gap-0.5 p-0">
        {sections.map((sec) => {
          const active = activeSection === sec.id;
          const badge = sec.id === 'inbox' ? badges.pendingBookings || 0 : 0;
          return (
            <li key={sec.id}>
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onNavigate(sec.defaultPath);
                  onClose();
                }}
                className="adm-menu-item"
              >
                <sec.icon size={18} aria-hidden="true" className={active ? '' : 'adm-muted'} />
                <span className="flex-1">{sec.label}</span>
                {badge > 0 && <span className="adm-count">{badge}</span>}
              </button>
            </li>
          );
        })}
        <li className="my-1 border-t border-[var(--adm-line)] pt-1">
          <button
            type="button"
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            onClick={() => {
              onNavigate('/admin/settings');
              onClose();
            }}
            className="adm-menu-item"
          >
            <Settings
              size={18}
              aria-hidden="true"
              className={activeSection === 'settings' ? '' : 'adm-muted'}
            />
            <span className="flex-1">Settings</span>
          </button>
        </li>
      </ul>
    </motion.div>
  );
}

function MoreSheet({
  currentPath,
  badges,
  onNavigate,
  onClose,
  triggerRef,
}: {
  currentPath: string;
  badges: Record<string, number>;
  onNavigate: (path: string) => void;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    onClose();
    triggerRef.current?.focus();
  }, [onClose, triggerRef]);

  useEffect(() => {
    (
      ref.current?.querySelector<HTMLElement>('[aria-current=page]') ??
      ref.current?.querySelector<HTMLElement>('[data-sheet-item]')
    )?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== 'Tab' || !ref.current) return;
      const els = [...ref.current.querySelectorAll<HTMLElement>('button')];
      const first = els[0];
      const last = els[els.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const mq = window.matchMedia('(min-width: 1024px)');
    const onWide = () => {
      if (mq.matches) onClose();
    };
    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onWide);
    };
  }, [close, onClose]);

  return (
    <>
      <motion.button
        type="button"
        tabIndex={-1}
        aria-label="Close navigation menu"
        onClick={close}
        className="adm-backdrop fixed inset-0 z-[44] cursor-default lg:hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        ref={ref}
        id="adm-more-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Admin sections"
        className="adm-float adm-scroll fixed inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+68px)] z-[45] mx-auto max-h-[calc(100dvh-140px)] max-w-[380px] overflow-y-auto overscroll-contain rounded-[24px] p-2.5 lg:hidden"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } }}
        transition={{ duration: 0.3, ease: CALM }}
        style={{ transformOrigin: 'bottom center' }}
      >
        <div className="flex items-center justify-between px-2.5 pb-1 pt-1">
          <p className="text-[15px] font-bold">Sections</p>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="adm-icon-btn"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-3">
          {(
            [
              { title: 'Dashboard & Work', sections: ['overview', 'projects'] },
              { title: 'Resume & Music', sections: ['resume'] },
              { title: 'Creative & 3D', sections: ['creative'] },
              { title: 'Inbox & Schedule', sections: ['inbox'] },
              { title: 'System', sections: ['chatbot', 'media', 'settings'] },
            ] as Array<{ title: string; sections: AdminSectionId[] }>
          ).map((group) => {
            const groupItems = ADMIN_ROUTES.filter((r) => group.sections.includes(r.section));
            return (
              <div key={group.title}>
                <p className="adm-mono adm-faint px-2.5 pb-1 text-[10px] uppercase tracking-wider">
                  {group.title}
                </p>
                <ul className="m-0 grid list-none gap-0.5 p-0">
                  {groupItems.map((item) => {
                    const active = currentPath === item.path;
                    const badge = item.badgeKey ? badges[item.badgeKey] || 0 : 0;
                    return (
                      <li key={item.path}>
                        <button
                          type="button"
                          data-sheet-item=""
                          aria-current={active ? 'page' : undefined}
                          onClick={() => {
                            onNavigate(item.path);
                            close();
                          }}
                          className="adm-menu-item"
                        >
                          <item.icon
                            size={18}
                            aria-hidden="true"
                            className={active ? '' : 'adm-muted'}
                          />
                          <span className="flex-1">{item.label}</span>
                          {badge > 0 && <span className="adm-count">{badge}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </motion.div>
    </>
  );
}

export interface AdminShellProps {
  theme: AdminTheme;
  palette: AdminPalette;
  onToggleTheme: () => void;
  userName: string;
  userRole: string;
  badges: {
    pendingBookings: number;
  };
  onLogout: () => void;
  children: ReactNode;
}

export function AdminShell({
  theme,
  palette,
  onToggleTheme,
  userName,
  userRole,
  badges,
  onLogout,
  children,
}: AdminShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement>(null);
  const tabsWrapRef = useRef<HTMLDivElement>(null);
  const moreTabRef = useRef<HTMLElement | null>(null);
  const sheetBtnRef = useRef<HTMLButtonElement | null>(null);

  const [moreMenu, setMoreMenu] = useState(false);
  const [moreSheet, setMoreSheet] = useState(false);
  const wideTabs = useMedia('(min-width: 1280px)');

  const closeMenu = useCallback(() => setMoreMenu(false), []);
  const closeSheet = useCallback(() => setMoreSheet(false), []);

  const currentRoute =
    ADMIN_ROUTES.find((r) => r.path === pathname) ?? ADMIN_ROUTES[0]!;
  const activeSection = currentRoute.section;
  const subRoutes = ADMIN_ROUTES.filter((r) => r.section === activeSection);
  const hasSubTabs = subRoutes.length > 1;

  const shownSections = wideTabs ? TOP_SECTIONS : TOP_SECTIONS.slice(0, NARROW_TAB_COUNT);
  const overflowSections = wideTabs ? [] : TOP_SECTIONS.slice(NARROW_TAB_COUNT);
  const activeInMore = overflowSections.some((s) => s.id === activeSection);

  const inboxBadge = badges.pendingBookings || 0;

  const topItems: PillItem<string>[] = [
    ...shownSections.map((sec) => ({
      id: sec.id,
      label: sec.label,
      count: sec.id === 'inbox' && inboxBadge > 0 ? inboxBadge : undefined,
    })),
    ...(overflowSections.length > 0
      ? [
          {
            id: 'more',
            label: 'More',
            current: false,
            trail: (
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                aria-hidden="true"
                className={`-ml-0.5 transition-transform ${moreMenu ? 'rotate-180' : ''}`}
              />
            ),
            sr: activeInMore ? `, showing ${currentRoute.label}` : undefined,
            attrs: {
              'aria-expanded': moreMenu,
              'aria-controls': moreMenu ? 'adm-more-menu' : undefined,
            },
          },
        ]
      : []),
  ];

  const handleNavigate = useCallback(
    (path: string) => {
      setMoreMenu(false);
      setMoreSheet(false);
      navigate(path);
      mainRef.current?.scrollTo({ top: 0 });
    },
    [navigate]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-theme={theme}
        data-palette={palette}
        className="adm flex flex-col lg:h-[100dvh] lg:overflow-hidden"
      >
        <div className="adm-mesh" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>

        <div className="relative mx-auto flex w-full max-w-[100rem] flex-1 flex-col lg:h-full lg:min-h-0 lg:overflow-hidden">
          {/* Dock: left pill on desktop (lg+), bottom bar on mobile */}
          <div className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center lg:absolute lg:inset-x-auto lg:bottom-0 lg:left-5 lg:top-0 lg:items-center">
            <motion.nav
              aria-label="Admin utilities"
              className="adm-dock relative flex items-center gap-1 rounded-full p-1.5 lg:flex-col lg:p-2"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: EXPO, delay: 0.06 }}
            >
              {/* Mobile primary shortcuts */}
              <button
                type="button"
                onClick={() => handleNavigate('/admin')}
                aria-current={pathname === '/admin' ? 'page' : undefined}
                aria-label="Overview"
                className="adm-dock-btn lg:hidden"
              >
                <LayoutGrid size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('/admin/bookings')}
                aria-current={pathname === '/admin/bookings' ? 'page' : undefined}
                aria-label={`Bookings${inboxBadge > 0 ? `, ${inboxBadge} pending` : ''}`}
                className="adm-dock-btn lg:hidden"
              >
                <Inbox size={18} aria-hidden="true" />
                {inboxBadge > 0 && <span className="adm-badge">{inboxBadge}</span>}
              </button>
              <button
                type="button"
                ref={sheetBtnRef}
                onClick={() => setMoreSheet((o) => !o)}
                aria-label="More pages"
                aria-expanded={moreSheet}
                aria-haspopup="dialog"
                aria-controls={moreSheet ? 'adm-more-sheet' : undefined}
                className="adm-dock-btn lg:hidden"
              >
                <MoreHorizontal size={18} aria-hidden="true" />
              </button>

              <span className="adm-dock-sep mx-1 my-2.5 w-px self-stretch lg:hidden" aria-hidden="true" />

              {/* Desktop Settings shortcut */}
              <button
                type="button"
                onClick={() => handleNavigate('/admin/settings')}
                aria-current={pathname === '/admin/settings' ? 'page' : undefined}
                aria-label="Settings"
                className="adm-dock-btn max-lg:hidden"
              >
                <Settings size={18} aria-hidden="true" />
                <span className="adm-tipr">Settings</span>
              </button>

              {/* Public site link (desktop dock; mobile users can also use browser or topbar) */}
              <button
                type="button"
                onClick={() => navigate('/')}
                aria-label="View public site"
                className="adm-dock-btn max-lg:hidden"
              >
                <ExternalLink size={18} aria-hidden="true" />
                <span className="adm-tipr">View site</span>
              </button>

              <span
                className="adm-dock-sep mx-1 my-2.5 w-px self-stretch lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto lg:self-auto"
                aria-hidden="true"
              />

              {/* Theme toggle */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="adm-dock-btn"
              >
                {theme === 'dark' ? (
                  <Sun size={18} aria-hidden="true" />
                ) : (
                  <Moon size={18} aria-hidden="true" />
                )}
                <span className="adm-tipr">{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
              </button>

              {/* Logout */}
              <button
                type="button"
                onClick={onLogout}
                aria-label="Logout"
                className="adm-dock-btn"
              >
                <LogOut size={18} aria-hidden="true" />
                <span className="adm-tipr">Logout</span>
              </button>
            </motion.nav>
          </div>

          {/* Top Bar */}
          <motion.header
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 px-4 pb-3 pt-4 sm:px-6 lg:grid-cols-[auto_1fr_auto] lg:gap-5 lg:pb-5 lg:pl-[104px] lg:pr-7 lg:pt-[22px]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EXPO }}
          >
            <button
              type="button"
              onClick={() => handleNavigate('/admin')}
              className="inline-flex min-w-0 items-center gap-2.5 rounded-[14px] text-left border-0 bg-transparent p-0 text-inherit"
              aria-label="DC Admin: Overview"
            >
              <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px] bg-[var(--adm-pill)] text-[var(--adm-on-pill)]">
                <BrandMark className="h-5 w-5" />
              </span>
              <span className="grid min-w-0 leading-[1.2]">
                <b className="truncate text-[17px] font-bold tracking-[-0.02em] max-md:text-[15px]">
                  DC Admin
                </b>
                <small className="adm-muted whitespace-nowrap text-xs max-xl:hidden">
                  Portfolio CMS
                </small>
              </span>
            </button>

            <div ref={tabsWrapRef} className="relative hidden min-w-0 justify-self-center lg:block">
              <PillTabs<string>
                variant="ink"
                label="Primary admin sections"
                value={
                  activeSection === 'settings'
                    ? null
                    : activeInMore
                      ? 'more'
                      : activeSection
                }
                onSelect={(id) => {
                  if (id === 'more') {
                    moreTabRef.current =
                      tabsWrapRef.current?.querySelector<HTMLElement>('[data-tab="more"]') ?? null;
                    setMoreMenu((o) => !o);
                    return;
                  }
                  const target = TOP_SECTIONS.find((s) => s.id === id);
                  if (target) handleNavigate(target.defaultPath);
                }}
                items={topItems}
              />
              <AnimatePresence>
                {moreMenu && overflowSections.length > 0 && (
                  <MoreMenu
                    sections={overflowSections}
                    activeSection={activeSection}
                    badges={badges}
                    onNavigate={handleNavigate}
                    onClose={closeMenu}
                    triggerRef={moreTabRef}
                  />
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-2 justify-self-end">
              <button
                type="button"
                onClick={() => setMoreSheet((o) => !o)}
                aria-label="Open admin menu"
                aria-expanded={moreSheet}
                aria-haspopup="dialog"
                aria-controls={moreSheet ? 'adm-more-sheet' : undefined}
                className="adm-btn adm-btn-sm lg:hidden"
              >
                <Menu size={15} aria-hidden="true" />
                <span>Menu</span>
              </button>
              <div className="hidden xl:flex flex-col items-end leading-tight">
                <span className="text-[13px] font-semibold truncate max-w-[140px]">
                  {userName}
                </span>
                <span className="adm-mono adm-faint text-[11px] uppercase">{userRole}</span>
              </div>
              <span
                className="grid h-11 w-11 place-items-center rounded-full bg-[var(--adm-glass-2)] p-0.5 shadow-[inset_0_0_0_1px_var(--adm-rim)]"
                title={userName}
              >
                <Avatar name={userName} size={38} />
                <span className="sr-only">Signed in as {userName}</span>
              </span>
            </div>
          </motion.header>

          {/* Main scrollable content area */}
          <main
            ref={mainRef}
            className="adm-scroll min-h-0 min-w-0 flex-1 px-4 pb-[110px] sm:px-6 lg:overflow-y-auto lg:pb-10 lg:pl-[104px] lg:pr-7"
          >
            {/* Page Head: RiseTitle + Sub-section PillTabs */}
            <div className="mb-5 flex min-h-12 flex-wrap items-center gap-x-6 gap-y-3 max-md:mb-4">
              <RiseTitle key={currentRoute.path} text={currentRoute.label} />
              {hasSubTabs && (
                <motion.div
                  key={`sub-${activeSection}`}
                  className="min-w-0 max-w-full"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, ease: EXPO }}
                >
                  <PillTabs<string>
                    variant="glass"
                    label="In this section"
                    value={pathname}
                    onSelect={handleNavigate}
                    items={subRoutes.map((r) => ({
                      id: r.path,
                      label: r.label,
                      count: r.badgeKey ? badges[r.badgeKey] || undefined : undefined,
                    }))}
                  />
                </motion.div>
              )}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                transition={{ duration: 0.32, ease: CALM }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <AnimatePresence>
          {moreSheet && (
            <MoreSheet
              currentPath={pathname}
              badges={badges}
              onNavigate={handleNavigate}
              onClose={closeSheet}
              triggerRef={sheetBtnRef}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
