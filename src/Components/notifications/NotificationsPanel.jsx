import { createElement, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Check,
  ExternalLink,
  Loader2,
  Percent,
  Tag,
  Trash2,
  X,
} from 'lucide-react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../ui/sheet';
import { API_BASE_URL } from '../../config/api';
import { formatMoney } from '../../notifications/notificationLogic';

function EmptyBlock({ icon, title, text }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-5 text-center">
      {createElement(icon, {
        size: 22,
        className: 'mx-auto mb-2 text-white/50',
        'aria-hidden': 'true',
      })}
      <p className="text-sm font-semibold text-white/80">{title}</p>
      <p className="mt-1 text-xs text-white/60">{text}</p>
    </div>
  );
}

function deliveryLabel(notification) {
  if (notification.kitchen_status === 'cancelado') {
    return 'Pedido cancelado';
  }
  if (notification.client_delivery_status === 'confirmada') {
    return 'Entrega confirmada';
  }
  if (notification.client_delivery_status === 'rechazada') {
    return 'Entrega rechazada';
  }
  return 'Confirmación pendiente';
}

const normalizeText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

export function NotificationsPanel({
  open,
  onOpenChange,
  model,
  loading,
  error,
  stale,
  onMarkRead,
  onClearHistory,
  onRequestConfirm,
}) {
  const navigate = useNavigate();
  const [navigatingKey, setNavigatingKey] = useState(null);

  const notifications = model?.notifications || [];
  const savings = model?.savings || [];
  const promotions = model?.promotions || [];
  const savingsByCurrency = model?.savings_by_currency || {};
  const readCount = notifications.filter((notification) => notification.is_read === 1).length;

  const navigateToProduct = (productId) => {
    const id = Number(productId);
    if (!id || id <= 0) return false;
    onOpenChange(false);
    navigate(`/product/${id}`);
    return true;
  };

  const resolveProductByName = async (textToMatch) => {
    const needle = normalizeText(textToMatch);
    if (!needle) return null;

    // 1. Revisar primero en promociones cargadas en memoria
    const inPromos = promotions.find((promo) => {
      const promoName = normalizeText(promo?.nombre);
      return promoName && (promoName === needle || needle.includes(promoName));
    });
    if (inPromos?.product_id) {
      return Number(inPromos.product_id);
    }

    // 2. Consultar catálogo de productos
    try {
      const res = await fetch(`${API_BASE_URL}/products?action=get_all`, {
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

      const exact = list.find((p) => normalizeText(p?.nombre) === needle);
      if (exact?.product_id) return Number(exact.product_id);

      const partial = list.find((p) => {
        const pName = normalizeText(p?.nombre);
        return pName && needle.includes(pName);
      });
      if (partial?.product_id) return Number(partial.product_id);
    } catch (err) {
      console.error('Error buscando producto por nombre:', err);
    }

    return null;
  };

  const resolveProductByOrder = async (orderId, hintText = '') => {
    const id = Number(orderId);
    if (!id || id <= 0) return null;

    const endpoints = [
      `${API_BASE_URL}/orders?action=get_items&order_id=${encodeURIComponent(id)}`,
      `${API_BASE_URL}/orders?action=get_detail&order_id=${encodeURIComponent(id)}`,
      `${API_BASE_URL}/orders?order_id=${encodeURIComponent(id)}`,
    ];

    for (const url of endpoints) {
      try {
        const res = await fetch(url, { credentials: 'include' });
        if (!res.ok) continue;
        const data = await res.json().catch(() => null);

        const items = Array.isArray(data?.data?.items)
          ? data.data.items
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data?.items)
              ? data.items
              : [];

        if (items.length > 0) {
          const hint = normalizeText(hintText);
          const matched = hint
            ? items.find((item) => {
                const name = normalizeText(item?.product_name || item?.nombre);
                return name && (name === hint || hint.includes(name));
              })
            : null;

          const target = matched || items[0];
          const resolvedId = Number(target?.product_id ?? target?.id_product ?? 0);
          if (resolvedId > 0) {
            return resolvedId;
          }
        }
      } catch {
        // Probar siguiente endpoint disponible
      }
    }

    return null;
  };

  const handleNotificationClick = async (notification) => {
    const key = `notif-${notification.notification_id}`;
    if (navigatingKey) return;

    if (notification.is_read === 0 && onMarkRead) {
      onMarkRead(notification.notification_id);
    }

    const directId = Number(notification.product_id ?? notification.id_product ?? 0);
    if (directId > 0) {
      navigateToProduct(directId);
      return;
    }

    setNavigatingKey(key);
    try {
      const fromOrder = await resolveProductByOrder(
        notification.order_id,
        notification.message,
      );
      if (fromOrder && navigateToProduct(fromOrder)) {
        return;
      }

      const fromName = await resolveProductByName(notification.message);
      if (fromName) {
        navigateToProduct(fromName);
      }
    } finally {
      setNavigatingKey(null);
    }
  };

  const handleSavingClick = async (line, index) => {
    const key = `saving-${line.order_id}-${index}`;
    if (navigatingKey) return;

    const directId = Number(line.product_id ?? line.id_product ?? 0);
    if (directId > 0) {
      navigateToProduct(directId);
      return;
    }

    setNavigatingKey(key);
    try {
      const fromName = await resolveProductByName(line.product_name);
      if (fromName && navigateToProduct(fromName)) {
        return;
      }

      const fromOrder = await resolveProductByOrder(line.order_id, line.product_name);
      if (fromOrder) {
        navigateToProduct(fromOrder);
      }
    } finally {
      setNavigatingKey(null);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        id="client-notifications-panel"
        side="right"
        showCloseButton={false}
        className="w-full max-w-full overflow-y-auto border-l border-red-500/30 bg-[var(--primario)] p-0 text-white sm:max-w-md"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/15 bg-[var(--primario)]/95 px-4 py-4 backdrop-blur-md">
          <SheetHeader className="p-0">
            <SheetTitle className="text-xl font-bold text-white">Notificaciones</SheetTitle>
            <SheetDescription className="text-xs text-white/60">
              Haz clic en un aviso o promoción para ver el producto
            </SheetDescription>
          </SheetHeader>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-full p-2 text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)]"
            aria-label="Cerrar notificaciones"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 px-4 py-4">
          {(error || stale) && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-2 text-xs text-amber-100"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                {error || 'No pudimos actualizar.'}
                {stale ? ' Mostrando la última información disponible y reintentando.' : ' Reintentando.'}
              </span>
            </div>
          )}

          <section aria-labelledby="client-notifications-avisos">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 id="client-notifications-avisos" className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-white/80">
                <Bell size={16} aria-hidden="true" /> Avisos
              </h3>
              {readCount > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)]"
                >
                  <Trash2 size={14} aria-hidden="true" /> Limpiar leídos
                </button>
              )}
            </div>

            {loading && notifications.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-5 text-sm text-white/70">
                Cargando avisos…
              </p>
            ) : notifications.length === 0 ? (
              <EmptyBlock
                icon={Bell}
                title="Sin avisos por ahora"
                text="Cuando tu pedido avance, lo verás acá."
              />
            ) : (
              <ul className="space-y-2">
                {notifications.map((notification) => {
                  const key = `notif-${notification.notification_id}`;
                  const isBusy = navigatingKey === key;

                  return (
                    <li
                      key={notification.notification_id}
                      className={`rounded-xl border px-3 py-3 transition ${
                        notification.is_read === 1
                          ? 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                          : 'border-red-400/50 bg-white/10 hover:border-red-400 hover:bg-white/15'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            notification.is_read === 1 ? 'bg-white/20' : 'bg-red-400'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => handleNotificationClick(notification)}
                            disabled={Boolean(navigatingKey)}
                            className="group block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)] rounded"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-red-200">
                                {notification.type_label}
                              </p>
                              <span className="inline-flex items-center gap-1 text-[11px] text-white/50 group-hover:text-white/90">
                                {isBusy ? (
                                  <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                                ) : (
                                  <>
                                    Ver producto
                                    <ExternalLink size={11} aria-hidden="true" />
                                  </>
                                )}
                              </span>
                            </div>
                            <p className="mt-1 break-words text-sm text-white/90 group-hover:text-white">
                              {notification.message}
                            </p>
                            <p className="mt-1 text-xs text-white/60">
                              {notification.order_number} · {notification.moment}
                            </p>
                          </button>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {notification.is_read === 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMarkRead(notification.notification_id);
                                }}
                                className="rounded-lg border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)]"
                              >
                                Marcar leído
                              </button>
                            )}

                            {notification.type === 'delivery_pending_confirm' && (
                              notification.can_confirm ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRequestConfirm(notification);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-red-500 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                                >
                                  <Check size={14} aria-hidden="true" /> Confirmar entrega
                                </button>
                              ) : (
                                <span className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-white/60">
                                  {deliveryLabel(notification)}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="client-notifications-descuentos">
            <h3 id="client-notifications-descuentos" className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-white/80">
              <Percent size={16} aria-hidden="true" /> Descuentos aplicados
            </h3>

            {savings.length === 0 ? (
              <EmptyBlock
                icon={Percent}
                title="Sin descuentos aplicados"
                text="Cuando tus comidas tengan descuento, verás el ahorro acá."
              />
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {Object.entries(savingsByCurrency).map(([currency, total]) => (
                    <span
                      key={currency}
                      className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-200"
                    >
                      Ahorro {currency}: {formatMoney(total, currency)}
                    </span>
                  ))}
                </div>

                <ul className="space-y-2">
                  {savings.map((line, index) => {
                    const key = `saving-${line.order_id}-${index}`;
                    const isBusy = navigatingKey === key;

                    return (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() => handleSavingClick(line, index)}
                          disabled={Boolean(navigatingKey)}
                          className="group flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)]"
                        >
                          <div className="min-w-0">
                            <p className="break-words text-sm font-semibold text-white/90 group-hover:text-white">
                              {line.product_name}
                            </p>
                            <p className="mt-0.5 text-xs text-white/60">
                              {line.order_number} · {line.discount_percent}% · x{line.quantity}
                            </p>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-emerald-200">
                            {isBusy ? (
                              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <>
                                {formatMoney(line.saving, line.currency)}
                                <ExternalLink size={12} className="opacity-60 group-hover:opacity-100" aria-hidden="true" />
                              </>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>

          <section aria-labelledby="client-notifications-promociones">
            <h3 id="client-notifications-promociones" className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-white/80">
              <Tag size={16} aria-hidden="true" /> Promociones vigentes
            </h3>

            {promotions.length === 0 ? (
              <EmptyBlock
                icon={Tag}
                title="Sin promociones vigentes"
                text="Vuelve a revisar más tarde."
              />
            ) : (
              <ul className="space-y-2">
                {promotions.map((promotion) => (
                  <li key={promotion.product_id}>
                    <button
                      type="button"
                      onClick={() => navigateToProduct(promotion.product_id)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left transition hover:border-red-400/50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)]"
                    >
                      <span className="min-w-0 break-words text-sm font-semibold text-white/90 group-hover:text-white">
                        {promotion.nombre}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-100 group-hover:bg-red-500/30">
                        {Number(promotion.descuento)}% OFF
                        <ExternalLink size={11} aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default NotificationsPanel;