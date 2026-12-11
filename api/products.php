<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/session.php';

startClientSession();

$db = new Database();
$pdo = $db->connect();

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

header('Content-Type: application/json; charset=utf-8');

function json_response(bool $success, $data = null, ?string $error = null, int $code = 200): void
{
    http_response_code($code);
    echo json_encode([
        'success' => $success,
        'data' => $data,
        'error' => $error,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function resolveSessionRole(PDO $pdo): ?int
{
    $role = $_SESSION['user']['rol']
        ?? $_SESSION['user']['role']
        ?? $_SESSION['auth']['rol']
        ?? $_SESSION['auth']['role']
        ?? $_SESSION['rol']
        ?? $_SESSION['role']
        ?? null;

    if ($role !== null && $role !== '') {
        if (is_string($role)) {
            $map = [
                'cliente' => 0,
                'client' => 0,
                'uber' => 1,
                'driver' => 1,
                'chef' => 2,
                'cocina' => 2,
                'contador' => 3,
                'accountant' => 3,
                'admin' => 4,
                'administrador' => 4,
            ];
            $key = strtolower(trim($role));
            if (array_key_exists($key, $map)) {
                return $map[$key];
            }
        }
        return (int)$role;
    }

    $userId = $_SESSION['user']['user_id']
        ?? $_SESSION['user']['id']
        ?? $_SESSION['auth']['user_id']
        ?? $_SESSION['user_id']
        ?? null;

    if ($userId !== null && (int)$userId > 0) {
        $stmt = $pdo->prepare("SELECT rol FROM users WHERE user_id = :id LIMIT 1");
        $stmt->execute([':id' => (int)$userId]);
        $dbRole = $stmt->fetchColumn();
        if ($dbRole !== false && $dbRole !== null) {
            $_SESSION['rol'] = (int)$dbRole;
            if (isset($_SESSION['user']) && is_array($_SESSION['user'])) {
                $_SESSION['user']['rol'] = (int)$dbRole;
            }
            return (int)$dbRole;
        }
    }

    return null;
}

function requireStaffAuth(PDO $pdo): void
{
    clientAssertTrustedOrigin();
    $role = resolveSessionRole($pdo);

    if ($role === null || !in_array($role, [1, 2, 3, 4], true)) {
        json_response(false, null, 'No autorizado', 403);
    }
}

function uploadErrorMessage(int $errorCode): string
{
    return match ($errorCode) {
        UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'La imagen supera el límite permitido por el servidor.',
        UPLOAD_ERR_PARTIAL => 'La imagen se subió de forma incompleta.',
        UPLOAD_ERR_NO_FILE => 'No se seleccionó ningún archivo de imagen.',
        UPLOAD_ERR_NO_TMP_DIR => 'Falta la carpeta temporal en el servidor.',
        UPLOAD_ERR_CANT_WRITE => 'No se pudo escribir la imagen en el disco del servidor.',
        UPLOAD_ERR_EXTENSION => 'Una extensión de PHP detuvo la subida de la imagen.',
        default => 'Error al subir la imagen.',
    };
}

function processImage(
    array $file,
    string $uploadDir = '/uploads/products/',
    int $maxWidth = 800,
    int $maxHeight = 800,
    int $quality = 80
): array {
    $allowedMimeTypes = [
        'image/jpeg' => 'jpeg',
        'image/jpg'  => 'jpeg',
        'image/png'  => 'png',
        'image/gif'  => 'gif',
        'image/webp' => 'webp',
    ];

    $maxSize = 5 * 1024 * 1024;

    if (!isset($file['error'], $file['tmp_name'], $file['size'])) {
        return ['success' => false, 'error' => 'Archivo de imagen no válido.'];
    }

    if ((int)$file['error'] !== UPLOAD_ERR_OK) {
        return ['success' => false, 'error' => uploadErrorMessage((int)$file['error'])];
    }

    if (!is_uploaded_file($file['tmp_name'])) {
        return ['success' => false, 'error' => 'El archivo temporal no es válido.'];
    }

    if ((int)$file['size'] <= 0 || (int)$file['size'] > $maxSize) {
        return ['success' => false, 'error' => 'La imagen debe pesar entre 1 byte y 5 MB.'];
    }

    if (!function_exists('imagewebp')) {
        return ['success' => false, 'error' => 'El servidor no tiene soporte GD WebP habilitado.'];
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $detectedMime = $finfo->file($file['tmp_name']) ?: '';

    if (!isset($allowedMimeTypes[$detectedMime])) {
        return ['success' => false, 'error' => 'Formato de imagen no permitido (usa JPG, PNG, GIF o WebP).'];
    }

    $imageInfo = @getimagesize($file['tmp_name']);
    if ($imageInfo === false) {
        return ['success' => false, 'error' => 'No se pudo leer la imagen.'];
    }

    $origWidth = (int)$imageInfo[0];
    $origHeight = (int)$imageInfo[1];
    if ($origWidth <= 0 || $origHeight <= 0) {
        return ['success' => false, 'error' => 'Dimensiones de imagen inválidas.'];
    }

    $ratio = min($maxWidth / $origWidth, $maxHeight / $origHeight, 1);
    $newWidth = max(1, (int)round($origWidth * $ratio));
    $newHeight = max(1, (int)round($origHeight * $ratio));

    $sourceImage = match ($allowedMimeTypes[$detectedMime]) {
        'jpeg' => @imagecreatefromjpeg($file['tmp_name']),
        'png'  => @imagecreatefrompng($file['tmp_name']),
        'gif'  => @imagecreatefromgif($file['tmp_name']),
        'webp' => @imagecreatefromwebp($file['tmp_name']),
        default => false,
    };

    if (!$sourceImage) {
        return ['success' => false, 'error' => 'No se pudo decodificar la imagen.'];
    }

    $resizedImage = imagecreatetruecolor($newWidth, $newHeight);
    if (!$resizedImage) {
        unset($sourceImage);
        return ['success' => false, 'error' => 'No se pudo crear la imagen redimensionada.'];
    }

    imagealphablending($resizedImage, false);
    imagesavealpha($resizedImage, true);
    $transparent = imagecolorallocatealpha($resizedImage, 0, 0, 0, 127);
    imagefill($resizedImage, 0, 0, $transparent);

    $copied = imagecopyresampled(
        $resizedImage,
        $sourceImage,
        0,
        0,
        0,
        0,
        $newWidth,
        $newHeight,
        $origWidth,
        $origHeight
    );

    if (!$copied) {
        unset($sourceImage, $resizedImage);
        return ['success' => false, 'error' => 'Error al redimensionar la imagen.'];
    }

    $cleanUploadDir = '/' . trim($uploadDir, '/') . '/';
    $baseDir = dirname(__DIR__) . $cleanUploadDir;

    if (!is_dir($baseDir) && !mkdir($baseDir, 0755, true) && !is_dir($baseDir)) {
        unset($sourceImage, $resizedImage);
        return ['success' => false, 'error' => 'No se pudo crear el directorio de imágenes.'];
    }

    $fileName = 'product_' . bin2hex(random_bytes(8)) . '.webp';
    $targetPath = $baseDir . $fileName;

    $saved = imagewebp($resizedImage, $targetPath, $quality);
    unset($sourceImage, $resizedImage);

    if (!$saved) {
        return ['success' => false, 'error' => 'No se pudo guardar la imagen en el servidor.'];
    }

    return [
        'success' => true,
        'path' => $cleanUploadDir . $fileName,
    ];
}

function deleteImage(?string $imagePath): bool
{
    if (empty($imagePath)) {
        return true;
    }

    $relative = ltrim(str_replace('\\', '/', $imagePath), '/');
    if (!str_starts_with($relative, 'uploads/products/')) {
        return false;
    }

    $fullPath = dirname(__DIR__) . '/' . $relative;
    if (file_exists($fullPath) && is_file($fullPath)) {
        return @unlink($fullPath);
    }

    return true;
}

function categoryExists(PDO $pdo, int $categoryId): bool
{
    if ($categoryId <= 0) {
        return false;
    }
    $stmt = $pdo->prepare("SELECT 1 FROM categories WHERE category_id = :id LIMIT 1");
    $stmt->execute([':id' => $categoryId]);
    return (bool)$stmt->fetchColumn();
}

function fetchActiveIngredients(PDO $pdo, int $productId): array
{
    $stmt = $pdo->prepare("
        SELECT
            pb.bom_id,
            pb.product_id,
            pb.item_id,
            pb.quantity_required,
            pb.active,
            i.nombre,
            i.unit,
            i.tipo
        FROM product_bom pb
        INNER JOIN inventory_items i ON pb.item_id = i.item_id
        WHERE pb.product_id = :product_id
          AND pb.active = 1
        ORDER BY pb.bom_id ASC
    ");
    $stmt->execute([':product_id' => $productId]);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (!empty($rows)) {
        return $rows;
    }

    $stmtFallback = $pdo->prepare("
        SELECT
            pi.product_ingredient_id,
            pi.product_id,
            pi.item_id,
            pi.quantity_required,
            COALESCE(NULLIF(pi.unit, ''), i.unit) AS unit,
            pi.active,
            i.nombre,
            i.tipo
        FROM product_ingredients pi
        INNER JOIN inventory_items i ON pi.item_id = i.item_id
        WHERE pi.product_id = :product_id
          AND pi.active = 1
        ORDER BY pi.product_ingredient_id ASC
    ");
    $stmtFallback->execute([':product_id' => $productId]);
    return $stmtFallback->fetchAll(PDO::FETCH_ASSOC);
}

function syncProductIngredients(PDO $pdo, int $productId, $rawIngredients): void
{
    $stmtDisableBom = $pdo->prepare("
        UPDATE product_bom
        SET active = 0
        WHERE product_id = :product_id
    ");
    $stmtDisableBom->execute([':product_id' => $productId]);

    $stmtDisablePi = $pdo->prepare("
        UPDATE product_ingredients
        SET active = 0
        WHERE product_id = :product_id
    ");
    $stmtDisablePi->execute([':product_id' => $productId]);

    $ingredients = is_string($rawIngredients)
        ? json_decode($rawIngredients, true)
        : $rawIngredients;

    if (!is_array($ingredients) || empty($ingredients)) {
        return;
    }

    $stmtItemUnit = $pdo->prepare("SELECT unit FROM inventory_items WHERE item_id = :item_id LIMIT 1");

    $stmtUpsertBom = $pdo->prepare("
        INSERT INTO product_bom (product_id, item_id, quantity_required, active)
        VALUES (:product_id, :item_id, :quantity_required, 1)
        ON DUPLICATE KEY UPDATE
            quantity_required = VALUES(quantity_required),
            active = 1
    ");

    $stmtUpsertPi = $pdo->prepare("
        INSERT INTO product_ingredients (product_id, item_id, quantity_required, unit, active)
        VALUES (:product_id, :item_id, :quantity_required, :unit, 1)
        ON DUPLICATE KEY UPDATE
            quantity_required = VALUES(quantity_required),
            unit = VALUES(unit),
            active = 1
    ");

    foreach ($ingredients as $ing) {
        if (!is_array($ing)) {
            continue;
        }
        $itemId = (int)($ing['item_id'] ?? 0);
        $qty = (float)($ing['quantity_required'] ?? 0);
        if ($itemId <= 0 || $qty <= 0) {
            continue;
        }

        $stmtItemUnit->execute([':item_id' => $itemId]);
        $dbUnit = $stmtItemUnit->fetchColumn();
        if ($dbUnit === false) {
            continue;
        }

        $unit = trim((string)($ing['unit'] ?? $dbUnit)) ?: (string)$dbUnit;

        $stmtUpsertBom->execute([
            ':product_id' => $productId,
            ':item_id' => $itemId,
            ':quantity_required' => $qty,
        ]);

        $stmtUpsertPi->execute([
            ':product_id' => $productId,
            ':item_id' => $itemId,
            ':quantity_required' => $qty,
            ':unit' => $unit,
        ]);
    }
}

try {
    if ($method === 'GET') {
        if ($action === 'get_product_with_ingredients' && isset($_GET['product_id'])) {
            $productId = (int)$_GET['product_id'];
            if ($productId <= 0) {
                json_response(false, null, 'product_id inválido', 400);
            }

            $stmtProduct = $pdo->prepare("
                SELECT p.*, c.nombre_categoria
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.category_id
                WHERE p.product_id = :product_id
                LIMIT 1
            ");
            $stmtProduct->execute([':product_id' => $productId]);
            $product = $stmtProduct->fetch(PDO::FETCH_ASSOC);

            if (!$product) {
                json_response(false, null, 'Producto no encontrado', 404);
            }

            $ingredients = fetchActiveIngredients($pdo, $productId);

            json_response(true, [
                'product' => $product,
                'ingredients' => $ingredients,
            ]);
        }

        if ($action === 'get_ingredients' && isset($_GET['product_id'])) {
            $productId = (int)$_GET['product_id'];
            if ($productId <= 0) {
                json_response(false, null, 'product_id inválido', 400);
            }

            json_response(true, fetchActiveIngredients($pdo, $productId));
        }

        if ($action === 'get_categories') {
            $stmt = $pdo->query("SELECT * FROM categories ORDER BY category_id ASC");
            json_response(true, $stmt->fetchAll(PDO::FETCH_ASSOC));
        }

        if ($action === 'get_inventory') {
            $stmt = $pdo->query("
                SELECT item_id, nombre, tipo, unit, stock_on_hand, stock_reserved
                FROM inventory_items
                WHERE active = 1
                ORDER BY nombre ASC
            ");
            json_response(true, $stmt->fetchAll(PDO::FETCH_ASSOC));
        }

        $stmt = $pdo->query("
            SELECT p.*, c.nombre_categoria
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.category_id
            ORDER BY p.product_id DESC
        ");
        json_response(true, $stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    if ($method === 'POST') {
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

        if (stripos($contentType, 'application/json') !== false) {
            $data = json_decode(file_get_contents('php://input'), true);
            if (!is_array($data)) {
                json_response(false, null, 'JSON inválido', 400);
            }
        } else {
            $data = $_POST;
            if (isset($_FILES['image'])) {
                $data['image'] = $_FILES['image'];
            }
        }

        $postAction = $data['action'] ?? ($_GET['action'] ?? '');

        if ($postAction === 'create') {
            requireStaffAuth($pdo);

            $nombre = trim((string)($data['nombre'] ?? ''));
            $categoryId = (int)($data['category_id'] ?? 0);
            $precio = (float)($data['precio'] ?? -1);
            $descuento = (float)($data['descuento'] ?? 0);
            $isTrending = !empty($data['is_trending']) && (string)$data['is_trending'] !== '0' ? 1 : 0;

            if ($nombre === '' || $categoryId <= 0 || $precio < 0) {
                json_response(false, null, 'Faltan campos requeridos o son inválidos', 400);
            }

            if ($descuento < 0 || $descuento > 100) {
                json_response(false, null, 'El descuento debe estar entre 0 y 100', 400);
            }

            if (!categoryExists($pdo, $categoryId)) {
                json_response(false, null, 'La categoría seleccionada no existe', 400);
            }

            $imagePath = null;
            if (isset($data['image']) && is_array($data['image']) && (int)($data['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
                $uploadResult = processImage($data['image']);
                if (!$uploadResult['success']) {
                    json_response(false, null, $uploadResult['error'], 400);
                }
                $imagePath = $uploadResult['path'];
            }

            $pdo->beginTransaction();

            $stmt = $pdo->prepare("
                INSERT INTO products (
                    nombre,
                    category_id,
                    descripcion,
                    precio,
                    descuento,
                    is_trending,
                    image_url
                )
                VALUES (
                    :nombre,
                    :category_id,
                    :descripcion,
                    :precio,
                    :descuento,
                    :is_trending,
                    :image_url
                )
            ");
            $stmt->execute([
                ':nombre' => $nombre,
                ':category_id' => $categoryId,
                ':descripcion' => (string)($data['descripcion'] ?? ''),
                ':precio' => $precio,
                ':descuento' => $descuento,
                ':is_trending' => $isTrending,
                ':image_url' => $imagePath,
            ]);

            $productId = (int)$pdo->lastInsertId();
            syncProductIngredients($pdo, $productId, $data['ingredients'] ?? []);

            $pdo->commit();

            json_response(true, [
                'product_id' => $productId,
                'image_url' => $imagePath,
            ], 'Producto creado');
        }

        if ($postAction === 'update') {
            requireStaffAuth($pdo);

            $productId = (int)($data['product_id'] ?? 0);
            $nombre = trim((string)($data['nombre'] ?? ''));
            $categoryId = (int)($data['category_id'] ?? 0);
            $precio = (float)($data['precio'] ?? -1);
            $descuento = (float)($data['descuento'] ?? 0);
            $isTrending = !empty($data['is_trending']) && (string)$data['is_trending'] !== '0' ? 1 : 0;

            if ($productId <= 0 || $nombre === '' || $categoryId <= 0 || $precio < 0) {
                json_response(false, null, 'Faltan campos requeridos o son inválidos', 400);
            }

            if ($descuento < 0 || $descuento > 100) {
                json_response(false, null, 'El descuento debe estar entre 0 y 100', 400);
            }

            if (!categoryExists($pdo, $categoryId)) {
                json_response(false, null, 'La categoría seleccionada no existe', 400);
            }

            $stmtCurrent = $pdo->prepare("SELECT image_url FROM products WHERE product_id = :id LIMIT 1");
            $stmtCurrent->execute([':id' => $productId]);
            $currentProduct = $stmtCurrent->fetch(PDO::FETCH_ASSOC);

            if (!$currentProduct) {
                json_response(false, null, 'Producto no encontrado', 404);
            }

            $currentImage = $currentProduct['image_url'] ?? null;
            $removeImage = isset($data['remove_image']) && ($data['remove_image'] === 'true' || $data['remove_image'] === true || $data['remove_image'] === '1');
            $hasNewImage = false;
            $imagePath = $currentImage;

            if ($removeImage) {
                $imagePath = null;
            } elseif (isset($data['image']) && is_array($data['image']) && (int)($data['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
                $uploadResult = processImage($data['image']);
                if (!$uploadResult['success']) {
                    json_response(false, null, $uploadResult['error'], 400);
                }
                $imagePath = $uploadResult['path'];
                $hasNewImage = true;
            }

            $pdo->beginTransaction();

            $stmt = $pdo->prepare("
                UPDATE products
                SET nombre = :nombre,
                    category_id = :category_id,
                    descripcion = :descripcion,
                    precio = :precio,
                    descuento = :descuento,
                    is_trending = :is_trending,
                    image_url = :image_url
                WHERE product_id = :product_id
            ");
            $stmt->execute([
                ':product_id' => $productId,
                ':nombre' => $nombre,
                ':category_id' => $categoryId,
                ':descripcion' => (string)($data['descripcion'] ?? ''),
                ':precio' => $precio,
                ':descuento' => $descuento,
                ':is_trending' => $isTrending,
                ':image_url' => $imagePath,
            ]);

            syncProductIngredients($pdo, $productId, $data['ingredients'] ?? []);

            $pdo->commit();

            if (($removeImage || $hasNewImage) && !empty($currentImage)) {
                deleteImage($currentImage);
            }

            json_response(true, [
                'product_id' => $productId,
                'image_url' => $imagePath,
            ], 'Producto actualizado');
        }

        if ($postAction === 'delete') {
            requireStaffAuth($pdo);

            $productId = (int)($data['product_id'] ?? 0);
            if ($productId <= 0) {
                json_response(false, null, 'product_id requerido', 400);
            }

            $stmtImg = $pdo->prepare("SELECT image_url FROM products WHERE product_id = :id LIMIT 1");
            $stmtImg->execute([':id' => $productId]);
            $product = $stmtImg->fetch(PDO::FETCH_ASSOC);

            if (!$product) {
                json_response(false, null, 'Producto no encontrado', 404);
            }

            $pdo->beginTransaction();

            $stmtBom = $pdo->prepare("UPDATE product_bom SET active = 0 WHERE product_id = :product_id");
            $stmtBom->execute([':product_id' => $productId]);

            $stmtIng = $pdo->prepare("UPDATE product_ingredients SET active = 0 WHERE product_id = :product_id");
            $stmtIng->execute([':product_id' => $productId]);

            $stmtDel = $pdo->prepare("DELETE FROM products WHERE product_id = :product_id");
            $stmtDel->execute([':product_id' => $productId]);

            $pdo->commit();

            if (!empty($product['image_url'])) {
                deleteImage($product['image_url']);
            }

            json_response(true, null, 'Producto eliminado');
        }

        json_response(false, null, 'Acción no válida', 400);
    }

    json_response(false, null, 'Método no soportado', 405);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Error en endpoint de productos: ' . $e->getMessage());
    json_response(false, null, 'Error interno del servidor', 500);
}