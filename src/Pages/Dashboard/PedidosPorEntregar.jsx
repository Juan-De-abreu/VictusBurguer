import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bike,
  ClipboardList,
  ExternalLink,
  MapPin,
  Navigation,
  Package,
  Search,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { useAuth } from "../../contexts/AuthContext";
import { formatDateTime, formatMoney, formatNumber } from "../../lib/format";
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

const PAID_STATUSES = new Set(["pagada", "pagado", "paid", "aprobada", "aprobado"]);
const COOKED_STATUSES = new Set([
  "cocinado",
  "cocinada",
  "listo",
  "lista",
  "listo para entrega",
  "lista para entrega",
  "terminado",
  "terminada",
  "completado",
  "completada",
]);
const CLOSED_KITCHEN_STATUSES = new Set(["entregado", "entregada", "cancelado", "cancelada"]);

const normalizeStatus = (value) => String(value || "").trim().toLowerCase();

const isOrderPaid = (order) => PAID_STATUSES.has(normalizeStatus(order?.payment_status));

const isOrderCooked = (order) => {
  const status = normalizeStatus(order?.kitchen_status);
  return (
    COOKED_STATUSES.has(status) ||
    Boolean(order?.cooked_at) ||
    Boolean(order?.is_cooked)
  );
};

const hasAssignedDriver = (order) => {
  const raw = order?.driver_user_id;
  if (raw === null || raw === undefined || String(raw).trim() === "") return false;
  return Number(raw) > 0;
};

const extractOrderUnits = (order) => {
  const candidates = [
    order?.total_items,
    order?.items_count,
    order?.total_units,
    order?.units_count,
    order?.quantity,
  ];
  for (const val of candidates) {
    if (val !== null && val !== undefined && String(val).trim() !== "") {
      const num = Number(val);
      if (Number.isFinite(num) && num >= 0) return num;
    }
  }
  if (Array.isArray(order?.items)) {
    return order.items.reduce((acc, item) => acc + Number(item?.quantity || 0), 0);
  }
  return 0;
};

