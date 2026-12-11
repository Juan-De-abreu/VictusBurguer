import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Package,
  RefreshCw,
  Salad,
  TrendingDown,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { formatDate, formatDateTime, formatNumber, getRecentRange } from "../../lib/format";
import PageHeader from "../../Components/dashboard/PageHeader";
import Panel from "../../Components/dashboard/Panel";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatusPill,
} from "../../Components/dashboard/States";
import { Button } from "@/Components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/Components/ui/dialog";

const IMAGE_BASE_URL = API_BASE_URL.replace("/api", "");

const fetchJson = async (url, signal) => {
  const response = await fetch(url, { signal });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.error || `No se pudo cargar (${response.status})`);
  }
  return data;
};

const safe = async (promise) => {
  try {
    return { data: await promise, error: null };
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    return { data: null, error: error?.message || "Error de red" };
  }
};

const stockTone = (estado) =>
  estado === "inexistente" ? "danger" : estado === "ok" ? "success" : "warning";

const ingredientTone = (estado) => {
  if (estado === "inexistente") return "danger";
  if (estado === "insuficiente") return "warning";
  if (estado === "critico") return "warning";
  return "success";
};

const severityTone = (severity) => {
  const value = String(severity || "").toLowerCase();
  if (["alta", "crítica", "critica", "grave"].includes(value)) return "danger";
  if (["media", "moderada"].includes(value)) return "warning";
  return "neutral";
};

const scrollToSection = (id) => {
  const element = document.getElementById(id);
  if (!element) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
};

const SummaryCard = ({ icon, label, value, onClick, target }) => {
  const Icon = icon;
  return (
    <button
      type="button"
      onClick={() => onClick(target)}
      className="group flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-brand/40 hover:bg-brand/[0.04] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-soft">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-xl leading-none tabular-nums text-foreground">
          {value === null ? "—" : value}
        </span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">{label}</span>
      </span>
    </button>
  );
};

const RowButton = ({ onClick, children, label }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
  >
    {children}
    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
  </button>
);

const EmptyLine = ({ children }) => (
  <p className="flex items-center gap-2 px-5 py-5 text-sm text-muted-foreground">
    <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />
    {children}
  </p>
);

const DetailRow = ({ label, children }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-border/60 py-2 last:border-0">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="text-right text-sm text-foreground">{children ?? "—"}</dd>
  </div>
);

