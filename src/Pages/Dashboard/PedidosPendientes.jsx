import { useEffect, useState } from "react";
import { AlertTriangle, ChefHat, Clock, Loader2, Package, Play } from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { useAuth } from "../../contexts/AuthContext";
import { formatDateTime, formatMoney, formatNumber, minutesSince } from "../../lib/format";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/Components/ui/dialog";

const fetchJson = async (url, options) => {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.error || `No se pudo completar la acción (${response.status})`);
  }
  return data;
};

const PedidosPendientes = () => {
  const { user } = useAuth();
  const chefUserId = Number(user?.user_id || user?.id || 0);

  const [pending, setPending] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [actionError, setActionError] = useState("");
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const [saving, setSaving] = useState(false);
  const [, setNowTick] = useState(0);

  useEffect(() => {
    if (!chefUserId) {
      setLoading(false);
      setError("Tu usuario no tiene un identificador válido de cocina.");
      return undefined;
    }

    const controller = new AbortController();

    const load = async () => {
      try {
        const [pendingData, mineData] = await Promise.all([
          fetchJson(
            `${API_BASE_URL}/chef_orders?action=pending&chef_user_id=${chefUserId}`,
            { signal: controller.signal }
          ),
          fetchJson(
            `${API_BASE_URL}/chef_orders?action=mine&chef_user_id=${chefUserId}`,
            { signal: controller.signal }
          ),
        ]);

        if (controller.signal.aborted) return;
        setPending(Array.isArray(pendingData.data) ? pendingData.data : []);
        setMine(Array.isArray(mineData.data) ? mineData.data : []);
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;
        setPending([]);
        setMine([]);
        setError(err.message || "Error de red");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [chefUserId, reloadKey]);

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const activeOrder = mine[0] ?? null;
  const hasActive = mine.length > 0;

  const openDetail = async (order) => {
    setSelectedOrder(order);
    setSelectedItems([]);
    setDetailError("");
    setActionError("");
    setConfirmAbandon(false);
    setDetailLoading(true);

    try {
      const data = await fetchJson(
        `${API_BASE_URL}/chef_orders?action=detail&order_id=${order.order_id}`
      );
      setSelectedOrder(data.data?.order ?? order);
      setSelectedItems(Array.isArray(data.data?.items) ? data.data.items : []);
    } catch (err) {
      setDetailError(err.message || "No se pudo cargar el detalle");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedOrder(null);
    setSelectedItems([]);
    setDetailError("");
    setActionError("");
    setConfirmAbandon(false);
  };

  const refreshLists = async () => {
    const [pendingData, mineData] = await Promise.all([
      fetchJson(`${API_BASE_URL}/chef_orders?action=pending&chef_user_id=${chefUserId}`),
      fetchJson(`${API_BASE_URL}/chef_orders?action=mine&chef_user_id=${chefUserId}`),
    ]);
    setPending(Array.isArray(pendingData.data) ? pendingData.data : []);
    setMine(Array.isArray(mineData.data) ? mineData.data : []);
  };

  const runAction = async (action, orderId) => {
    if (!chefUserId) return;
    setSaving(true);
    setActionError("");

    try {
      await fetchJson(`${API_BASE_URL}/chef_orders`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          action,
          chef_user_id: chefUserId,
          kitchen_notes: "",
        }),
      });

      await refreshLists();

      if (action === "assign") {
        await openDetail({ order_id: orderId, ...(pending.find((order) => order.order_id === orderId) || {}) });
      } else {
        closeDetail();
      }
    } catch (err) {
      setActionError(err.message || "No se pudo completar la acción");
    } finally {
      setSaving(false);
    }
  };

  const orderUnits = selectedItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const elapsed = selectedOrder?.assigned_at ? minutesSince(selectedOrder.assigned_at) : 0;
  const isDelayed = Boolean(selectedOrder?.assigned_at) && elapsed > 20;
  const selectedIsActive = selectedOrder?.kitchen_status === "en_cocina";

  const renderOrderCard = (order, mode) => {
    const isActive = mode === "active";
    const elapsedMinutes = order.assigned_at ? minutesSince(order.assigned_at) : 0;
    const delayed = isActive && elapsedMinutes > 20;

    return (
      <li
        key={order.order_id}
        className={`rounded-xl border bg-card p-4 transition-colors ${
          delayed ? "border-brand/40" : isActive ? "border-warning/40" : "border-border"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Orden #{order.order_number ?? order.order_id}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {order.customer_name || "Cliente"} · {formatDateTime(order.created_at)}
            </p>
          </div>
          <StatusPill tone={isActive ? (delayed ? "danger" : "warning") : "neutral"}>
            {isActive ? (delayed ? "Demorada" : "En trabajo") : "Pendiente"}
          </StatusPill>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>{Number(order.items_count || 0)} comidas distintas</span>
          <span>{Number(order.total_items || 0)} unidades</span>
          {isActive ? <span>Hace {elapsedMinutes} min</span> : null}
        </div>

        <div className="mt-3 flex items-center justify-end gap-2">
          {isActive ? (
            <Button type="button" size="sm" variant="outline" onClick={() => openDetail(order)}>
              Ver orden
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => runAction("assign", order.order_id)}
              disabled={saving || hasActive}
              title={hasActive ? "Terminá o abandoná tu orden activa primero" : undefined}
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="size-4" aria-hidden="true" />
              )}
              Tomar orden
            </Button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pedidos pendientes"
        description="Tomá una orden para empezar a cocinar, seguí el tiempo transcurrido y marcala como culminada al despachar."
        meta="Cocina"
        actions={
          <StatusPill tone={activeOrder ? "warning" : pending.length ? "brand" : "success"}>
            {activeOrder ? "Turno en curso" : `${pending.length} por tomar`}
          </StatusPill>
        }
      />

      {activeOrder ? (
        <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground" role="status">
          <Clock className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            Tenés una orden activa (#{activeOrder.order_number ?? activeOrder.order_id}). Culminala o
            abandonala antes de tomar otra.
          </p>
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Cargando pedidos pendientes…" rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-4">
          {mine.length > 0 ? (
            <Panel
              title="En trabajo"
              description="Pedidos que ya tomaste y están en cocina."
              action={<StatusPill tone="warning">{mine.length}</StatusPill>}
              contentClassName="p-3"
            >
              <ul className="grid gap-2 lg:grid-cols-2">{mine.map((order) => renderOrderCard(order, "active"))}</ul>
            </Panel>
          ) : null}

          <Panel
            title="Disponibles para tomar"
            description={
              hasActive
                ? "Terminá tu orden activa para habilitar las demás."
                : "Órdenes pagadas que todavía no tienen cocinero asignado."
            }
            action={<StatusPill tone={pending.length ? "brand" : "neutral"}>{pending.length}</StatusPill>}
            contentClassName="p-3"
          >
            {pending.length === 0 ? (
              <EmptyState
                icon={ChefHat}
                title="No hay pedidos pendientes"
                description="Todas las órdenes pagadas ya están en cocina o fueron despachadas."
              />
            ) : (
              <ul className="grid gap-2 lg:grid-cols-2">
                {pending.map((order) => renderOrderCard(order, "pending"))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => {
          if (!open) closeDetail();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card font-sans sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              Orden #{selectedOrder?.order_number ?? selectedOrder?.order_id}
            </DialogTitle>
            <DialogDescription className="leading-6">
              {selectedOrder?.customer_name || "Cliente"} · {selectedOrder?.kitchen_status || "Sin estado"}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <LoadingState label="Cargando detalle del pedido…" rows={4} />
          ) : detailError ? (
            <ErrorState message={detailError} />
          ) : (
            <div className="space-y-4">
              {selectedIsActive ? (
                <div
                  className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
                    isDelayed
                      ? "border-brand/25 bg-brand/[0.06] text-foreground"
                      : "border-warning/30 bg-warning/10 text-warning"
                  }`}
                  role="status"
                >
                  <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-medium">
                      {isDelayed ? `Demora de ${elapsed} minutos` : `En cocina desde hace ${elapsed} minutos`}
                    </p>
                    <p className="mt-0.5 text-xs opacity-80">
                      {isDelayed
                        ? "El cliente ya fue notificado automáticamente por la demora."
                        : "Al superar los 20 minutos se avisa automáticamente al cliente."}
                    </p>
                  </div>
                </div>
              ) : null}

              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Estado", value: selectedOrder?.kitchen_status },
                  { label: "Pedido", value: formatDateTime(selectedOrder?.created_at) },
                  { label: "Comidas", value: selectedOrder?.items_count ?? selectedItems.length },
                  { label: "Unidades", value: orderUnits },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg bg-muted/50 p-3">
                    <dt className="text-[11px] text-muted-foreground">{item.label}</dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">{item.value ?? "—"}</dd>
                  </div>
                ))}
              </dl>

              {selectedOrder?.total ? (
                <div className="flex items-baseline justify-between rounded-lg border border-border/70 px-4 py-3">
                  <span className="text-xs text-muted-foreground">Total del pedido</span>
                  <span className="text-lg font-semibold tabular-nums text-foreground">
                    {formatMoney(selectedOrder.total, selectedOrder.currency || "USD")}
                  </span>
                </div>
              ) : null}

              <div>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Package className="size-4 text-brand-soft" aria-hidden="true" />
                  Comidas a preparar
                </h3>
                {selectedItems.length === 0 ? (
                  <p className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                    Esta orden no tiene ítems registrados.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
                    {selectedItems.map((item) => (
                      <li
                        key={item.order_item_id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <span className="text-sm text-foreground">{item.product_name}</span>
                        <span className="text-sm tabular-nums text-muted-foreground">
                          {formatNumber(item.quantity, {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}{" "}
                          × {formatMoney(item.unit_price, selectedOrder?.currency || "USD")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {actionError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/[0.05] px-4 py-3 text-sm text-destructive"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{actionError}</span>
                </div>
              ) : null}

              {selectedIsActive ? (
                confirmAbandon ? (
                  <div className="rounded-lg border border-brand/25 bg-brand/[0.04] p-4">
                    <p className="text-sm font-medium text-foreground">
                      ¿Devolver la orden a pendientes?
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Otro cocinero va a poder tomarla y se reinicia el tiempo de cocina.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmAbandon(false)}
                        disabled={saving}
                      >
                        Seguir cocinando
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => runAction("abandon", selectedOrder.order_id)}
                        disabled={saving}
                      >
                        Sí, abandonar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <DialogFooter className="gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmAbandon(true)}
                      disabled={saving}
                    >
                      Abandonar
                    </Button>
                    <Button
                      type="button"
                      onClick={() => runAction("complete", selectedOrder.order_id)}
                      disabled={saving}
                    >
                      {saving ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ChefHat className="size-4" aria-hidden="true" />
                      )}
                      Marcar culminada
                    </Button>
                  </DialogFooter>
                )
              ) : (
                <DialogFooter className="gap-2">
                  <Button
                    type="button"
                    onClick={() => runAction("assign", selectedOrder.order_id)}
                    disabled={saving || hasActive}
                  >
                    {saving ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Play className="size-4" aria-hidden="true" />
                    )}
                    Tomar orden
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PedidosPendientes;
