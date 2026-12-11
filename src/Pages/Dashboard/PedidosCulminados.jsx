import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCheck, ClipboardList, MapPin, Package, Search } from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { useAuth } from "../../contexts/AuthContext";
import { formatDateTime, formatMoney, formatNumber } from "../../lib/format";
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

const FILTERS = [
  { value: "todos", label: "Todos" },
  { value: "cocinado", label: "Cocinado" },
  { value: "entregado", label: "Entregado" },
];

const statusTone = (status) => (status === "entregado" ? "success" : "warning");

const PedidosCulminados = () => {
  const { user } = useAuth();
  const role = Number(user?.role ?? user?.rol ?? 0);
  const chefUserId = Number(user?.user_id || user?.id || 0);
  const isChef = role === 2;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(isChef);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("todos");
  const [search, setSearch] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    if (!isChef) return undefined;
    if (!chefUserId) {
      setLoading(false);
      setError("Tu usuario no tiene un identificador válido de cocina.");
      return undefined;
    }

    const controller = new AbortController();

    const load = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/chef_orders?action=completed&chef_user_id=${chefUserId}`,
          { signal: controller.signal }
        );
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) {
          throw new Error(data?.error || "No se pudieron cargar los pedidos");
        }
        setOrders(Array.isArray(data.data) ? data.data : []);
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;
        setOrders([]);
        setError(err.message || "Error de red");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [isChef, chefUserId, reloadKey]);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const openDetail = async (order) => {
    setSelectedOrder({ ...order, order_id: order.order_id });
    setSelectedItems([]);
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/chef_orders?action=detail&order_id=${order.order_id}`
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "No se pudo cargar el detalle");
      }
      setSelectedOrder(data.data?.order ?? order);
      setSelectedItems(Array.isArray(data.data?.items) ? data.data.items : []);
    } catch (err) {
      setDetailError(err.message || "Error de red");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedOrder(null);
    setSelectedItems([]);
    setDetailError("");
    setDetailLoading(false);
  };

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesFilter = filter === "todos" || order.kitchen_status === filter;
      const matchesSearch =
        !term ||
        String(order.order_number ?? order.order_id ?? "").toLowerCase().includes(term) ||
        String(order.customer_name ?? "").toLowerCase().includes(term);
      return matchesFilter && matchesSearch;
    });
  }, [orders, filter, search]);

  const totalUnits = visibleOrders.reduce(
    (sum, order) => sum + Number(order.total_items || 0),
    0
  );

  if (!isChef) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Pedidos culminados"
          description="Historial de pedidos entregados y su detalle."
          meta="Reparto"
        />
        <Panel contentClassName="p-0">
          <EmptyState
            icon={MapPin}
            title="El historial de entregas estará disponible pronto"
            description="Cuando se active el módulo de reparto, acá vas a ver cada entrega con su dirección y el recorrido realizado."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/dashboard">Volver al inicio</Link>
              </Button>
            }
          />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pedidos culminados"
        description="Órdenes que ya pasaron por cocina. Consultá qué se preparó, cuándo y en qué cantidad."
        meta="Cocina"
        actions={
          <StatusPill tone={orders.length ? "success" : "neutral"}>
            {orders.length} órdenes
          </StatusPill>
        }
      />

      {loading ? (
        <LoadingState label="Cargando pedidos culminados…" rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : orders.length === 0 ? (
        <Panel contentClassName="p-0">
          <EmptyState
            icon={CheckCheck}
            title="Todavía no hay pedidos culminados"
            description="Cuando marques pedidos como cocinados o entregados, van a aparecer acá."
          />
        </Panel>
      ) : (
        <Panel
          title="Historial de cocina"
          description={search || filter !== "todos" ? `${visibleOrders.length} de ${orders.length} órdenes` : "Ordenadas por la hora de cocinado más reciente."}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar orden o cliente"
                  className="h-8 w-48 pl-8 text-xs"
                  aria-label="Buscar pedidos culminados"
                />
              </div>
              <div className="flex rounded-lg border border-border p-0.5" role="group" aria-label="Filtrar por estado">
                {FILTERS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFilter(option.value)}
                    aria-pressed={filter === option.value}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      filter === option.value
                        ? "bg-brand text-white"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          }
          contentClassName="p-0"
        >
          {visibleOrders.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No hay coincidencias"
              description="Probá con otro número de orden, otro cliente o quitá el filtro de estado."
            />
          ) : (
            <>
              <ul className="divide-y divide-border/60">
                {visibleOrders.map((order) => (
                  <li key={order.order_id}>
                    <button
                      type="button"
                      onClick={() => openDetail(order)}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand-soft">
                        <ClipboardList className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          Orden #{order.order_number ?? order.order_id}
                          {order.customer_name ? ` · ${order.customer_name}` : ""}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {formatDateTime(order.cooked_at || order.assigned_at || order.created_at)} ·{" "}
                          {Number(order.items_count || 0)} comidas · {Number(order.total_items || 0)} unidades
                        </span>
                      </span>
                      <StatusPill tone={statusTone(order.kitchen_status)} className="shrink-0">
                        {order.kitchen_status}
                      </StatusPill>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/30 px-5 py-2.5 text-xs text-muted-foreground">
                <span>{visibleOrders.length} órdenes visibles</span>
                <span>{formatNumber(totalUnits, { minimumFractionDigits: 0, maximumFractionDigits: 0 })} unidades en total</span>
              </div>
            </>
          )}
        </Panel>
      )}

      <Dialog open={Boolean(selectedOrder)} onOpenChange={(open) => (!open ? closeDetail() : null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card font-sans sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              Orden #{selectedOrder?.order_number ?? selectedOrder?.order_id}
            </DialogTitle>
            <DialogDescription className="leading-6">
              {selectedOrder?.customer_name || "Cliente"} ·{" "}
              {selectedOrder?.kitchen_status || "Sin estado"}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <LoadingState label="Cargando detalle del pedido…" rows={4} />
          ) : detailError ? (
            <ErrorState message={detailError} />
          ) : (
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Estado", value: selectedOrder?.kitchen_status },
                  { label: "Cocinado", value: formatDateTime(selectedOrder?.cooked_at) },
                  { label: "Comidas", value: selectedOrder?.items_count ?? selectedItems.length },
                  {
                    label: "Unidades",
                    value: selectedItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
                  },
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
                  Comidas preparadas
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
                          {Number(item.quantity || 0)} × {formatMoney(item.unit_price, selectedOrder?.currency || "USD")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PedidosCulminados;
