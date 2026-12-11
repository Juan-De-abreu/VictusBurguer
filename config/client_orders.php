<?php
declare(strict_types=1);

/**
 * Dominio de pedidos y avisos del cliente.
 *
 * Este archivo no imprime respuestas: devuelve datos o escribe avisos.
 * La identidad se recibe ya validada por requireClientSession().
 */

function clientIncludedOrders(PDO $pdo, int $userId): array
{
    $stmtRecent = $pdo->prepare(
        'SELECT * FROM orders_clientes
         WHERE user_id = :user_id
         ORDER BY created_at DESC, order_id DESC
         LIMIT 10'
    );
    $stmtRecent->execute([':user_id' => $userId]);
    $recent = $stmtRecent->fetchAll(PDO::FETCH_ASSOC);

    $stmtActive = $pdo->prepare(
        "SELECT * FROM orders_clientes
         WHERE user_id = :user_id
           AND (
                kitchen_status NOT IN ('entregado', 'cancelado')
                OR (
                    client_delivery_status = 'pendiente'
                    AND (kitchen_status = 'entregado' OR served_at IS NOT NULL)
                )
           )"
    );
    $stmtActive->execute([':user_id' => $userId]);
    $active = $stmtActive->fetchAll(PDO::FETCH_ASSOC);

    $byId = [];
    foreach (array_merge($recent, $active) as $order) {
        $byId[(int)$order['order_id']] = $order;
    }

    $orders = array_values($byId);
    usort($orders, static function (array $a, array $b): int {
        $byDate = strcmp((string)$b['created_at'], (string)$a['created_at']);
        return $byDate !== 0 ? $byDate : ((int)$b['order_id'] <=> (int)$a['order_id']);
    });

    return $orders;
}

function clientNotificationMessage(string $type, array $order): string
{
    $reference = !empty($order['order_number'])
        ? (string)$order['order_number']
        : ('#' . (int)$order['order_id']);

    $messages = [
        'kitchen_accepted'        => "Tu pedido {$reference} entró en cocina.",
        'kitchen_completed'       => "Tu pedido {$reference} salió de cocina.",
        'driver_assigned'         => "Un repartidor tomó tu pedido {$reference}.",
        'delivery_pending_confirm' => "El Uber marcó como entregado tu pedido {$reference}. Confirma si lo recibiste.",
        'order_cancelled'         => "Tu pedido {$reference} fue cancelado.",
    ];

    return $messages[$type] ?? "Tu pedido {$reference} tiene una actualización.";
}

function clientDetectableEvents(array $order): array
{
    $status = (string)($order['kitchen_status'] ?? 'pendiente');

    if ($status === 'cancelado') {
        return ['order_cancelled'];
    }

    $hasPassedKitchen = in_array($status, ['en_cocina', 'cocinado', 'entregado'], true)
        || !empty($order['cooked_at'])
        || !empty($order['served_at']);
    $hasFinishedCooking = in_array($status, ['cocinado', 'entregado'], true)
        || !empty($order['cooked_at'])
        || !empty($order['served_at']);
    $hasDriver = !empty($order['driver_user_id']);
    $hasDelivered = $status === 'entregado' || !empty($order['served_at']);

    $events = [];
    if ($hasPassedKitchen) {
        $events[] = 'kitchen_accepted';
    }
    if ($hasFinishedCooking) {
        $events[] = 'kitchen_completed';
    }
    if ($hasDriver) {
        $events[] = 'driver_assigned';
    }
    if ($hasDelivered) {
        $events[] = 'delivery_pending_confirm';
    }

    return $events;
}

/**
 * Crea los avisos detectables del pedido. Es idempotente por (order_id, type).
 * No crea avisos si el cliente ya dio una respuesta definitiva.
 */
function syncOrderNotifications(PDO $pdo, int $orderId): void
{
    $stmt = $pdo->prepare('SELECT * FROM orders_clientes WHERE order_id = :order_id LIMIT 1');
    $stmt->execute([':order_id' => $orderId]);
    $order = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$order) {
        return;
    }

    if (($order['client_delivery_status'] ?? 'pendiente') !== 'pendiente') {
        return;
    }

    $insert = $pdo->prepare(
        'INSERT IGNORE INTO order_notifications
         (order_id, user_id, message, type, is_read, created_at)
         VALUES (:order_id, :user_id, :message, :type, 0, NOW())'
    );

    foreach (clientDetectableEvents($order) as $type) {
        $insert->execute([
            ':order_id' => (int)$order['order_id'],
            ':user_id'  => (int)$order['user_id'],
            ':message'  => clientNotificationMessage($type, $order),
            ':type'     => $type,
        ]);
    }
}

