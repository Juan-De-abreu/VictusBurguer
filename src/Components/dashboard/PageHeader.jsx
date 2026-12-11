import { cn } from "@/lib/utils";

const PageHeader = ({ title, description, actions, meta, className }) => (
  <div
    className={cn(
      "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
      className
    )}
  >
    <div className="min-w-0 space-y-1">
      {meta ? <p className="text-xs text-muted-foreground">{meta}</p> : null}
      <h1 className="font-display text-3xl leading-tight font-normal tracking-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      {description ? (
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      ) : null}
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
  </div>
);

export default PageHeader;