const fetchBcvRate = async () => {
  const res = await fetch(`${API_BASE_URL}/bcv_rate`, { credentials: "include" });
  if (!res.ok) throw new Error(`BCV API HTTP ${res.status}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "No se pudo obtener la tasa");
  return data.rate;
};

const normalizeCurrency = (rawCurrency) => {
  const val = String(rawCurrency || "USD").trim().toUpperCase();
  if (
    ["VES", "BS", "BS.", "VEF", "BOLIVAR", "BOLIVARES", "BOLÍVAR", "BOLÍVARES"].includes(val)
  ) {
    return "VES";
  }
  return "USD";
};

const resolveRate = (order, bcvRate = null) => {
  const raw =
    order?.exchange_rate ??
    order?.tasa_cambio ??
    order?.tasa ??
    order?.rate ??
    null;
  if (raw !== null && raw !== undefined && String(raw).trim() !== "") {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return bcvRate ?? FALLBACK_RATE;
};

const computeAmountInCurrency = (order, rawAmount, targetCurrency, bcvRate = null) => {
  const baseCurrency = normalizeCurrency(
    order?.currency ?? order?.moneda ?? order?.payment_currency ?? "USD"
  );
  const desired = normalizeCurrency(targetCurrency);
  const rate = resolveRate(order, bcvRate);
  const amount = Number(rawAmount || 0);

  if (amount <= 0) return 0;
  if (baseCurrency === "USD" && desired === "VES") {
    return Number((amount * rate).toFixed(2));
  }
  if (baseCurrency === "VES" && desired === "USD") {
    return Number((amount / rate).toFixed(2));
  }
  return Number(amount.toFixed(2));
};

const PedidosPorEntregar = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = Number(user?.role ?? user?.rol ?? 0);
  const driverUserId = Number(user?.user_id || user?.id || 0);
  const isDriver = role === 1;

  const containerRef = useRef(null);

  const [bcvRate, setBcvRate] = useState(null);
  const [orders, setOrders] = useState([]);
  const [hasVehicle, setHasVehicle] = useState(true);
  const [loading, setLoading] = useState(isDriver);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [assigning, setAssigning] = useState(false);

  const triggerRefresh = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let active = true;
    fetchBcvRate()
      .then((rate) => {
        if (active) setBcvRate(rate);
      })
      .catch(() => {
        if (active) setBcvRate(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isDriver) return undefined;

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isDriver, triggerRefresh]);

  useEffect(() => {
    if (!isDriver) return undefined;
    if (!driverUserId) {
      setLoading(false);
      setError("Tu usuario no tiene un identificador válido de repartidor.");
      return undefined;
    }

    const controller = new AbortController();

    const load = async () => {
      setActionError("");
      try {
        const ordersRes = await fetch(`${API_BASE_URL}/orders_clientes`, {
          credentials: "include",
          signal: controller.signal,
        });
        const ordersData = await ordersRes.json().catch(() => null);

        if (!ordersRes.ok) {
          throw new Error(
            ordersData?.error || "No se pudieron cargar los pedidos por entregar"
          );
        }

        // Consulta de vehículo de forma independiente para no bloquear el listado de órdenes
        try {
          const driverRes = await fetch(
            `${API_BASE_URL}/drivers?driver_user_id=${driverUserId}`,
            {
              credentials: "include",
              signal: controller.signal,
            }
          );
          const driverData = await driverRes.json().catch(() => null);
          if (driverRes.ok && driverData?.success) {
            setHasVehicle(
              Boolean(driverData.data?.has_vehicle || driverData.data?.vehicle_id)
            );
          }
        } catch {
          // Si falla la consulta auxiliar de vehículo, se mantiene el estado actual
        }

        const list = Array.isArray(ordersData)
          ? ordersData
          : Array.isArray(ordersData?.data)
            ? ordersData.data
            : Array.isArray(ordersData?.orders)
              ? ordersData.orders
              : [];

        const activeAssigned = list.find(
          (order) =>
            Number(order?.driver_user_id || 0) === driverUserId &&
            !CLOSED_KITCHEN_STATUSES.has(normalizeStatus(order?.kitchen_status))
        );

        if (activeAssigned) {
          navigate("/dashboard/pedido-asignado", { replace: true });
          return;
        }

        const readyOrders = list.filter((order) => {
          const kitchenStatus = normalizeStatus(order?.kitchen_status);
          return (
            isOrderPaid(order) &&
            isOrderCooked(order) &&
            !hasAssignedDriver(order) &&
            !CLOSED_KITCHEN_STATUSES.has(kitchenStatus)
          );
        });

        setOrders(readyOrders);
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
  }, [isDriver, driverUserId, reloadKey, navigate]);

  const reload = () => {
    setLoading(true);
    setError("");
    setActionError("");
    setReloadKey((key) => key + 1);
  };

  const openDetail = async (order) => {
    setSelectedOrder(order);
    setSelectedItems([]);
    setDetailError("");
    setActionError("");
    setDetailLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/order_items_clientes?order_id=${order.order_id}`,
        { credentials: "include" }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || "No se pudo cargar el detalle del pedido");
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
    setDetailError("");
    setDetailLoading(false);
  };

  const handleTakeOrder = async (order) => {
    if (!order?.order_id || assigning) return;
    if (!hasVehicle) {
      setActionError("Debes tener un vehículo activo registrado para tomar un pedido.");
      return;
    }

    setAssigning(true);
    setActionError("");
    try {
      const response = await fetch(`${API_BASE_URL}/drivers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          order_id: order.order_id,
          driver_user_id: driverUserId,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success === false) {
        throw new Error(data?.error || "No se pudo asignar el pedido");
      }

      closeDetail();
      navigate("/dashboard/pedido-asignado", { replace: true });
    } catch (err) {
      setActionError(err.message || "Error al tomar el pedido");
    } finally {
      setAssigning(false);
    }
  };

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (!term) return true;
      return (
        String(order.order_number ?? order.order_id ?? "")
          .toLowerCase()
          .includes(term) ||
        String(order.delivery_address ?? "").toLowerCase().includes(term) ||
        String(order.customer_name ?? "").toLowerCase().includes(term)
      );
    });
  }, [orders, search]);

  const totalUnits = visibleOrders.reduce(
    (sum, order) => sum + extractOrderUnits(order),
    0
  );

  if (!isDriver) {
    return (
      <div ref={containerRef} className="space-y-6">
        <PageHeader
          title="Pedidos por entregar"
          description="Pedidos pagados y cocinados listos para tomar."
          meta="Reparto"
        />
        <Panel contentClassName="p-0">
          <EmptyState
            icon={MapPin}
            title="Vista exclusiva para repartidores"
            description="Iniciá sesión con una cuenta de repartidor para ver los pedidos disponibles."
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

  const selectedCurrency = selectedOrder
    ? normalizeCurrency(
        selectedOrder.currency ??
          selectedOrder.moneda ??
          selectedOrder.payment_currency ??
          "USD"
      )
    : "USD";
  const selectedRate = resolveRate(selectedOrder, bcvRate);

  const selectedPricingBase = selectedOrder
    ? calculateValenciaDelivery(
        selectedOrder.delivery_lat,
        selectedOrder.delivery_lng,
        selectedCurrency,
        selectedRate
      )
    : null;

  const selectedPricingBs = selectedOrder
    ? calculateValenciaDelivery(
        selectedOrder.delivery_lat,
        selectedOrder.delivery_lng,
        "VES",
        selectedRate
      )
    : null;

  const selectedFeeBase =
    selectedOrder?.delivery_fee !== undefined &&
    selectedOrder?.delivery_fee !== null &&
    Number(selectedOrder.delivery_fee) > 0
      ? Number(selectedOrder.delivery_fee)
      : Number(selectedPricingBase?.deliveryFee ?? 0);

  const selectedFeeBs =
    selectedOrder?.delivery_fee !== undefined &&
    selectedOrder?.delivery_fee !== null &&
    Number(selectedOrder.delivery_fee) > 0
      ? computeAmountInCurrency(selectedOrder, selectedOrder.delivery_fee, "VES", bcvRate)
      : Number(selectedPricingBs?.deliveryFee ?? 0);

  const selectedTotalBs = computeAmountInCurrency(
    selectedOrder,
    selectedOrder?.total,
    "VES",
    bcvRate
  );

  const rawSelectedDistance =
    selectedOrder?.distance_km !== undefined &&
    selectedOrder?.distance_km !== null &&
    String(selectedOrder.distance_km).trim() !== ""
      ? Number(selectedOrder.distance_km)
      : selectedPricingBase?.distanceKm;

  return (
    <div ref={containerRef} className="space-y-6">
      <PageHeader
        title="Pedidos por entregar"
        description="Pedidos pagados y cocinados disponibles sin repartidor asignado."
        meta="Reparto"
        actions={
          <StatusPill tone={orders.length ? "success" : "neutral"}>
            {orders.length} disponibles
          </StatusPill>
        }
      />

      {!hasVehicle ? (
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-amber-600 dark:text-amber-400">
            <span className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              No tenés un vehículo activo registrado. Registrá uno para poder tomar pedidos.
            </span>
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard/vehiculos">Ir a vehículos</Link>
            </Button>
          </div>
        </Panel>
      ) : null}

      {actionError ? (
        <Panel>
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
        </Panel>
      ) : null}

      {loading ? (
        <LoadingState label="Cargando pedidos disponibles…" rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : orders.length === 0 ? (
        <Panel contentClassName="p-0">
          <EmptyState
            icon={MapPin}
            title="No hay pedidos pagados y cocinados disponibles"
            description="Cuando entren nuevos pedidos pagados, cocinados y libres, aparecerán acá."
          />
        </Panel>
      ) : (
        <Panel
          title="Pedidos disponibles"
          description={
            search
              ? `${visibleOrders.length} de ${orders.length} pedidos`
              : "Solo órdenes pagadas y cocinadas sin repartidor asignado."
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
                placeholder="Buscar orden o dirección"
                className="h-8 w-52 pl-8 text-xs"
                aria-label="Buscar pedidos disponibles"
              />
            </div>
          }
          contentClassName="p-0"
        >
          {visibleOrders.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No hay coincidencias"
              description="Probá con otro número de orden o dirección."
            />
          ) : (
            <>
              <ul className="divide-y divide-border/60">
                {visibleOrders.map((order) => {
                  const orderCurrency = normalizeCurrency(
                    order.currency ?? order.moneda ?? order.payment_currency ?? "USD"
                  );
                  const rate = resolveRate(order, bcvRate);
                  const pricingBase = calculateValenciaDelivery(
                    order.delivery_lat,
                    order.delivery_lng,
                    orderCurrency,
                    rate
                  );
                  const pricingBs = calculateValenciaDelivery(
                    order.delivery_lat,
                    order.delivery_lng,
                    "VES",
                    rate
                  );
                  const feeVal =
                    order.delivery_fee !== undefined &&
                    order.delivery_fee !== null &&
                    Number(order.delivery_fee) > 0
                      ? Number(order.delivery_fee)
                      : Number(pricingBase.deliveryFee);
                  const feeBs =
                    order.delivery_fee !== undefined &&
                    order.delivery_fee !== null &&
                    Number(order.delivery_fee) > 0
                      ? computeAmountInCurrency(order, order.delivery_fee, "VES", bcvRate)
                      : Number(pricingBs.deliveryFee);
                  const distVal =
                    order.distance_km !== undefined &&
                    order.distance_km !== null &&
                    String(order.distance_km).trim() !== ""
                      ? order.distance_km
                      : pricingBase.distanceKm;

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
                            {order.delivery_address
                              ? ` · ${order.delivery_address}`
                              : ""}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {formatDateTime(order.created_at)} · Cocina:{" "}
                            {order.kitchen_status || "cocinado"}
                            {distVal !== null && distVal !== undefined
                              ? ` · ${distVal} km desde centro Valencia`
                              : ""}
                            {" · Delivery: "}
                            {formatMoney(feeVal, orderCurrency)} ({formatMoney(feeBs, "VES")})
                          </span>
                        </span>
                        <StatusPill tone="success" className="shrink-0">
                          disponible
                        </StatusPill>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/30 px-5 py-2.5 text-xs text-muted-foreground">
                <span>{visibleOrders.length} pedidos visibles</span>
                {totalUnits > 0 ? (
                  <span>
                    {formatNumber(totalUnits, {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    })}{" "}
                    unidades en total
                  </span>
                ) : null}
              </div>
            </>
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
              Cocina: {selectedOrder?.kitchen_status || "cocinado"} · Pago:{" "}
              {selectedOrder?.payment_status || "pagada"}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <LoadingState label="Cargando detalle del pedido…" rows={4} />
          ) : detailError ? (
            <ErrorState message={detailError} />
          ) : (
            <div className="space-y-4">
              {actionError ? (
                <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {actionError}
                </p>
              ) : null}

              <div className="space-y-1.5 rounded-lg border border-border/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Navigation className="size-4 text-brand-soft" aria-hidden="true" />
                    Dirección de entrega
                  </span>
                  {selectedOrder?.delivery_lat && selectedOrder?.delivery_lng ? (
                    <a
                      href={`https://www.google.com/maps?q=${selectedOrder.delivery_lat},${selectedOrder.delivery_lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-soft hover:underline"
                    >
                      Abrir mapa <ExternalLink className="size-3" />
                    </a>
                  ) : null}
                </div>
                <p className="text-sm text-foreground">
                  {selectedOrder?.delivery_address || "Sin dirección registrada"}
                </p>
                {selectedOrder?.delivery_reference ? (
                  <p className="text-xs text-muted-foreground">
                    Referencia: {selectedOrder.delivery_reference}
                  </p>
                ) : null}
              </div>

              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  {
                    label: "Distancia Valencia",
                    value:
                      rawSelectedDistance !== null &&
                      rawSelectedDistance !== undefined &&
                      Number.isFinite(Number(rawSelectedDistance))
                        ? `${Number(rawSelectedDistance)} km`
                        : "—",
                  },
                  {
                    label: "Tarifa delivery",
                    value: formatMoney(selectedFeeBase, selectedCurrency),
                    subValue: formatMoney(selectedFeeBs, "VES"),
                  },
                  {
                    label: "Comidas",
                    value: selectedItems.length,
                  },
                  {
                    label: "Unidades",
                    value: selectedItems.reduce(
                      (sum, item) => sum + Number(item.quantity || 0),
                      0
                    ),
                  },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg bg-muted/50 p-3">
                    <dt className="text-[11px] text-muted-foreground">
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">
                      {item.value ?? "—"}
                    </dd>
                    {item.subValue ? (
                      <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        {item.subValue}
                      </dd>
                    ) : null}
                  </div>
                ))}
              </dl>

              {selectedOrder?.total ? (
                <div className="flex items-baseline justify-between rounded-lg border border-border/70 px-4 py-3">
                  <span className="text-xs text-muted-foreground">
                    Total del pedido
                  </span>
                  <div className="text-right">
                    <span className="block text-lg font-semibold tabular-nums text-foreground">
                      {formatMoney(selectedOrder.total, selectedCurrency)}
                    </span>
                    <span className="block text-xs tabular-nums text-muted-foreground">
                      {formatMoney(selectedTotalBs, "VES")}
                    </span>
                  </div>
                </div>
              ) : null}

              <div>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Package className="size-4 text-brand-soft" aria-hidden="true" />
                  Objetos / productos de la factura
                </h3>
                {selectedItems.length === 0 ? (
                  <p className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                    Esta orden no tiene ítems registrados.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
                    {selectedItems.map((item, idx) => (
                      <li
                        key={item.order_item_id || `${item.product_id}-${idx}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <span className="text-sm text-foreground">
                          {item.product_name}
                        </span>
                        <span className="text-sm tabular-nums text-muted-foreground">
                          {Number(item.quantity || 0)} ×{" "}
                          {formatMoney(item.unit_price, selectedCurrency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {selectedOrder && !hasAssignedDriver(selectedOrder) ? (
                <div className="flex justify-end pt-2">
                  <Button
                    type="button"
                    disabled={assigning || !hasVehicle}
                    onClick={() => handleTakeOrder(selectedOrder)}
                  >
                    <Bike className="mr-1.5 size-4" />
                    {!hasVehicle
                      ? "Sin vehículo registrado"
                      : assigning
                        ? "Asignando…"
                        : "Tomar pedido"}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PedidosPorEntregar;