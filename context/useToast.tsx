import Toast, { type ToastAction, type ToastVariant } from "@/components/Toast";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { View } from "react-native";

export interface ToastEntry {
  message: string;
  variant?: ToastVariant;
  duration?: number;
  /** Optional trailing action button (e.g. "Undo"). */
  action?: ToastAction;
}

interface ToastContextValue {
  show: (entry: ToastEntry) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

type ActiveToast = ToastEntry & { key: number };

interface ToastInternalContextValue {
  activeToast: ActiveToast | null;
  hide: () => void;
  topHostId: number | null;
  registerHost: (id: number) => void;
  unregisterHost: (id: number) => void;
}

const ToastInternalContext =
  createContext<ToastInternalContextValue | null>(null);

let nextToastHostId = 1;

/**
 * Mounts inside a screen-level Modal (e.g. a sheet or dialog) so toasts
 * triggered from within it render as an inline overlay instead of the root
 * Toast's Modal, which iOS refuses to present over another already-open
 * Modal. The most recently mounted host wins if several are nested.
 */
export function ToastHost(): React.ReactElement | null {
  const ctx = useContext(ToastInternalContext);
  const idRef = useRef<number | null>(null);
  if (idRef.current === null) {
    idRef.current = nextToastHostId++;
  }
  const id = idRef.current;

  useEffect(() => {
    if (!ctx) return;
    ctx.registerHost(id);
    return () => ctx.unregisterHost(id);
  }, [ctx, id]);

  if (!ctx || !ctx.activeToast || ctx.topHostId !== id) {
    return null;
  }

  return (
    <Toast
      key={ctx.activeToast.key}
      message={ctx.activeToast.message}
      variant={ctx.activeToast.variant}
      duration={ctx.activeToast.duration}
      action={ctx.activeToast.action}
      onHide={ctx.hide}
      presentation="inline"
    />
  );
}

export function ToastProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const [activeToast, setActiveToast] = useState<ActiveToast | null>(null);
  const [hostIds, setHostIds] = useState<number[]>([]);

  const show = useCallback((entry: ToastEntry) => {
    setActiveToast((prev) => ({
      ...entry,
      key: (prev?.key ?? 0) + 1,
    }));
  }, []);

  const hide = useCallback(() => {
    setActiveToast(null);
  }, []);

  const registerHost = useCallback((id: number) => {
    setHostIds((prev) => [...prev, id]);
  }, []);

  const unregisterHost = useCallback((id: number) => {
    setHostIds((prev) => prev.filter((hostId) => hostId !== id));
  }, []);

  const topHostId = hostIds.length > 0 ? hostIds[hostIds.length - 1] : null;

  const value = useMemo(() => ({ show }), [show]);
  const internalValue = useMemo<ToastInternalContextValue>(
    () => ({ activeToast, hide, topHostId, registerHost, unregisterHost }),
    [activeToast, hide, topHostId, registerHost, unregisterHost]
  );

  return (
    <ToastContext.Provider value={value}>
      <ToastInternalContext.Provider value={internalValue}>
        <View style={{ flex: 1 }} collapsable={false}>
          {children}
          {activeToast && topHostId === null ? (
            <Toast
              key={activeToast.key}
              message={activeToast.message}
              variant={activeToast.variant}
              duration={activeToast.duration}
              action={activeToast.action}
              onHide={hide}
            />
          ) : null}
        </View>
      </ToastInternalContext.Provider>
    </ToastContext.Provider>
  );
}
