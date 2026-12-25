import { HardDrive, LogIn, LogOut, Menu, Trophy, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/overlay';
import { Thumb } from '@/components/ui/thumb';
import { service } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { ApplicationNotifier } from '@/features/participants/ApplicationNotifier';
import { LANGS, t, useLanguage } from '@/i18n';
import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn('flex items-center gap-2.5 font-display font-bold tracking-tight', className)} aria-label={t('temcch tournaments home')}>
      {/* The brand mark is public/favicon.svg — replace that file to change the logo everywhere. */}
      <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />

      <span className="text-lg leading-none">temcch<span className="ml-1.5 hidden font-medium text-muted min-[400px]:inline">tournaments</span></span>
    </Link>
  );
}

/** RU / EN toggle. The choice is remembered in this browser. */
export function LanguageSwitch() {
  const { lang, setLang } = useLanguage();
  return (
    <div role="group" aria-label={t('Interface language')} className="relative flex items-center rounded-full bg-surface-3 p-0.5">
      <Thumb />
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          data-active={lang === l}
          aria-label={l === 'ru' ? 'Русский' : 'English'}
          onClick={() => setLang(l)}
          className={cn(
            'pressable relative z-10 h-8 min-w-10 rounded-full px-2 text-xs font-semibold uppercase tracking-wide',
            lang === l ? 'text-fg' : 'text-muted hover:text-fg',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  cn('pressable rounded-full px-3.5 py-2 text-sm font-medium', isActive ? 'text-fg bg-surface-3' : 'text-muted hover:text-fg');

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isOrganizer } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  // The menu closes on Escape or a press anywhere outside the header.
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const signOut = async () => {
    await service.auth.signOut();
    toast('info', t('Signed out.'));
    navigate('/');
  };

  const links = (
    <>
      <NavLink to="/tournaments" className={navCls}>{t('Tournaments')}</NavLink>
      {(service.mode === 'local' || user) && <NavLink to="/profile" className={navCls}>{t('My cabinet')}</NavLink>}
      {isOrganizer && <NavLink to="/admin" className={navCls}>{t('Organizer')}</NavLink>}
    </>
  );
  const account =
    service.mode === 'local' ? null : user ? (
      <div className="flex items-center gap-2">
        <Link to="/profile" className="hidden max-w-40 truncate text-sm text-muted hover:text-accent lg:inline" title={t('My cabinet')}>{user.displayName}</Link>
        <Button variant="ghost" size="sm" onClick={signOut}><LogOut className="h-4 w-4" aria-hidden />{t('Sign out')}</Button>
      </div>
    ) : (
      <Button variant="outline" size="sm" onClick={() => navigate(`/login?next=${encodeURIComponent(location.pathname)}`)}><LogIn className="h-4 w-4" aria-hidden />{t('Sign in')}</Button>
    );

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-ink">{t('Skip to content')}</a>
      {service.mode === 'local' && (
        <div className="border-b border-warning/20 bg-warning/5 px-4 py-1.5 text-center text-xs text-warning">
          <HardDrive className="mr-1.5 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
          {t('Local mode — data is saved only in this browser and there is no sign-in or access control. Configure Supabase for real use.')}
        </div>
      )}
      <header ref={header} data-scrolled={scrolled} className="chrome sticky top-0 z-30">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-6">
            <Logo />
            <nav className="hidden items-center gap-1 md:flex" aria-label={t('Main')}>{links}</nav>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <div className="hidden md:block">{account}</div>
            <Button variant="ghost" size="icon" className="md:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? t('Close menu') : t('Open menu')} onClick={() => setOpen((o) => !o)}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
        <nav id="mobile-nav" aria-label={t('Main')} data-open={open} className="popover material shadow-float absolute right-3 top-14 flex w-64 flex-col gap-1 rounded-[26px] border border-transparent p-2 md:hidden">
          {links}
          {account && <div className="px-1 pt-2">{account}</div>}
        </nav>
      </header>
      <ApplicationNotifier />
      <main id="main" className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><Trophy className="h-4 w-4 text-accent" aria-hidden /> {t('temcch tournaments — tournament management for local and university EA SPORTS FC 27 events.')}</div>
          <p className="text-xs text-subtle">{t('Independent project. Not affiliated with or endorsed by Electronic Arts.')}</p>
        </div>
      </footer>
    </div>
  );
}

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-7xl px-4 py-6 sm:py-8', className)}>{children}</div>;
}
