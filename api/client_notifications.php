<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/client_orders.php';

header('Content-Type: application/json; charset=utf-8');

$db = new Database();
$pdo = $db->connect();
$method = $_SERVER['REQUEST_METHOD'];

function clientRespond(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function clientReadJson(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '', true);
    return is_array($data) ? $data : [];
}

try {
    $client = requireClientSession($pdo);
    $userId = (int)$client['user_id'];

    if ($method === 'GET') {
        $orders = clientIncludedOrders($pdo, $userId);
        $orderIds = array_map(static fn(array $order): int => (int)$order['order_id'], $orders);
        $notifications = clientNotificationsForUser($pdo, $userId, $orderIds);
        $unreadCount = 0;
        foreach ($notifications as $notification) {
            if ((int)$notification['is_read'] === 0) {
                $unreadCount++;
            }
        }

        clientRespond([
            'success' => true,
            'data' => [
                'orders'        => clientOrdersSummary($orders),
                'notifications' => $notifications,
                'unread_count'  => $unreadCount,
                'savings'       => clientSavingsLines($pdo, $userId, $orderIds),
                'promotions'    => clientActivePromotions($pdo),
                'delivery'      => clientDeliveryStates($orders),
            ],
        ]);
    }

    if ($method === 'POST') {
        $input = clientReadJson();
        $action = (string)($input['action'] ?? '');

        if ($action === 'mark_read') {
            $notificationId = (int)($input['notification_id'] ?? 0);
            if ($notificationId <= 0) {
                clientRespond(['success' => false, 'error' => 'notification_id inválido'], 422);
            }

            $check = $pdo->prepare(
                'SELECT notification_id FROM order_notifications
                 WHERE notification_id = :notification_id AND user_id = :user_id
                 LIMIT 1'
            );
            $check->execute([':notification_id' => $notificationId, ':user_id' => $userId]);
            if (!$check->fetch(PDO::FETCH_ASSOC)) {
                clientRespond(['success' => false, 'error' => 'Aviso no encontrado'], 404);
            }

            $upd = $pdo->prepare(
                'UPDATE order_notifications SET is_read = 1
                 WHERE notification_id = :notification_id AND user_id = :user_id AND is_read = 0'
            );
            $upd->execute([':notification_id' => $notificationId, ':user_id' => $userId]);

            $count = $pdo->prepare('SELECT COUNT(*) FROM order_notifications WHERE user_id = :user_id AND is_read = 0');
            $count->execute([':user_id' => $userId]);

            clientRespond([
                'success' => true,
                'data' => [
                    'notification_id' => $notificationId,
                    'is_read'         => 1,
                    'unread_count'    => (int)$count->fetchColumn(),
                ],
            ]);
        }

        if ($action === 'clear_history') {
            $del = $pdo->prepare(
                "DELETE n FROM order_notifications n
                 LEFT JOIN orders_clientes o ON o.order_id = n.order_id
                 WHERE n.user_id = :user_id
                   AND n.is_read = 1
                   AND NOT (
                       n.type = 'delivery_pending_confirm'
                       AND COALESCE(o.client_delivery_status, 'pendiente') = 'pendiente'
                   )"
            );
            $del->execute([':user_id' => $userId]);

            $count = $pdo->prepare('SELECT COUNT(*) FROM order_notifications WHERE user_id = :user_id AND is_read = 0');
            $count->execute([':user_id' => $userId]);

            clientRespond([
                'success' => true,
                'data' => [
                    'deleted'      => $del->rowCount(),
                    'unread_count' => (int)$count->fetchColumn(),
                ],
            ]);
        }

        clientRespond(['success' => false, 'error' => 'Acción no válida'], 400);
    }

    clientRespond(['success' => false, 'error' => 'Método no permitido'], 405);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('[client_notifications] ' . $e->getMessage());
    clientRespond(['success' => false, 'error' => 'No pudimos completar la solicitud'], 500);
}
