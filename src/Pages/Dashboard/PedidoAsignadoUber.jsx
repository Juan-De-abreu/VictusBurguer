import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Navigation,
  Package,
  Phone,
  RefreshCw,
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

const FALLBACK_RATE = 900;

const fetchBcvRate = async () => {
  const res = await fetch(`${API_BASE_URL}/bcv_rate`, { credentials: "include" });
  if (!res.ok) throw new Error(`BCV API HTTP ${res.status}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || "No se pudo obtener la tasa");
  return data.rate;
};

const kitchenTone = (status) => {
  if (status === "cocinado") return "success";
  if (status === "en_cocina") return "warning";
  return "neutral";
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

const PedidoAsignado = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = Number(user?.role ?? user?.rol ?? 0);
  const driverUserId = Number(user?.user_id || user?.id || 0);
  const isDriver = role === 1;

  const [bcvRate, setBcvRate] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [checkedItemIds, setCheckedItemIds] = useState({});
  const [driverInfo, setDriverInfo] = useState(null);
  const [currentPos, setCurrentPos] = useState(null);
  const [geoError, setGeoError] = useState("");
  const [loading, setLoading] = useState(isDriver);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchBcvRate()
      .then((rate) => setBcvRate(rate))
      .catch(() => setBcvRate(null));
  }, []);

  useEffect(() => {
    if (!isDriver || !activeOrder) return undefined;
    if (!navigator.geolocation) {
      setGeoError("Tu navegador no soporta geolocalización.");
      return undefined;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setCurrentPos({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoError("");
      },
      () => {
        setGeoError("Activa el GPS para ver tu punto de partida exacto en el mapa.");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isDriver, activeOrder]);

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
        const [deliveryRes, driverRes] = await Promise.all([
          fetch(
            `${API_BASE_URL}/drivers?action=active_delivery&driver_user_id=${driverUserId}`,
            {
              credentials: "include",
              signal: controller.signal,
            }
          ),
          fetch(`${API_BASE_URL}/drivers?driver_user_id=${driverUserId}`, {
            credentials: "include",
            signal: controller.signal,
          }),
        ]);

        const deliveryData = await deliveryRes.json().catch(() => null);
        const driverData = await driverRes.json().catch(() => null);

        if (!deliveryRes.ok || deliveryData?.success === false) {
          throw new Error(deliveryData?.error || "No se pudo cargar el pedido asignado");
        }

        if (driverRes.ok && driverData?.success) {
          setDriverInfo(driverData.data);
        }

        const current = deliveryData?.data || null;
        setActiveOrder(current);

        const orderItems = Array.isArray(deliveryData?.items)
          ? deliveryData.items
          : Array.isArray(current?.items)
            ? current.items
            : [];
        setItems(orderItems);
        setCheckedItemIds({});
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;
        setActiveOrder(null);
        setItems([]);
        setError(err.message || "Error de red");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [isDriver, driverUserId, reloadKey]);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const toggleItemCheck = (key) => {
    setCheckedItemIds((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleConfirmDelivery = async () => {
    if (!activeOrder?.order_id || submitting) return;
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/drivers`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: activeOrder.order_id,
          driver_user_id: driverUserId,
          kitchen_status: "entregado",
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success === false) {
        throw new Error(data?.error || "No se pudo confirmar la entrega");
      }

      navigate("/dashboard/pedidos-por-entregar", { replace: true });
    } catch (err) {
      alert(err.message || "Error al confirmar la entrega");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isDriver) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Pedido asignado"
          description="Ruta activa, dirección de entrega y confirmación."
          meta="Reparto"
        />
        <Panel contentClassName="p-0">
          <EmptyState
            icon={Navigation}
            title="Vista exclusiva para repartidores"
            description="Iniciá sesión con una cuenta de repartidor para gestionar tu entrega activa."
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

  const destLat = activeOrder?.delivery_lat;
  const destLng = activeOrder?.delivery_lng;
  const hasDestCoords = Boolean(destLat && destLng);

  const originLat = currentPos?.lat ?? driverInfo?.latitud_actual;
  const originLng = currentPos?.lng ?? driverInfo?.longitud_actual;

  const googleMapsRouteUrl = hasDestCoords
    ? originLat && originLng
      ? `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destLat},${destLng}&travelmode=driving`
      : `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}&travelmode=driving`
    : null;

  const embedMapUrl = hasDestCoords
    ? `https://maps.google.com/maps?q=${destLat},${destLng}&z=15&output=embed`
    : null;

  const orderCurrency = activeOrder
    ? normalizeCurrency(
        activeOrder.currency ?? activeOrder.moneda ?? activeOrder.payment_currency ?? "USD"
      )
    : "USD";
  const rate = resolveRate(activeOrder, bcvRate);

  const pricingBase = activeOrder
    ? calculateValenciaDelivery(destLat, destLng, orderCurrency, rate)
    : null;
  const pricingBs = activeOrder
    ? calculateValenciaDelivery(destLat, destLng, "VES", rate)
    : null;

  const rawDeliveryFee =
    activeOrder?.delivery_fee !== undefined &&
    activeOrder?.delivery_fee !== null &&
    Number(activeOrder.delivery_fee) > 0
      ? Number(activeOrder.delivery_fee)
      : Number(pricingBase?.deliveryFee ?? 0);

  const deliveryFeeBs =
    activeOrder?.delivery_fee !== undefined &&
    activeOrder?.delivery_fee !== null &&
    Number(activeOrder.delivery_fee) > 0
      ? computeAmountInCurrency(activeOrder, activeOrder.delivery_fee, "VES", bcvRate)
      : Number(pricingBs?.deliveryFee ?? 0);

  const totalBs = computeAmountInCurrency(activeOrder, activeOrder?.total, "VES", bcvRate);

  const totalUnits = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  const checkedCount = items.filter(
    (item, idx) => Boolean(checkedItemIds[item.order_item_id || `${item.product_id}-${idx}`])
  ).length;

  const customerPhone =
    activeOrder?.customer_phone || activeOrder?.client_phone || "";
  const telHref = customerPhone
    ? `tel:${String(customerPhone).replace(/[^+\d]/g, "")}`
    : null;

  const vehicleLabel = driverInfo?.placa
    ? `${driverInfo.marca || ""} ${driverInfo.modelo || ""} · ${driverInfo.placa}`.trim()
    : driverInfo?.vehiculo_resumen || "Sin vehículo registrado";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pedido asignado"
        description="Entrega activa en curso. Verificá todos los objetos de la factura y completá la entrega."
        meta="Ruta obligatoria"
        actions={
          <div className="flex items-center gap-2">
            <StatusPill tone={activeOrder ? "warning" : "success"}>
              {activeOrder ? "Entrega bloqueada en curso" : "Disponible"}
            </StatusPill>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={reload}
              disabled={loading}
            >
              <RefreshCw className="mr-1.5 size-3.5" aria-hidden="true" />
              Actualizar
            </Button>
          </div>
        }
      />

      {loading ? (
        <LoadingState label="Cargando entrega asignada…" rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !activeOrder ? (
        <Panel contentClassName="p-0">
          <EmptyState
            icon={Bike}
            title="No tenés un pedido asignado en este momento"
            description="Tomá un pedido disponible desde la cola de entregas para iniciar tu ruta."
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
        <div className="grid gap-6 lg:grid-cols-3">
          <Panel
            className="lg:col-span-2"
            title={`Orden #${activeOrder.order_number ?? activeOrder.order_id}${
              activeOrder.invoice_number ? ` · Factura ${activeOrder.invoice_number}` : ""
            }`}
            description={`Asignada ${formatDateTime(activeOrder.driver_assigned_at || activeOrder.created_at)}`}
            action={
              <StatusPill tone={kitchenTone(activeOrder.kitchen_status)}>
                Cocina: {activeOrder.kitchen_status || "pendiente"}
              </StatusPill>
            }
          >
            <div className="space-y-5">
              <div className="space-y-2 rounded-lg border border-border/70 bg-muted/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <MapPin className="size-4 text-brand-soft" aria-hidden="true" />
                    Destino y contacto del cliente
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {telHref ? (
                      <a
                        href={telHref}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        <Phone className="size-3.5 text-brand-soft" aria-hidden="true" />
                        Llamar: {customerPhone}
                      </a>
                    ) : null}
                    {googleMapsRouteUrl ? (
                      <a
                        href={googleMapsRouteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-brand px-2.5 py-1 text-xs font-medium text-white hover:opacity-95"
                      >
                        Iniciar guía en Google Maps <ExternalLink className="size-3" />
                      </a>
                    ) : null}
                  </div>
                </div>
                <p className="text-sm font-medium text-foreground">
                  {activeOrder.delivery_address || "Sin dirección registrada"}
                </p>
                {activeOrder.customer_name ? (
                  <p className="text-xs text-muted-foreground">
                    Cliente: {activeOrder.customer_name}
                    {customerPhone ? ` · Teléfono: ${customerPhone}` : ""}
                  </p>
                ) : null}
                {activeOrder.delivery_reference ? (
                  <p className="text-xs text-muted-foreground">
                    Referencia: {activeOrder.delivery_reference}
                  </p>
                ) : null}
                {geoError ? (
                  <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    {geoError}
                  </p>
                ) : originLat && originLng ? (
                  <p className="text-xs text-muted-foreground">
                    Tu ubicación actual: {Number(originLat).toFixed(5)}, {Number(originLng).toFixed(5)} → Destino: {Number(destLat).toFixed(5)}, {Number(destLng).toFixed(5)}
                  </p>
                ) : null}
              </div>

              {embedMapUrl ? (
                <div className="overflow-hidden rounded-lg border border-border/70">
                  <iframe
                    title="Mapa de entrega"
                    src={embedMapUrl}
                    className="h-64 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : null}

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Package className="size-4 text-brand-soft" aria-hidden="true" />
                    Objetos de la factura a entregar ({checkedCount}/{items.length} verificados · {totalUnits} und.)
                  </h3>
                </div>
                {items.length === 0 ? (
                  <p className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                    No se encontraron ítems asociados a esta factura/orden.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
                    {items.map((item, idx) => {
                      const itemKey = item.order_item_id || `${item.product_id}-${idx}`;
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
                            <span className={isChecked ? "line-through text-muted-foreground" : ""}>
                              {item.product_name}
                            </span>
                          </label>
                          <span className="text-sm font-medium tabular-nums text-muted-foreground">
                            {Number(item.quantity || 0)} {Number(item.quantity || 0) === 1 ? "unidad" : "unidades"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </Panel>

          <Panel
            title="Resumen y cierre"
            description="Confirmá que todos los objetos estén entregados al cliente."
          >
            <div className="space-y-4">
              <dl className="space-y-2.5">
                <div className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Distancia desde centro Valencia</dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {activeOrder.distance_km ?? pricingBase?.distanceKm
                      ? `${activeOrder.distance_km ?? pricingBase?.distanceKm} km`
                      : "—"}
                  </dd>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Tarifa de delivery</dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {formatMoney(rawDeliveryFee, orderCurrency)}
                  </dd>
                  <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                    {formatMoney(deliveryFeeBs, "VES")}
                  </dd>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Total cobrado</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                    {formatMoney(activeOrder.total, orderCurrency)}
                  </dd>
                  <dd className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                    {formatMoney(totalBs, "VES")}
                  </dd>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <dt className="text-[11px] text-muted-foreground">Vehículo asignado</dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">
                    {vehicleLabel}
                  </dd>
                </div>
              </dl>

              <Button
                type="button"
                className="w-full"
                disabled={submitting}
                onClick={handleConfirmDelivery}
              >
                <CheckCircle2 className="mr-1.5 size-4" aria-hidden="true" />
                {submitting ? "Confirmando entrega…" : "Marcar como entregado"}
              </Button>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
};

export default PedidoAsignado;   