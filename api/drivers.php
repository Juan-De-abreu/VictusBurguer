<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/delivery_pricing.php';
require_once __DIR__ . '/../config/client_orders.php';

header('Content-Type: application/json; charset=utf-8');

$db = new Database();
$pdo = $db->connect();
$method = $_SERVER['REQUEST_METHOD'];

function readJsonOrForm(): array
{
    $raw = file_get_contents('php://input');
    $input = json_decode($raw ?: '', true);
    if (is_array($input)) {
        return $input;
    }
    if (!empty($_POST)) {
        return $_POST;
    }
    parse_str($raw ?: '', $parsed);
    return is_array($parsed) ? $parsed : [];
}

function syncDriverVehicleSummary(PDO $pdo, int $driverUserId): void
{
    $stmt = $pdo->prepare("
        SELECT tipo_vehiculo, marca, modelo, placa
        FROM driver_vehicles
        WHERE user_id = :user_id AND is_active = 1
        ORDER BY vehicle_id DESC
        LIMIT 1
    ");
    $stmt->execute([':user_id' => $driverUserId]);
    $active = $stmt->fetch(PDO::FETCH_ASSOC);

    $summary = null;
    if ($active) {
        $tipo = ucfirst((string)$active['tipo_vehiculo']);
        $marcaModelo = trim((string)$active['marca'] . ' ' . (string)$active['modelo']);
        $summary = trim("{$tipo} {$marcaModelo} ({$active['placa']})");
    }

    $upd = $pdo->prepare("
        UPDATE drivers
        SET vehiculo = :vehiculo
        WHERE user_id = :user_id
    ");
    $upd->execute([
        ':vehiculo' => $summary,
        ':user_id'  => $driverUserId,
    ]);
}

try {
    $action = $_GET['action'] ?? '';

    switch ($method) {
        case 'GET':
            if ($action === 'active_delivery') {
                try {
                    $driverUserId = isset($_GET['driver_user_id'])
                        ? (int)$_GET['driver_user_id']
                        : (int)($_SESSION['user']['user_id'] ?? $_SESSION['user']['id'] ?? 0);

                    if ($driverUserId <= 0) {
                        http_response_code(400);
                        echo json_encode([
                            'success' => false,
                            'data' => null,
                            'items' => [],
                            'error' => 'driver_user_id inválido',
                        ], JSON_UNESCAPED_UNICODE);
                        exit;
                    }

                    // 1. Perfil del repartidor (por user_id)
                    $stmtDriver = $pdo->prepare("
            SELECT driver_id, user_id, nombre, foto_url, vehiculo, estado, activo
            FROM drivers
            WHERE user_id = :user_id
            LIMIT 1
        ");
                    $stmtDriver->execute([':user_id' => $driverUserId]);
                    $driver = $stmtDriver->fetch(PDO::FETCH_ASSOC) ?: null;

                    // 2. Pedido activo asignado en orders_clientes
                    $stmtOrder = $pdo->prepare("
            SELECT
                o.*,
                u.nombre AS customer_name,
                u.telefono AS customer_phone
            FROM orders_clientes o
            LEFT JOIN users u ON o.user_id = u.user_id
            WHERE o.driver_user_id = :driver_user_id
              AND o.kitchen_status NOT IN ('entregado', 'cancelado')
              AND (o.client_delivery_status IS NULL OR o.client_delivery_status = 'pendiente')
            ORDER BY COALESCE(o.driver_assigned_at, o.created_at) DESC
            LIMIT 1
        ");
                    $stmtOrder->execute([':driver_user_id' => $driverUserId]);
                    $activeOrder = $stmtOrder->fetch(PDO::FETCH_ASSOC) ?: null;

                    // 3. Ítems del pedido activo
                    $items = [];
                    if ($activeOrder && !empty($activeOrder['order_id'])) {
                        $stmtItems = $pdo->prepare("
                SELECT
                    order_item_id,
                    order_id,
                    product_id,
                    product_name,
                    quantity,
                    unit_price,
                    line_total
                FROM order_items_clientes
                WHERE order_id = :order_id
                ORDER BY order_item_id ASC
            ");
                        $stmtItems->execute([':order_id' => (int)$activeOrder['order_id']]);
                        $items = $stmtItems->fetchAll(PDO::FETCH_ASSOC);
                    }

                    http_response_code(200);
                    echo json_encode([
                        'success' => true,
                        'data' => $activeOrder,
                        'items' => $items,
                        'driver' => $driver,
                        'error' => null,
                    ], JSON_UNESCAPED_UNICODE);
                    exit;
                } catch (Throwable $e) {
                    error_log('Error en drivers.php active_delivery: ' . $e->getMessage());
                    http_response_code(500);
                    echo json_encode([
                        'success' => false,
                        'data' => null,
                        'items' => [],
                        'error' => $e->getMessage(),
                    ], JSON_UNESCAPED_UNICODE);
                    exit;
                }
            }

            if ($action === 'vehicles') {
                $driverUserId = isset($_GET['driver_user_id']) ? (int)$_GET['driver_user_id'] : 0;
                if ($driverUserId <= 0) {
                    http_response_code(422);
                    echo json_encode(['success' => false, 'error' => 'driver_user_id es requerido'], JSON_UNESCAPED_UNICODE);
                    break;
                }

                $stmt = $pdo->prepare("
                    SELECT
                        vehicle_id,
                        user_id,
                        driver_id,
                        tipo_vehiculo,
                        marca,
                        modelo,
                        placa,
                        color,
                        is_active,
                        created_at,
                        updated_at
                    FROM driver_vehicles
                    WHERE user_id = :user_id
                    ORDER BY is_active DESC, vehicle_id DESC
                ");
                $stmt->execute([':user_id' => $driverUserId]);
                echo json_encode(['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)], JSON_UNESCAPED_UNICODE);
                break;
            }

            $driverUserId = isset($_GET['driver_user_id']) ? (int)$_GET['driver_user_id'] : 0;

            if ($driverUserId > 0) {
                $stmt = $pdo->prepare("
                    SELECT
                        u.user_id,
                        u.nombre,
                        u.email,
                        u.telefono,
                        u.rol,
                        d.driver_id,
                        COALESCE(d.estado, 'disponible') AS driver_status,
                        d.vehiculo AS vehiculo_resumen,
                        d.latitud_actual,
                        d.longitud_actual,
                        dv.vehicle_id,
                        dv.tipo_vehiculo,
                        dv.marca,
                        dv.modelo,
                        dv.placa,
                        dv.color
                    FROM users u
                    LEFT JOIN drivers d ON d.user_id = u.user_id
                    LEFT JOIN driver_vehicles dv ON dv.user_id = u.user_id AND dv.is_active = 1
                    WHERE u.user_id = :user_id
                    LIMIT 1
                ");
                $stmt->execute([':user_id' => $driverUserId]);
                $driver = $stmt->fetch(PDO::FETCH_ASSOC);

                if (!$driver) {
                    http_response_code(404);
                    echo json_encode(['success' => false, 'error' => 'Repartidor no encontrado'], JSON_UNESCAPED_UNICODE);
                    break;
                }

                $driver['has_vehicle'] = !empty($driver['vehicle_id']);
                echo json_encode(['success' => true, 'data' => $driver], JSON_UNESCAPED_UNICODE);
                break;
            }

            $stmt = $pdo->query("
                SELECT
                    u.user_id,
                    u.nombre,
                    u.email,
                    u.telefono,
                    d.driver_id,
                    COALESCE(d.estado, 'disponible') AS driver_status,
                    d.vehiculo AS vehiculo_resumen,
                    d.latitud_actual,
                    d.longitud_actual,
                    dv.vehicle_id,
                    dv.tipo_vehiculo,
                    dv.placa
                FROM users u
                LEFT JOIN drivers d ON d.user_id = u.user_id
                LEFT JOIN driver_vehicles dv ON dv.user_id = u.user_id AND dv.is_active = 1
                WHERE u.rol = 1
                ORDER BY u.user_id ASC
            ");
            echo json_encode(['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)], JSON_UNESCAPED_UNICODE);
            break;

        case 'POST':
            $input = readJsonOrForm();
            $postAction = trim((string)($input['action'] ?? $action ?? 'create'));
            $driverUserId = isset($input['driver_user_id']) ? (int)$input['driver_user_id'] : 0;

            if ($driverUserId <= 0) {
                http_response_code(422);
                echo json_encode(['success' => false, 'error' => 'driver_user_id es requerido'], JSON_UNESCAPED_UNICODE);
                break;
            }

            $pdo->beginTransaction();

            $stmtDriver = $pdo->prepare("SELECT user_id, nombre, rol FROM users WHERE user_id = :user_id LIMIT 1");
            $stmtDriver->execute([':user_id' => $driverUserId]);
            $driverUser = $stmtDriver->fetch(PDO::FETCH_ASSOC);

            if (!$driverUser || (int)$driverUser['rol'] !== 1) {
                throw new RuntimeException('Usuario repartidor inválido');
            }

            $stmtDrvRow = $pdo->prepare("SELECT driver_id FROM drivers WHERE user_id = :user_id LIMIT 1");
            $stmtDrvRow->execute([':user_id' => $driverUserId]);
            $drvRow = $stmtDrvRow->fetch(PDO::FETCH_ASSOC);
            $driverId = $drvRow ? (int)$drvRow['driver_id'] : null;

            if (!$driverId) {
                $insDrv = $pdo->prepare("
                    INSERT INTO drivers (user_id, nombre, estado, activo)
                    VALUES (:user_id, :nombre, 'disponible', 1)
                ");
                $insDrv->execute([
                    ':user_id' => $driverUserId,
                    ':nombre'  => $driverUser['nombre'] ?: 'Repartidor',
                ]);
                $driverId = (int)$pdo->lastInsertId();
            }

            if ($postAction === 'delete') {
                $vehicleId = isset($input['vehicle_id']) ? (int)$input['vehicle_id'] : 0;
                if ($vehicleId <= 0) {
                    throw new RuntimeException('vehicle_id es requerido para eliminar');
                }

                $del = $pdo->prepare("
                    DELETE FROM driver_vehicles
                    WHERE vehicle_id = :vehicle_id AND user_id = :user_id
                ");
                $del->execute([
                    ':vehicle_id' => $vehicleId,
                    ':user_id'    => $driverUserId,
                ]);

                if ($del->rowCount() === 0) {
                    throw new RuntimeException('Vehículo no encontrado para este repartidor');
                }

                syncDriverVehicleSummary($pdo, $driverUserId);
                $pdo->commit();
                echo json_encode(['success' => true, 'message' => 'Vehículo eliminado'], JSON_UNESCAPED_UNICODE);
                break;
            }

            $tipoVehiculo = strtolower(trim((string)($input['tipo_vehiculo'] ?? 'carro')));
            $marca = trim((string)($input['marca'] ?? ''));
            $modelo = trim((string)($input['modelo'] ?? ''));
            $placa = strtoupper(trim((string)($input['placa'] ?? '')));
            $color = isset($input['color']) && trim((string)$input['color']) !== ''
                ? trim((string)$input['color'])
                : null;
            $isActive = isset($input['is_active']) ? (int)((bool)$input['is_active']) : 1;

            if (!in_array($tipoVehiculo, ['moto', 'carro', 'bicicleta'], true)) {
                throw new RuntimeException('Tipo de vehículo inválido (moto, carro o bicicleta)');
            }
            if ($marca === '' || $modelo === '' || $placa === '') {
                throw new RuntimeException('Marca, modelo y placa son obligatorios');
            }

            $vehicleId = isset($input['vehicle_id']) && (int)$input['vehicle_id'] > 0
                ? (int)$input['vehicle_id']
                : 0;

            $stmtDup = $pdo->prepare("
                SELECT vehicle_id
                FROM driver_vehicles
                WHERE placa = :placa AND vehicle_id <> :vehicle_id
                LIMIT 1
            ");
            $stmtDup->execute([
                ':placa'      => $placa,
                ':vehicle_id' => $vehicleId,
            ]);
            if ($stmtDup->fetch(PDO::FETCH_ASSOC)) {
                throw new RuntimeException('Ya existe un vehículo registrado con esa placa');
            }

            if ($isActive === 1) {
                $deact = $pdo->prepare("
                    UPDATE driver_vehicles
                    SET is_active = 0
                    WHERE user_id = :user_id
                ");
                $deact->execute([':user_id' => $driverUserId]);
            }

            if ($postAction === 'update' && $vehicleId > 0) {
                $upd = $pdo->prepare("
                    UPDATE driver_vehicles
                    SET driver_id = :driver_id,
                        tipo_vehiculo = :tipo_vehiculo,
                        marca = :marca,
                        modelo = :modelo,
                        placa = :placa,
                        color = :color,
                        is_active = :is_active
                    WHERE vehicle_id = :vehicle_id AND user_id = :user_id
                ");
                $upd->execute([
                    ':driver_id'     => $driverId,
                    ':tipo_vehiculo' => $tipoVehiculo,
                    ':marca'         => $marca,
                    ':modelo'        => $modelo,
                    ':placa'         => $placa,
                    ':color'         => $color,
                    ':is_active'     => $isActive,
                    ':vehicle_id'    => $vehicleId,
                    ':user_id'       => $driverUserId,
                ]);

                if ($upd->rowCount() === 0) {
                    $chk = $pdo->prepare("SELECT vehicle_id FROM driver_vehicles WHERE vehicle_id = :vehicle_id AND user_id = :user_id");
                    $chk->execute([':vehicle_id' => $vehicleId, ':user_id' => $driverUserId]);
                    if (!$chk->fetch(PDO::FETCH_ASSOC)) {
                        throw new RuntimeException('Vehículo no encontrado para este repartidor');
                    }
                }
            } else {
                $ins = $pdo->prepare("
                    INSERT INTO driver_vehicles (
                        user_id, driver_id, tipo_vehiculo, marca, modelo, placa, color, is_active
                    ) VALUES (
                        :user_id, :driver_id, :tipo_vehiculo, :marca, :modelo, :placa, :color, :is_active
                    )
                ");
                $ins->execute([
                    ':user_id'       => $driverUserId,
                    ':driver_id'     => $driverId,
                    ':tipo_vehiculo' => $tipoVehiculo,
                    ':marca'         => $marca,
                    ':modelo'        => $modelo,
                    ':placa'         => $placa,
                    ':color'         => $color,
                    ':is_active'     => $isActive,
                ]);
                $vehicleId = (int)$pdo->lastInsertId();
            }

            syncDriverVehicleSummary($pdo, $driverUserId);
            $pdo->commit();

            echo json_encode([
                'success'    => true,
                'message'    => $postAction === 'update' ? 'Vehículo actualizado' : 'Vehículo registrado',
                'vehicle_id' => $vehicleId,
            ], JSON_UNESCAPED_UNICODE);
            break;

        case 'PUT':
            $input = readJsonOrForm();

            $orderId = isset($input['order_id']) ? (int)$input['order_id'] : 0;
            $driverUserId = isset($input['driver_user_id']) ? (int)$input['driver_user_id'] : 0;
            $nextStatus = isset($input['kitchen_status']) ? trim((string)$input['kitchen_status']) : '';

            if ($orderId <= 0 || $driverUserId <= 0) {
                http_response_code(422);
                echo json_encode(['success' => false, 'error' => 'order_id y driver_user_id son requeridos'], JSON_UNESCAPED_UNICODE);
                break;
            }

            $pdo->beginTransaction();

            $stmtDriver = $pdo->prepare("SELECT user_id, nombre, rol FROM users WHERE user_id = :user_id LIMIT 1");
            $stmtDriver->execute([':user_id' => $driverUserId]);
            $driverUser = $stmtDriver->fetch(PDO::FETCH_ASSOC);

            if (!$driverUser || (int)$driverUser['rol'] !== 1) {
                throw new RuntimeException('Usuario repartidor inválido');
            }

            $stmtDrvRow = $pdo->prepare("SELECT driver_id FROM drivers WHERE user_id = :user_id LIMIT 1");
            $stmtDrvRow->execute([':user_id' => $driverUserId]);
            if (!$stmtDrvRow->fetch(PDO::FETCH_ASSOC)) {
                $insDrv = $pdo->prepare("
                    INSERT INTO drivers (user_id, nombre, estado, activo)
                    VALUES (:user_id, :nombre, 'disponible', 1)
                ");
                $insDrv->execute([
                    ':user_id' => $driverUserId,
                    ':nombre'  => $driverUser['nombre'] ?: 'Repartidor',
                ]);
            }

            $stmtOrder = $pdo->prepare("
                SELECT order_id, order_number, driver_user_id, kitchen_status, payment_status
                FROM orders_clientes
                WHERE order_id = :order_id
                FOR UPDATE
            ");
            $stmtOrder->execute([':order_id' => $orderId]);
            $order = $stmtOrder->fetch(PDO::FETCH_ASSOC);

            if (!$order) {
                throw new RuntimeException('Orden no encontrada');
            }

            if ($order['payment_status'] !== 'pagada') {
                throw new RuntimeException('Solo se pueden asignar órdenes pagadas');
            }
            if ($order['kitchen_status'] !== 'cocinado') {
                throw new RuntimeException('Solo se pueden asignar órdenes terminadas');
            }
            if ($nextStatus === 'entregado') {
                if ((int)$order['driver_user_id'] !== $driverUserId) {
                    throw new RuntimeException('Esta orden pertenece a otro repartidor');
                }

                $updOrder = $pdo->prepare("
                    UPDATE orders_clientes
                    SET kitchen_status = 'entregado'
                    WHERE order_id = :order_id
                ");
                $updOrder->execute([':order_id' => $orderId]);

                $updDriver = $pdo->prepare("
                    UPDATE drivers
                    SET estado = 'disponible'
                    WHERE user_id = :user_id
                ");
                $updDriver->execute([':user_id' => $driverUserId]);
                syncOrderNotifications($pdo, $orderId);

                $pdo->commit();
                echo json_encode([
                    'success'        => true,
                    'message'        => 'Pedido marcado como entregado',
                    'order_id'       => $orderId,
                    'kitchen_status' => 'entregado',
                ], JSON_UNESCAPED_UNICODE);
                break;
            }

            if (!empty($order['driver_user_id']) && (int)$order['driver_user_id'] !== $driverUserId) {
                throw new RuntimeException('Este pedido ya fue tomado por otro repartidor');
            }

            $stmtActive = $pdo->prepare("
                SELECT order_id, order_number
                FROM orders_clientes
                WHERE driver_user_id = :driver_user_id
                  AND kitchen_status <> 'entregado'
                  AND kitchen_status <> 'cancelado'
                  AND order_id <> :order_id
                LIMIT 1
            ");
            $stmtActive->execute([
                ':driver_user_id' => $driverUserId,
                ':order_id'       => $orderId,
            ]);
            $activeOrder = $stmtActive->fetch(PDO::FETCH_ASSOC);
            if ($activeOrder) {
                throw new RuntimeException("Ya tienes un pedido asignado activo (#{$activeOrder['order_number']}). Entrégalo primero.");
            }

            $stmtVeh = $pdo->prepare("
                SELECT vehicle_id
                FROM driver_vehicles
                WHERE user_id = :user_id AND is_active = 1
                ORDER BY vehicle_id ASC
                LIMIT 1
            ");
            $stmtVeh->execute([':user_id' => $driverUserId]);
            $veh = $stmtVeh->fetch(PDO::FETCH_ASSOC);

            if (!$veh) {
                throw new RuntimeException('Debes tener un vehículo activo registrado para tomar un pedido.');
            }
            $vehicleId = (int)$veh['vehicle_id'];

            $updAssign = $pdo->prepare("
                UPDATE orders_clientes
                SET driver_user_id = :driver_user_id,
                    driver_vehicle_id = :driver_vehicle_id,
                    driver_assigned_at = COALESCE(driver_assigned_at, NOW())
                WHERE order_id = :order_id
            ");
            $updAssign->execute([
                ':driver_user_id'    => $driverUserId,
                ':driver_vehicle_id' => $vehicleId,
                ':order_id'          => $orderId,
            ]);

            $updDriver = $pdo->prepare("
                UPDATE drivers
                SET estado = 'ocupado'
                WHERE user_id = :user_id
            ");
            $updDriver->execute([':user_id' => $driverUserId]);
            syncOrderNotifications($pdo, $orderId);

            $pdo->commit();
            echo json_encode([
                'success'           => true,
                'message'           => 'Pedido asignado al repartidor',
                'order_id'          => $orderId,
                'driver_user_id'    => $driverUserId,
                'driver_vehicle_id' => $vehicleId,
            ], JSON_UNESCAPED_UNICODE);
            break;

        default:
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Método no permitido'], JSON_UNESCAPED_UNICODE);
    }
} catch (RuntimeException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
