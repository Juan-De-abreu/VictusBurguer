import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, History, Loader2, Package, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { formatDateTime, formatNumber } from "../../lib/format";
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
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";

const EMPTY_FORM = {
  movement_type: "in",
  quantity: "1",
  reference_type: "manual",
  reference_id: "0",
  notes: "",
};

const EMPTY_FILTERS = {
  search: "",
  status: "all",
  type: "all",
};

const MOVEMENT_OPTIONS = [
  { value: "in", label: "Entrada", help: "Suma unidades al stock disponible." },
  { value: "out", label: "Salida", help: "Descuenta unidades del stock disponible." },
  { value: "reserve", label: "Reservar", help: "Aparta unidades para producción." },
  { value: "release", label: "Liberar", help: "Devuelve unidades reservadas al disponible." },
  { value: "adjust", label: "Ajuste", help: "Corrige el stock sumando la cantidad indicada." },
];

const normalizeItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getEstado = (item) => {
  const disponible = Number(item.stock_available || 0);
  const min = Number(item.stock_min || 0);
  if (disponible <= 0) return { text: "Agotado", tone: "danger" };
  if (min > 0 && disponible <= min) return { text: "Urgente", tone: "warning" };
  return { text: "Normal", tone: "success" };
};

const formatQty = (value) =>
  formatNumber(value, { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const DetailRow = ({ label, children }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-border/60 py-2 last:border-0">
    <dt className="text-xs text-muted-foreground">{label}</dt>
    <dd className="text-right text-sm text-foreground">{children ?? "—"}</dd>
  </div>
);

const Inventario = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const [selectedItem, setSelectedItem] = useState(null);
  const [movements, setMovements] = useState([]);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementsError, setMovementsError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  const loadItems = useCallback(async (signal) => {
    try {
      const params = new URLSearchParams();
      if (filters.search.trim()) params.append("search", filters.search.trim());
      if (filters.status !== "all") params.append("status", filters.status);
      if (filters.type !== "all") params.append("type", filters.type);

      const response = await fetch(`${API_BASE_URL}/inventory?${params.toString()}`, { signal });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "No se pudo cargar el inventario");
      }
      setItems(normalizeItems(data));
      setError("");
    } catch (err) {
      if (err.name === "AbortError") return;
      setItems([]);
      setError(err.message || "Error de red");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      loadItems(controller.signal);
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadItems, reloadKey]);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const loadMovements = async (itemId) => {
    setMovementsLoading(true);
    setMovementsError("");
    try {
      const [movementsResponse, itemResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/inventory?item_id=${itemId}&movements=1`),
        fetch(`${API_BASE_URL}/inventory?item_id=${itemId}`),
      ]);
      const data = await movementsResponse.json().catch(() => null);
      const itemData = await itemResponse.json().catch(() => null);
      if (!movementsResponse.ok || !data?.success) {
        throw new Error(data?.error || "No se pudo cargar el historial");
      }
      if (itemData?.success && itemData.data && !Array.isArray(itemData.data)) {
        setSelectedItem(itemData.data);
      }
      setMovements(normalizeItems(data.data));
    } catch (err) {
      setMovements([]);
      setMovementsError(err.message || "Error de red");
    } finally {
      setMovementsLoading(false);
    }
  };

  const openDetail = (item) => {
    setSelectedItem(item);
    setMovements([]);
    setMovementsError("");
    setForm(EMPTY_FORM);
    setActionFeedback(null);
    loadMovements(item.item_id);
  };

  const closeDetail = () => {
    setSelectedItem(null);
    setMovements([]);
    setMovementsError("");
    setForm(EMPTY_FORM);
    setActionFeedback(null);
  };

  const submitMovement = async (event) => {
    event.preventDefault();
    if (!selectedItem) return;

    const quantity = Number(form.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setActionFeedback({ type: "error", text: "La cantidad debe ser mayor que cero." });
      return;
    }

    setSaving(true);
    setActionFeedback(null);

    try {
      const response = await fetch(`${API_BASE_URL}/inventory?action=create_movement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: selectedItem.item_id,
          movement_type: form.movement_type,
          quantity,
          reference_type: form.reference_type.trim() || "manual",
          reference_id: Number(form.reference_id || 0),
          notes: form.notes.trim(),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "No se pudo registrar el movimiento");
      }

      setForm(EMPTY_FORM);
      setActionFeedback({ type: "success", text: "Movimiento registrado y stock actualizado." });
      setReloadKey((key) => key + 1);
      await loadMovements(selectedItem.item_id);
    } catch (err) {
      setActionFeedback({ type: "error", text: err.message || "Error de red" });
    } finally {
      setSaving(false);
    }
  };

  const stats = useMemo(() => {
    let urgente = 0;
    let agotado = 0;

    items.forEach((item) => {
      const disponible = Number(item.stock_available || 0);
      const min = Number(item.stock_min || 0);
      if (disponible <= 0) agotado++;
      else if (min > 0 && disponible <= min) urgente++;
    });

    return {
      total: items.length,
      urgente,
      agotado,
      normal: Math.max(items.length - urgente - agotado, 0),
    };
  }, [items]);

  const movementHelp = MOVEMENT_OPTIONS.find((option) => option.value === form.movement_type)?.help;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventario"
        description="Stock de ingredientes e instrumentos con alertas según el mínimo configurado. Registrá entradas, salidas y ajustes."
        meta="Administración"
        actions={
          <>
            <StatusPill tone={stats.agotado ? "danger" : stats.urgente ? "warning" : "success"}>
              {stats.agotado + stats.urgente} alertas
            </StatusPill>
            <Button type="button" variant="outline" size="sm" onClick={reload} disabled={loading}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Actualizar
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[
          { label: "Ítems en la vista", value: stats.total, tone: "text-foreground" },
          { label: "Normales", value: stats.normal, tone: "text-success" },
          { label: "Urgentes", value: stats.urgente, tone: "text-warning" },
          { label: "Agotados", value: stats.agotado, tone: "text-brand-soft" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card px-4 py-3">
            <p className={`font-display text-2xl leading-none tabular-nums ${stat.tone}`}>
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <Panel
        title="Filtros"
        description="La búsqueda se aplica automáticamente al dejar de escribir."
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setFilters(EMPTY_FILTERS)}
            disabled={
              !filters.search && filters.status === "all" && filters.type === "all"
            }
          >
            Limpiar
          </Button>
        }
        contentClassName="p-4"
      >
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={filters.search}
              onChange={(event) =>
                setFilters((previous) => ({ ...previous, search: event.target.value }))
              }
              placeholder="Buscar insumo o instrumento"
              aria-label="Buscar en el inventario"
              className="pl-8"
            />
          </div>
          <select
            value={filters.status}
            onChange={(event) =>
              setFilters((previous) => ({ ...previous, status: event.target.value }))
            }
            aria-label="Filtrar por estado del stock"
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="all">Todos los estados</option>
            <option value="ok">Normal</option>
            <option value="low">Urgente</option>
            <option value="out">Agotado</option>
          </select>
          <select
            value={filters.type}
            onChange={(event) =>
              setFilters((previous) => ({ ...previous, type: event.target.value }))
            }
            aria-label="Filtrar por tipo de ítem"
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="all">Todos los tipos</option>
            <option value="ingrediente">Ingredientes</option>
            <option value="instrumento">Instrumentos</option>
          </select>
        </div>
      </Panel>

      <Panel
        title="Stock actual"
        description={`${items.length} ítems según los filtros aplicados.`}
        contentClassName="p-0"
      >
        {loading ? (
          <div className="px-5 py-4">
            <LoadingState label="Cargando inventario…" rows={6} />
          </div>
        ) : error ? (
          <div className="px-5 py-4">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No hay ítems que coincidan"
            description="Probá con otra búsqueda o quitá los filtros de estado y tipo."
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => setFilters(EMPTY_FILTERS)}>
                Limpiar filtros
              </Button>
            }
          />
        ) : (
          <>
            <div className="divide-y divide-border/60 md:hidden">
              {items.map((item) => {
                const estado = getEstado(item);
                return (
                  <button
                    key={item.item_id}
                    type="button"
                    onClick={() => openDetail(item)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground/70">
                      <Package className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {item.nombre || "Sin nombre"}
                        </span>
                        <StatusPill tone={estado.tone}>{estado.text}</StatusPill>
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Disponible {formatQty(item.stock_available)} {item.unit || "unid"} · mínimo{" "}
                        {formatQty(item.stock_min)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="hidden w-full overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Nombre</th>
                    <th className="px-4 py-3 font-medium">Tipo</th>
                    <th className="px-4 py-3 font-medium">Unidad</th>
                    <th className="px-4 py-3 text-right font-medium">Disponible</th>
                    <th className="px-4 py-3 text-right font-medium">Reservado</th>
                    <th className="px-4 py-3 text-right font-medium">Mínimo</th>
                    <th className="px-4 py-3 text-right font-medium">Máximo</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 text-right font-medium">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {items.map((item) => {
                    const estado = getEstado(item);
                    return (
                      <tr key={item.item_id} className="transition-colors hover:bg-muted/40">
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{item.nombre || "Sin nombre"}</p>
                          <p className="max-w-[280px] truncate text-xs text-muted-foreground">
                            {item.descripcion || "Sin descripción"}
                          </p>
                        </td>
                        <td className="px-4 py-3 capitalize text-muted-foreground">
                          {item.tipo || "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{item.unit || "unidad"}</td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                          {formatQty(item.stock_available)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {formatQty(item.stock_reserved)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {formatQty(item.stock_min)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {formatQty(item.stock_max)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill tone={estado.tone}>{estado.text}</StatusPill>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => openDetail(item)}
                          >
                            Ver
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      <Dialog open={Boolean(selectedItem)} onOpenChange={(open) => (!open ? closeDetail() : null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-card font-sans sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              {selectedItem?.nombre}
            </DialogTitle>
            <DialogDescription className="leading-6">
              {selectedItem?.tipo || "Sin tipo"} · {selectedItem?.unit || "unidad"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-lg border border-border/70">
                <div className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5">
                  <SlidersHorizontal className="size-4 text-brand-soft" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-foreground">Resumen del ítem</h3>
                </div>
                <dl className="px-4 py-2">
                  <DetailRow label="Disponible">{formatQty(selectedItem?.stock_available)}</DetailRow>
                  <DetailRow label="Reservado">{formatQty(selectedItem?.stock_reserved)}</DetailRow>
                  <DetailRow label="Mínimo">{formatQty(selectedItem?.stock_min)}</DetailRow>
                  <DetailRow label="Máximo">{formatQty(selectedItem?.stock_max)}</DetailRow>
                </dl>
              </div>

              <form onSubmit={submitMovement} className="space-y-3 rounded-lg border border-border/70 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Registrar movimiento</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">{movementHelp}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="movement-type">Tipo de movimiento</Label>
                    <select
                      id="movement-type"
                      value={form.movement_type}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, movement_type: event.target.value }))
                      }
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {MOVEMENT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="movement-quantity">Cantidad</Label>
                    <Input
                      id="movement-quantity"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={form.quantity}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, quantity: event.target.value }))
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="movement-reference">Referencia</Label>
                    <Input
                      id="movement-reference"
                      value={form.reference_type}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, reference_type: event.target.value }))
                      }
                      placeholder="manual, orden, factura…"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="movement-reference-id">ID de referencia</Label>
                    <Input
                      id="movement-reference-id"
                      type="number"
                      min="0"
                      value={form.reference_id}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, reference_id: event.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="movement-notes">Observaciones</Label>
                  <textarea
                    id="movement-notes"
                    value={form.notes}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, notes: event.target.value }))
                    }
                    className="min-h-[70px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    placeholder="Motivo del movimiento (opcional)"
                  />
                </div>

                {actionFeedback ? (
                  <div
                    role={actionFeedback.type === "error" ? "alert" : "status"}
                    className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                      actionFeedback.type === "error"
                        ? "border-destructive/25 bg-destructive/[0.05] text-destructive"
                        : "border-success/30 bg-success/10 text-success"
                    }`}
                  >
                    {actionFeedback.type === "error" ? (
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{actionFeedback.text}</span>
                  </div>
                ) : null}

                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                  )}
                  {saving ? "Guardando…" : "Registrar movimiento"}
                </Button>
              </form>
            </div>

            <div className="rounded-lg border border-border/70">
              <div className="flex items-center gap-2 border-b border-border/60 px-4 py-2.5">
                <History className="size-4 text-brand-soft" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-foreground">Historial de movimientos</h3>
              </div>
              <div className="p-2">
                {movementsLoading ? (
                  <LoadingState label="Cargando movimientos…" rows={4} />
                ) : movementsError ? (
                  <ErrorState message={movementsError} />
                ) : movements.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="Sin movimientos"
                    description="Este ítem todavía no registra entradas, salidas ni ajustes."
                  />
                ) : (
                  <ul className="max-h-[420px] divide-y divide-border/60 overflow-y-auto">
                    {movements.map((movement, index) => (
                      <li
                        key={movement.movement_id ?? `${movement.created_at}-${index}`}
                        className="px-2 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs capitalize text-foreground">
                            {MOVEMENT_OPTIONS.find((option) => option.value === movement.movement_type)?.label ||
                              movement.movement_type}
                          </span>
                          <span className="text-sm font-semibold tabular-nums text-foreground">
                            {formatQty(movement.quantity)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span>{formatDateTime(movement.created_at)}</span>
                          <span>
                            {movement.reference_type || "manual"} #{movement.reference_id ?? 0}
                          </span>
                        </div>
                        {movement.notes ? (
                          <p className="mt-1 text-xs text-muted-foreground">{movement.notes}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inventario;
