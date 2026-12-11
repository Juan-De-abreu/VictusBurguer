import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCheck,
  MapPin,
  Package,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useDashboardSummary } from "../../hooks/useDashboardSummary";
import { getDashboardMenu } from "../../config/dashboardMenu";
import {
  firstName,
  formatDateTime,
  formatFullDate,
  formatMoney,
  greetingForHour,
  monthLabel,
} from "../../lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/Components/ui/badge";
import { Button } from "@/Components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import { Skeleton } from "@/Components/ui/skeleton";

const SectionHeading = ({ children, action }) => (
  <div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
    <h2 className="text-sm font-semibold text-foreground">{children}</h2>
    {action}
  </div>
);

const MiniStat = ({ label, usd, ves }) => (
  <div className="space-y-1">
    <p className="text-xs font-medium text-muted-foreground">{label}</p>
    <p className="text-lg font-semibold tabular-nums text-foreground">
      {formatMoney(usd, "USD")}
    </p>
    <p className="text-xs text-muted-foreground tabular-nums">{formatMoney(ves, "VES")}</p>
  </div>
);

const CountStat = ({ label, value }) => (
  <div className="space-y-1">
    <p className="text-xs font-medium text-muted-foreground">{label}</p>
    <p className="font-display text-2xl leading-none text-foreground">
      {value === null || value === undefined ? "—" : value}
    </p>
  </div>
);

const PartialBanner = ({ message }) =>
  message ? (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border border-brand/25 bg-brand/[0.06] px-4 py-3 text-xs text-foreground"
    >
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-brand-soft" aria-hidden="true" />
      <p>{message}</p>
    </div>
  ) : null;

const ErrorPanel = ({ message, onRetry }) => (
  <Card className="gap-0 border-destructive/25 py-0">
    <CardContent className="flex flex-col items-start gap-3 px-5 py-6">
      <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="font-medium text-foreground">No pudimos cargar el resumen</p>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="size-4" aria-hidden="true" />
        Reintentar
      </Button>
    </CardContent>
  </Card>
);

const LoadingPanel = () => (
  <div className="space-y-4">
    <Skeleton className="h-52 w-full rounded-xl" />
    <Skeleton className="h-32 w-full rounded-xl" />
  </div>
);

const FinancePanel = ({ data }) => (
  <Card className="gap-0 py-0">
    <CardHeader className="border-b border-border/70 px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardDescription className="text-xs">
            Balance del mes · {monthLabel()}
          </CardDescription>
          <CardTitle className="mt-2 font-display text-4xl leading-none font-normal tracking-tight tabular-nums">
            {formatMoney(data.balance.USD, "USD")}
          </CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatMoney(data.balance.VES, "VES")} en bolívares
          </p>
        </div>
        <Badge variant="outline" className="border-border/80 text-muted-foreground">
          Facturas registradas
        </Badge>
      </div>
    </CardHeader>
    <CardContent className="grid gap-4 px-5 py-5 sm:grid-cols-3 sm:px-6">
      <MiniStat
        label="Ingresos cobrados"
        usd={data.totals.USD.collected}
        ves={data.totals.VES.collected}
      />
      <MiniStat
        label="Por cobrar"
        usd={data.totals.USD.pending}
        ves={data.totals.VES.pending}
      />
      <MiniStat
        label="Egresos del mes"
        usd={data.totals.USD.expenses}
        ves={data.totals.VES.expenses}
      />
    </CardContent>
  </Card>
);

const KitchenPanel = ({ data }) => (
  <Card className="gap-0 py-0">
    <CardHeader className="border-b border-border/70 px-5 py-5 sm:px-6">
      <CardDescription className="text-xs">Cocina en este momento</CardDescription>
      <CardTitle className="mt-2 flex items-baseline gap-3 font-display text-4xl leading-none font-normal tracking-tight">
        {data.mine === null ? "—" : data.mine.length}
        <span className="text-sm font-medium text-muted-foreground">pedidos en cocina</span>
      </CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        {data.pending === null
          ? "No se pudo consultar la cola de pedidos."
          : `${data.pending.length} pedidos pagados esperan ser tomados.`}
      </p>
    </CardHeader>
    <CardContent className="grid grid-cols-3 gap-4 px-5 py-5 sm:px-6">
      <CountStat label="En espera" value={data.pending?.length ?? null} />
      <CountStat label="Demorados +20 min" value={data.delayed} />
      <CountStat label="Insumos bajos" value={data.low?.length ?? null} />
    </CardContent>
  </Card>
);

const DeliveryPanel = () => (
  <Card className="gap-0 py-0">
    <CardContent className="flex flex-col gap-4 px-5 py-6 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-brand/10 text-brand-soft">
          <MapPin className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs text-muted-foreground">Módulo de reparto</p>
          <p className="font-display text-2xl leading-tight">En preparación</p>
        </div>
      </div>
      <p className="max-w-xl text-sm leading-6 text-muted-foreground">
        Cuando esté listo, acá verás la dirección guardada de cada entrega y el mapa
        guiado hasta el cliente. Mientras tanto, consultá tus pedidos culminados.
      </p>
      <Button asChild variant="outline" className="w-fit">
        <Link to="/dashboard/pedidos-culminados">
          <CheckCheck className="size-4" aria-hidden="true" />
          Ver pedidos culminados
        </Link>
      </Button>
    </CardContent>
  </Card>
);

