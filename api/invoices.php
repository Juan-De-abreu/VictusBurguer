<?php
require_once __DIR__ . '/../config/database.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$db = new Database();
$pdo = $db->connect();
$method = $_SERVER['REQUEST_METHOD'];

function roundMoney2($val): float
{
    return round((float)$val, 2);
}

function computeDeliveryFeeFromDistance($distanceKm, string $currency = 'USD', float $exchangeRate = 38.5): float
{
    if ($distanceKm === null || $distanceKm === '' || !is_numeric($distanceKm)) {
        return 0.00;
    }
    $km = (float)$distanceKm;
    if ($km <= 0) {
        return 0.00;
    }

    $extraKm = max(0.0, $km - 2.0);
    $rawUsd = 1.50 + ($extraKm * 0.45);
    $feeUsd = round(ceil($rawUsd * 4) / 4, 2);

    if (strtoupper($currency) === 'VES') {
        $rate = $exchangeRate > 0 ? $exchangeRate : 38.5;
        return round($feeUsd * $rate, 2);
    }

    return $feeUsd;
}

function pdfEscape(string $text): string
{
    $converted = @iconv('UTF-8', 'windows-1252//TRANSLIT//IGNORE', $text);
    $safe = $converted !== false ? $converted : preg_replace('/[^\x20-\x7E]/', ' ', $text);
    return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], (string)$safe);
}

function pdfClip(string $text, int $maxChars): string
{
    $clean = trim(preg_replace('/\s+/', ' ', $text) ?? '');
    if (mb_strlen($clean, 'UTF-8') <= $maxChars) {
        return $clean;
    }
    return mb_substr($clean, 0, max(1, $maxChars - 1), 'UTF-8') . '…';
}

function buildInvoicePdf(array $invoice, array $items): string
{
    $lines = [];
    $addLine = static function (string $text, int $fontSize = 10, bool $bold = false, float $lead = 14) use (&$lines): void {
        $lines[] = [
            'text' => $text,
            'size' => $fontSize,
            'bold' => $bold,
            'lead' => $lead,
        ];
    };

    $currency = (string)($invoice['currency'] ?? 'USD');
    $subtotal = number_format((float)($invoice['subtotal'] ?? 0), 2, '.', ',');
    $deliveryFee = number_format((float)($invoice['delivery_fee'] ?? 0), 2, '.', ',');
    $taxTotal = number_format((float)($invoice['tax_total'] ?? 0), 2, '.', ',');
    $total = number_format((float)($invoice['total'] ?? 0), 2, '.', ',');

    $addLine('DOCUMENTO FISCAL / FACTURA DE VENTA', 14, true, 20);
    $addLine('Nro. Factura: ' . ($invoice['invoice_number'] ?? 'N/A') . '   |   Nro. Control: ' . ($invoice['control_number'] ?? 'N/A'), 10, true, 15);
    $addLine('Orden Nro.: #' . ($invoice['order_id'] ?? 0) . '   |   Fecha Emision: ' . ($invoice['issue_date'] ?? '') . '   |   Estado: ' . strtoupper((string)($invoice['status'] ?? 'EMITIDA')), 9, false, 18);

    $addLine('DATOS DEL CLIENTE', 11, true, 15);
    $addLine('Razon Social / Nombre: ' . ($invoice['customer_name'] ?? 'N/A') . '   |   CI / RIF: ' . ($invoice['customer_cedula'] ?? 'N/A'), 10, false, 14);
    $addLine('Correo: ' . ($invoice['customer_email'] ?? 'N/A') . '   |   Telefono: ' . ($invoice['customer_phone'] ?? 'N/A'), 10, false, 14);

    if (!empty($invoice['delivery_address'])) {
        $dist = isset($invoice['distance_km']) && $invoice['distance_km'] !== null && $invoice['distance_km'] !== ''
            ? ' (' . $invoice['distance_km'] . ' km)'
            : '';
        $addLine('Direccion de Entrega: ' . $invoice['delivery_address'] . $dist, 9, false, 18);
    } else {
        $addLine('', 9, false, 10);
    }

    $addLine('DETALLE DE PRODUCTOS / SERVICIOS', 11, true, 15);
    if (empty($items)) {
        $addLine('Consumo / Pedido asociado a orden #' . ($invoice['order_id'] ?? 0) . ' - ' . $currency . ' ' . $subtotal, 10, false, 15);
    } else {
        foreach ($items as $item) {
            $name = (string)($item['product_name'] ?? 'Producto');
            $qty = (int)($item['quantity'] ?? 1);
            $unit = number_format((float)($item['unit_price'] ?? 0), 2, '.', ',');
            $lineTot = number_format((float)($item['line_total'] ?? ((float)($item['unit_price'] ?? 0) * $qty)), 2, '.', ',');
            $addLine("- {$name} | Cant: {$qty} | Unit: {$currency} {$unit} | Total: {$currency} {$lineTot}", 9.5, false, 14);
        }
    }

    $addLine('', 10, false, 12);
    $addLine('RESUMEN FINANCIERO (' . $currency . ')', 11, true, 15);
    $addLine('Subtotal: ' . $currency . ' ' . $subtotal, 10, false, 14);
    $addLine('Tarifa Delivery (Uber): ' . $currency . ' ' . $deliveryFee, 10, false, 14);
    $addLine('Impuestos (IVA/Tax): ' . $currency . ' ' . $taxTotal, 10, false, 14);
    if (!empty($invoice['exchange_rate'])) {
        $addLine('Tasa de Cambio Referencial: ' . $invoice['exchange_rate'], 9, false, 14);
    }
    $addLine('TOTAL A PAGAR: ' . $currency . ' ' . $total, 12, true, 20);
    $addLine('Documento generado electronicamente para fines de control y soporte de venta.', 8.5, false, 14);

    $streamOps = ["BT\n"];
    $y = 755;

    foreach ($lines as $line) {
        $font = $line['bold'] ? '/F2' : '/F1';
        $size = $line['size'];
        $escaped = pdfEscape($line['text']);
        $streamOps[] = "{$font} {$size} Tf\n1 0 0 1 45 {$y} Tm\n({$escaped}) Tj\n";
        $y -=$line['lead'];
        if ($y < 50) {
            break;
        }
    }

    $streamOps[] = "ET\n";
    $contentStream = implode('',$streamOps);
    $streamLength = strlen($contentStream);

    $objects = [];$objects[] = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
    $objects[] = "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n";
    $objects[] = "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n";
    $objects[] = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";
    $objects[] = "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n";
    $objects[] = "6 0 obj\n<< /Length {$streamLength} >>\nstream\n{$contentStream}endstream\nendobj\n";

    $pdf = "%PDF-1.4\n";
    $offsets = [0];

    foreach ($objects as$obj) {
        $offsets[] = strlen($pdf);
        $pdf .=$obj;
    }

    $xrefOffset = strlen($pdf);
    $pdf .= "xref\n0 " . (count($objects) + 1) . "\n";
    $pdf .= "0000000000 65535 f \n";

    for ($i = 1; $i <= count($objects); $i++) {$pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
    }

    $pdf .= "trailer\n<< /Size " . (count($objects) + 1) . " /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF\n";
    return $pdf;
}

