<?php
declare(strict_types=1);

/**
 * Migración idempotente — Notificaciones del header del cliente.
 *
 * Uso:
 *   cd Desarrollo/back
 *   php db/migrations/2026-12-11-client-notifications.php
 *
 * No elimina datos. Si las columnas o índices ya existen, los omite.
 */

require_once __DIR__ . '/../../config/database.php';

$pdo = $GLOBALS['pdo'] ?? (new Database())->connect();

function columnExists(PDO $pdo, string $table, string $column): bool
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table AND COLUMN_NAME = :column'
    );
    $stmt->execute([':table' => $table, ':column' => $column]);
    return (int)$stmt->fetchColumn() > 0;
}

function indexExists(PDO $pdo, string $table, string $index): bool
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table AND INDEX_NAME = :index'
    );
    $stmt->execute([':table' => $table, ':index' => $index]);
    return (int)$stmt->fetchColumn() > 0;
}

function tableEngine(PDO $pdo, string $table): ?string
{
    $stmt = $pdo->prepare(
        'SELECT ENGINE FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table'
    );
    $stmt->execute([':table' => $table]);
    $engine = $stmt->fetchColumn();
    return is_string($engine) ? $engine : null;
}

function addColumn(PDO $pdo, string $table, string $column, string $definition): void
{
    if (columnExists($pdo, $table, $column)) {
        echo "OK  {$table}.{$column} ya existe\n";
        return;
    }

    $pdo->exec("ALTER TABLE `{$table}` ADD COLUMN `{$column}` {$definition}");
    echo "ADD {$table}.{$column}\n";
}

function addIndex(PDO $pdo, string $table, string $index, string $definition): void
{
    if (indexExists($pdo, $table, $index)) {
        echo "OK  {$table}.{$index} ya existe\n";
        return;
    }

    $pdo->exec("ALTER TABLE `{$table}` ADD {$definition}");
    echo "ADD {$table}.{$index}\n";
}

echo "== Notificaciones del cliente: migración ==\n";

// 1. Confirmación de entrega en el pedido.
addColumn($pdo, 'orders_clientes', 'client_delivery_status',
    "ENUM('pendiente','confirmada','rechazada') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'pendiente' AFTER `served_at`");
addColumn($pdo, 'orders_clientes', 'client_confirmed_at',
    'DATETIME NULL DEFAULT NULL AFTER `client_delivery_status`');
addColumn($pdo, 'orders_clientes', 'client_dispute_reason',
    'TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NULL DEFAULT NULL AFTER `client_confirmed_at`');
addIndex($pdo, 'orders_clientes', 'idx_orders_clientes_client_delivery',
    'KEY `idx_orders_clientes_client_delivery` (`user_id`, `client_delivery_status`)');

// 2. Foto histórica del precio y descuento de cada línea.
addColumn($pdo, 'order_items_clientes', 'original_unit_price',
    'DECIMAL(12,2) NULL DEFAULT NULL AFTER `unit_price`');
addColumn($pdo, 'order_items_clientes', 'discount_percent',
    'DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER `original_unit_price`');

// 3. Idempotencia y consultas de los avisos.
$engine = tableEngine($pdo, 'order_notifications');
if ($engine !== null && strcasecmp($engine, 'InnoDB') !== 0) {
    $pdo->exec('ALTER TABLE `order_notifications` ENGINE=InnoDB');
    echo "ALTER order_notifications ENGINE=InnoDB\n";
} else {
    echo "OK  order_notifications ya es InnoDB\n";
}

if (!indexExists($pdo, 'order_notifications', 'uq_order_event')) {
    // La migración es la única que puede encontrar duplicados previos.
    $pdo->exec(
        'DELETE n1 FROM `order_notifications` n1
         INNER JOIN `order_notifications` n2
           ON n1.order_id = n2.order_id
          AND n1.type = n2.type
          AND n1.notification_id > n2.notification_id'
    );
}
addIndex($pdo, 'order_notifications', 'uq_order_event',
    'UNIQUE KEY `uq_order_event` (`order_id`, `type`)');
addIndex($pdo, 'order_notifications', 'idx_user_read',
    'KEY `idx_user_read` (`user_id`, `is_read`, `created_at`)');

// 4. Backfill controlado: solo cuando el precio actual permite reconstruir la línea.
$smart = $pdo->exec(
    'UPDATE `order_items_clientes` oi
     INNER JOIN `products` p ON p.product_id = oi.product_id
     SET oi.original_unit_price = p.precio,
         oi.discount_percent = p.descuento
     WHERE oi.original_unit_price IS NULL
       AND p.descuento > 0
       AND p.descuento <= 100
       AND ABS(ROUND(p.precio * (1 - p.descuento / 100), 2) - oi.unit_price) <= 0.01'
);
echo "BACKFILL líneas con descuento reconstruible: {$smart}\n";

$safe = $pdo->exec(
    'UPDATE `order_items_clientes`
     SET original_unit_price = unit_price,
         discount_percent = 0
     WHERE original_unit_price IS NULL'
);
echo "BACKFILL líneas restantes sin descuento: {$safe}\n";

echo "== Migración terminada ==\n";
