import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCheck,
  ClipboardList,
  DollarSign,
  Package,
  Search,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { useAuth } from "../../contexts/AuthContext";
import { formatDateTime, formatMoney } from "../../lib/format";
import { calculateValenciaDelivery } from "../../lib/valenciaDelivery";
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

const FALLBACK_RATE = 900;

const fetchBcvRate = async () => {
  const res = await fetch(`${API_BASE_URL}/bcv_rate`, { credentials: "include" });
  if (!res.ok) throw new Error(`BCV API HTTP ${res.status}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "No se pudo obtener la tasa");
  return data.rate;
};

const normalizeCurrency = (rawCurrency) => {
  const val = String(rawCurrency || "USD").trim().toUpperCase();
  if (["VES", "BS", "BS.", "VEF", "BOLIVAR", "BOLIVARES", "BOLÍVAR", "BOLÍVARES"].includes(val)) {
    return "VES";
  }
  return "USD";
};

const getOrderRate = (order, fallbackRate = null) => {
  const rawRate =
    order?.exchange_rate ??
    order?.tasa_cambio ??
    order?.tasa ??
    order?.rate ??
    null;

  if (rawRate !== null && rawRate !== undefined && String(rawRate).trim() !== "") {
    const parsed = Number(rawRate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return fallbackRate ?? FALLBACK_RATE;
};

const getDriverEarning = (order, targetCurrency = null, bcvRate = null) => {
  if (!order) return 0;

  const baseCurrency = normalizeCurrency(
    order.currency ?? order.moneda ?? order.payment_currency ?? "USD"
  );
  const desiredCurrency = targetCurrency ? normalizeCurrency(targetCurrency) : baseCurrency;
  const rate = getOrderRate(order, bcvRate);

  const hasCoordsOrDistance = Boolean(
    (order.delivery_lat !== undefined && order.delivery_lat !== null && order.delivery_lat !== "") ||
      (order.delivery_lng !== undefined && order.delivery_lng !== null && order.delivery_lng !== "") ||
      (order.distance_km !== undefined && order.distance_km !== null && Number(order.distance_km) > 0)
  );

  const calcFromValencia = hasCoordsOrDistance
    ? calculateValenciaDelivery(
        order.delivery_lat,
        order.delivery_lng,
        desiredCurrency,
        rate
      )
    : null;

  let amount = 0;

  if (
    order.driver_earning !== undefined &&
    order.driver_earning !== null &&
    Number(order.driver_earning) > 0
  ) {
    amount = Number(order.driver_earning);
  } else if (
    order.delivery_fee !== undefined &&
    order.delivery_fee !== null &&
    Number(order.delivery_fee) > 0
  ) {
    amount = Number(order.delivery_fee);
  } else if (calcFromValencia && Number(calcFromValencia.deliveryFee) > 0) {
    return Number(calcFromValencia.deliveryFee);
  }

  if (amount <= 0) return 0;

  if (baseCurrency === "USD" && desiredCurrency === "VES") {
    return Number((amount * rate).toFixed(2));
  }

  if (baseCurrency === "VES" && desiredCurrency === "USD") {
    return Number((amount / rate).toFixed(2));
  }

  return Number(amount.toFixed(2));
};

const isCurrentMonth = (dateString) => {
  if (!dateString) return false;
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth()
  );
};

const PedidosCulminadosUber = () => {
  const { user } = useAuth();
  const currentUserId = Number(user?.user_id || user?.id || 0);

  const [bcvRate, setBcvRate] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [checkedItemIds, setCheckedItemIds] = useState({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    fetchBcvRate()
      .then((rate) => setBcvRate(rate))
      .catch(() => setBcvRate(null));
  }, []);

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false);
      setError("Tu usuario no tiene un identificador válido de repartidor.");
      return undefined;
    }

    const controller = new AbortController();

    const load = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/orders_clientes`, {
          signal: controller.signal,
          credentials: "include",
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || "No se pudieron cargar los pedidos culminados");
        }

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : [];

        const delivered = list
          .filter(
            (order) =>
              Number(order.driver_user_id || 0) === currentUserId &&
              String(order.kitchen_status || "").toLowerCase() === "entregado"
          )
          .sort((a, b) => {
            const dateA = new Date(
              a.updated_at || a.driver_assigned_at || a.created_at || 0
            ).getTime();
            const dateB = new Date(
              b.updated_at || b.driver_assigned_at || b.created_at || 0
            ).getTime();
            return dateB - dateA;
          });

        setOrders(delivered);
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
  }, [currentUserId, reloadKey]);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const openDetail = async (order) => {
    setSelectedOrder(order);
    setSelectedItems([]);
    setCheckedItemIds({});
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/order_items_clientes?order_id=${order.order_id}`,
        { credentials: "include" }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || "No se pudieron cargar los elementos de la entrega");
      }
      const items = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.items)
            ? data.items
            : [];
      setSelectedItems(items);
    } catch (err) {
      setDetailError(err.message || "Error de red");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedOrder(null);
    setSelectedItems([]);
    setCheckedItemIds({});
    setDetailError("");
    setDetailLoading(false);
  };

  const toggleItemCheck = (key) => {
    setCheckedItemIds((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const monthlyEarnings = useMemo(() => {
    const totals = { USD: 0, VES: 0 };
    orders.forEach((order) => {
      const dateRef =
        order.updated_at || order.driver_assigned_at || order.created_at;
      if (!isCurrentMonth(dateRef)) return;
      totals.USD += getDriverEarning(order, "USD", bcvRate);
      totals.VES += getDriverEarning(order, "VES", bcvRate);
    });
    return totals;
  }, [orders, bcvRate]);

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter((order) =>
      String(order.order_number ?? order.order_id ?? "")
        .toLowerCase()
        .includes(term)
    );
  }, [orders, search]);

  const checkedCount = selectedItems.filter(
    (item, idx) =>
      Boolean(checkedItemIds[item.order_item_id || `${item.product_id}-${idx}`])
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pedidos culminados"
        description="Historial de entregas completadas. Revisá los elementos entregados y tu ganancia por delivery."
        meta="Reparto"
        actions={
          <StatusPill tone={orders.length ? "success" : "neutral"}>
            {orders.length} entregas
          </StatusPill>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {["USD", "VES"].map((currency) => (
          <div
            key={currency}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Ganarás este mes ({currency})
              </p>
              <DollarSign
                className="size-4 text-brand-soft"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 font-display text-2xl leading-none tabular-nums text-foreground">
              {formatMoney(monthlyEarnings[currency], currency)}
            </p>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Suma de tus entregas culminadas en el mes actual.
            </p>
          </div>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Cargando pedidos culminados…" rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : orders.length === 0 ? (
        <Panel contentClassName="p-0">
          <EmptyState
            icon={CheckCheck}
            title="Todavía no tenés pedidos culminados"
            description="Cuando completes tus entregas, aparecerán acá junto con tu ganancia."
            action={
              <Button asChild size="sm">
                <Link to="/dashboard/pedidos-por-entregar">
                  Ver pedidos por entregar
                </Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <Panel
          title="Entregas culminadas"
          description={
            search
              ? `${visibleOrders.length} de ${orders.length} entregas`
              : "Abrí una entrega para confirmar que todos los elementos fueron entregados."
          }
          action={
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar número de orden"
                className="h-8 w-52 pl-8 text-xs"
                aria-label="Buscar pedidos culminados"
              />
            </div>
          }
          contentClassName="p-0"
        >
          {visibleOrders.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No hay coincidencias"
              description="Probá con otro número de orden."
            />
          ) : (
            <ul className="divide-y divide-border/60">
              {visibleOrders.map((order) => {
                const currency = normalizeCurrency(
                  order.currency ?? order.moneda ?? order.payment_currency ?? "USD"
                );
                const earning = getDriverEarning(order, currency, bcvRate);
                const earningBs = getDriverEarning(order, "VES", bcvRate);
                return (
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
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {formatDateTime(
                            order.updated_at ||
                              order.driver_assigned_at ||
                              order.created_at
                          )}{" "}
                          · Ganancia delivery:{" "}
                          <strong className="tabular-nums text-foreground">
                            {formatMoney(earning, currency)}
                          </strong>
                          {currency !== "VES" && earningBs > 0 ? (
                            <span className="tabular-nums text-muted-foreground">
                              {" "}
                              ({formatMoney(earningBs, "VES")})
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <StatusPill tone="success" className="shrink-0">
                        {order.kitchen_status || "entregado"}
                      </StatusPill>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}

      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => (!open ? closeDetail() : null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card font-sans sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              Orden #{selectedOrder?.order_number ?? selectedOrder?.order_id}
            </DialogTitle>
            <DialogDescription className="leading-6">
              Verificá que todos los elementos de la entrega estén completos.
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <LoadingState label="Cargando elementos de la entrega…" rows={4} />
          ) : detailError ? (
            <ErrorState message={detailError} />
          ) : selectedOrder ? (
            (() => {
              const orderCurrency = normalizeCurrency(
                selectedOrder.currency ?? selectedOrder.moneda ?? selectedOrder.payment_currency ?? "USD"
              );
              const earningMain = getDriverEarning(selectedOrder, orderCurrency, bcvRate);
              const earningBs = getDriverEarning(selectedOrder, "VES", bcvRate);
              return (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between rounded-lg border border-border/70 bg-muted/40 px-4 py-3">
                    <span className="text-xs text-muted-foreground">
                      Tu ganancia por este delivery
                    </span>
                    <div className="text-right">
                      <span className="block text-lg font-semibold tabular-nums text-foreground">
                        {formatMoney(earningMain, orderCurrency)}
                      </span>
                      {orderCurrency !== "VES" ? (
                        <span className="block text-xs tabular-nums text-muted-foreground">
                          {formatMoney(earningBs, "VES")}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Package className="size-4 text-brand-soft" aria-hidden="true" />
                      Elementos entregados ({checkedCount}/{selectedItems.length} confirmados)
                    </h3>

                    {selectedItems.length === 0 ? (
                      <p className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                        Esta orden no tiene elementos registrados.
                      </p>
                    ) : (
                      <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
                        {selectedItems.map((item, idx) => {
                          const itemKey =
                            item.order_item_id || `${item.product_id}-${idx}`;
                          const qty = Number(item.quantity || 1);
                          const isChecked = Boolean(checkedItemIds[itemKey]);

                          return (
                            <li
                              key={itemKey}
                              className="flex items-center justify-between gap-3 px-4 py-2.5"
                            >
                              <label className="flex flex-1 cursor-pointer items-center gap-3 text-sm text-foreground">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleItemCheck(itemKey)}
                                  className="size-4 rounded border-input"
                                />
                                <span
                                  className={
                                    isChecked
                                      ? "line-through text-muted-foreground"
                                      : ""
                                  }
                                >
                                  {item.product_name}
                                </span>
                              </label>
                              <span className="text-sm tabular-nums text-muted-foreground">
                                {qty} {qty === 1 ? "unidad" : "unidades"}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })()
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PedidosCulminadosUber;   