import test from 'node:test';
import assert from 'node:assert/strict';

import {
  applyClearHistory,
  applyMarkRead,
  buildNotificationsViewModel,
  buildSavingsLines,
  canConfirmDelivery,
  computeLineSaving,
  computeUnreadCount,
  filterAvailablePromotions,
  formatNotificationMoment,
  mergeSnapshot,
  nextBackoff,
  selectIncludedOrders,
  sortNotifications,
  sumSavingsByCurrency,
} from './notificationLogic.js';

test('selectIncludedOrders une, deduplica y ordena por fecha y order_id', () => {
  const recent = [
    { order_id: 1, created_at: '2026-12-01 10:00:00', marker: 'recent' },
    { order_id: 2, created_at: '2026-12-05 10:00:00', marker: 'recent' },
  ];
  const activeOrPending = [
    { order_id: 2, created_at: '2026-12-05 10:00:00', marker: 'active' },
    { order_id: 3, created_at: '2026-11-01 10:00:00', marker: 'active' },
  ];

  const result = selectIncludedOrders({ recent, activeOrPending });

  assert.deepEqual(result.map((order) => order.order_id), [2, 1, 3]);
  assert.equal(result[0].marker, 'active');
});

test('sortNotifications desempata por notification_id DESC', () => {
  const result = sortNotifications([
    { notification_id: 10, created_at: '2026-12-11 10:00:00' },
    { notification_id: 11, created_at: '2026-12-11 10:00:00' },
    { notification_id: 9, created_at: '2026-12-12 10:00:00' },
  ]);

  assert.deepEqual(result.map((item) => item.notification_id), [9, 11, 10]);
});

test('computeLineSaving aplica la fórmula y redondea a 2 decimales', () => {
  assert.equal(
    computeLineSaving({ quantity: 2, originalUnitPrice: 5.5, discountPercent: 50 }),
    5.5,
  );
  assert.equal(
    computeLineSaving({ quantity: 1, originalUnitPrice: 3.33, discountPercent: 33.33 }),
    1.11,
  );
});

test('sumSavingsByCurrency separa USD y VES sin mezclar', () => {
  const totals = sumSavingsByCurrency([
    { currency: 'USD', saving: 5.5 },
    { currency: 'USD', saving: 1.11 },
    { currency: 'VES', saving: 20 },
  ]);

  assert.deepEqual(totals, { USD: 6.61, VES: 20 });
});

test('buildSavingsLines ignora líneas sin descuento', () => {
  const lines = buildSavingsLines([
    {
      order_id: 1,
      currency: 'USD',
      quantity: 2,
      original_unit_price: '5.50',
      unit_price: '2.75',
      discount_percent: '50.00',
    },
    {
      order_id: 1,
      currency: 'USD',
      quantity: 1,
      original_unit_price: '9.50',
      unit_price: '9.50',
      discount_percent: '0.00',
    },
  ]);

  assert.equal(lines.length, 1);
  assert.equal(lines[0].saving, 5.5);
});

test('filterAvailablePromotions exige descuento 1-100 y stock disponible', () => {
  const hoy = new Date(2026, 11, 11, 12, 0, 0);
  const products = [
    { product_id: 1, descuento: 50, stock_on_hand: '50.00' },
    { product_id: 2, descuento: 100, stock_on_hand: '1.00' },
    { product_id: 3, descuento: 0, stock_on_hand: '50.00' },
    { product_id: 4, descuento: 30, stock_on_hand: '0.00' },
    { product_id: 5, descuento: 30 },
    { product_id: 6, descuento: 30, stock_on_hand: '5.00', valid_until: '2026-12-10 23:59:59' },
  ];

  const result = filterAvailablePromotions(products, hoy);

  assert.deepEqual(result.map((product) => product.product_id), [1, 2]);
});

test('computeUnreadCount cuenta solo is_read = 0', () => {
  assert.equal(
    computeUnreadCount([
      { is_read: 0 },
      { is_read: '1' },
      { is_read: '0' },
    ]),
    2,
  );
});

test('applyMarkRead es idempotente y no toca otros avisos', () => {
  const list = [
    { notification_id: 1, is_read: 0 },
    { notification_id: 2, is_read: 0 },
  ];

  const once = applyMarkRead(list, 1);
  const twice = applyMarkRead(once, 1);

  assert.deepEqual(once, twice);
  assert.equal(once[0].is_read, 1);
  assert.equal(once[1].is_read, 0);
});

