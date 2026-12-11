import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import QuantityInput from '../contexts/QuantityInput';
import AddressPicker from '../Components/AddressPicker';
import { API_BASE_URL } from '../config/api';
import { calculateValenciaDelivery } from '../lib/valenciaDelivery';

const FALLBACK_RATE = 900;

const fetchBcvRate = async () => {
  const res = await fetch(`${API_BASE_URL}/bcv_rate`, { credentials: 'include' });
  if (!res.ok) throw new Error(`BCV API HTTP ${res.status}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'No se pudo obtener la tasa');
  return data.rate;
};

const CartPage = () => {
  const { cart, totalItems, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const [bcvRate, setBcvRate] = useState(null);
  const [delivery, setDelivery] = useState({
    address: '',
    lat: null,
    lng: null,
    reference: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    fetchBcvRate()
      .then((rate) => setBcvRate(rate))
      .catch(() => setBcvRate(null));
  }, []);

  const rate = bcvRate ?? FALLBACK_RATE;

  const toBs = (usdAmount) => {
    if (usdAmount <= 0) return 0;
    return Number((usdAmount * rate).toFixed(2));
  };

  // Referencia visual; el backend recalcula desde la BD
  const subtotalWithDiscount = useMemo(
    () =>
      cart.reduce((acc, item) => {
        const discount = Number(item.descuento || 0);
        const price = Number(item.precio || 0);
        const unitPrice = discount > 0 ? price * (1 - discount / 100) : price;
        return acc + unitPrice * (Number(item.quantity) || 0);
      }, 0),
    [cart]
  );

  const discountSavings = useMemo(
    () =>
      cart.reduce((acc, item) => {
        const discount = Number(item.descuento || 0);
        if (discount <= 0) return acc;
        const price = Number(item.precio || 0);
        return acc + price * (Number(item.quantity) || 0) * (discount / 100);
      }, 0),
    [cart]
  );

  const deliveryPricing = useMemo(
    () => calculateValenciaDelivery(delivery.lat, delivery.lng, 'USD', rate),
    [delivery.lat, delivery.lng, rate]
  );

  const hasDeliveryCoords = Boolean(delivery.lat && delivery.lng);
  const estimatedDeliveryFee = hasDeliveryCoords ? deliveryPricing.deliveryFee : 0;
  const estimatedTotal = subtotalWithDiscount + estimatedDeliveryFee;

  const handleCheckout = async () => {
    if (submitting) return;
    setNotice(null);

    if (!delivery.address.trim() || !delivery.lat || !delivery.lng) {
      setNotice({
        type: 'error',
        text: 'Seleccioná tu dirección de entrega en el mapa antes de continuar.',
      });
      return;
    }

    setSubmitting(true);
    try {
      // [TEMPORAL - PRUEBA]: Sin pasarela de pago aún; se envía "pagado" hasta integrar métodos de pago reales.
      const temporaryPaymentMethod = 'pagado';

      const orderData = {
        currency: 'USD',
        payment_method: temporaryPaymentMethod,
        exchange_rate: rate,
        distance_km: deliveryPricing.distanceKm,
        delivery_fee: estimatedDeliveryFee,
        items: cart.map((item) => ({
          id: item.id,
          quantity: Number(item.quantity || 1),
        })),
        delivery: {
          address: delivery.address.trim(),
          lat: delivery.lat,
          lng: delivery.lng,
          reference: delivery.reference?.trim() || '',
          distance_km: deliveryPricing.distanceKm,
          delivery_fee: estimatedDeliveryFee,
        },
      };

      const res = await fetch(`${API_BASE_URL}/orders_clientes`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });

      const rawText = await res.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(`Respuesta no-JSON (${res.status}): ${rawText.slice(0, 200)}`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || `Error HTTP ${res.status}`);
      }

      clearCart();
      setNotice({
        type: 'success',
        text: `Orden #${data.order_number} creada como PAGADA (modo prueba temporal sin pasarela real). Redirigiendo al menú…`,
      });

      setTimeout(() => {
        navigate('/');
      }, 1400);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Ocurrió un error al procesar el pedido.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--body)] to-[var(--body2)] px-4 pt-24 pb-12 text-[var(--letra)] sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl rounded-2xl border border-white/15 bg-[var(--body)]/95 p-5 shadow-2xl backdrop-blur-xl sm:p-8 lg:p-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-[var(--primario)]/20 text-[var(--primario)]">
              <ShoppingBag className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Tu carrito
              </h1>
              <p className="text-xs text-[var(--letra)]/70 sm:text-sm">
                Revisá tus productos, confirmá la ubicación en Valencia y completá tu orden.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[var(--body2)]/80 px-4 py-2 text-xs font-medium text-[var(--letra)] transition-colors hover:border-[var(--primario)]/50 hover:bg-[var(--body2)] sm:text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Seguir viendo el menú
          </button>
        </div>

        {notice ? (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={`mb-6 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              notice.type === 'error'
                ? 'border-red-500/30 bg-red-500/10 text-red-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <span className="flex items-start gap-2.5">
              {notice.type === 'error' ? (
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs underline underline-offset-4 opacity-80 hover:opacity-100"
            >
              Cerrar
            </button>
          </div>
        ) : null}

        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center space-y-5 rounded-2xl border border-white/10 bg-[var(--body2)]/50 px-6 py-16 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl bg-[var(--primario)]/15 text-[var(--primario)]">
              <ShoppingBag className="size-8" aria-hidden="true" />
            </span>
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold sm:text-2xl">
                Tu carrito está vacío
              </h2>
              <p className="max-w-md text-sm text-[var(--letra)]/70">
                Agregá tus platos favoritos desde el menú para armar tu pedido.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--primario)] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-[var(--segundario)] active:scale-[0.99]"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Ir al menú
            </button>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="space-y-4">
                {cart.map((item) => {
                  const price = Number(item.precio || 0);
                  const discount = Number(item.descuento || 0);
                  const qty = Number(item.quantity || 1);
                  const unitPrice = discount > 0 ? price * (1 - discount / 100) : price;
                  const lineSubtotal = unitPrice * qty;
                  const lineSavings = discount > 0 ? price * (discount / 100) * qty : 0;

                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-[var(--body2)]/75 p-4 shadow-md transition-colors hover:border-white/25 sm:flex-row sm:items-center sm:p-5"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <h2 className="truncate text-lg font-semibold text-[var(--letra)] sm:text-xl">
                          {item.nombre}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--letra)]/80">
                          <span>
                            Unitario:{' '}
                            {discount > 0 ? (
                              <>
                                <span className="mr-1.5 text-xs text-[var(--letra)]/50 line-through">
                                  ${price.toFixed(2)}
                                </span>
                                <strong className="text-emerald-400">
                                  ${unitPrice.toFixed(2)}
                                </strong>
                                <span className="ml-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                                  -{discount}%
                                </span>
                              </>
                            ) : (
                              <strong>${price.toFixed(2)}</strong>
                            )}
                          </span>

                          <span className="text-[var(--letra)]/40">·</span>

                          <span>
                            Subtotal:{' '}
                            <strong className="tabular-nums text-[var(--letra)]">
                              ${lineSubtotal.toFixed(2)}
                            </strong>
                            <span className="ml-1.5 text-xs tabular-nums text-[var(--letra)]/50">
                              Bs. {toBs(lineSubtotal).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </span>
                        </div>

                        {lineSavings > 0 ? (
                          <p className="text-xs font-medium text-emerald-400">
                            Ahorrás ${lineSavings.toFixed(2)} en este producto
                            <span className="ml-1.5 text-[var(--letra)]/50">
                              (Bs. {toBs(lineSavings).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                            </span>
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[var(--body)]/80 p-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, Math.max(1, qty - 1))}
                            aria-label={`Disminuir cantidad de ${item.nombre}`}
                            className="flex size-8 items-center justify-center rounded-lg bg-[var(--primario)] text-base font-bold text-white transition-colors hover:bg-[var(--segundario)]"
                          >
                            −
                          </button>

                          <QuantityInput
                            quantity={qty}
                            onChange={(newQty) => updateQuantity(item.id, newQty)}
                            className="h-8 w-12 rounded-lg bg-transparent text-center text-sm font-semibold tabular-nums text-[var(--letra)]"
                          />

                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, qty + 1)}
                            aria-label={`Aumentar cantidad de ${item.nombre}`}
                            className="flex size-8 items-center justify-center rounded-lg bg-[var(--primario)] text-base font-bold text-white transition-colors hover:bg-[var(--segundario)]"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Eliminar ${item.nombre}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 sm:text-sm"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-white/15 bg-[var(--body2)]/60 p-4 sm:p-6">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--letra)]">
                  <MapPin className="size-4 text-[var(--primario)]" aria-hidden="true" />
                  <span>Dirección de entrega en Valencia</span>
                </div>
                <AddressPicker value={delivery} onChange={setDelivery} />
              </div>
            </div>

            <aside className="lg:col-span-1">
              <div className="sticky top-24 space-y-5 rounded-2xl border border-white/15 bg-[var(--body2)]/85 p-5 shadow-xl backdrop-blur-xl sm:p-6">
                <h2 className="border-b border-white/15 pb-3 text-lg font-semibold">
                  Resumen del pedido
                </h2>

                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-[var(--letra)]/80">
                    <dt>Unidades</dt>
                    <dd className="font-semibold tabular-nums text-[var(--letra)]">
                      {totalItems}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between text-[var(--letra)]/80">
                    <dt>Subtotal</dt>
                    <dd className="text-right">
                      <span className="font-semibold tabular-nums text-[var(--letra)]">
                        ${subtotalWithDiscount.toFixed(2)}
                      </span>
                      <span className="block text-xs tabular-nums text-[var(--letra)]/50">
                        Bs. {toBs(subtotalWithDiscount).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </dd>
                  </div>

                  {discountSavings > 0 ? (
                    <div className="flex items-center justify-between text-emerald-400">
                      <dt>Ahorro por descuento</dt>
                      <dd className="text-right">
                        <span className="font-semibold tabular-nums">
                          −${discountSavings.toFixed(2)}
                        </span>
                        <span className="block text-xs tabular-nums text-[var(--letra)]/50">
                          Bs. {toBs(discountSavings).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </dd>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between text-[var(--letra)]/80">
                    <dt>
                      Delivery
                      {hasDeliveryCoords && deliveryPricing.distanceKm !== null
                        ? ` (${deliveryPricing.distanceKm} km)`
                        : ''}
                    </dt>
                    <dd className="text-right">
                      {hasDeliveryCoords ? (
                        <>
                          <span className="font-semibold tabular-nums text-[var(--letra)]">
                            ${estimatedDeliveryFee.toFixed(2)}
                          </span>
                          <span className="block text-xs tabular-nums text-[var(--letra)]/50">
                            Bs. {toBs(estimatedDeliveryFee).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </>
                      ) : (
                        'Seleccioná punto'
                      )}
                    </dd>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-white/15 pt-3 text-base font-bold">
                    <span>Total estimado</span>
                    <span className="text-right">
                      <span className="block text-xl tabular-nums text-emerald-400 sm:text-2xl">
                        ${estimatedTotal.toFixed(2)}
                      </span>
                      <span className="block text-xs tabular-nums text-[var(--letra)]/50">
                        Bs. {toBs(estimatedTotal).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </span>
                  </div>
                </dl>

                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row lg:flex-col">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckout}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primario)] px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-[var(--segundario)] active:scale-[0.99] disabled:opacity-60"
                  >
                    <CreditCard className="size-4" aria-hidden="true" />
                    <span>{submitting ? 'Procesando orden…' : 'Confirmar y pagar'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setNotice(null);
                      clearCart();
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-transparent px-4 py-2.5 text-xs font-medium text-[var(--letra)]/80 transition-colors hover:bg-white/5 hover:text-[var(--letra)] disabled:opacity-60 sm:text-sm"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    <span>Vaciar carrito</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;   