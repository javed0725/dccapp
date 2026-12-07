import { useEffect, useRef, useState, type ReactNode } from "react";

export function NotificationHoldTarget({ children, onHold }: { children: ReactNode; onHold: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const [holding, setHolding] = useState(false);
  function cancel() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  }
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);
  return (
    <div className={`rounded-2xl transition-shadow select-none touch-pan-y ${holding ? "ring-2 ring-destructive/60" : ""}`}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
        cancel();
        origin.current = { x: event.clientX, y: event.clientY };
        setHolding(true);
        timer.current = setTimeout(() => { cancel(); onHold(); }, 550);
      }}
      onPointerMove={(event) => {
        if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 10) cancel();
      }}
      onPointerUp={cancel} onPointerCancel={cancel} onPointerLeave={cancel}
      onContextMenu={(event) => event.preventDefault()}
    >{children}</div>
  );
}
