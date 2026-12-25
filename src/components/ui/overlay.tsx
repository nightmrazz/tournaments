import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import { useSwipeDismiss } from '@/lib/useSwipeDismiss';
import { Button } from './primitives';
import { Thumb } from './thumb';

/* ---------------------------------------------------------------- Dialog */

/**
 * Accessible modal built on the native <dialog> element (focus trap, Esc to close).
 * On phones it is a bottom sheet that can be flicked away by its header.
 */
export function Dialog({ open, onClose, title, description, children, footer, size = 'md' }: {
  open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg';
}) {
  const { ref, reset, handlers } = useSwipeDismiss<HTMLDialogElement>('down', onClose);
  const titleId = useId();
  // The content stays on screen while the dialog animates out.
  const last = useRef({ title, description, children, footer });
  if (open) last.current = { title, description, children, footer };
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open) {
      reset();
      if (!d.open) d.showModal();
      return;
    }
    if (d.open) d.close();
    const timer = setTimeout(() => setPresent(false), 400);
    return () => clearTimeout(timer);
  }, [open, ref, reset]);
  const view = last.current;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={cn(
        'sheet material shadow-float m-auto w-[calc(100%-2rem)] overscroll-contain rounded-[28px] border border-transparent p-0 text-fg',
        'max-sm:mx-0 max-sm:mb-0 max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none',
        { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[size],
      )}
    >
      {present && (
        <>
          <div {...handlers} className="max-sm:touch-none max-sm:cursor-grab">
            <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
            <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-4 sm:pt-5">
              <div>
                <h2 id={titleId} className="text-xl font-semibold">{view.title}</h2>
                {view.description && <p className="mt-1 text-sm text-muted">{view.description}</p>}
              </div>
              <Button variant="secondary" size="icon" onClick={onClose} aria-label={t('Close dialog')} className="-mr-2 h-8 w-8 shrink-0"><X className="h-4 w-4" /></Button>
            </div>
          </div>
          {view.children && <div className="max-h-[65dvh] overflow-y-auto overscroll-contain px-6 py-2">{view.children}</div>}
          {view.footer && <div className="flex flex-wrap justify-end gap-2 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">{view.footer}</div>}
        </>
      )}
    </dialog>
  );
}

/* --------------------------------------------------------------- Confirm */

interface ConfirmOptions {
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
}

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);

/** `const confirm = useConfirm(); if (await confirm({...})) ...` — used for every destructive action. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => { state?.resolve(v); setState(null); };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={!!state}
        onClose={() => close(false)}
        title={<span className="flex items-center gap-2">{state?.destructive && <AlertTriangle className="h-5 w-5 text-danger" aria-hidden />}{state?.title}</span>}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => close(false)}>{t('Cancel')}</Button>
            <Button variant={state?.destructive ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>{state?.confirmLabel ?? t('Confirm')}</Button>
          </>
        }
      >
        <div className="text-sm text-muted">{state?.body}</div>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);

/* ----------------------------------------------------------------- Toast */

type ToastTone = 'success' | 'error' | 'info' | 'warning';
interface ToastItem { id: number; tone: ToastTone; message: string; leaving?: boolean }
const ToastContext = createContext<(tone: ToastTone, message: string) => void>(() => undefined);

const toastIcon = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };
const toastColor = { success: 'text-success', error: 'text-danger', info: 'text-info', warning: 'text-warning' };

function Toast({ item, onDismiss, onGone }: { item: ToastItem; onDismiss: () => void; onGone: () => void }) {
  const { ref, handlers } = useSwipeDismiss<HTMLDivElement>('x', onGone);
  const Icon = toastIcon[item.tone];
  return (
    <div ref={ref} {...handlers} data-leaving={item.leaving} role={item.tone === 'error' ? 'alert' : 'status'} className="toast material shadow-float pointer-events-auto flex w-full max-w-sm touch-pan-y select-none items-start gap-3 rounded-[18px] border border-transparent px-4 py-3 text-sm">
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', toastColor[item.tone])} aria-hidden />
      <p className="flex-1 font-medium">{item.message}</p>
      <button className="pressable text-subtle hover:text-fg" onClick={onDismiss} aria-label={t('Dismiss notification')}><X className="h-4 w-4" /></button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const remove = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  // Leaves the way it came in, then is removed.
  const dismiss = useCallback((id: number) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => remove(id), 300);
  }, [remove]);
  const push = useCallback((tone: ToastTone, message: string) => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs.slice(-3), { id, tone, message }]);
    setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 4000);
  }, [dismiss]);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 overflow-hidden p-4 sm:items-end">
        {items.map((item) => <Toast key={item.id} item={item} onDismiss={() => dismiss(item.id)} onGone={() => remove(item.id)} />)}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ------------------------------------------------------------------ Tabs */

export interface TabDef { id: string; label: string; count?: number }

/** WAI-ARIA tabs with arrow-key navigation. Panels are rendered by the caller. */
export function Tabs({ tabs, value, onChange, label }: { tabs: TabDef[]; value: string; onChange: (id: string) => void; label: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = tabs.length - 1;
    if (next >= 0) { e.preventDefault(); onChange(tabs[next].id); refs.current[next]?.focus(); }
  };
  // On narrow screens keep the selected tab fully in view.
  useEffect(() => {
    const el = refs.current[tabs.findIndex((x) => x.id === value)];
    const list = el?.parentElement;
    if (!el || !list) return;
    const left = el.offsetLeft - 4;
    const right = el.offsetLeft + el.offsetWidth + 4 - list.clientWidth;
    if (list.scrollLeft > left) list.scrollLeft = left;
    else if (list.scrollLeft < right) list.scrollLeft = right;
  }, [value]);
  return (
    <div role="tablist" aria-label={label} className="relative flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full bg-surface-3 p-1 [scrollbar-width:none]">
      <Thumb />
      {tabs.map((tab, i) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active}
            data-active={active}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => onChange(tab.id)}
            className={cn(
              'pressable relative z-10 flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium',
              active ? 'text-fg' : 'text-muted hover:text-fg',
            )}
          >
            {tab.label}
            {tab.count !== undefined && <span className="text-xs tabular text-subtle">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ id, children }: { id: string; children: ReactNode }) {
  return <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} tabIndex={0} className="animate-fade-in focus-visible:outline-none">{children}</div>;
}
