/**
 * Lógica pura de notificaciones del cliente.
 *
 * Reglas:
 * - Ninguna función lee relojes ni hace fetch.
 * - "hoy" siempre se recibe como parámetro cuando el resultado depende de la fecha.
 * - Los importes se redondean a 2 decimales y nunca se mezclan monedas.
 */

export function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function roundMoney(value) {
  const number = toNumber(value, 0);
  return Math.round((number + Number.EPSILON) * 100) / 100;
}

export function parseDbDateTime(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }

  const match = value
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);

  if (!match) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6] || 0),
  );
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function pad(value) {
  return String(value).padStart(2, '0');
}

export function formatNotificationMoment(value, hoy = new Date()) {
  const date = parseDbDateTime(value);
  const today = parseDbDateTime(hoy);

  if (!date || !today) {
    return '';
  }

  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const dateKey = startOfDay(date).getTime();
  const todayKey = startOfDay(today).getTime();
  const yesterdayKey = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  ).getTime();

  if (dateKey === todayKey) {
    return `Hoy ${time}`;
  }
  if (dateKey === yesterdayKey) {
    return `Ayer ${time}`;
  }

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${time}`;
}

export function selectIncludedOrders({ recent = [], activeOrPending = [] } = {}) {
  const byId = new Map();

  for (const order of [...recent, ...activeOrPending]) {
    const id = Number(order?.order_id);
    if (id > 0) {
      byId.set(id, order);
    }
  }

  return [...byId.values()].sort((a, b) => {
    const dateA = parseDbDateTime(a?.created_at);
    const dateB = parseDbDateTime(b?.created_at);
    const timeA = dateA ? dateA.getTime() : 0;
    const timeB = dateB ? dateB.getTime() : 0;

    if (timeA !== timeB) {
      return timeB - timeA;
    }
    return Number(b?.order_id || 0) - Number(a?.order_id || 0);
  });
}

export function computeLineSaving({
  quantity,
  originalUnitPrice,
  original_unit_price,
  unitPrice,
  unit_price,
  discountPercent,
  discount_percent,
}) {
  const percent = Math.min(100, Math.max(0, toNumber(discountPercent ?? discount_percent, 0)));
  if (percent <= 0) {
    return 0;
  }

  const original = toNumber(
    originalUnitPrice ?? original_unit_price ?? unitPrice ?? unit_price,
    0,
  );
  const qty = Math.max(0, toNumber(quantity, 0));

  return roundMoney(original * (percent / 100) * qty);
}

export function buildSavingsLines(rawLines = []) {
  return rawLines
    .map((line) => {
      const saving = computeLineSaving({
        quantity: line.quantity,
        originalUnitPrice: line.original_unit_price ?? line.originalUnitPrice,
        unitPrice: line.unit_price ?? line.unitPrice,
        discountPercent: line.discount_percent ?? line.discountPercent,
      });

      return {
        order_id: Number(line.order_id),
        order_number: line.order_number || '',
        currency: line.currency || 'USD',
        product_name: line.product_name || '',
        quantity: toNumber(line.quantity, 0),
        unit_price: toNumber(line.unit_price ?? line.unitPrice, 0),
        original_unit_price: toNumber(
          line.original_unit_price ?? line.originalUnitPrice ?? line.unit_price ?? line.unitPrice,
          0,
        ),
        discount_percent: Math.min(
          100,
          Math.max(0, toNumber(line.discount_percent ?? line.discountPercent, 0)),
        ),
        saving,
      };
    })
    .filter((line) => line.saving > 0);
}

export function sumSavingsByCurrency(lines = []) {
  const totals = {};

  for (const line of lines) {
    const currency = line.currency || 'USD';
    totals[currency] = roundMoney((totals[currency] || 0) + toNumber(line.saving, 0));
  }

  return totals;
}

export function filterAvailablePromotions(products = [], hoy = new Date()) {
  const today = parseDbDateTime(hoy) || new Date();

  return products.filter((product) => {
    const percent = toNumber(product?.descuento ?? product?.discount_percent, 0);
    const stock = toNumber(product?.stock_on_hand ?? product?.stock, 0);

    if (percent < 1 || percent > 100 || stock <= 0) {
      return false;
    }

    const validUntil = product?.valid_until ?? product?.promotion_ends_at ?? null;
    if (validUntil) {
      const endDate = parseDbDateTime(validUntil);
      if (!endDate || endDate.getTime() < startOfDay(today).getTime()) {
        return false;
      }
    }

    return true;
  });
}

export function sortNotifications(list = []) {
  return [...list].sort((a, b) => {
    const dateA = parseDbDateTime(a?.created_at);
    const dateB = parseDbDateTime(b?.created_at);
    const timeA = dateA ? dateA.getTime() : 0;
    const timeB = dateB ? dateB.getTime() : 0;

    if (timeA !== timeB) {
      return timeB - timeA;
    }
    return Number(b?.notification_id || 0) - Number(a?.notification_id || 0);
  });
}

export function computeUnreadCount(list = []) {
  return list.filter((notification) => Number(notification?.is_read) === 0).length;
}

export function canConfirmDelivery(order = {}, delivery = {}) {
  const clientStatus = order.client_delivery_status
    ?? delivery.client_delivery_status
    ?? 'pendiente';
  const kitchenStatus = order.kitchen_status ?? delivery.kitchen_status ?? '';
  const delivered = kitchenStatus === 'entregado' || Boolean(order.served_at);

  if (clientStatus !== 'pendiente' || kitchenStatus === 'cancelado' || !delivered) {
    return false;
  }

  return delivery.can_confirm !== false;
}

export function applyMarkRead(list = [], notificationId) {
  const id = Number(notificationId);
  return list.map((notification) => (
    Number(notification?.notification_id) === id
      ? { ...notification, is_read: 1 }
      : notification
  ));
}

export function applyClearHistory(list = []) {
  return list.filter((notification) => {
    if (Number(notification?.is_read) !== 1) {
      return true;
    }

    return notification?.type === 'delivery_pending_confirm'
      && (notification?.client_delivery_status ?? 'pendiente') === 'pendiente';
  });
}

export function nextBackoff(attempt) {
  const steps = [10, 20, 40, 60];
  const index = Math.min(Math.max(0, Math.trunc(toNumber(attempt, 0))), steps.length - 1);
  return steps[index];
}

export function getNotificationTypeLabel(type) {
  const labels = {
    kitchen_accepted: 'En cocina',
    kitchen_completed: 'Listo',
    driver_assigned: 'Repartidor asignado',
    delivery_pending_confirm: 'Confirma tu entrega',
    order_cancelled: 'Pedido cancelado',
  };

  return labels[type] || 'Actualización';
}

export function formatMoney(value, currency = 'USD') {
  const amount = toNumber(value, 0);
  try {
    return new Intl.NumberFormat('es-VE', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function buildNotificationsViewModel(snapshot = {}, hoy = new Date()) {
  const orders = selectIncludedOrders({ recent: snapshot.orders || [] });
  const deliveryByOrder = new Map(
    (snapshot.delivery || []).map((delivery) => [String(delivery.order_id), delivery]),
  );

  const notifications = sortNotifications(snapshot.notifications || []).map((notification) => {
    const delivery = deliveryByOrder.get(String(notification.order_id)) || {};
    const clientStatus = notification.client_delivery_status
      ?? delivery.client_delivery_status
      ?? 'pendiente';
    const kitchenStatus = notification.kitchen_status
      ?? delivery.kitchen_status
      ?? '';

    return {
      ...notification,
      is_read: Number(notification.is_read) === 1 ? 1 : 0,
      moment: formatNotificationMoment(notification.created_at, hoy),
      client_delivery_status: clientStatus,
      kitchen_status: kitchenStatus,
      can_confirm: canConfirmDelivery(
        {
          client_delivery_status: clientStatus,
          kitchen_status: kitchenStatus,
          served_at: notification.served_at ?? null,
        },
        delivery,
      ),
      type_label: getNotificationTypeLabel(notification.type),
    };
  });

  const savings = buildSavingsLines(snapshot.savings || []);
  const promotions = filterAvailablePromotions(snapshot.promotions || [], hoy);

  return {
    orders,
    notifications,
    unread_count: computeUnreadCount(notifications),
    savings,
    savings_by_currency: sumSavingsByCurrency(savings),
    promotions,
    delivery: snapshot.delivery || [],
    has_pending_confirmation: notifications.some(
      (notification) => notification.type === 'delivery_pending_confirm' && notification.can_confirm,
    ),
  };
}

export function mergeSnapshot(previous, incoming, error) {
  if (error) {
    return {
      data: previous?.data ?? null,
      error: error instanceof Error ? error.message : String(error),
      stale: Boolean(previous?.data),
    };
  }

  return {
    data: incoming ?? null,
    error: null,
    stale: false,
  };
}
