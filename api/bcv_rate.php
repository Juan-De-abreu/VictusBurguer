<?php
// api/bcv_rate.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

/**
 * Fuentes (todas gratuitas, sin key, sin registro):
 * 1. DolarApi  → ve.dolarapi.com/v1/dolares/oficial
 * 2. BCV Today → bcv.today/api/v1/rate.json
 * 3. DolarVZLA → rates.dolarvzla.com/bcv/current.json
 */

$fetchJson = function (string $url, int $timeout = 8) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => $timeout,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ]);
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);

    if ($response === false || $httpCode < 200 || $httpCode >= 300) {
        return null;
    }
    return json_decode($response, true);
};

// Validación: la tasa BCV en 2025+ está por encima de 300.
// Si una fuente devuelve menos, es un dato corrupto o obsoleto.
$isValidRate = function (float $rate): bool {
    return $rate > 100 && $rate < 100000;
};

$tryDolarApi = function () use ($fetchJson, $isValidRate) {
    $data = $fetchJson('https://ve.dolarapi.com/v1/dolares/oficial');
    if (!$data) return null;
    $rate = isset($data['promedio']) ? (float)$data['promedio'] : 0;
    if (!$isValidRate($rate)) return null;
    return [
        'source' => 'DolarApi',
        'name'   => $data['nombre'] ?? 'Dólar Oficial BCV',
        'rate'   => $rate,
        'buy'    => isset($data['compra']) ? (float)$data['compra'] : null,
        'sell'   => isset($data['venta']) ? (float)$data['venta'] : null,
        'updated_at' => $data['fechaActualizacion'] ?? date('c'),
    ];
};

$tryBcvToday = function () use ($fetchJson, $isValidRate) {
    $data = $fetchJson('https://bcv.today/api/v1/rate.json');
    if (!$data) return null;
    $rate = isset($data['rate']) ? (float)$data['rate'] : 0;
    if (!$isValidRate($rate)) return null;
    return [
        'source' => 'BCV Today',
        'name'   => 'Dólar Oficial BCV',
        'rate'   => $rate,
        'buy'    => null,
        'sell'   => null,
        'updated_at' => $data['date'] ?? date('c'),
    ];
};

$tryDolarVzla = function () use ($fetchJson, $isValidRate) {
    $data = $fetchJson('https://rates.dolarvzla.com/bcv/current.json');
    if (!$data) return null;
    // DolarVZLA devuelve: { "usd": { "rate": 939.32, ... }, ... }
    $rate = isset($data['usd']['rate']) ? (float)$data['usd']['rate'] : 0;
    if (!$isValidRate($rate)) return null;
    return [
        'source' => 'DolarVZLA',
        'name'   => 'Dólar Oficial BCV',
        'rate'   => $rate,
        'buy'    => null,
        'sell'   => null,
        'updated_at' => $data['usd']['fecha'] ?? $data['updated_at'] ?? date('c'),
    ];
};

try {
    $result = $tryDolarApi() ?? $tryBcvToday() ?? $tryDolarVzla();

    if (!$result) {
        throw new Exception('Ninguna fuente BCV respondió con una tasa válida.');
    }

    echo json_encode([
        'success' => true,
        'source'  => $result['source'],
        'name'    => $result['name'],
        'rate'    => $result['rate'],
        'buy'     => $result['buy'],
        'sell'    => $result['sell'],
        'updated_at' => $result['updated_at'],
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error'   => $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE);
}   