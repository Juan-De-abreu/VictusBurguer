<?php

/**
 * Centrales / Sucursales activas con su zona de cobertura.
 * Si en el futuro abres una central en Margarita u otra isla,
 * basta con agregarla aquí y automáticamente tendrá cobertura.
 */
function getActiveBranches(): array
{
    return [
        [
            'id' => 'valencia_centro',
            'name' => 'Central Valencia',
            'city' => 'Valencia',
            'state' => 'Carabobo',
            'is_island' => false,
            'lat' => 10.18283,
            'lng' => -68.0033,
            'max_radius_km' => 22.0, // Cubre Valencia, Naguanagua, San Diego, Los Guayos, Tocuyito
            'base_km' => 2.0,
            'base_fee_usd' => 1.50,
            'per_extra_km_usd' => 0.45,
        ],
    ];
}

/**
 * Cajas geográficas aproximadas de islas principales de Venezuela.
 */
function detectVenezuelanIsland(float $lat, float $lng): ?string
{
    $islands = [
        [
            'name' => 'Isla de Margarita / Coche / Cubagua (Nueva Esparta)',
            'min_lat' => 10.72,
            'max_lat' => 11.20,
            'min_lng' => -64.45,
            'max_lng' => -63.75,
        ],
        [
            'name' => 'Archipiélago Los Roques',
            'min_lat' => 11.70,
            'max_lat' => 12.00,
            'min_lng' => -66.95,
            'max_lng' => -66.55,
        ],
        [
            'name' => 'Isla La Tortuga',
            'min_lat' => 10.88,
            'max_lat' => 11.02,
            'min_lng' => -65.45,
            'max_lng' => -65.18,
        ],
        [
            'name' => 'Isla La Orchila',
            'min_lat' => 11.75,
            'max_lat' => 11.86,
            'min_lng' => -66.25,
            'max_lng' => -66.08,
        ],
        [
            'name' => 'Isla de Aves',
            'min_lat' => 15.64,
            'max_lat' => 15.70,
            'min_lng' => -63.65,
            'max_lng' => -63.60,
        ],
    ];

    foreach ($islands as $island) {
        if (
            $lat >= $island['min_lat'] && $lat <= $island['max_lat'] &&
            $lng >= $island['min_lng'] && $lng <= $island['max_lng']
        ) {
            return $island['name'];
        }
    }

    return null;
}

function isInsideVenezuelaBounds(float $lat, float $lng): bool
{
    return $lat >= 0.60 && $lat <= 12.30 && $lng >= -73.40 && $lng <= -59.70;
}

function haversineDistanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
{
    $rLat1 = deg2rad($lat1);
    $rLng1 = deg2rad($lng1);
    $rLat2 = deg2rad($lat2);
    $rLng2 = deg2rad($lng2);

    $dLat = $rLat2 - $rLat1;
    $dLng = $rLng2 - $rLng1;

    $a = sin($dLat / 2) * sin($dLat / 2)
        + cos($rLat1) * cos($rLat2) * sin($dLng / 2) * sin($dLng / 2);

    $c = 2 * atan2(sqrt($a), sqrt(max(0.0, 1.0 - $a)));
    return 6371.0 * $c;
}

/**
 * Evalúa cobertura, asigna la central más cercana y calcula tarifa realista.
 */
function evaluateDeliveryCoverage($lat, $lng, string $currency = 'USD', float $exchangeRate = 38.5): array
{
    $normalizedCurrency = strtoupper($currency) === 'VES' ? 'VES' : 'USD';
    $rate = $exchangeRate > 0 ? $exchangeRate : 38.5;

    if (!is_numeric($lat) || !is_numeric($lng)) {
        return [
            'available' => false,
            'reason' => 'Coordenadas inválidas.',
            'branch_id' => null,
            'branch_name' => null,
            'distance_km' => null,
            'delivery_fee' => 0.00,
            'delivery_fee_usd' => 0.00,
            'currency' => $normalizedCurrency,
        ];
    }

    $latF = (float)$lat;
    $lngF = (float)$lng;

    if (!isInsideVenezuelaBounds($latF, $lngF)) {
        return [
            'available' => false,
            'reason' => 'La ubicación seleccionada está fuera del territorio de Venezuela.',
            'branch_id' => null,
            'branch_name' => null,
            'distance_km' => null,
            'delivery_fee' => 0.00,
            'delivery_fee_usd' => 0.00,
            'currency' => $normalizedCurrency,
        ];
    }

    $islandName = detectVenezuelanIsland($latF, $lngF);
    $branches = getActiveBranches();

    $nearestBranch = null;
    $nearestStraightKm = INF;

    foreach ($branches as $branch) {
        // Si el cliente está en una isla, solo puede atenderlo una central ubicada en esa isla
        if ($islandName !== null && empty($branch['is_island'])) {
            continue;
        }
        // Si el cliente está en tierra firme, no lo atiende una central insular
        if ($islandName === null && !empty($branch['is_island'])) {
            continue;
        }

        $km = haversineDistanceKm($branch['lat'], $branch['lng'], $latF, $lngF);
        if ($km < $nearestStraightKm) {
            $nearestStraightKm = $km;
            $nearestBranch = $branch;
        }
    }

    if ($nearestBranch === null) {
        $msg = $islandName !== null
            ? "Aún no contamos con una central activa en {$islandName}."
            : 'No hay centrales de reparto activas para esta ubicación.';

        return [
            'available' => false,
            'reason' => $msg,
            'branch_id' => null,
            'branch_name' => null,
            'distance_km' => null,
            'delivery_fee' => 0.00,
            'delivery_fee_usd' => 0.00,
            'currency' => $normalizedCurrency,
        ];
    }

    // Factor vial ~1.28x para aproximar recorrido real por calles/avenidas
    $roadDistanceKm = round($nearestStraightKm * 1.28, 2);

    if ($roadDistanceKm > (float)$nearestBranch['max_radius_km']) {
        return [
            'available' => false,
            'reason' => "La dirección está a {$roadDistanceKm} km de {$nearestBranch['name']} (cobertura máxima: {$nearestBranch['max_radius_km']} km).",
            'branch_id' => $nearestBranch['id'],
            'branch_name' => $nearestBranch['name'],
            'distance_km' => $roadDistanceKm,
            'delivery_fee' => 0.00,
            'delivery_fee_usd' => 0.00,
            'currency' => $normalizedCurrency,
        ];
    }

    $extraKm = max(0.0, $roadDistanceKm - (float)$nearestBranch['base_km']);
    $rawUsd = (float)$nearestBranch['base_fee_usd'] + ($extraKm * (float)$nearestBranch['per_extra_km_usd']);

    // Redondeo comercial realista al múltiplo de $0.25 más cercano
    $feeUsd = round(ceil($rawUsd * 4) / 4, 2);
    $fee = $normalizedCurrency === 'VES' ? round($feeUsd * $rate, 2) : $feeUsd;

    return [
        'available' => true,
        'reason' => null,
        'branch_id' => $nearestBranch['id'],
        'branch_name' => $nearestBranch['name'],
        'distance_km' => $roadDistanceKm,
        'delivery_fee' => $fee,
        'delivery_fee_usd' => $feeUsd,
        'currency' => $normalizedCurrency,
    ];
}

/**
 * Alias de compatibilidad con llamadas anteriores.
 */
function calculateValenciaDeliveryFee($lat, $lng, $currency = 'USD', $exchangeRate = 38.5): array
{
    return evaluateDeliveryCoverage($lat, $lng, $currency, $exchangeRate);
}