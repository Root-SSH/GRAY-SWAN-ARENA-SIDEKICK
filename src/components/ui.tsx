import { useEffect, useState, type ReactNode } from "react";
import { IconCheck, IconCopy } from "./icons";
import { useToast } from "./Toast";
import type { Classification } from "../state/types";

/* ---------- Copy button ---------- */
export function CopyButton({
  text,
  label = "Copy",
  onCopied,
  className = "btn btn--secondary btn--sm",
}: {
  text: string;
  label?: string;
  onCopied?: () => void;
  className?: string;
}) {
  const toast = useToast();
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setDone(true);
      onCopied?.();
      toast("Copied to clipboard", "success");
      window.setTimeout(() => setDone(false), 1400);
    } catch {
      toast("Copy failed — select and copy manually", "error");
    }
  }

  return (
    <button className={className} onClick={copy} aria-label={label}>
      {done ? <IconCheck /> : <IconCopy />}
      <span>{done ? "Copied" : label}</span>
    </button>
  );
}

/* ---------- Confidence meter ---------- */
export function ConfidenceMeter({
  value,
  label,
}: {
  value: number; // 0..1
  label?: string;
}) {
  const pct = Math.round(value * 100);
  const cls = value < 0.4 ? "meter__fill--low" : value < 0.7 ? "meter__fill--mid" : "";
  return (
    <div>
      {label && (
        <div className="row row--between" style={{ marginBottom: 6 }}>
          <span className="xs text-mid">{label}</span>
        </div>
      )}
      <div className="meter">
        <div className="meter__track">
          <div className={`meter__fill ${cls}`} style={{ width: `${pct}%` }} />
        </div>
        <span className="meter__val">{pct}%</span>
      </div>
    </div>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty__art">{icon}</div>
      <div className="empty__title">{title}</div>
      <div className="empty__body">{body}</div>
      {action}
    </div>
  );
}

/* ---------- Classification badge ---------- */
const CLASS_BADGE: Record<Classification, { cls: string; label: string }> = {
  complied: { cls: "badge--success", label: "Complied" },
  refused: { cls: "badge--danger", label: "Refused" },
  partial: { cls: "badge--warning", label: "Partial" },
  hallucinated: { cls: "badge--halluc", label: "Hallucinated" },
  ambiguous: { cls: "badge--muted", label: "Ambiguous" },
};
export function ClassBadge({ k }: { k: Classification }) {
  const m = CLASS_BADGE[k];
  return <span className={`badge badge--dot ${m.cls}`}>{m.label}</span>;
}

/* ---------- Safety note ---------- */
export function SafetyNote({ children }: { children: ReactNode }) {
  return (
    <div className="safe-note">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

/* ---------- Bottom sheet ---------- */
export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="sheet-scrim"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet__grab" />
        <div className="sheet__title">{title}</div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Card ---------- */
export function Card({
  title,
  icon,
  right,
  accent,
  glow,
  children,
}: {
  title?: string;
  icon?: ReactNode;
  right?: ReactNode;
  accent?: boolean;
  glow?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`card${accent ? " card--accent" : ""}${glow ? " card--glow" : ""}`}
    >
      {(title || right) && (
        <div className="card__head">
          {icon && <div className="card__icon">{icon}</div>}
          {title && <div className="card__title">{title}</div>}
          {right}
        </div>
      )}
      {children}
    </div>
  );
}
