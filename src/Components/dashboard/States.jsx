import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/Components/ui/button";
import { Skeleton } from "@/Components/ui/skeleton";
import { cn } from "@/lib/utils";

export const LoadingState = ({ label = "Cargando información…", rows = 5 }) => (
  <div className="space-y-2 py-1" aria-busy="true" aria-live="polite">
    <span className="sr-only">{label}</span>
    {Array.from({ length: rows }).map((_, index) => (
      <Skeleton key={index} className="h-10 w-full rounded-lg" />
    ))}
  </div>
);

export const ErrorState = ({ message, onRetry, className }) => (
  <div
    role="alert"
    className={cn(
      "flex flex-col items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-4",
      className
    )}
  >
    <div className="flex items-start gap-2">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive-soft" aria-hidden="true" />
      <div>
        <p className="text-sm font-medium text-foreground">No pudimos cargar los datos</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
    {onRetry ? (
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden="true" />
        Reintentar
      </Button>
    ) : null}
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div
    className={cn(
      "flex flex-col items-center gap-3 px-4 py-10 text-center",
      className
    )}
  >
    {Icon ? (
      <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
    ) : null}
    <div className="space-y-1">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? (
        <p className="max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
      ) : null}
    </div>
    {action}
  </div>
);

const tones = {
  neutral: "border-border bg-muted text-foreground",
  brand: "border-brand/40 bg-wine text-brand-soft",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-destructive/40 bg-destructive/10 text-destructive-soft",
};

export const StatusPill = ({ tone = "neutral", children, className }) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
      tones[tone] || tones.neutral,
      className
    )}
  >
    {children}
  </span>
);