/**
 * Construye un único PDF en formato horizontal (Landscape Letter 792x612)
 * con tabla estructurada tipo Excel (cuadrícula, encabezados fijos por página, filas alternas y totales).
 */
function buildExcelTableInvoicesPdf(array $rows, string $monthFrom, string $monthTo): string
{
    $pageWidth = 792.0;
    $pageHeight = 612.0;
    $marginX = 24.0;
    $tableWidth = $pageWidth - ($marginX * 2); // 744 pt

    // Definición de columnas tipo hoja de cálculo (suma = 744 pt)
    $columns = [
        ['key' => 'idx',        'label' => '#',           'w' => 24.0, 'max' => 4,  'align' => 'center'],
        ['key' => 'date',       'label' => 'Fecha',       'w' => 60.0, 'max' => 10, 'align' => 'left'],
        ['key' => 'type',       'label' => 'Tipo',        'w' => 54.0, 'max' => 10, 'align' => 'left'],
        ['key' => 'invoice_no', 'label' => 'Nro Factura', 'w' => 76.0, 'max' => 15, 'align' => 'left'],
        ['key' => 'control_no', 'label' => 'Nro Control', 'w' => 68.0, 'max' => 13, 'align' => 'left'],
        ['key' => 'name',       'label' => 'Cliente / Concepto', 'w' => 122.0, 'max' => 24, 'align' => 'left'],
        ['key' => 'cedula',     'label' => 'CI / RIF',    'w' => 64.0, 'max' => 13, 'align' => 'left'],
        ['key' => 'currency',   'label' => 'Mon.',        'w' => 30.0, 'max' => 4,  'align' => 'center'],
        ['key' => 'subtotal',   'label' => 'Subtotal',    'w' => 58.0, 'max' => 11, 'align' => 'right'],
        ['key' => 'delivery',   'label' => 'Delivery',    'w' => 52.0, 'max' => 10, 'align' => 'right'],
        ['key' => 'tax',        'label' => 'IVA/Tax',     'w' => 46.0, 'max' => 9,  'align' => 'right'],
        ['key' => 'total',      'label' => 'Total',       'w' => 62.0, 'max' => 12, 'align' => 'right'],
        ['key' => 'status',     'label' => 'Estado',      'w' => 28.0, 'max' => 6,  'align' => 'center'],
    ];

    $headerHeight = 20.0;
    $rowHeight = 17.0;
    $generatedAt = date('Y-m-d H:i');

    $totalsUsd = ['subtotal' => 0.0, 'delivery' => 0.0, 'tax' => 0.0, 'total' => 0.0, 'count' => 0];
    $totalsVes = ['subtotal' => 0.0, 'delivery' => 0.0, 'tax' => 0.0, 'total' => 0.0, 'count' => 0];

    foreach ($rows as $r) {
        $curr = strtoupper((string)($r['currency'] ?? 'USD')) === 'VES' ? 'VES' : 'USD';
        $sub = (float)($r['subtotal'] ?? 0);
        $del = (float)($r['delivery'] ?? 0);
        $tax = (float)($r['tax'] ?? 0);
        $tot = (float)($r['total'] ?? 0);
        if ($curr === 'VES') {
            $totalsVes['subtotal'] += $sub;
            $totalsVes['delivery'] += $del;
            $totalsVes['tax'] += $tax;
            $totalsVes['total'] += $tot;
            $totalsVes['count']++;
        } else {
            $totalsUsd['subtotal'] += $sub;
            $totalsUsd['delivery'] += $del;
            $totalsUsd['tax'] += $tax;
            $totalsUsd['total'] += $tot;
            $totalsUsd['count']++;
        }
    }

    $pagesStreams = [];
    $currentOps = [];
    $yCursor = 0.0;

    $drawText = static function (string $text, float $x, float $y, float $size = 7.5, bool $bold = false, array $rgb = [0.1, 0.1, 0.1]) use (&$currentOps): void {
        $font = $bold ? '/F2' : '/F1';
        $escaped = pdfEscape($text);
        $r = number_format($rgb[0], 3, '.', '');
        $g = number_format($rgb[1], 3, '.', '');
        $b = number_format($rgb[2], 3, '.', '');
        $currentOps[] = "BT\n{$r} {$g} {$b} rg\n{$font} {$size} Tf\n1 0 0 1 {$x} {$y} Tm\n({$escaped}) Tj\nET\n";
    };

    $drawCellText = static function (string $text, float $cellX, float $cellW, float $textY, string $align, float $size = 7.0, bool $bold = false, array $rgb = [0.12, 0.12, 0.12]) use ($drawText): void {
        $approxCharWidth = $size * 0.50;
        $textWidth = strlen($text) * $approxCharWidth;
        if ($align === 'right') {
            $tx = max($cellX + 3.0, $cellX + $cellW - 3.5 - $textWidth);
        } elseif ($align === 'center') {
            $tx = max($cellX + 2.0, $cellX + ($cellW - $textWidth) / 2.0);
        } else {
            $tx = $cellX + 3.5;
        }
        $drawText($text, $tx, $textY, $size, $bold, $rgb);
    };

    $startNewPage = function (bool $isFirstPage) use (&$currentOps, &$yCursor, $marginX, $tableWidth, $pageHeight, $columns, $headerHeight, $monthFrom, $monthTo, $generatedAt, $rows, $drawText, $drawCellText): void {
        $currentOps = [];

        if ($isFirstPage) {
            // Título principal estilo reporte contable / Excel
            $drawText('REPORTE CONSOLIDADO DE FACTURAS Y MOVIMIENTOS', $marginX, $pageHeight - 32.0, 13.0, true, [0.11, 0.24, 0.18]);
            $drawText("Periodo: {$monthFrom} al {$monthTo}   |   Total registros ordenados: " . count($rows) . "   |   Generado: {$generatedAt}", $marginX, $pageHeight - 46.0, 8.5, false, [0.35, 0.35, 0.35]);
            $yTop = $pageHeight - 58.0;
        } else {
            $drawText("REPORTE CONSOLIDADO DE FACTURAS ({$monthFrom} al {$monthTo}) - Continuacion", $marginX, $pageHeight - 30.0, 9.5, true, [0.25, 0.25, 0.25]);
            $yTop = $pageHeight - 42.0;
        }

        // Fondo verde oscuro tipo encabezado de Excel
        $yBottom = $yTop - $headerHeight;
        $currentOps[] = "0.13 0.34 0.23 rg\n{$marginX} {$yBottom} {$tableWidth} {$headerHeight} re f\n";
        $currentOps[] = "0.08 0.22 0.15 RG\n0.6 w\n{$marginX} {$yBottom} {$tableWidth} {$headerHeight} re S\n";

        $cx = $marginX;
        foreach ($columns as $col) {
            $currentOps[] = "0.08 0.22 0.15 RG\n0.5 w\n{$cx} {$yBottom} m {$cx} {$yTop} l S\n";
            $drawCellText(pdfClip($col['label'], $col['max']), $cx, $col['w'], $yBottom + 6.5, $col['align'], 7.2, true, [1.0, 1.0, 1.0]);
            $cx += $col['w'];
        }

        $yCursor = $yBottom;
    };

    $startNewPage(true);

    foreach ($rows as $index => $row) {
        if (($yCursor - $rowHeight) < 38.0) {
            $pagesStreams[] = implode('', $currentOps);
            $startNewPage(false);
        }

        $yTop = $yCursor;
        $yBottom = $yTop - $rowHeight;

        // Filas alternas (zebra striping) y bordes de celda tipo Excel
        if ($index % 2 === 1) {
            $currentOps[] = "0.95 0.97 0.96 rg\n{$marginX} {$yBottom} {$tableWidth} {$rowHeight} re f\n";
        } else {
            $currentOps[] = "1.00 1.00 1.00 rg\n{$marginX} {$yBottom} {$tableWidth} {$rowHeight} re f\n";
        }

        $currentOps[] = "0.80 0.84 0.82 RG\n0.4 w\n{$marginX} {$yBottom} {$tableWidth} {$rowHeight} re S\n";

        $cells = [
            'idx'        => (string)($index + 1),
            'date'       => substr((string)($row['date'] ?? ''), 0, 10),
            'type'       => (string)($row['type'] ?? 'Orden'),
            'invoice_no' => (string)($row['invoice_no'] ?? 'N/D'),
            'control_no' => (string)($row['control_no'] ?? 'N/D'),
            'name'       => (string)($row['name'] ?? 'N/D'),
            'cedula'     => (string)($row['cedula'] ?? 'N/D'),
            'currency'   => strtoupper((string)($row['currency'] ?? 'USD')),
            'subtotal'   => number_format((float)($row['subtotal'] ?? 0), 2, '.', ','),
            'delivery'   => number_format((float)($row['delivery'] ?? 0), 2, '.', ','),
            'tax'        => number_format((float)($row['tax'] ?? 0), 2, '.', ','),
            'total'      => number_format((float)($row['total'] ?? 0), 2, '.', ','),
            'status'     => strtoupper(substr((string)($row['status'] ?? ''), 0, 6)),
        ];

        $cx = $marginX;
        foreach ($columns as $col) {
            $currentOps[] = "0.80 0.84 0.82 RG\n0.4 w\n{$cx} {$yBottom} m {$cx} {$yTop} l S\n";
            $val = pdfClip($cells[$col['key']] ?? '', $col['max']);
            $isBold = in_array($col['key'], ['total', 'invoice_no'], true);
            $drawCellText($val, $cx, $col['w'], $yBottom + 5.5, $col['align'], 6.9, $isBold);
            $cx += $col['w'];
        }

        $yCursor = $yBottom;
    }

    // Bloque de totales finales tipo fila SUM() de Excel
    $summaryHeight = 42.0;
    if (($yCursor - $summaryHeight - 8.0) < 34.0) {
        $pagesStreams[] = implode('', $currentOps);
        $startNewPage(false);
    }

    $yCursor -= 6.0;
    $sumTop = $yCursor;
    $sumBottom = $sumTop - $summaryHeight;
    $currentOps[] = "0.92 0.95 0.93 rg\n{$marginX} {$sumBottom} {$tableWidth} {$summaryHeight} re f\n";
    $currentOps[] = "0.13 0.34 0.23 RG\n0.8 w\n{$marginX} {$sumBottom} {$tableWidth} {$summaryHeight} re S\n";

    $usdSummary = sprintf(
        'TOTALES USD (%d reg.):   Subtotal: $%s   |   Delivery: $%s   |   IVA/Tax: $%s   |   TOTAL GENERAL USD: $%s',
        $totalsUsd['count'],
        number_format($totalsUsd['subtotal'], 2, '.', ','),
        number_format($totalsUsd['delivery'], 2, '.', ','),
        number_format($totalsUsd['tax'], 2, '.', ','),
        number_format($totalsUsd['total'], 2, '.', ',')
    );
    $vesSummary = sprintf(
        'TOTALES VES (%d reg.):   Subtotal: Bs %s   |   Delivery: Bs %s   |   IVA/Tax: Bs %s   |   TOTAL GENERAL VES: Bs %s',
        $totalsVes['count'],
        number_format($totalsVes['subtotal'], 2, '.', ','),
        number_format($totalsVes['delivery'], 2, '.', ','),
        number_format($totalsVes['tax'], 2, '.', ','),
        number_format($totalsVes['total'], 2, '.', ',')
    );

    $drawText($usdSummary, $marginX + 8.0, $sumTop - 15.0, 8.0, true, [0.10, 0.25, 0.17]);
    $drawText($vesSummary, $marginX + 8.0, $sumTop - 31.0, 8.0, true, [0.10, 0.25, 0.17]);

    $pagesStreams[] = implode('', $currentOps);

    // Agregar pie de página con número de página a cada hoja
    $totalPages = count($pagesStreams);
    for ($p = 0; $p < $totalPages; $p++) {
        $footerLabel = pdfEscape("Pagina " . ($p + 1) . " de {$totalPages} - Victus Gestion Contable");
        $pagesStreams[$p] .= "BT\n0.45 0.45 0.45 rg\n/F1 7.5 Tf\n1 0 0 1 {$marginX} 16 Tm\n({$footerLabel}) Tj\nET\n";
    }

    // Ensamblaje PDF multipágina
    $objects = [];
    $objects[1] = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";

    $pageObjIds = [];
    $nextObjId = 5; // 1=Catalog, 2=Pages, 3=Helvetica, 4=Helvetica-Bold

    foreach ($pagesStreams as $streamContent) {
        $pageId = $nextObjId++;
        $contentId = $nextObjId++;
        $pageObjIds[] = $pageId;

        $objects[$pageId] = "{$pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {$contentId} 0 R >>\nendobj\n";
        $len = strlen($streamContent);
        $objects[$contentId] = "{$contentId} 0 obj\n<< /Length {$len} >>\nstream\n{$streamContent}endstream\nendobj\n";
    }

    $kidsStr = implode(' ', array_map(static fn(int $id): string => "{$id} 0 R", $pageObjIds));
    $objects[2] = "2 0 obj\n<< /Type /Pages /Kids [{$kidsStr}] /Count " . count($pageObjIds) . " >>\nendobj\n";
    $objects[3] = "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";
    $objects[4] = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n";

    ksort($objects);

    $pdf = "%PDF-1.4\n";
    $offsets = [0];
    foreach ($objects as $id => $objStr) {
        $offsets[$id] = strlen($pdf);
        $pdf .= $objStr;
    }

    $maxObjId = max(array_keys($objects));
    $xrefOffset = strlen($pdf);
    $pdf .= "xref\n0 " . ($maxObjId + 1) . "\n";
    $pdf .= "0000000000 65535 f \n";

    for ($i = 1; $i <= $maxObjId; $i++) {
        $pdf .= sprintf("%010d 00000 n \n", $offsets[$i] ?? 0);
    }

    $pdf .= "trailer\n<< /Size " . ($maxObjId + 1) . " /Root 1 0 R >>\nstartxref\n{$xrefOffset}\n%%EOF\n";
    return $pdf;
}