test('applyClearHistory conserva la confirmación pendiente', () => {
  const list = [
    { notification_id: 1, type: 'kitchen_accepted', is_read: 1 },
    { notification_id: 2, type: 'delivery_pending_confirm', is_read: 1, client_delivery_status: 'pendiente' },
    { notification_id: 3, type: 'delivery_pending_confirm', is_read: 1, client_delivery_status: 'confirmada' },
    { notification_id: 4, type: 'kitchen_completed', is_read: 0 },
  ];

  const result = applyClearHistory(list);

  assert.deepEqual(result.map((item) => item.notification_id), [2, 4]);
});

test('canConfirmDelivery exige entrega pendiente, entregada y no cancelada', () => {
  assert.equal(
    canConfirmDelivery({ client_delivery_status: 'pendiente', kitchen_status: 'entregado' }),
    true,
  );
  assert.equal(
    canConfirmDelivery({ client_delivery_status: 'confirmada', kitchen_status: 'entregado' }),
    false,
  );
  assert.equal(
    canConfirmDelivery({ client_delivery_status: 'pendiente', kitchen_status: 'cancelado' }),
    false,
  );
  assert.equal(
    canConfirmDelivery({ client_delivery_status: 'pendiente', kitchen_status: 'en_cocina' }),
    false,
  );
});

test('nextBackoff produce 10, 20, 40 y se queda en 60', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(nextBackoff), [10, 20, 40, 60, 60]);
});

test('formatNotificationMoment usa hoy, ayer y fecha completa', () => {
  const hoy = new Date(2026, 11, 11, 15, 0, 0);

  assert.equal(formatNotificationMoment('2026-12-11 11:07:13', hoy), 'Hoy 11:07');
  assert.equal(formatNotificationMoment('2026-12-10 21:01:08', hoy), 'Ayer 21:01');
  assert.equal(formatNotificationMoment('2026-05-01 14:15:00', hoy), '01/05/2026 14:15');
});

test('mergeSnapshot conserva el último estado ante error', () => {
  const previous = { data: { unread_count: 2 } };

  const failed = mergeSnapshot(previous, null, new Error('sin red'));
  assert.deepEqual(failed.data, previous.data);
  assert.equal(failed.stale, true);
  assert.equal(failed.error, 'sin red');

  const fresh = mergeSnapshot(previous, { unread_count: 1 }, null);
  assert.deepEqual(fresh.data, { unread_count: 1 });
  assert.equal(fresh.stale, false);
});

test('buildNotificationsViewModel integra contador, ahorros, promociones y confirmación', () => {
  const hoy = new Date(2026, 11, 11, 15, 0, 0);
  const snapshot = {
    orders: [{ order_id: 1, created_at: '2026-12-11 10:00:00' }],
    notifications: [
      {
        notification_id: 2,
        order_id: 1,
        type: 'delivery_pending_confirm',
        message: 'Confirma',
        is_read: 0,
        created_at: '2026-12-11 11:00:00',
        kitchen_status: 'entregado',
        client_delivery_status: 'pendiente',
      },
      {
        notification_id: 1,
        order_id: 1,
        type: 'kitchen_accepted',
        message: 'En cocina',
        is_read: 1,
        created_at: '2026-12-11 10:30:00',
      },
    ],
    savings: [
      {
        order_id: 1,
        currency: 'USD',
        quantity: 2,
        original_unit_price: '5.50',
        discount_percent: '50.00',
      },
    ],
    promotions: [{ product_id: 1, descuento: 50, stock_on_hand: '50.00' }],
    delivery: [
      {
        order_id: 1,
        kitchen_status: 'entregado',
        client_delivery_status: 'pendiente',
        can_confirm: true,
      },
    ],
  };

  const model = buildNotificationsViewModel(snapshot, hoy);

  assert.equal(model.unread_count, 1);
  assert.equal(model.savings_by_currency.USD, 5.5);
  assert.equal(model.promotions.length, 1);
  assert.equal(model.notifications[0].moment, 'Hoy 11:00');
  assert.equal(model.notifications[0].can_confirm, true);
  assert.equal(model.has_pending_confirmation, true);
});
