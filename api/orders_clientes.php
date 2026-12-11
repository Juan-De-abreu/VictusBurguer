<?php
require_once __DIR__ . '/../config/database.php';
session_start();

header('Content-Type: application/json; charset=utf-8');

$db = new Database();
$pdo = $db->connect();
$method = $_SERVER['REQUEST_METHOD'];

function isValidOrderStatus($status) {
    return in_array($status, ['pendiente', 'pagada', 'rechazada', 'anulada'], true);
}

function getCustomerDataForInvoice(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare("
        SELECT user_id, nombre, email, telefono
        FROM users
        WHERE user_id = :user_id
        LIMIT 1
    ");
    $stmt->execute([':user_id' => $userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

    return [
        'customer_name'   => !empty($user['nombre']) ? $user['nombre'] : 'Cliente',
        'customer_cedula' => 'N/A',
        'customer_email'  => $user['email'] ?? null,
        'customer_phone'  => $user['telefono'] ?? null,
    ];
}

function createInvoiceForClientOrder(PDO $pdo, array $order): int
{
    $orderId = (int)$order['order_id'];

    $check = $pdo->prepare("SELECT invoice_id FROM invoices WHERE order_id = :order_id LIMIT 1");
    $check->execute([':order_id' => $orderId]);
    $exists = $check->fetch(PDO::FETCH_ASSOC);
    if ($exists) return (int)$exists['invoice_id'];

    $invoiceNumber = 'FAC-' . date('Y') . '-' . str_pad((string)$orderId, 5, '0', STR_PAD_LEFT);
    $controlNumber = 'CNT-' . str_pad((string)$orderId, 5, '0', STR_PAD_LEFT);

    $stmt = $pdo->prepare("
        INSERT INTO invoices
        (invoice_number, control_number, order_id, customer_name, customer_cedula, customer_email, customer_phone,
         currency, exchange_rate, subtotal, tax_total, total, issue_date, status, pdf_url, image_url)
        VALUES
        (:invoice_number, :control_number, :order_id, :customer_name, :customer_cedula, :customer_email, :customer_phone,
         :currency, :exchange_rate, :subtotal, :tax_total, :total, NOW(), 'pagada', NULL, NULL)
    ");

    $stmt->execute([
        ':invoice_number'  => $invoiceNumber,
        ':control_number'  => $controlNumber,
        ':order_id'        => $orderId,
        ':customer_name'   => !empty($order['customer_name']) ? $order['customer_name'] : 'Cliente',
        ':customer_cedula' => !empty($order['customer_cedula']) ? $order['customer_cedula'] : 'N/A',
        ':customer_email'  => $order['customer_email'] ?? null,
        ':customer_phone'  => $order['customer_phone'] ?? null,
        ':currency'        => $order['currency'] ?? 'USD',
        ':exchange_rate'   => $order['exchange_rate'] ?? null,
        ':subtotal'        => $order['subtotal'] ?? 0,
        ':tax_total'       => $order['tax_total'] ?? 0,
        ':total'           => $order['total'] ?? 0,
    ]);

    return (int)$pdo->lastInsertId();
}

function consumirInsumosPorOrdenCliente(PDO $pdo, int $orderId, ?int $userId = null): array
{
    $stmtItems = $pdo->prepare("
        SELECT product_id, quantity
        FROM order_items_clientes
        WHERE order_id = :order_id
    ");
    $stmtItems->execute([':order_id' => $orderId]);
    $items = $stmtItems->fetchAll(PDO::FETCH_ASSOC);

    if (!$items) {
        throw new Exception('La orden no tiene productos');
    }

    $required = [];

    foreach ($items as $item) {
        $productId = (int)$item['product_id'];
        $orderQty = (int)$item['quantity'];

        $stmtBom = $pdo->prepare("
            SELECT item_id, quantity_required
            FROM product_bom
            WHERE product_id = :product_id AND active = 1
        ");
        $stmtBom->execute([':product_id' => $productId]);
        $bom = $stmtBom->fetchAll(PDO::FETCH_ASSOC);

        if (!$bom) {
            throw new Exception("El producto {$productId} no tiene BOM configurado");
        }

        foreach ($bom as $line) {
            $itemId = (int)$line['item_id'];
            $qtyNeeded = (float)$line['quantity_required'] * $orderQty;
            $required[$itemId] = ($required[$itemId] ?? 0) + $qtyNeeded;
        }
    }

    foreach ($required as $itemId => $qtyNeeded) {
        $stmtInv = $pdo->prepare("
            SELECT item_id, nombre, stock_on_hand, stock_reserved, stock_min
            FROM inventory_items
            WHERE item_id = :item_id
            FOR UPDATE
        ");
        $stmtInv->execute([':item_id' => $itemId]);
        $inv = $stmtInv->fetch(PDO::FETCH_ASSOC);

        if (!$inv) {
            throw new Exception("Ítem de inventario no encontrado: {$itemId}");
        }

        $available = (float)$inv['stock_on_hand'] - (float)$inv['stock_reserved'];

        if ($available < $qtyNeeded) {
            throw new Exception("Stock insuficiente para {$inv['nombre']}");
        }
    }

    foreach ($required as $itemId => $qtyNeeded) {
        $upd = $pdo->prepare("
            UPDATE inventory_items
            SET stock_on_hand = stock_on_hand - :qty
            WHERE item_id = :item_id
        ");
        $upd->execute([
            ':qty' => $qtyNeeded,
            ':item_id' => $itemId
        ]);

        $stmtInv = $pdo->prepare("
            SELECT nombre, stock_on_hand, stock_reserved, stock_min
            FROM inventory_items
            WHERE item_id = :item_id
        ");
        $stmtInv->execute([':item_id' => $itemId]);
        $inv = $stmtInv->fetch(PDO::FETCH_ASSOC);

        $mov = $pdo->prepare("
            INSERT INTO inventory_movements
            (item_id, movement_type, quantity, reference_type, reference_id, notes, created_by)
            VALUES (:item_id, 'out', :quantity, 'order_cliente', :reference_id, :notes, :created_by)
        ");
        $mov->execute([
            ':item_id' => $itemId,
            ':quantity' => $qtyNeeded,
            ':reference_id' => $orderId,
            ':notes' => 'Descuento automático por orden pagada',
            ':created_by' => $userId
        ]);

        $availableAfter = (float)$inv['stock_on_hand'] - (float)$inv['stock_reserved'];

        if ($availableAfter <= 0) {
            $alertType = 'out_of_stock';
            $severity = 'critical';
            $message = "Agotado: {$inv['nombre']}";
        } elseif ($availableAfter <= 1000) {
            $alertType = 'low_stock';
            $severity = 'high';
            $message = "Stock urgente: {$inv['nombre']} quedó en {$availableAfter}";
        } else {
            $alertType = null;
        }

        if ($alertType) {
            $check = $pdo->prepare("
                SELECT alert_id
                FROM inventory_alerts
                WHERE item_id = :item_id AND status = 'open' AND alert_type = :alert_type
                LIMIT 1
            ");
            $check->execute([
                ':item_id' => $itemId,
                ':alert_type' => $alertType
            ]);

            if (!$check->fetch()) {
                $ins = $pdo->prepare("
                    INSERT INTO inventory_alerts
                    (item_id, alert_type, message, status, severity)
                    VALUES (:item_id, :alert_type, :message, 'open', :severity)
                ");
                $ins->execute([
                    ':item_id' => $itemId,
                    ':alert_type' => $alertType,
                    ':message' => $message,
                    ':severity' => $severity
                ]);
            }
        }
    }

    $audit = $pdo->prepare("
        INSERT INTO inventory_audit_log
        (entity_type, entity_id, action, before_data, after_data, user_id)
        VALUES ('orders_clientes', :entity_id, 'consume_bom', NULL, :after_data, :user_id)
    ");
    $audit->execute([
        ':entity_id' => $orderId,
        ':after_data' => json_encode($required, JSON_UNESCAPED_UNICODE),
        ':user_id' => $userId
    ]);

    return ['success' => true];
}

try {
    switch ($method) {
        case 'GET':
            $orderId = isset($_GET['order_id']) ? (int)$_GET['order_id'] : 0;

            if ($orderId > 0) {
                $stmt = $pdo->prepare("
                    SELECT oc.*, u.nombre, u.email, u.telefono, u.rol
                    FROM orders_clientes oc
                    LEFT JOIN users u ON u.user_id = oc.user_id
                    WHERE oc.order_id = :order_id
                    LIMIT 1
                ");
                $stmt->execute([':order_id' => $orderId]);
                echo json_encode($stmt->fetch(PDO::FETCH_ASSOC) ?: [], JSON_UNESCAPED_UNICODE);
                break;
            }

            $stmt = $pdo->query("SELECT * FROM orders_clientes ORDER BY created_at DESC, order_id DESC");
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC), JSON_UNESCAPED_UNICODE);
            break;

        case 'POST':
            $raw = file_get_contents('php://input');
            $input = json_decode($raw, true);
            if (!is_array($input)) {
                $input = $_POST;
            }

            // [TEMPORAL - PRUEBA]: Sin sesión/token obligatorio aún; toma sesión si existe o cae en user_id 12
            $userId = !empty($_SESSION['user_id'])
                ? (int)$_SESSION['user_id']
                : (!empty($input['user_id']) ? (int)$input['user_id'] : 12);

            $items = $input['items'] ?? [];
            $delivery = $input['delivery'] ?? [];
            $currency = in_array($input['currency'] ?? 'USD', ['USD', 'VES'], true) ? $input['currency'] : 'USD';

            // [TEMPORAL - PRUEBA]: Método de pago simulado como "pagado" hasta integrar métodos reales
            $paymentMethod = 'pagado';

            $address = trim((string)($delivery['address'] ?? ''));
            $reference = trim((string)($delivery['reference'] ?? ''));
            $lat = isset($delivery['lat']) && $delivery['lat'] !== '' && $delivery['lat'] !== null ? (float)$delivery['lat'] : null;
            $lng = isset($delivery['lng']) && $delivery['lng'] !== '' && $delivery['lng'] !== null ? (float)$delivery['lng'] : null;

            if (!is_array($items) || count($items) === 0) {
                http_response_code(422);
                echo json_encode(['success' => false, 'error' => 'El carrito está vacío'], JSON_UNESCAPED_UNICODE);
                break;
            }

            if ($address === '' || $lat === null || $lng === null) {
                http_response_code(422);
                echo json_encode(['success' => false, 'error' => 'Selecciona la dirección y ubicación en el mapa'], JSON_UNESCAPED_UNICODE);
                break;
            }

            $pdo->beginTransaction();

            $stmtUser = $pdo->prepare("SELECT user_id, nombre, email, telefono FROM users WHERE user_id = :user_id LIMIT 1");
            $stmtUser->execute([':user_id' => $userId]);
            $userRow = $stmtUser->fetch(PDO::FETCH_ASSOC);
            if (!$userRow) {
                throw new Exception('Usuario no encontrado');
            }

            // Guardar o reutilizar dirección en `addresses`
            $stmtAddr = $pdo->prepare("
                SELECT address_id FROM addresses
                WHERE user_id = :user_id AND calle = :calle
                LIMIT 1
            ");
            $stmtAddr->execute([
                ':user_id' => $userId,
                ':calle'   => $address,
            ]);
            $addrRow = $stmtAddr->fetch(PDO::FETCH_ASSOC);

            if ($addrRow) {
                $addressId = (int)$addrRow['address_id'];
            } else {
                $insAddr = $pdo->prepare("
                    INSERT INTO addresses (user_id, calle, ciudad, latitud, longitud, referencia)
                    VALUES (:user_id, :calle, :ciudad, :latitud, :longitud, :referencia)
                ");
                $insAddr->execute([
                    ':user_id'    => $userId,
                    ':calle'      => $address,
                    ':ciudad'     => 'Carabobo',
                    ':latitud'    => $lat,
                    ':longitud'   => $lng,
                    ':referencia' => $reference !== '' ? $reference : null,
                ]);
                $addressId = (int)$pdo->lastInsertId();
            }

            // Calcular precios reales desde `products`
            $stmtProd = $pdo->prepare("
                SELECT product_id, nombre, precio, descuento
                FROM products
                WHERE product_id = :product_id
                LIMIT 1
            ");

            $subtotal = 0.0;
            $resolvedItems = [];

            foreach ($items as $item) {
                $productId = (int)($item['id'] ?? $item['product_id'] ?? 0);
                $qty = (int)($item['quantity'] ?? 0);

                if ($productId <= 0 || $qty <= 0) {
                    throw new Exception('Producto o cantidad inválida en el carrito');
                }

                $stmtProd->execute([':product_id' => $productId]);
                $prod = $stmtProd->fetch(PDO::FETCH_ASSOC);
                if (!$prod) {
                    throw new Exception("Producto #{$productId} no encontrado");
                }

                $basePrice = (float)$prod['precio'];
                $discount = (float)$prod['descuento'];
                $unitPrice = $discount > 0
                    ? round($basePrice * (1 - $discount / 100), 2)
                    : round($basePrice, 2);
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal = round($subtotal + $lineTotal, 2);

                $resolvedItems[] = [
                    'product_id'   => $productId,
                    'product_name' => $prod['nombre'],
                    'quantity'     => $qty,
                    'unit_price'   => $unitPrice,
                    'line_total'   => $lineTotal,
                ];
            }

            $taxTotal = 0.00;
            $discountTotal = 0.00;
            $total = round($subtotal + $taxTotal - $discountTotal, 2);
            $orderNumber = 'ORD-C-' . date('YmdHis') . '-' . random_int(100, 999);

            $insOrder = $pdo->prepare("
                INSERT INTO orders_clientes
                (user_id, address_id, delivery_address, delivery_reference, delivery_lat, delivery_lng,
                 order_number, order_type, payment_status, currency, payment_method,
                 subtotal, tax_total, discount_total, total, kitchen_status)
                VALUES
                (:user_id, :address_id, :delivery_address, :delivery_reference, :delivery_lat, :delivery_lng,
                 :order_number, 'income', 'pagada', :currency, :payment_method,
                 :subtotal, :tax_total, :discount_total, :total, 'pendiente')
            ");

            $insOrder->execute([
                ':user_id'            => $userId,
                ':address_id'         => $addressId,
                ':delivery_address'   => $address,
                ':delivery_reference' => $reference !== '' ? $reference : null,
                ':delivery_lat'       => $lat,
                ':delivery_lng'       => $lng,
                ':order_number'       => $orderNumber,
                ':currency'           => $currency,
                ':payment_method'     => $paymentMethod,
                ':subtotal'           => $subtotal,
                ':tax_total'          => $taxTotal,
                ':discount_total'     => $discountTotal,
                ':total'              => $total,
            ]);

            $orderId = (int)$pdo->lastInsertId();

            $insItem = $pdo->prepare("
                INSERT INTO order_items_clientes
                (order_id, product_id, product_name, quantity, unit_price, line_total)
                VALUES (:order_id, :product_id, :product_name, :quantity, :unit_price, :line_total)
            ");

            foreach ($resolvedItems as $row) {
                $insItem->execute([
                    ':order_id'     => $orderId,
                    ':product_id'   => $row['product_id'],
                    ':product_name' => $row['product_name'],
                    ':quantity'     => $row['quantity'],
                    ':unit_price'   => $row['unit_price'],
                    ':line_total'   => $row['line_total'],
                ]);
            }

            $invoiceId = createInvoiceForClientOrder($pdo, [
                'order_id'        => $orderId,
                'customer_name'   => $userRow['nombre'] ?? 'Cliente',
                'customer_cedula' => 'N/A',
                'customer_email'  => $userRow['email'] ?? null,
                'customer_phone'  => $userRow['telefono'] ?? null,
                'currency'        => $currency,
                'exchange_rate'   => null,
                'subtotal'        => $subtotal,
                'tax_total'       => $taxTotal,
                'total'           => $total,
            ]);

            $updOrderInv = $pdo->prepare("UPDATE orders_clientes SET invoice_id = :invoice_id WHERE order_id = :order_id");
            $updOrderInv->execute([
                ':invoice_id' => $invoiceId,
                ':order_id'   => $orderId,
            ]);

            consumirInsumosPorOrdenCliente($pdo, $orderId, $userId);

            $pdo->commit();

            http_response_code(201);
            echo json_encode([
                'success'        => true,
                'message'        => 'Orden creada como pagada',
                'order_id'       => $orderId,
                'order_number'   => $orderNumber,
                'invoice_id'     => $invoiceId,
                'payment_status' => 'pagada',
                'payment_method' => $paymentMethod,
                'total'          => $total,
            ], JSON_UNESCAPED_UNICODE);
            break;

        case 'PUT':
            parse_str(file_get_contents("php://input"), $data);
            $orderId = isset($data['order_id']) ? (int)$data['order_id'] : 0;
            $newStatus = trim($data['payment_status'] ?? '');
            $userId = isset($data['user_id']) ? (int)$data['user_id'] : null;

            if (!$orderId || $newStatus === '') {
                http_response_code(422);
                echo json_encode(['error' => 'order_id y payment_status requeridos'], JSON_UNESCAPED_UNICODE);
                break;
            }

            if (!isValidOrderStatus($newStatus)) {
                http_response_code(422);
                echo json_encode(['error' => 'Estado inválido'], JSON_UNESCAPED_UNICODE);
                break;
            }

            $pdo->beginTransaction();

            $stmtOrder = $pdo->prepare("
                SELECT *
                FROM orders_clientes
                WHERE order_id = :order_id
                FOR UPDATE
            ");
            $stmtOrder->execute([':order_id' => $orderId]);
            $order = $stmtOrder->fetch(PDO::FETCH_ASSOC);

            if (!$order) {
                throw new Exception('Orden no encontrada');
            }

            $stmt = $pdo->prepare("
                UPDATE orders_clientes
                SET payment_status = :payment_status
                WHERE order_id = :order_id
            ");
            $stmt->execute([
                ':payment_status' => $newStatus,
                ':order_id' => $orderId
            ]);

            if ($newStatus === 'pagada') {
                $customerInfo = getCustomerDataForInvoice($pdo, (int)$order['user_id']);
                $orderWithCustomer = array_merge($order, $customerInfo);
                $invoiceId = createInvoiceForClientOrder($pdo, $orderWithCustomer);
                $updInv = $pdo->prepare("UPDATE orders_clientes SET invoice_id = :invoice_id WHERE order_id = :order_id");
                $updInv->execute([
                    ':invoice_id' => $invoiceId,
                    ':order_id' => $orderId
                ]);

                consumirInsumosPorOrdenCliente($pdo, $orderId, $userId);
            }

            $pdo->commit();
            echo json_encode(['success' => true, 'message' => 'Orden actualizada'], JSON_UNESCAPED_UNICODE);
            break;

        case 'DELETE':
            http_response_code(405);
            echo json_encode(['error' => 'No permitido'], JSON_UNESCAPED_UNICODE);
            break;

        default:
            http_response_code(405);
            echo json_encode(['error' => 'Método no permitido'], JSON_UNESCAPED_UNICODE);
    }
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}