try {
    $action = $_GET['action'] ?? '';
    $download = $_GET['download'] ?? '';

    if ($action === 'export_months_pdf') {
        $rawBody = file_get_contents('php://input');
        $payload = json_decode($rawBody, true);
        if (!is_array($payload)) {
            $payload = $_POST ?: $_GET;
        }

        $monthFrom = trim((string)($payload['month_from'] ?? ''));
        $monthTo = trim((string)($payload['month_to'] ?? ''));

        if (!preg_match('/^\d{4}-\d{2}$/', $monthFrom) || !preg_match('/^\d{4}-\d{2}$/', $monthTo)) {
            http_response_code(422);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => false, 'error' => 'Debes seleccionar mes inicial y final válidos (YYYY-MM).'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        [$y1, $m1] = array_map('intval', explode('-', $monthFrom));
        [$y2, $m2] = array_map('intval', explode('-', $monthTo));
        $spanMonths = (($y2 * 12) + ($m2 - 1)) - (($y1 * 12) + ($m1 - 1)) + 1;

        if ($spanMonths < 1) {
            http_response_code(422);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => false, 'error' => 'El intervalo debe ser de mínimo 1 mes.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $startDate = sprintf('%04d-%02d-01', $y1, $m1);
        $lastDay = (int)date('t', strtotime(sprintf('%04d-%02d-01', $y2, $m2)));
        $endDate = sprintf('%04d-%02d-%02d', $y2, $m2, $lastDay);

        // Si el frontend envía las filas ya filtradas/ordenadas, las enriquecemos con datos fiscales de `invoices` y `orders_clientes`
        $incomingRows = isset($payload['rows']) && is_array($payload['rows']) ? $payload['rows'] : [];

        $stmtInvoicesMap = $pdo->prepare("
            SELECT
                i.invoice_id,
                i.invoice_number,
                i.control_number,
                i.order_id,
                i.customer_name,
                i.customer_cedula,
                i.currency,
                i.subtotal,
                i.delivery_fee,
                i.tax_total,
                i.total,
                i.issue_date,
                i.status,
                oc.delivery_fee AS order_delivery_fee,
                oc.subtotal AS order_subtotal,
                oc.tax_total AS order_tax_total,
                oc.total AS order_total
            FROM invoices i
            LEFT JOIN orders_clientes oc ON oc.order_id = i.order_id
        ");
        $stmtInvoicesMap->execute();
        $allInvoices = $stmtInvoicesMap->fetchAll(PDO::FETCH_ASSOC);

        $byInvoiceId = [];
        $byOrderId = [];
        foreach ($allInvoices as $inv) {
            $deliv = (float)($inv['delivery_fee'] ?? 0) > 0
                ? (float)$inv['delivery_fee']
                : (float)($inv['order_delivery_fee'] ?? 0);
            $sub = (float)($inv['subtotal'] ?? 0) > 0
                ? (float)$inv['subtotal']
                : (float)($inv['order_subtotal'] ?? 0);
            $tax = (float)($inv['tax_total'] ?? 0);
            $tot = max((float)($inv['total'] ?? 0), round($sub + $deliv + $tax, 2));

            $inv['_calc_subtotal'] = $sub;
            $inv['_calc_delivery'] = $deliv;
            $inv['_calc_tax'] = $tax;
            $inv['_calc_total'] = $tot;

            $byInvoiceId[(int)$inv['invoice_id']] = $inv;
            if (!empty($inv['order_id'])) {
                $byOrderId[(int)$inv['order_id']] = $inv;
            }
        }

        $tableRows = [];

        if (!empty($incomingRows)) {
            foreach ($incomingRows as $r) {
                $dateStr = substr((string)($r['date'] ?? ''), 0, 10);
                if ($dateStr === '' || $dateStr < $startDate || $dateStr > $endDate) {
                    continue;
                }

                $invId = (int)($r['invoice_id'] ?? 0);
                $ordId = ($r['source_entity'] ?? '') === 'orders_clientes' ? (int)($r['source_id'] ?? 0) : 0;
                $matched = $invId > 0 && isset($byInvoiceId[$invId])
                    ? $byInvoiceId[$invId]
                    : ($ordId > 0 && isset($byOrderId[$ordId]) ? $byOrderId[$ordId] : null);

                $totalVal = (float)($r['total'] ?? 0);
                $subVal = $matched ? $matched['_calc_subtotal'] : (float)($r['subtotal'] ?? $totalVal);
                $delVal = $matched ? $matched['_calc_delivery'] : (float)($r['delivery'] ?? 0);
                $taxVal = $matched ? $matched['_calc_tax'] : (float)($r['tax'] ?? 0);
                if ($matched && $matched['_calc_total'] > 0) {
                    $totalVal = $matched['_calc_total'];
                }

                $tableRows[] = [
                    'date'       => $dateStr,
                    'type'       => (string)($r['type'] ?? 'Orden'),
                    'invoice_no' => $matched['invoice_number'] ?? ($r['invoice_no'] ?? 'N/D'),
                    'control_no' => $matched['control_number'] ?? ($r['control_no'] ?? 'N/D'),
                    'name'       => $matched['customer_name'] ?? ($r['name'] ?? 'N/D'),
                    'cedula'     => $matched['customer_cedula'] ?? ($r['cedula'] ?? 'N/D'),
                    'currency'   => $matched['currency'] ?? ($r['currency'] ?? 'USD'),
                    'subtotal'   => $subVal,
                    'delivery'   => $delVal,
                    'tax'        => $taxVal,
                    'total'      => $totalVal,
                    'status'     => (string)($r['status'] ?? ($matched['status'] ?? 'pagada')),
                ];
            }
        } else {
            // Consulta directa a `invoices` si se llama sin payload de filas
            foreach ($allInvoices as $inv) {
                $dateStr = substr((string)($inv['issue_date'] ?? ''), 0, 10);
                if ($dateStr === '' || $dateStr < $startDate || $dateStr > $endDate) {
                    continue;
                }
                $tableRows[] = [
                    'date'       => $dateStr,
                    'type'       => 'Factura',
                    'invoice_no' => $inv['invoice_number'] ?? 'N/D',
                    'control_no' => $inv['control_number'] ?? 'N/D',
                    'name'       => $inv['customer_name'] ?? 'N/D',
                    'cedula'     => $inv['customer_cedula'] ?? 'N/D',
                    'currency'   => $inv['currency'] ?? 'USD',
                    'subtotal'   => $inv['_calc_subtotal'],
                    'delivery'   => $inv['_calc_delivery'],
                    'tax'        => $inv['_calc_tax'],
                    'total'      => $inv['_calc_total'],
                    'status'     => $inv['status'] ?? 'pagada',
                ];
            }
        }

        usort($tableRows, static function (array $a, array $b): int {
            $cmpDate = strcmp($a['date'], $b['date']);
            if ($cmpDate !== 0) {
                return $cmpDate;
            }
            return strcmp($a['invoice_no'], $b['invoice_no']);
        });

        if (empty($tableRows)) {
            http_response_code(404);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => false, 'error' => "No se encontraron facturas entre {$monthFrom} y {$monthTo}."], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $pdfBytes = buildExcelTableInvoicesPdf($tableRows, $monthFrom, $monthTo);
        $fileName = "Facturas_Tabla_{$monthFrom}_a_{$monthTo}.pdf";

        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="' . $fileName . '"');
        header('Content-Length: ' . strlen($pdfBytes));
        header('Cache-Control: private, max-age=0, must-revalidate');
        echo $pdfBytes;
        exit;
    }

    switch ($method) {
        case 'GET':
            $invoiceId = isset($_GET['invoice_id']) ? (int)$_GET['invoice_id'] : 0;

            if (($action === 'pdf' || $download === 'pdf') && $invoiceId > 0) {
                $stmt = $pdo->prepare("
                    SELECT
                        i.*,
                        oc.distance_km,
                        oc.delivery_address,
                        oc.delivery_fee AS order_delivery_fee
                    FROM invoices i
                    LEFT JOIN orders_clientes oc ON oc.order_id = i.order_id
                    WHERE i.invoice_id = :invoice_id
                    LIMIT 1
                ");
                $stmt->execute([':invoice_id' => $invoiceId]);
                $invoice = $stmt->fetch(PDO::FETCH_ASSOC);

                if (!$invoice) {
                    http_response_code(404);
                    header('Content-Type: application/json; charset=utf-8');
                    echo json_encode(['success' => false, 'error' => 'Factura no encontrada'], JSON_UNESCAPED_UNICODE);
                    exit;
                }

                if ((float)($invoice['delivery_fee'] ?? 0) <= 0 && (float)($invoice['order_delivery_fee'] ?? 0) > 0) {
                    $invoice['delivery_fee'] = $invoice['order_delivery_fee'];
                    $invoice['total'] = round((float)$invoice['subtotal'] + (float)$invoice['delivery_fee'] + (float)$invoice['tax_total'], 2);
                }

                $items = [];
                if (!empty($invoice['order_id'])) {
                    $stmtItems = $pdo->prepare("
                        SELECT product_name, quantity, unit_price, line_total
                        FROM order_items_clientes
                        WHERE order_id = :order_id
                        ORDER BY order_item_id ASC
                    ");
                    $stmtItems->execute([':order_id' => (int)$invoice['order_id']]);
                    $items = $stmtItems->fetchAll(PDO::FETCH_ASSOC);
                }

                $pdfBytes = buildInvoicePdf($invoice, $items);
                $safeNumber = preg_replace('/[^A-Za-z0-9_-]/', '_', (string)($invoice['invoice_number'] ?? "factura_{$invoiceId}"));

                header('Content-Type: application/pdf');
                header('Content-Disposition: attachment; filename="' . $safeNumber . '.pdf"');
                header('Content-Length: ' . strlen($pdfBytes));
                header('Cache-Control: private, max-age=0, must-revalidate');
                echo $pdfBytes;
                exit;
            }

            header('Content-Type: application/json; charset=utf-8');

            if ($action === 'items' && $invoiceId > 0) {
                $stmtInv = $pdo->prepare("SELECT order_id FROM invoices WHERE invoice_id = :invoice_id LIMIT 1");
                $stmtInv->execute([':invoice_id' => $invoiceId]);
                $inv = $stmtInv->fetch(PDO::FETCH_ASSOC);
                $orderId = $inv ? (int)$inv['order_id'] : 0;

                if ($orderId <= 0) {
                    echo json_encode(['success' => true, 'data' => []], JSON_UNESCAPED_UNICODE);
                    break;
                }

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
                $stmtItems->execute([':order_id' => $orderId]);
                echo json_encode(['success' => true, 'data' => $stmtItems->fetchAll(PDO::FETCH_ASSOC)], JSON_UNESCAPED_UNICODE);
                break;
            }

            if ($invoiceId > 0) {
                $stmt = $pdo->prepare("
                    SELECT
                        i.*,
                        oc.distance_km,
                        oc.delivery_address,
                        oc.delivery_fee AS order_delivery_fee
                    FROM invoices i
                    LEFT JOIN orders_clientes oc ON oc.order_id = i.order_id
                    WHERE i.invoice_id = :invoice_id
                    LIMIT 1
                ");
                $stmt->bindValue(':invoice_id', $invoiceId, PDO::PARAM_INT);
                $stmt->execute();
                $invoice = $stmt->fetch(PDO::FETCH_ASSOC) ?: [];

                if (!empty($invoice) && (float)($invoice['delivery_fee'] ?? 0) <= 0 && (float)($invoice['order_delivery_fee'] ?? 0) > 0) {
                    $invoice['delivery_fee'] = (float)$invoice['order_delivery_fee'];
                    $invoice['total'] = round((float)$invoice['subtotal'] + (float)$invoice['delivery_fee'] + (float)$invoice['tax_total'], 2);
                }

                echo json_encode($invoice, JSON_UNESCAPED_UNICODE);
                break;
            }

            $query = "
                SELECT
                    i.*,
                    oc.distance_km,
                    oc.delivery_address,
                    oc.delivery_fee AS order_delivery_fee
                FROM invoices i
                LEFT JOIN orders_clientes oc ON oc.order_id = i.order_id
                ORDER BY i.issue_date DESC, i.invoice_id DESC
            ";
            $stmt = $pdo->query($query);
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

            foreach ($rows as &$row) {
                if ((float)($row['delivery_fee'] ?? 0) <= 0 && (float)($row['order_delivery_fee'] ?? 0) > 0) {
                    $row['delivery_fee'] = (float)$row['order_delivery_fee'];
                    $row['total'] = round((float)$row['subtotal'] + (float)$row['delivery_fee'] + (float)$row['tax_total'], 2);
                }
            }
            unset($row);

            echo json_encode($rows, JSON_UNESCAPED_UNICODE);
            break;

        case 'POST':
            header('Content-Type: application/json; charset=utf-8');
            $data = json_decode(file_get_contents('php://input'), true);

            if (!$data) {
                http_response_code(400);
                echo json_encode(['error' => 'JSON inválido'], JSON_UNESCAPED_UNICODE);
                break;
            }

            $required = [
                'invoice_number', 'control_number', 'customer_name',
                'customer_cedula', 'currency', 'subtotal', 'tax_total', 'total'
            ];

            foreach ($required as $field) {
                if (!isset($data[$field]) || $data[$field] === '') {
                    http_response_code(422);
                    echo json_encode(['error' => "Campo requerido: {$field}"], JSON_UNESCAPED_UNICODE);
                    break 2;
                }
            }

            $currency = (string)$data['currency'];
            $exchangeRate = isset($data['exchange_rate']) && $data['exchange_rate'] !== ''
                ? (float)$data['exchange_rate']
                : 38.5;

            $subtotal = roundMoney2($data['subtotal']);
            $rawDelivery = $data['delivery_fee']
                ?? $data['deliveryFee']
                ?? $data['delivery_cost']
                ?? 0.00;
            $deliveryFee = roundMoney2($rawDelivery);

            if ($deliveryFee <= 0 && isset($data['distance_km']) && is_numeric($data['distance_km'])) {
                $deliveryFee = computeDeliveryFeeFromDistance($data['distance_km'], $currency, $exchangeRate);
            }

            $taxTotal = roundMoney2($data['tax_total']);
            $rawTotal = roundMoney2($data['total']);

            $computedWithDelivery = roundMoney2($subtotal + $deliveryFee + $taxTotal);
            $finalTotal = $rawTotal < $computedWithDelivery ? $computedWithDelivery : $rawTotal;

            $stmt = $pdo->prepare("
                INSERT INTO invoices
                (invoice_number, control_number, order_id, customer_name, customer_cedula, customer_email, customer_phone,
                 currency, exchange_rate, subtotal, delivery_fee, tax_total, total, issue_date, status, pdf_url, image_url)
                VALUES
                (:invoice_number, :control_number, :order_id, :customer_name, :customer_cedula, :customer_email, :customer_phone,
                 :currency, :exchange_rate, :subtotal, :delivery_fee, :tax_total, :total, NOW(), :status, :pdf_url, :image_url)
            ");

            $stmt->execute([
                ':invoice_number' => trim($data['invoice_number']),
                ':control_number' => trim($data['control_number']),
                ':order_id'       => isset($data['order_id']) ? (int)$data['order_id'] : 0,
                ':customer_name'  => trim($data['customer_name']),
                ':customer_cedula'=> trim($data['customer_cedula']),
                ':customer_email' => $data['customer_email'] ?? null,
                ':customer_phone' => $data['customer_phone'] ?? null,
                ':currency'       => $currency,
                ':exchange_rate'  => isset($data['exchange_rate']) && $data['exchange_rate'] !== '' ? $data['exchange_rate'] : null,
                ':subtotal'       => $subtotal,
                ':delivery_fee'   => $deliveryFee,
                ':tax_total'      => $taxTotal,
                ':total'          => $finalTotal,
                ':status'         => in_array(($data['status'] ?? 'emitida'), ['emitida', 'pagada', 'anulada'], true) ? $data['status'] : 'emitida',
                ':pdf_url'        => $data['pdf_url'] ?? null,
                ':image_url'      => $data['image_url'] ?? null,
            ]);

            $newInvoiceId = (int)$pdo->lastInsertId();

            echo json_encode([
                'success' => true,
                'message' => 'Factura creada',
                'invoice_id' => $newInvoiceId,
                'delivery_fee' => $deliveryFee,
                'total' => $finalTotal,
                'pdf_download_url' => "/victus-backend/api/invoices?action=pdf&invoice_id={$newInvoiceId}",
            ], JSON_UNESCAPED_UNICODE);
            break;

        case 'PUT':
            http_response_code(405);
            echo json_encode(['error' => 'No permitido. Las facturas no se editan manualmente.'], JSON_UNESCAPED_UNICODE);
            break;

        case 'DELETE':
            http_response_code(405);
            echo json_encode(['error' => 'No permitido.'], JSON_UNESCAPED_UNICODE);
            break;

        default:
            http_response_code(405);
            echo json_encode(['error' => 'Método no permitido'], JSON_UNESCAPED_UNICODE);
    }
} catch (Throwable $e) {
    if (!headers_sent()) {
        http_response_code(500);
    }
    echo json_encode(['error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
?>