function clientNotificationsForUser(PDO $pdo, int $userId, array $orderIds): array
{
    $orderIds = array_values(array_unique(array_map('intval', $orderIds)));
    if ($orderIds === []) {
        return [];
    }

    $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
    $sql = "SELECT n.notification_id, n.order_id, n.type, n.message, n.is_read, n.created_at,
                   o.order_number, o.kitchen_status, o.client_delivery_status, o.client_confirmed_at
            FROM order_notifications n
            INNER JOIN orders_clientes o ON o.order_id = n.order_id
            WHERE n.user_id = ? AND n.order_id IN ({$placeholders})
            ORDER BY n.created_at DESC, n.notification_id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute(array_merge([$userId], $orderIds));
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function clientSavingsLines(PDO $pdo, int $userId, array $orderIds): array
{
    $orderIds = array_values(array_unique(array_map('intval', $orderIds)));
    if ($orderIds === []) {
        return [];
    }

    $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
    $sql = "SELECT oi.order_id, o.order_number, o.currency, oi.product_name,
                   oi.quantity, oi.unit_price, oi.original_unit_price, oi.discount_percent
            FROM order_items_clientes oi
            INNER JOIN orders_clientes o ON o.order_id = oi.order_id
            WHERE o.user_id = ? AND oi.order_id IN ({$placeholders})
              AND oi.discount_percent > 0
            ORDER BY o.created_at DESC, oi.order_item_id ASC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute(array_merge([$userId], $orderIds));
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function clientActivePromotions(PDO $pdo): array
{
    $sql = "SELECT p.product_id, p.nombre, p.descuento, p.image_url,
                   (SELECT MAX(pi.stock_on_hand)
                      FROM product_inventory pi
                     WHERE pi.product_id = p.product_id) AS stock_on_hand
            FROM products p
            WHERE p.descuento BETWEEN 1 AND 100
              AND EXISTS (
                  SELECT 1 FROM product_inventory pi
                   WHERE pi.product_id = p.product_id
                     AND pi.stock_on_hand > 0
              )
            ORDER BY p.descuento DESC, p.nombre ASC";

    $stmt = $pdo->query($sql);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function clientDeliveryStates(array $orders): array
{
    $states = [];
    foreach ($orders as $order) {
        $status = (string)($order['kitchen_status'] ?? 'pendiente');
        $deliveryStatus = (string)($order['client_delivery_status'] ?? 'pendiente');
        $delivered = $status === 'entregado' || !empty($order['served_at']);

        $states[] = [
            'order_id'              => (int)$order['order_id'],
            'order_number'          => (string)($order['order_number'] ?? ''),
            'kitchen_status'        => $status,
            'client_delivery_status'=> $deliveryStatus,
            'client_confirmed_at'   => $order['client_confirmed_at'] ?? null,
            'client_dispute_reason' => $order['client_dispute_reason'] ?? null,
            'can_confirm'           => $deliveryStatus === 'pendiente'
                && $status !== 'cancelado'
                && $delivered,
        ];
    }

    return $states;
}

function clientOrdersSummary(array $orders): array
{
    return array_map(static function (array $order): array {
        return [
            'order_id'               => (int)$order['order_id'],
            'order_number'           => (string)($order['order_number'] ?? ''),
            'currency'               => (string)($order['currency'] ?? 'USD'),
            'total'                  => $order['total'] ?? '0.00',
            'kitchen_status'         => (string)($order['kitchen_status'] ?? 'pendiente'),
            'client_delivery_status' => (string)($order['client_delivery_status'] ?? 'pendiente'),
            'client_confirmed_at'    => $order['client_confirmed_at'] ?? null,
            'created_at'             => (string)($order['created_at'] ?? ''),
        ];
    }, $orders);
}
