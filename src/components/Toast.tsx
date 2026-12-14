import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isTyping } from '../keys';

export interface ToastOptions {
  message: string;
  /** e.g. { label: 'Undo', run } */
  action?: { label: string; run(): void | Promise<void> };
  tone?: 'error';
  /** Milliseconds before it hides (paused while hovered or focused). Default 6 s, 8 s with an action. */
  duration?: number;
}
interface ToastItem extends ToastOptions {
  id: number;
}

interface ToastApi {
  toast(opts: ToastOptions): void;
}

const Ctx = createContext<ToastApi>({ toast: () => {} });
const MAX = 3;
let seq = 0;

/**
 * Small toast system: messages stack at the bottom (above the phone nav bar), announced to screen readers.
 * Ctrl/Cmd+Z runs the newest toast's action (e.g. Undo) when focus isn't in a text field.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);
  const toast = useCallback((opts: ToastOptions) => {
    const id = ++seq;
    setItems((xs) => [...xs.slice(-(MAX - 1)), { ...opts, id }]);
  }, []);

  const runAction = useCallback(
    async (t: ToastItem) => {
      dismiss(t.id);
      try {
        await t.action?.run();
      } catch (e) {
        toast({ message: `That didn't work: ${(e as Error).message ?? e}`, tone: 'error' });
      }
    },
    [dismiss, toast],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z' || isTyping(e.target)) return;
      const last = [...itemsRef.current].reverse().find((t) => t.action);
      if (!last) return;
      e.preventDefault();
      runAction(last);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [runAction]);

  const api = useMemo(() => ({ toast }), [toast]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <Toast key={t.id} item={t} onClose={() => dismiss(t.id)} onAction={() => runAction(t)} />
        ))}
      </div>
    </Ctx.Provider>
  );
}

function Toast({ item, onClose, onAction }: { item: ToastItem; onClose(): void; onAction(): void }) {
  const [paused, setPaused] = useState(false);
  const duration = item.duration ?? (item.action ? 8000 : 5000);
  const left = useRef(duration);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const t = setTimeout(() => onCloseRef.current(), left.current);
    return () => {
      clearTimeout(t);
      left.current -= Date.now() - started;
    };
  }, [paused]);

  return (
    <div
      className={`toast${item.tone === 'error' ? ' toast-error' : ''}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="toast-msg">{item.message}</span>
      {item.action && (
        <button type="button" className="toast-action" onClick={onAction}>
          {item.action.label}
        </button>
      )}
      <button type="button" className="toast-close" onClick={onClose} aria-label="Dismiss">×</button>
    </div>
  );
}

export function useToast(): ToastApi {
  return useContext(Ctx);
}
