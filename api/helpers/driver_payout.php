<?php

function calculateDeliveryFeePhp(
    ?float $lat,
    ?float $lng,
    string $currency = 'USD',
    float $exchangeRate = 38.5
): array {
    // Central Valencia (10.18283, -68.0033)
    $originLat = 10.18283;
    $originLng = -68.0033;

    if ($lat === null || $lng === null) {
        return ['distance_km' => null, 'fee' => 0.00];
    }

    $toRad = static fn(float $deg): float => ($deg * M_PI) / 180.0;
    $earthRadiusKm = 6371.0;

    $dLat = $toRad($lat - $originLat);
    $dLng = $toRad($lng - $originLng);

    $a = sin($dLat / 2.0) * sin($dLat / 2.0) +
         cos($toRad($originLat)) * cos($toRad($lat)) *
         sin($dLng / 2.0) * sin($dLng / 2.0);

    $c = 2.0 * atan2(sqrt($a), sqrt(max(0.0, 1.0 - $a)));
    $straightKm = $earthRadiusKm * $c;
    $roadDistanceKm = round($straightKm * 1.28, 2);

    $extraKm = max(0.0, $roadDistanceKm - 2.0);
    $rawUsd = 1.50 + ($extraKm * 0.45);
    $feeUsd = round(ceil($rawUsd * 4.0) / 4.0, 2);

    $fee = strtoupper($currency) === 'VES'
        ? round($feeUsd * ($exchangeRate > 0 ? $exchangeRate : 38.5), 2)
        : $feeUsd;

    return [
        'distance_km' => $roadDistanceKm,
        'fee' => $fee,
    ];
}

function payDriverOnClientConfirmation(PDO $pdo, int $orderId, string $paymentMethod = 'sistema_entrega'): array
{
    $stmt = $pdo->prepare("
        SELECT
            oc.*,
            COALESCE(d.nombre, u.nombre) AS driver_name
        FROM orders_clientes oc
        LEFT JOIN drivers d ON d.user_id = oc.driver_user_id
        LEFT JOIN users u ON u.user_id = oc.driver_user_id
        WHERE oc.order_id = :order_id
        LIMIT 1
    ");
    $stmt->execute([':order_id' => $orderId]);
    $order = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$order) {
        throw new RuntimeException("Orden #{$orderId} no encontrada.");
    }

    $driverUserId = isset($order['driver_user_id']) ? (int)$order['driver_user_id'] : 0;
    if ($driverUserId <= 0) {
        return [
            'paid' => false,
            'reason' => 'La orden no tiene repartidor asignado (driver_user_id).',
            'amount' => 0.00,
        ];
    }

    $currency = strtoupper((string)($order['currency'] ?? 'USD')) === 'VES' ? 'VES' : 'USD';
    $deliveryFee = round((float)($order['delivery_fee'] ?? 0), 2);
    $distanceKm = isset($order['distance_km']) && $order['distance_km'] !== null
        ? round((float)$order['distance_km'], 2)
        : null;

    if ($deliveryFee <= 0 && $order['delivery_lat'] !== null && $order['delivery_lng'] !== null) {
        $calc = calculateDeliveryFeePhp(
            (float)$order['delivery_lat'],
            (float)$order['delivery_lng'],
            $currency
        );
        $distanceKm = $calc['distance_km'];
        $deliveryFee = $calc['fee'];

        $newOrderTotal = round(
            (float)$order['subtotal'] + (float)$order['tax_total'] - (float)$order['discount_total'] + $deliveryFee,
            2
        );

        $updOrder = $pdo->prepare("
            UPDATE orders_clientes
            SET
                distance_km = COALESCE(distance_km, :distance_km),
                delivery_fee = :delivery_fee,
                total = :total
            WHERE order_id = :order_id
        ");
        $updOrder->execute([
            ':distance_km' => $distanceKm,
            ':delivery_fee' => $deliveryFee,
            ':total' => $newOrderTotal,
            ':order_id' => $orderId,
        ]);
    }

    $updInvoice = $pdo->prepare("
        UPDATE invoices
        SET
            delivery_fee = :delivery_fee,
            total = ROUND(subtotal + :delivery_fee + tax_total, 2)
        WHERE order_id = :order_id
    ");
    $updInvoice->execute([
        ':delivery_fee' => $deliveryFee,
        ':order_id' => $orderId,
    ]);

    $driverName = trim((string)($order['driver_name'] ?? '')) ?: "Uber #{$driverUserId}";
    $orderNumber = (string)($order['order_number'] ?? "ORD-{$orderId}");
    $kmLabel = $distanceKm !== null ? number_format($distanceKm, 2) . ' km' : 'distancia registrada';
    $description = "Pago por entrega confirmada del pedido {$orderNumber} ({$kmLabel})";

    $checkStmt = $pdo->prepare("
        SELECT payment_id
        FROM payments_personal
        WHERE order_id = :order_id
          AND driver_user_id = :driver_user_id
          AND payment_type = 'comision'
        LIMIT 1
    ");
    $checkStmt->execute([
        ':order_id' => $orderId,
        ':driver_user_id' => $driverUserId,
    ]);
    $existingPayment = $checkStmt->fetch(PDO::FETCH_ASSOC);

    if ($existingPayment) {
        $paymentId = (int)$existingPayment['payment_id'];
        $updPay = $pdo->prepare("
            UPDATE payments_personal
            SET
                employee_name = :employee_name,
                role_name = 'Delivery',
                payment_status = 'pagada',
                currency = :currency,
                payment_method = COALESCE(NULLIF(payment_method, ''), :payment_method),
                amount = :amount,
                description = :description,
                paid_at = COALESCE(paid_at, NOW())
            WHERE payment_id = :payment_id
        ");
        $updPay->execute([
            ':employee_name' => $driverName,
            ':currency' => $currency,
            ':payment_method' => $paymentMethod,
            ':amount' => $deliveryFee,
            ':description' => $description,
            ':payment_id' => $paymentId,
        ]);

        return [
            'paid' => true,
            'payment_id' => $paymentId,
            'driver_user_id' => $driverUserId,
            'employee_name' => $driverName,
            'amount' => $deliveryFee,
            'currency' => $currency,
            'distance_km' => $distanceKm,
        ];
    }

    $insPay = $pdo->prepare("
        INSERT INTO payments_personal (
            employee_name,
            employee_cedula,
            order_id,
            driver_user_id,
            role_name,
            payment_type,
            payment_status,
            currency,
            payment_method,
            amount,
            description,
            paid_at
        ) VALUES (
            :employee_name,
            NULL,
            :order_id,
            :driver_user_id,
            'Delivery',
            'comision',
            'pagada',
            :currency,
            :payment_method,
            :amount,
            :description,
            NOW()
        )
    ");
    $insPay->execute([
        ':employee_name' => $driverName,
        ':order_id' => $orderId,
        ':driver_user_id' => $driverUserId,
        ':currency' => $currency,
        ':payment_method' => $paymentMethod,
        ':amount' => $deliveryFee,
        ':description' => $description,
    ]);

    return [
        'paid' => true,
        'payment_id' => (int)$pdo->lastInsertId(),
        'driver_user_id' => $driverUserId,
        'employee_name' => $driverName,
        'amount' => $deliveryFee,
        'currency' => $currency,
        'distance_km' => $distanceKm,
    ];
}