const SignalsPanel = ({ data }) => {
  if (data.kind === "finanzas") {
    const critical = data.critical;
    return (
      <Card className="h-full gap-0 py-0">
        <SectionHeading
          action={
            <Badge variant={critical?.length ? "destructive" : "secondary"}>
              {critical === null ? "—" : critical.length}
            </Badge>
          }
        >
          Inventario crítico
        </SectionHeading>
        <CardContent className="px-5 py-4">
          {critical === null ? (
            <p className="text-sm text-muted-foreground">No se pudo cargar el inventario.</p>
          ) : critical.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCheck className="size-4 text-brand-soft" aria-hidden="true" />
              Todo el inventario está sobre el mínimo.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {critical.slice(0, 4).map((item) => (
                <li key={item.item_id} className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm text-foreground">{item.nombre}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {Number(item.stock_actual || 0)} / min {Number(item.stock_minimo || 0)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/dashboard/inventario-critico"
            className="mt-4 inline-block text-xs font-medium text-brand-soft underline-offset-4 hover:underline"
          >
            Revisar inventario crítico
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (data.kind === "cocina") {
    const low = data.low;
    return (
      <Card className="h-full gap-0 py-0">
        <SectionHeading
          action={
            <Badge variant={low?.length ? "outline" : "secondary"}>
              {low === null ? "—" : low.length}
            </Badge>
          }
        >
          Insumos bajos
        </SectionHeading>
        <CardContent className="px-5 py-4">
          {low === null ? (
            <p className="text-sm text-muted-foreground">
              No se pudo cargar el inventario de cocina.
            </p>
          ) : low.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCheck className="size-4 text-brand-soft" aria-hidden="true" />
              No hay insumos por debajo del mínimo.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {low.slice(0, 4).map((item) => (
                <li key={item.item_id} className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm text-foreground">{item.nombre}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {Number(item.stock_available || 0)} disponibles
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/dashboard/inventariochef"
            className="mt-4 inline-block text-xs font-medium text-brand-soft underline-offset-4 hover:underline"
          >
            Ver inventario resumido
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full gap-0 py-0">
      <SectionHeading>Reparto</SectionHeading>
      <CardContent className="px-5 py-4">
        <p className="text-sm leading-6 text-muted-foreground">
          El módulo de entregas se activará cuando estén listos el guardado de
          direcciones y el mapa guiado.
        </p>
        <Link
          to="/dashboard/pedidos-culminados"
          className="mt-3 inline-block text-xs font-medium text-brand-soft underline-offset-4 hover:underline"
        >
          Ver pedidos culminados
        </Link>
      </CardContent>
    </Card>
  );
};

const QuickActions = ({ items }) => (
  <Card className="h-full gap-0 py-0">
    <SectionHeading>Accesos rápidos</SectionHeading>
    <CardContent className="grid gap-1 p-3 sm:grid-cols-2">
      {items.length === 0 ? (
        <p className="px-2 py-3 text-sm text-muted-foreground">
          Todavía no hay páginas asignadas a este rol. El módulo de reparto está en
          preparación.
        </p>
      ) : null}
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className="group flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-accent/70"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-soft transition-colors group-hover:bg-brand group-hover:text-white">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{item.label}</span>
              <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                {item.description}
              </span>
            </span>
          </Link>
        );
      })}
    </CardContent>
  </Card>
);

const TopProducts = ({ top }) => {
  const max = Number(top?.[0]?.total_sold || 0) || 1;

  return (
    <Card className="h-full gap-0 py-0">
      <SectionHeading>Más vendidos</SectionHeading>
      <CardContent className="px-5 py-4">
        {top === null ? (
          <p className="text-sm text-muted-foreground">No se pudo cargar la rotación.</p>
        ) : top.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay ventas registradas.</p>
        ) : (
          <ul className="space-y-3">
            {top.slice(0, 4).map((product) => (
              <li key={product.product_id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm text-foreground">{product.nombre}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {Number(product.total_sold || 0)} vendidos
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-brand/80"
                    style={{
                      width: `${Math.max(
                        6,
                        Math.round((Number(product.total_sold || 0) / max) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

const FinanceActivity = ({ rows }) => {
  if (rows.length === 0) {
    return (
      <p className="px-5 py-6 text-sm text-muted-foreground">
        No hay movimientos registrados este mes.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border/70">
      {rows.slice(0, 5).map((row) => {
        const isIncome = row.source_type === "income";
        const title = row.reference || row.order_number || row.cost_name || "Movimiento";
        const detail = row.customer_name || row.employee_name || row.supplier_name || "Sin detalle";
        return (
          <li
            key={`${row.source_type}-${row.source_entity}-${row.source_id}`}
            className="flex items-center gap-3 px-5 py-3"
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                isIncome ? "bg-brand/10 text-brand-soft" : "bg-muted text-foreground/70"
              )}
            >
              {isIncome ? (
                <ArrowDownLeft className="size-4" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="size-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {detail} · {formatDateTime(row.record_date)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-sm font-semibold tabular-nums text-foreground">
                {isIncome ? "+" : "−"} {formatMoney(row.total, row.currency)}
              </p>
              <p className="text-[11px] text-muted-foreground">{row.payment_status || "—"}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

const KitchenActivity = ({ orders }) => {
  if (orders === null) {
    return (
      <p className="px-5 py-6 text-sm text-muted-foreground">
        No se pudo cargar la cola de pedidos.
      </p>
    );
  }

  if (orders.length === 0) {
    return (
      <p className="px-5 py-6 text-sm text-muted-foreground">
        No hay pedidos pagados en espera. Buen momento para revisar la mise en place.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border/70">
      {orders.slice(0, 5).map((order) => (
        <li key={order.order_id} className="flex items-center gap-3 px-5 py-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground/70">
            <Package className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {order.order_number}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {Number(order.items_count || 0)} líneas · {formatDateTime(order.created_at)}
            </p>
          </div>
          <Badge variant="outline" className="shrink-0 border-border/80 text-muted-foreground">
            {order.kitchen_status}
          </Badge>
        </li>
      ))}
    </ul>
  );
};

const RecentActivity = ({ data }) => {
  const isFinance = data.kind === "finanzas";
  const rows = isFinance ? data.rows : data.pending ?? [];

  return (
    <Card className="gap-0 py-0">
      <SectionHeading
        action={
          <Link
            to={isFinance ? "/dashboard/facturas" : "/dashboard/pedidos-pendientes"}
            className="text-xs font-medium text-brand-soft underline-offset-4 hover:underline"
          >
            Ver todo
          </Link>
        }
      >
        {isFinance ? "Actividad reciente" : "Pedidos en espera"}
      </SectionHeading>
      {isFinance ? <FinanceActivity rows={rows} /> : <KitchenActivity orders={data.pending} />}
    </Card>
  );
};

const Inicio = () => {
  const { user } = useAuth();
  const role = Number(user?.role ?? user?.rol ?? 0);
  const menu = getDashboardMenu(role);
  const { loading, error, partialError, data, reload } = useDashboardSummary(role, user);

  const quickItems = (menu?.items ?? []).filter((item) => !item.end && !item.disabled);

  const statusLine = (() => {
    if (loading) return "Cargando el estado del turno…";
    if (error) return "No se pudo consultar el estado del turno.";
    if (!data) return "Panel listo.";
    if (data.kind === "finanzas") {
      const pendingCount = data.rows.filter(
        (row) => row.source_type === "income" && row.payment_status === "pendiente"
      ).length;
      const criticalCount = data.critical?.length ?? 0;
      return `${pendingCount} cobros en espera · ${criticalCount} insumos críticos`;
    }
    if (data.kind === "cocina") {
      return `${data.pending?.length ?? 0} en espera · ${data.mine?.length ?? 0} en cocina · ${
        data.delayed ?? 0
      } demorados`;
    }
    return "El módulo de reparto se activará cuando estén listos el guardado de direcciones y el mapa guiado.";
  })();

  return (
    <div className="space-y-6">
      <header className="space-y-2 rounded-2xl border border-border/70 bg-gradient-to-br from-wine via-wine/50 to-background/0 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="first-letter:uppercase">{formatFullDate()}</span>
          <span aria-hidden="true">·</span>
          <span>{menu?.label ?? "Sin rol asignado"}</span>
        </div>
        <h1 className="font-display text-3xl leading-tight font-normal tracking-tight text-foreground sm:text-4xl">
          {greetingForHour()}
          {firstName(user?.nombre) ? `, ${firstName(user.nombre)}` : ""}.
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{statusLine}</p>
      </header>

      <PartialBanner message={partialError} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading ? (
            <LoadingPanel />
          ) : error ? (
            <ErrorPanel message={error} onRetry={reload} />
          ) : data?.kind === "finanzas" ? (
            <FinancePanel data={data} />
          ) : data?.kind === "cocina" ? (
            <KitchenPanel data={data} />
          ) : (
            <DeliveryPanel />
          )}
        </div>
        <div>
          {loading ? (
            <LoadingPanel />
          ) : error ? null : (
            <SignalsPanel data={data} />
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className={data?.kind === "finanzas" ? "lg:col-span-2" : "lg:col-span-3"}>
          <QuickActions items={quickItems} />
        </div>
        {data?.kind === "finanzas" ? (
          <div>
            <TopProducts top={data.top} />
          </div>
        ) : null}
      </div>

      {!loading && !error && data?.kind !== "reparto" ? <RecentActivity data={data} /> : null}
    </div>
  );
};

export default Inicio;
