<?php
declare(strict_types=1);

/**
 * Sesión y CORS compartidos por los endpoints del cliente.
 *
 * Reglas:
 * - La identidad SIEMPRE se lee de $_SESSION, nunca del cuerpo ni de la URL.
 * - Solo el rol 0 (cliente) puede usar los endpoints de notificaciones.
 * - Los POST con Origin externo deben venir de un origen permitido.
 */

function victusAllowedOrigins(): array
{
    return [
        'http://localhost',
        'http://localhost:3000',
        'http://localhost:5173',
        'http://localhost:8081',
        'http://127.0.0.1',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:8081',
    ];
}

function startClientSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

    session_name('VICTUS_CLIENT');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'domain'   => '',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function clientJsonError(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['success' => false, 'error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

function clientAssertTrustedOrigin(): void
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
        return;
    }

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') {
        return; // curl, same-origin o server-to-server
    }

    if (!in_array($origin, victusAllowedOrigins(), true)) {
        clientJsonError(403, 'Origen no permitido');
    }
}

/**
 * Devuelve el usuario cliente autenticado o corta la petición con 401/403.
 *
 * @return array{user_id:int,nombre:string,email:string,rol:int}
 */
function requireClientSession(PDO $pdo): array
{
    startClientSession();
    clientAssertTrustedOrigin();

    $sessionUser = $_SESSION['user'] ?? null;
    $userId = (int)($_SESSION['user_id'] ?? (is_array($sessionUser) ? ($sessionUser['user_id'] ?? 0) : 0));

    if ($userId <= 0) {
        clientJsonError(401, 'Inicia sesión para continuar');
    }

    $stmt = $pdo->prepare('SELECT user_id, nombre, email, rol FROM users WHERE user_id = :user_id LIMIT 1');
    $stmt->execute([':user_id' => $userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        $_SESSION = [];
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_destroy();
        }
        clientJsonError(401, 'Sesión no válida');
    }

    if ((int)$user['rol'] !== 0) {
        clientJsonError(403, 'Solo los clientes pueden usar este recurso');
    }

    $_SESSION['user_id'] = (int)$user['user_id'];
    $_SESSION['user'] = [
        'user_id' => (int)$user['user_id'],
        'nombre'  => (string)$user['nombre'],
        'email'   => (string)$user['email'],
        'rol'     => (int)$user['rol'],
    ];

    return $_SESSION['user'];
}
