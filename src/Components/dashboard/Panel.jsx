import {
  Card,
  CardContent,
  CardDescription,
} from "@/Components/ui/card";
import { cn } from "@/lib/utils";

const Panel = ({ title, description, action, children, className, contentClassName }) => (
  <Card className={cn("gap-0 py-0", className)}>
    {title || description || action ? (
      <div className="flex flex-col gap-2 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {title ? <h2 className="text-sm font-semibold">{title}</h2> : null}
          {description ? (
            <CardDescription className="mt-0.5 text-xs">{description}</CardDescription>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    ) : null}
    <CardContent className={cn("px-5 py-4", contentClassName)}>{children}</CardContent>
  </Card>
);

export default Panel;