const toNumber = (value) =>
  formatNumber(value, { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const Critico = () => {
  const [state, setState] = useState({ delays: null, stock: null, sales: null, complaints: null, ingredients: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [partialError, setPartialError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { from, to } = getRecentRange(7);
    const query = new URLSearchParams({ start_date: from, end_date: to });

    const load = async () => {
      try {
        const [delays, stock, sales, complaints, ingredients] = await Promise.all([
          safe(fetchJson(`${API_BASE_URL}/kitchen_delays_today?${query.toString()}`, controller.signal)),
          safe(fetchJson(`${API_BASE_URL}/inventory_critical`, controller.signal)),
          safe(fetchJson(`${API_BASE_URL}/menu_low_sales_today?${query.toString()}`, controller.signal)),
          safe(fetchJson(`${API_BASE_URL}/complaints_week?${query.toString()}`, controller.signal)),
          safe(fetchJson(`${API_BASE_URL}/product_ingredients_check`, controller.signal)),
        ]);

        if (controller.signal.aborted) return;

        const results = [delays, stock, sales, complaints, ingredients];
        const failed = results.filter((result) => result.error);

        if (failed.length === results.length) {
          throw new Error(failed[0].error);
        }

        setState({
          delays: delays.data?.data ?? null,
          stock: stock.data?.data ?? null,
          sales: sales.data?.data ?? null,
          complaints: complaints.data?.data ?? null,
          ingredients: ingredients.data?.data ?? null,
        });
        setError("");
        setPartialError(
          failed.length ? "Algunas secciones no se pudieron cargar. El resto está actualizado." : ""
        );
      } catch (err) {
        if (err?.name === "AbortError") return;
        setError(err?.message || "No se pudo cargar el panel crítico");
        setPartialError("");
        setState({ delays: null, stock: null, sales: null, complaints: null, ingredients: null });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [reloadKey]);

  const reload = () => {
    setLoading(true);
    setError("");
    setPartialError("");
    setReloadKey((key) => key + 1);
  };

  const counts = {
    delays: state.delays ? state.delays.reduce((sum, day) => sum + Number(day.delay_count || 0), 0) : null,
    stock: state.stock?.length ?? null,
    sales: state.sales?.length ?? null,
    complaints: state.complaints?.length ?? null,
    ingredients: state.ingredients?.length ?? null,
  };

  const renderBody = (list, content, emptyText) => {
    if (list === null) return <EmptyLine>No se pudo cargar esta sección.</EmptyLine>;
    if (list.length === 0) return <EmptyLine>{emptyText}</EmptyLine>;
    return <div className="divide-y divide-border/60">{content(list)}</div>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Panel crítico"
        description="Lo que necesita atención esta semana: demoras de cocina, stock, ventas bajas, quejas e ingredientes faltantes."
        meta="Últimos 7 días"
        actions={
          <>
            <StatusPill tone={error ? "danger" : "neutral"}>
              {loading ? "Actualizando…" : error ? "Sin datos" : "Datos al día"}
            </StatusPill>
            <Button type="button" variant="outline" size="sm" onClick={reload} disabled={loading}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Actualizar
            </Button>
          </>
        }
      />

      {partialError ? (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-foreground" role="status">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden="true" />
          <p>{partialError}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <SummaryCard icon={Clock} label="Tardanzas" value={counts.delays} target="tardanzas" onClick={scrollToSection} />
        <SummaryCard icon={Package} label="Stock crítico" value={counts.stock} target="inventario" onClick={scrollToSection} />
        <SummaryCard icon={TrendingDown} label="Ventas bajas" value={counts.sales} target="ventas" onClick={scrollToSection} />
        <SummaryCard icon={AlertTriangle} label="Quejas" value={counts.complaints} target="quejas" onClick={scrollToSection} />
        <SummaryCard icon={Salad} label="Ingredientes" value={counts.ingredients} target="ingredientes" onClick={scrollToSection} />
      </div>

      {loading ? (
        <LoadingState label="Cargando el panel crítico…" rows={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <section id="tardanzas" aria-labelledby="tardanzas-title" className="scroll-mt-24">
            <Panel
              title={<span id="tardanzas-title">Tardanzas de cocina</span>}
              description="Pedidos pagados que llevan más de 20 minutos sin despacharse."
              action={<StatusPill tone={counts.delays > 10 ? "danger" : "warning"}>{counts.delays ?? "—"}</StatusPill>}
              contentClassName="p-0"
            >
              {renderBody(state.delays, (list) =>
                list.map((day) => (
                  <RowButton
                    key={day.date}
                    onClick={() => setSelected({ type: "delay", item: day })}
                    label={`Ver detalle de tardanzas del ${formatDate(day.date)}`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-soft">
                      <Clock className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-foreground">{formatDate(day.date)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {Number(day.delay_count || 0)} pedidos demorados
                      </span>
                    </span>
                    <StatusPill tone={Number(day.delay_count || 0) > 10 ? "danger" : "warning"} className="shrink-0">
                      ~{Math.round(Number(day.avg_delay_minutes || 0))} min
                    </StatusPill>
                  </RowButton>
                )),
                "Sin tardanzas registradas esta semana."
              )}
            </Panel>
          </section>

          <section id="inventario" aria-labelledby="inventario-title" className="scroll-mt-24">
            <Panel
              title={<span id="inventario-title">Inventario crítico</span>}
              description="Insumos agotados o por debajo del mínimo."
              action={<StatusPill tone={counts.stock ? "danger" : "success"}>{counts.stock ?? "—"}</StatusPill>}
              contentClassName="p-0"
            >
              {renderBody(state.stock, (list) =>
                list.map((item) => (
                  <RowButton
                    key={item.item_id}
                    onClick={() => setSelected({ type: "stock", item })}
                    label={`Ver detalle de ${item.product_name}`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground/70">
                      <Package className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{item.product_name}</span>
                      <span className="block text-xs tabular-nums text-muted-foreground">
                        {toNumber(item.stock_actual)} disponibles · mínimo {toNumber(item.stock_minimo)}
                      </span>
                    </span>
                    <StatusPill tone={stockTone(item.estado)} className="shrink-0">
                      {item.estado === "inexistente" ? "Agotado" : "Crítico"}
                    </StatusPill>
                  </RowButton>
                )),
                "Todo el inventario está sobre el mínimo."
              )}
            </Panel>
          </section>

          <section id="ventas" aria-labelledby="ventas-title" className="scroll-mt-24">
            <Panel
              title={<span id="ventas-title">Ventas bajas</span>}
              description="Productos con una venta o menos en el período seleccionado."
              action={<StatusPill tone={counts.sales ? "warning" : "success"}>{counts.sales ?? "—"}</StatusPill>}
              contentClassName="p-0"
            >
              {renderBody(state.sales, (list) =>
                list.map((item, index) => (
                  <RowButton
                    key={`${item.product_id}-${item.date}-${index}`}
                    onClick={() => setSelected({ type: "sale", item })}
                    label={`Ver detalle de ${item.product_name}`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground/70">
                      <TrendingDown className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{item.product_name}</span>
                      <span className="block text-xs text-muted-foreground">{formatDate(item.date)}</span>
                    </span>
                    <StatusPill tone={Number(item.sales_count || 0) === 0 ? "neutral" : "warning"} className="shrink-0">
                      {Number(item.sales_count || 0)} vendidos
                    </StatusPill>
                  </RowButton>
                )),
                "Todos los productos tienen ventas normales."
              )}
            </Panel>
          </section>

          <section id="quejas" aria-labelledby="quejas-title" className="scroll-mt-24">
            <Panel
              title={<span id="quejas-title">Quejas y reportes</span>}
              description="Casos registrados por los clientes en la semana."
              action={<StatusPill tone={counts.complaints ? "danger" : "success"}>{counts.complaints ?? "—"}</StatusPill>}
              contentClassName="p-0"
            >
              {renderBody(state.complaints, (list) =>
                list.map((item) => (
                  <RowButton
                    key={item.complaint_id}
                    onClick={() => setSelected({ type: "complaint", item })}
                    label={`Ver queja de la orden ${item.order_number ?? item.order_id}`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-soft">
                      <AlertTriangle className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {item.complaint_type || "Reporte"} · Orden #{item.order_number ?? item.order_id}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.user_name || "Cliente sin nombre"} · {formatDateTime(item.created_at)}
                      </span>
                    </span>
                    <StatusPill tone={severityTone(item.severidad)} className="shrink-0">
                      {item.severidad || "Sin severidad"}
                    </StatusPill>
                  </RowButton>
                )),
                "Sin quejas registradas esta semana."
              )}
            </Panel>
          </section>

          <section id="ingredientes" aria-labelledby="ingredientes-title" className="scroll-mt-24">
            <Panel
              title={<span id="ingredientes-title">Ingredientes faltantes</span>}
              description="Productos del menú que no se pueden preparar con el stock actual."
              action={<StatusPill tone={counts.ingredients ? "warning" : "success"}>{counts.ingredients ?? "—"}</StatusPill>}
              contentClassName="p-0"
            >
              {renderBody(state.ingredients, (list) =>
                list.map((item, index) => (
                  <RowButton
                    key={`${item.product_id}-${item.item_id}-${index}`}
                    onClick={() => setSelected({ type: "ingredient", item })}
                    label={`Ver detalle de ${item.product_name}`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground/70">
                      <Salad className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{item.product_name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        Falta {item.ingredient_name} · {toNumber(item.quantity_required)} {item.ingredient_unit}
                      </span>
                    </span>
                    <StatusPill tone={ingredientTone(item.estado)} className="shrink-0">
                      {item.estado === "inexistente"
                        ? "Agotado"
                        : item.estado === "insuficiente"
                          ? "Insuficiente"
                          : "Crítico"}
                    </StatusPill>
                  </RowButton>
                )),
                "Todos los ingredientes están disponibles."
              )}
            </Panel>
          </section>
        </>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => (!open ? setSelected(null) : null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card font-sans sm:max-w-md">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl font-normal tracking-tight">
                  {selected.type === "delay"
                    ? `Tardanzas del ${formatDate(selected.item.date)}`
                    : selected.type === "stock"
                      ? selected.item.product_name
                      : selected.type === "sale"
                        ? selected.item.product_name
                        : selected.type === "complaint"
                          ? `Orden #${selected.item.order_number ?? selected.item.order_id}`
                          : selected.item.product_name}
                </DialogTitle>
                <DialogDescription className="leading-6">
                  {selected.type === "delay"
                    ? "Pedidos pagados que superaron los 20 minutos en cocina."
                    : selected.type === "stock"
                      ? "Detalle del insumo en el inventario."
                      : selected.type === "sale"
                        ? "Detalle de rotación del producto en la fecha indicada."
                        : selected.type === "complaint"
                          ? "Reporte enviado por el cliente."
                          : "Requerimiento del producto frente al stock del insumo."}
                </DialogDescription>
              </DialogHeader>

              <dl className="mt-2">
                {selected.type === "delay" ? (
                  <>
                    <DetailRow label="Pedidos demorados">{toNumber(selected.item.delay_count)}</DetailRow>
                    <DetailRow label="Promedio de retraso">
                      {Math.round(Number(selected.item.avg_delay_minutes || 0))} min
                    </DetailRow>
                  </>
                ) : selected.type === "stock" ? (
                  <>
                    <DetailRow label="Categoría">{selected.item.category || "Sin categoría"}</DetailRow>
                    <DetailRow label="Stock disponible">{toNumber(selected.item.stock_actual)}</DetailRow>
                    <DetailRow label="Mínimo">{toNumber(selected.item.stock_minimo)}</DetailRow>
                    <DetailRow label="En mano">{toNumber(selected.item.stock_on_hand)}</DetailRow>
                    <DetailRow label="Reservado">{toNumber(selected.item.stock_reserved)}</DetailRow>
                    <DetailRow label="Unidad">{selected.item.unit || "N/A"}</DetailRow>
                    <DetailRow label="Estado">
                      <StatusPill tone={stockTone(selected.item.estado)}>
                        {selected.item.estado === "inexistente" ? "Agotado" : "Crítico"}
                      </StatusPill>
                    </DetailRow>
                    <DetailRow label="Descripción">{selected.item.descripcion || "Sin descripción"}</DetailRow>
                  </>
                ) : selected.type === "sale" ? (
                  <>
                    <DetailRow label="Fecha">{formatDate(selected.item.date)}</DetailRow>
                    <DetailRow label="Ventas">{toNumber(selected.item.sales_count)}</DetailRow>
                    <DetailRow label="Precio">${toNumber(selected.item.precio)}</DetailRow>
                    <DetailRow label="Descuento">
                      {Number(selected.item.descuento || 0) > 0 ? `${selected.item.descuento}%` : "Sin descuento"}
                    </DetailRow>
                    <DetailRow label="Tendencia">{selected.item.is_trending ? "Sí" : "No"}</DetailRow>
                    <DetailRow label="Descripción">{selected.item.descripcion || "Sin descripción"}</DetailRow>
                    {selected.item.image_url ? (
                      <div className="pt-3">
                        <img
                          src={`${IMAGE_BASE_URL}${selected.item.image_url}`}
                          alt={selected.item.product_name}
                          className="h-40 w-full rounded-lg object-cover"
                          loading="lazy"
                        />
                      </div>
                    ) : null}
                  </>
                ) : selected.type === "complaint" ? (
                  <>
                    <DetailRow label="Tipo">{selected.item.complaint_type || "Sin tipo"}</DetailRow>
                    <DetailRow label="Descripción">{selected.item.descripcion || "Sin descripción"}</DetailRow>
                    <DetailRow label="Severidad">
                      <StatusPill tone={severityTone(selected.item.severidad)}>
                        {selected.item.severidad || "Sin severidad"}
                      </StatusPill>
                    </DetailRow>
                    <DetailRow label="Estado">{selected.item.estado || "Sin estado"}</DetailRow>
                    <DetailRow label="Fecha">{formatDateTime(selected.item.created_at)}</DetailRow>
                    <DetailRow label="Cliente">{selected.item.user_name || "Sin nombre"}</DetailRow>
                    <DetailRow label="Correo">{selected.item.user_email || "Sin correo"}</DetailRow>
                  </>
                ) : (
                  <>
                    <DetailRow label="Ingrediente">{selected.item.ingredient_name}</DetailRow>
                    <DetailRow label="Tipo">{selected.item.ingredient_type || "Sin tipo"}</DetailRow>
                    <DetailRow label="Requerido">
                      {toNumber(selected.item.quantity_required)} {selected.item.ingredient_unit}
                    </DetailRow>
                    <DetailRow label="Stock disponible">
                      {toNumber(selected.item.stock_actual)} {selected.item.ingredient_unit}
                    </DetailRow>
                    <DetailRow label="Stock mínimo">
                      {toNumber(selected.item.stock_min)} {selected.item.ingredient_unit}
                    </DetailRow>
                    <DetailRow label="Estado">
                      <StatusPill tone={ingredientTone(selected.item.estado)}>
                        {selected.item.estado === "inexistente"
                          ? "Agotado"
                          : selected.item.estado === "insuficiente"
                            ? "Insuficiente"
                            : "Crítico"}
                      </StatusPill>
                    </DetailRow>
                  </>
                )}
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarDays className="size-3.5" aria-hidden="true" />
        Datos calculados con las órdenes y el inventario actuales.
      </div>
    </div>
  );
};

export default Critico;
