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
  const resizeTimerRef = useRef(null);
  const lastSizeRef = useRef({ width: 0, height: 0 });

  const [bcvRate, setBcvRate] = useState(null);
  const [orders, setOrders] = useState([]);
  const [hasVehicle, setHasVehicle] = useState(true);
  const [loading, setLoading] = useState(isDriver);
  const [error, setError] = useState("");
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
    fetchBcvRate()
      .then((rate) => setBcvRate(rate))
      .catch(() => setBcvRate(null));
  }, []);

  useEffect(() => {
    if (!isDriver) return undefined;

    const scheduleDimensionSync = (width, height) => {
      const w = Math.round(width);
      const h = Math.round(height);
      if (w === lastSizeRef.current.width && h === lastSizeRef.current.height) {
        return;
      }
      lastSizeRef.current = { width: w, height: h };
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = setTimeout(() => {
        triggerRefresh();
      }, 120);
    };

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (entry) {
              scheduleDimensionSync(
                entry.contentRect.width,
                entry.contentRect.height
              );
            }
          })
        : null;

    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    const onWindowResize = () => {
      scheduleDimensionSync(window.innerWidth, window.innerHeight);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };

    window.addEventListener("resize", onWindowResize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
      observer?.disconnect();
      window.removeEventListener("resize", onWindowResize);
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
      try {
        const [ordersRes, driverRes] = await Promise.all([
          fetch(`${API_BASE_URL}/orders_clientes`, { signal: controller.signal }),
          fetch(`${API_BASE_URL}/drivers?driver_user_id=${driverUserId}`, {
            signal: controller.signal,
          }),
        ]);

        const ordersData = await ordersRes.json().catch(() => null);
        const driverData = await driverRes.json().catch(() => null);

        if (!ordersRes.ok) {
          throw new Error(ordersData?.error || "No se pudieron cargar los pedidos por entregar");
        }

        if (driverRes.ok && driverData?.success) {
          setHasVehicle(Boolean(driverData.data?.has_vehicle || driverData.data?.vehicle_id));
        }

        const list = Array.isArray(ordersData)
          ? ordersData
          : Array.isArray(ordersData?.data)
            ? ordersData.data
            : [];

        const activeAssigned = list.find(
          (order) =>
            Number(order.driver_user_id || 0) === driverUserId &&
            order.kitchen_status !== "entregado" &&
            order.kitchen_status !== "cancelado"
        );

        if (activeAssigned) {
          navigate("/dashboard/pedido-asignado", { replace: true });
          return;
        }

        const unassignedOrders = list.filter(
          (order) =>
            order.payment_status === "pagada" &&
            !order.driver_user_id &&
            order.kitchen_status !== "entregado" &&
            order.kitchen_status !== "cancelado"
        );

        setOrders(unassignedOrders);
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
    setReloadKey((key) => key + 1);
  };

  const openDetail = async (order) => {
    setSelectedOrder(order);
    setSelectedItems([]);
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/order_items_clientes?order_id=${order.order_id}`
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
      alert("Debes tener un vehículo activo registrado para tomar un pedido.");
      return;
    }

    setAssigning(true);
    try {
      const response = await fetch(`${API_BASE_URL}/drivers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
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
      alert(err.message || "Error al tomar el pedido");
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
    (sum, order) => sum + Number(order.total_items || 0),
    0
  );

  if (!isDriver) {
    return (
      <div ref={containerRef} className="space-y-6">
        <PageHeader
          title="Pedidos por entregar"
          description="Pedidos pagados sin asignar listos para tomar."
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

  return (
    <div ref={containerRef} className="space-y-6">
      <PageHeader
        title="Pedidos por entregar"
        description="Pedidos pagados disponibles que aún no tienen repartidor asignado."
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

      {loading ? (
        <LoadingState label="Cargando pedidos disponibles…" rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : orders.length === 0 ? (
        <Panel contentClassName="p-0">
          <EmptyState
            icon={MapPin}
            title="No hay pedidos sin asignar por ahora"
            description="Cuando entren nuevos pedidos pagados y libres, aparecerán acá."
          />
        </Panel>
      ) : (
        <Panel
          title="Pedidos disponibles"
          description={
            search
              ? `${visibleOrders.length} de ${orders.length} pedidos`
              : "Solo órdenes pagadas sin repartidor asignado."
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
                    order.distance_km !== undefined && order.distance_km !== null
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
                            {order.kitchen_status || "pendiente"}
                            {distVal !== null ? ` · ${distVal} km desde centro Valencia` : ""}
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
                <span>
                  {formatNumber(totalUnits, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}{" "}
                  unidades en total
                </span>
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
              Cocina: {selectedOrder?.kitchen_status || "pendiente"} · Pago:{" "}
              {selectedOrder?.payment_status || "pagada"}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <LoadingState label="Cargando detalle del pedido…" rows={4} />
          ) : detailError ? (
            <ErrorState message={detailError} />
          ) : (
            <div className="space-y-4">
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
                      selectedOrder?.distance_km ?? selectedPricingBase?.distanceKm
                        ? `${selectedOrder?.distance_km ?? selectedPricingBase?.distanceKm} km`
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

              {selectedOrder && !selectedOrder.driver_user_id ? (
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