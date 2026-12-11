<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/client_orders.php';
require_once __DIR__ . '/helpers/driver_payout.php';

header('Content-Type: application/json; charset=utf-8');

$db = new Database();
$pdo = $db->connect();
$method = $_SERVER['REQUEST_METHOD'];

function confirmationRespond(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function confirmationReadJson(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);
    return is_array($data) ? $data : [];
}

function confirmationState(array $order): array
{
    return [
        'order_id'               => (int)$order['order_id'],
        'client_delivery_status' => (string)$order['client_delivery_status'],
        'client_confirmed_at'    => $order['client_confirmed_at'] ?? null,
        'client_dispute_reason'  => $order['client_dispute_reason'] ?? null,
        'kitchen_status'         => (string)$order['kitchen_status'],
        'delivery_fee'           => isset($order['delivery_fee']) ? (float)$order['delivery_fee'] : 0.0,
        'distance_km'            => isset($order['distance_km']) && $order['distance_km'] !== null ? (float)$order['distance_km'] : null,
        'total'                  => isset($order['total']) ? (float)$order['total'] : 0.0,
    ];
}

try {
    if ($method !== 'POST') {
        confirmationRespond(['success' => false, 'error' => 'Método no permitido'], 405);
    }

    $client = requireClientSession($pdo);
    $userId = (int)$client['user_id'];

    $input = confirmationReadJson();
    $orderId = (int)($input['order_id'] ?? 0);
    $decision = (string)($input['decision'] ?? '');
    $reason = trim((string)($input['reason'] ?? ''));

    if ($orderId <= 0) {
        confirmationRespond(['success' => false, 'error' => 'order_id inválido'], 422);
    }
    if (!in_array($decision, ['confirmada', 'rechazada'], true)) {
        confirmationRespond(['success' => false, 'error' => 'Decisión inválida'], 422);
    }
    if (function_exists('mb_substr')) {
        $reason = mb_substr($reason, 0, 500);
    } else {
        $reason = substr($reason, 0, 500);
    }

    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'SELECT * FROM orders_clientes
         WHERE order_id = :order_id AND user_id = :user_id
         FOR UPDATE'
    );
    $stmt->execute([':order_id' => $orderId, ':user_id' => $userId]);
    $order = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$order) {
        $pdo->rollBack();
        confirmationRespond(['success' => false, 'error' => 'Pedido no encontrado'], 404);
    }

    if ($order['client_delivery_status'] !== 'pendiente') {
        $driverPayout = $order['client_delivery_status'] === 'confirmada'
            ? payDriverOnClientConfirmation($pdo, $orderId, 'sistema_entrega')
            : null;

        $stmtReload = $pdo->prepare('SELECT * FROM orders_clientes WHERE order_id = :order_id LIMIT 1');
        $stmtReload->execute([':order_id' => $orderId]);
        $reloaded = $stmtReload->fetch(PDO::FETCH_ASSOC) ?: $order;

        $pdo->commit();
        confirmationRespond([
            'success' => true,
            'data' => confirmationState($reloaded) + [
                'idempotent' => true,
                'driver_payout' => $driverPayout,
            ],
        ]);
    }

    if ($order['kitchen_status'] === 'cancelado') {
        $pdo->rollBack();
        confirmationRespond(['success' => false, 'error' => 'El pedido fue cancelado'], 409);
    }

    $delivered = $order['kitchen_status'] === 'entregado' || !empty($order['served_at']);
    if (!$delivered) {
        $pdo->rollBack();
        confirmationRespond(['success' => false, 'error' => 'La entrega aún no fue marcada'], 409);
    }

    $ensure = $pdo->prepare(
        'INSERT IGNORE INTO order_notifications
         (order_id, user_id, message, type, is_read, created_at)
         VALUES (:order_id, :user_id, :message, :type, 0, NOW())'
    );
    $ensure->execute([
        ':order_id' => $orderId,
        ':user_id'  => $userId,
        ':message'  => clientNotificationMessage('delivery_pending_confirm', $order),
        ':type'     => 'delivery_pending_confirm',
    ]);

    $reasonToStore = $decision === 'rechazada' && $reason !== '' ? $reason : null;

    $upd = $pdo->prepare(
        "UPDATE orders_clientes
            SET client_delivery_status = :decision,
                client_confirmed_at = NOW(),
                client_dispute_reason = :reason
          WHERE order_id = :order_id
            AND user_id = :user_id
            AND client_delivery_status = 'pendiente'"
    );
    $upd->execute([
        ':decision' => $decision,
        ':reason'   => $reasonToStore,
        ':order_id' => $orderId,
        ':user_id'  => $userId,
    ]);

    $read = $pdo->prepare(
        "UPDATE order_notifications
            SET is_read = 1
          WHERE order_id = :order_id
            AND user_id = :user_id
            AND type = 'delivery_pending_confirm'"
    );
    $read->execute([':order_id' => $orderId, ':user_id' => $userId]);

    $driverPayout = null;
    if ($decision === 'confirmada') {
        $driverPayout = payDriverOnClientConfirmation($pdo, $orderId, 'sistema_entrega');
    }

    $stmt = $pdo->prepare('SELECT * FROM orders_clientes WHERE order_id = :order_id LIMIT 1');
    $stmt->execute([':order_id' => $orderId]);
    $updated = $stmt->fetch(PDO::FETCH_ASSOC);

    $pdo->commit();

    confirmationRespond([
        'success' => true,
        'data' => confirmationState($updated ?: $order) + [
            'idempotent' => false,
            'driver_payout' => $driverPayout,
        ],
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('[client_delivery_confirmation] ' . $e->getMessage());
    confirmationRespond(['success' => false, 'error' => 'No pudimos completar la solicitud'], 500);
}