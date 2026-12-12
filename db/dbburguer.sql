-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1:3306
-- Tiempo de generación: 12-12-2026 a las 02:50:11
-- Versión del servidor: 8.4.7
-- Versión de PHP: 8.3.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `dbburguer`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `addresses`
--

DROP TABLE IF EXISTS `addresses`;
CREATE TABLE IF NOT EXISTS `addresses` (
  `address_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `calle` varchar(255) NOT NULL,
  `ciudad` varchar(100) NOT NULL,
  `latitud` decimal(10,8) DEFAULT NULL,
  `longitud` decimal(11,8) DEFAULT NULL,
  `referencia` text,
  PRIMARY KEY (`address_id`),
  KEY `user_id` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb3;

--
-- Volcado de datos para la tabla `addresses`
--

INSERT INTO `addresses` (`address_id`, `user_id`, `calle`, `ciudad`, `latitud`, `longitud`, `referencia`) VALUES
(1, 1, 'Calle D, Manzana F, Urb. La Esmeralda', 'San Diego', 10.24351200, -67.95421000, 'Casa de portón blanco frente al parque, tiene un árbol de mango afuera.'),
(2, 2, 'Av. Principal, Conjunto Residencial El Remanso', 'San Diego', 10.25100200, -67.94880100, 'Edificio A, Piso 3, Apto 3-B. Tocar intercomunicador #32.'),
(3, 3, 'Vereda 8, Urb. Los Jarales', 'San Diego', 10.22984500, -67.96123400, 'Casa color azul, rejas negras. Al lado de la bodega.'),
(4, 4, 'Av. Don Julio Centeno, CC Fin de Siglo', 'San Diego', 10.23567800, -67.95912300, 'Entregar en la entrada principal del banco, llamar al llegar.'),
(5, 5, 'Av. Andrés Eloy Blanco, Res. Laste', 'Valencia', 10.21567800, -68.00123400, 'Dejar en vigilancia. Decir que es para la familia Rodríguez.'),
(6, 6, 'Calle 140, Urb. El Morro II', 'San Diego', 10.23123400, -67.95111100, 'Casa de esquina color beige. Cuidado con el perro.'),
(7, 7, 'Calle Los Pinos, Res. Monteserino 12', 'San Diego', 10.23890100, -67.95678900, 'Torre B, Planta Baja. El timbre no sirve, por favor llamar.'),
(8, 8, 'Calle 90, Res. Portales de Shalimar', 'Valencia', 10.22234500, -68.01234500, 'Entregar al guardia de seguridad en la garita.'),
(9, 9, 'Av. Universidad, Campus UJAP', 'San Diego', 10.24890000, -67.94560000, 'Entregar en la entrada peatonal frente al estacionamiento.'),
(10, 10, 'Calle Real de Campo Solo', 'San Diego', 10.25567800, -67.96543200, 'Casa amarilla de dos pisos, puerta de madera.'),
(13, 12, 'Urbanización Quintas de Flor Amarillo, Urbanización Industrial El Recreo, Flor Amarillo, Parroquia Rafael Urdaneta, Municipio Valencia, Estado Carabobo, 2003, Venezuela', 'Carabobo', 10.13856440, -67.94862300, NULL),
(14, 31, 'Calle Prueba 123', 'Carabobo', 10.24350000, -67.95420000, 'Prueba notificaciones'),
(15, 33, 'Calle UI 123', 'Carabobo', 10.24350000, -67.95420000, 'Prueba UI'),
(17, 12, 'Avenida Francisco Lazo Martí, Colinas de Santa Mónica, Santa Mónica, Los Rosales, Caracas, Parroquia San Pedro, Municipio Libertador, Distrito Metropolitano de Caracas, Distrito Capital, 1041, Venezuela', 'Carabobo', 10.47179506, -66.89013367, NULL),
(18, 12, 'Avenida Principal La Vivienda, La Vivienda Popular, Sector Antonieta de Celli, Los Guayos, Parroquia Los Guayos, Municipio Los Guayos, Estado Carabobo, 2011, Venezuela', 'Carabobo', 10.17802781, -67.93545625, NULL),
(19, 12, 'calle colombia, San Blas, Valencia, Parroquia San Blas, Municipio Valencia, Estado Carabobo, 2001, Venezuela', 'Carabobo', 10.18702996, -67.98396119, NULL),
(20, 12, 'Avenida Santa Ana, Sector Bello Campo, Barrio La Cruz, Caracas, Municipio Chacao, Distrito Metropolitano de Caracas, Estado Miranda, 1060, Venezuela', 'Carabobo', 10.49220048, -66.85137813, NULL),
(21, 12, 'Avenida San Juan, Barrio Ambrosio Plaza, Barrio Ruiz Pineda II, Valencia, Parroquia Miguel Peña, Municipio Valencia, Estado Carabobo, 2001, Venezuela', 'Carabobo', 10.15308411, -68.00860948, 'bajo tu culo'),
(22, 12, 'Calle C, Caracas, Residencias Valle Arriba Golf, Los Campitos, Santa Fe, Parroquia Nuestra Señora del Rosario, Municipio Baruta, Distrito Metropolitano de Caracas, Estado Miranda, 1080, Venezuela', 'Carabobo', 10.46890643, -66.86681872, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `categories`
--

DROP TABLE IF EXISTS `categories`;
CREATE TABLE IF NOT EXISTS `categories` (
  `category_id` int NOT NULL AUTO_INCREMENT,
  `nombre_categoria` varchar(20) CHARACTER SET utf8mb3 COLLATE utf8mb3_general_ci NOT NULL,
  PRIMARY KEY (`category_id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb3;

--
-- Volcado de datos para la tabla `categories`
--

INSERT INTO `categories` (`category_id`, `nombre_categoria`) VALUES
(1, 'desayuno'),
(2, 'almuerzo'),
(3, 'comida rapida'),
(4, 'Bebidas');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `complaints`
--

DROP TABLE IF EXISTS `complaints`;
CREATE TABLE IF NOT EXISTS `complaints` (
  `complaint_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  `tipo` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `descripcion` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci,
  `severidad` enum('baja','media','alta') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `estado` enum('pendiente','en_proceso','resuelta') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT 'pendiente',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`complaint_id`),
  KEY `order_id` (`order_id`),
  KEY `user_id` (`user_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `drivers`
--

DROP TABLE IF EXISTS `drivers`;
CREATE TABLE IF NOT EXISTS `drivers` (
  `driver_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `nombre` varchar(100) NOT NULL,
  `foto_url` varchar(255) DEFAULT NULL,
  `vehiculo` varchar(50) DEFAULT NULL,
  `estado` enum('offline','disponible','ocupado') NOT NULL DEFAULT 'offline',
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  `latitud_actual` decimal(10,8) DEFAULT NULL,
  `longitud_actual` decimal(11,8) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`driver_id`),
  UNIQUE KEY `uq_drivers_user_id` (`user_id`),
  KEY `idx_drivers_estado` (`estado`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb3;

--
-- Volcado de datos para la tabla `drivers`
--

INSERT INTO `drivers` (`driver_id`, `user_id`, `nombre`, `foto_url`, `vehiculo`, `estado`, `activo`, `latitud_actual`, `longitud_actual`, `updated_at`) VALUES
(1, 16, 'Jose Martinez', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jose', 'Moto Empire Keeway', 'disponible', 1, 10.25050000, -67.94500000, '2026-12-10 19:59:22'),
(2, 17, 'Alejandro Silva', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alejandro', 'Moto Suzuki', 'disponible', 1, 10.21500000, -67.94000000, '2026-12-10 19:59:22'),
(3, 18, 'Ricardo Gomez', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ricardo', 'Bicicleta', 'ocupado', 1, 10.23200000, -67.95800000, '2026-12-10 19:59:22'),
(4, 19, 'Luis Rodriguez', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Luis', 'Moto Honda', 'disponible', 1, 10.25500000, -67.94800000, '2026-12-10 19:59:22'),
(5, 20, 'Daniel Blanco', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Daniel', 'Moto Yamaha', 'offline', 1, 10.25800000, -67.96100000, '2026-12-10 19:59:22'),
(6, 21, 'Kevin Mendoza', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Kevin', 'Moto Bera SBR', 'disponible', 1, 10.24410000, -67.95320000, '2026-12-10 19:59:22'),
(7, 22, 'Andrés Rivas', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Andres', 'Moto Empire Arsen II', 'disponible', 1, 10.23780000, -67.95890000, '2026-12-10 19:59:22'),
(8, 23, 'Carlos Herrera', 'https://api.dicebear.com/7.x/avataaars/svg?seed=CarlosH', 'Carro Hyundai Accent', 'ocupado', 1, 10.21940000, -68.00450000, '2026-12-10 19:59:22'),
(9, 24, 'Yonathan Pérez', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Yonathan', 'Moto Suzuki GN 125', 'disponible', 1, 10.25230000, -67.94910000, '2026-12-10 19:59:22'),
(10, 25, 'Brayan Castillo', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Brayan', 'Moto Yamaha FZ', 'offline', 1, 10.23190000, -67.95240000, '2026-12-10 19:59:22'),
(11, 26, 'Samuel Quintero', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Samuel', 'Bicicleta MTB', 'disponible', 1, 10.24120000, -67.95710000, '2026-12-10 19:59:22'),
(12, 27, 'Gabriel Linares', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Gabriel', 'Moto Kawasaki KLX', 'ocupado', 1, 10.22650000, -67.96300000, '2026-12-10 19:59:22'),
(13, 28, 'Javier Morales', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Javier', 'Carro Toyota Corolla', 'disponible', 1, 10.21480000, -67.99870000, '2026-12-10 19:59:22'),
(14, 29, 'Diego Contreras', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Diego', 'Moto MD Haojin', 'disponible', 1, 10.24960000, -67.94420000, '2026-12-10 19:59:22'),
(15, 30, 'Oscar Fuentes', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Oscar', 'Moto Toro Tiger', 'offline', 1, 10.23340000, -67.95580000, '2026-12-10 19:59:22'),
(16, 15, 'juan uber de abreu', NULL, 'Moto EK Expres 150 (ASD213)', 'disponible', 1, NULL, NULL, '2026-12-12 02:46:40');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `driver_vehicles`
--

DROP TABLE IF EXISTS `driver_vehicles`;
CREATE TABLE IF NOT EXISTS `driver_vehicles` (
  `vehicle_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `driver_id` int DEFAULT NULL,
  `tipo_vehiculo` enum('moto','carro','bicicleta') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'moto',
  `marca` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `modelo` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `placa` varchar(25) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `color` varchar(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`vehicle_id`),
  UNIQUE KEY `uq_driver_vehicles_placa` (`placa`),
  KEY `idx_driver_vehicles_user` (`user_id`),
  KEY `idx_driver_vehicles_driver` (`driver_id`),
  KEY `idx_driver_vehicles_user_active` (`user_id`,`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `driver_vehicles`
--

INSERT INTO `driver_vehicles` (`vehicle_id`, `user_id`, `driver_id`, `tipo_vehiculo`, `marca`, `modelo`, `placa`, `color`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 27, 1, 'moto', 'Empire Keeway', 'Owen 150', 'AD4K81A', 'Negro', 1, '2026-12-10 19:59:22', '2026-12-10 22:11:47'),
(2, 17, 2, 'moto', 'Suzuki', 'GN 125', 'AB9M32R', 'Azul', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(3, 18, 3, 'bicicleta', 'Venzo', 'Rodado 29', 'BICI-0003', 'Rojo', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(4, 19, 4, 'moto', 'Honda', 'XR 150L', 'AE2P74T', 'Blanco', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(5, 20, 5, 'moto', 'Yamaha', 'FZ 25', 'AF7L19C', 'Gris', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(6, 21, 6, 'moto', 'Bera', 'SBR 150', 'AG3N55D', 'Negro Mate', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(7, 22, 7, 'moto', 'Empire Keeway', 'Arsen II 150', 'AH8R60E', 'Vinotinto', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(8, 23, 8, 'carro', 'Hyundai', 'Accent 2012', 'AA5T91F', 'Plateado', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(9, 24, 9, 'moto', 'Suzuki', 'EN 125', 'AJ1V28G', 'Negro', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(10, 25, 10, 'moto', 'Yamaha', 'XTZ 125', 'AK6W43H', 'Azul Oscuro', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(11, 26, 11, 'bicicleta', 'GW', 'Shark 27.5', 'BICI-0011', 'Verde', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(12, 27, 12, 'moto', 'Kawasaki', 'KLX 150', 'AL9X77J', 'Verde Lima', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(13, 28, 13, 'carro', 'Toyota', 'Corolla 2010', 'AC3Y62K', 'Blanco', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(14, 29, 14, 'moto', 'MD', 'Haojin 150', 'AM4Z15L', 'Rojo', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(15, 30, 15, 'moto', 'Toro', 'Tiger 200', 'AN2B84M', 'Negro', 1, '2026-12-10 19:59:22', '2026-12-10 19:59:22'),
(16, 15, 16, 'moto', 'EK', 'Expres 150', 'ASD213', 'Roja', 1, '2026-12-10 22:20:12', '2026-12-11 20:32:24'),
(17, 15, 16, 'carro', 'Toyota', 'Corolla', 'ASDF1221', 'Plateado', 0, '2026-12-11 21:59:32', '2026-12-11 21:59:32');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `favorites`
--

DROP TABLE IF EXISTS `favorites`;
CREATE TABLE IF NOT EXISTS `favorites` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_product` int NOT NULL,
  `id_user` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_product` (`id_product`),
  KEY `id_user` (`id_user`)
) ENGINE=MyISAM AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `favorites`
--

INSERT INTO `favorites` (`id`, `id_product`, `id_user`) VALUES
(13, 7, 12),
(12, 1, 12);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `fixed_costs`
--

DROP TABLE IF EXISTS `fixed_costs`;
CREATE TABLE IF NOT EXISTS `fixed_costs` (
  `cost_id` int NOT NULL AUTO_INCREMENT,
  `cost_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `cost_category` enum('alquiler','internet','servicios','software','seguridad','mantenimiento','otros') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'otros',
  `supplier_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `invoice_number` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `payment_status` enum('pendiente','pagada','anulada') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'pendiente',
  `currency` enum('USD','VES') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'USD',
  `amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `due_date` date DEFAULT NULL,
  `paid_date` date DEFAULT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`cost_id`),
  KEY `idx_due_date` (`due_date`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `fixed_costs`
--

INSERT INTO `fixed_costs` (`cost_id`, `cost_name`, `cost_category`, `supplier_name`, `invoice_number`, `payment_status`, `currency`, `amount`, `due_date`, `paid_date`, `description`, `created_at`) VALUES
(1, 'Alquiler del local', 'alquiler', 'Inmobiliaria Central', 'FC-0001', 'pagada', 'USD', 650.00, '2026-05-05', '2026-05-05', 'Pago mensual del local', '2026-05-11 15:20:03'),
(2, 'Internet empresarial', 'servicios', 'NetPlus', 'FC-0002', 'pagada', 'USD', 35.00, '2026-05-03', '2026-05-03', 'Servicio de internet', '2026-05-11 15:20:03'),
(3, 'Sistema de punto de venta', 'software', 'POS Cloud', 'FC-0003', 'pagada', 'USD', 49.99, '2026-06-10', '2026-05-13', 'Suscripción mensual', '2026-05-11 15:20:03'),
(4, 'Seguridad privada', 'seguridad', 'Vigilancia Integral', 'FC-0004', 'pagada', 'VES', 1800.00, '2026-05-04', '2026-05-04', 'Turno nocturno', '2026-05-11 15:20:03'),
(5, 'Mantenimiento de equipos', 'mantenimiento', 'TechService', 'FC-0005', 'anulada', 'USD', 120.00, '2026-05-08', NULL, 'Servicio cancelado', '2026-05-11 15:20:03');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_alerts`
--

DROP TABLE IF EXISTS `inventory_alerts`;
CREATE TABLE IF NOT EXISTS `inventory_alerts` (
  `alert_id` bigint NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `alert_type` enum('low_stock','out_of_stock','critical') NOT NULL,
  `message` varchar(255) NOT NULL,
  `status` enum('open','acknowledged','resolved') NOT NULL DEFAULT 'open',
  `severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'high',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` datetime DEFAULT NULL,
  `resolved_by` int DEFAULT NULL,
  PRIMARY KEY (`alert_id`),
  KEY `idx_status_created` (`status`,`created_at`),
  KEY `fk_alert_item` (`item_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_alerts`
--

INSERT INTO `inventory_alerts` (`alert_id`, `item_id`, `alert_type`, `message`, `status`, `severity`, `created_at`, `resolved_at`, `resolved_by`) VALUES
(1, 7, 'low_stock', 'Stock urgente: Aceite vegetal disponible 810, mínimo 1000', 'open', 'high', '2026-08-26 14:59:46', NULL, NULL),
(2, 8, 'low_stock', 'Stock urgente: Salsa especial quedó en 599.97', 'open', 'high', '2026-12-10 21:01:08', NULL, NULL),
(3, 5, 'low_stock', 'Stock urgente: Lechuga quedó en 879.85', 'open', 'high', '2026-12-11 00:21:42', NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_audit_log`
--

DROP TABLE IF EXISTS `inventory_audit_log`;
CREATE TABLE IF NOT EXISTS `inventory_audit_log` (
  `log_id` bigint NOT NULL AUTO_INCREMENT,
  `entity_type` varchar(50) NOT NULL,
  `entity_id` bigint NOT NULL,
  `action` varchar(50) NOT NULL,
  `before_data` json DEFAULT NULL,
  `after_data` json DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `idx_entity` (`entity_type`,`entity_id`),
  KEY `fk_audit_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_audit_log`
--

INSERT INTO `inventory_audit_log` (`log_id`, `entity_type`, `entity_id`, `action`, `before_data`, `after_data`, `user_id`, `created_at`) VALUES
(1, 'inventory_items', 1, 'initial_load', NULL, '{\"stock_on_hand\": 4500, \"stock_reserved\": 300}', 1, '2026-07-21 17:52:54'),
(2, 'inventory_items', 5, 'alert_created', NULL, '{\"status\": \"critical\"}', 1, '2026-07-21 17:52:54'),
(3, 'product_bom', 1, 'recipe_created', NULL, '{\"items\": 7}', 1, '2026-07-21 17:52:54'),
(4, 'inventory_items', 12, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA UI Insumo temp\", \"item_id\": 12, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 19:27:45\", \"updated_at\": \"2026-12-09 19:27:45\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"action\": \"update\", \"active\": 0, \"item_id\": 12}', NULL, '2026-12-09 23:28:37'),
(5, 'inventory_items', 13, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 13, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 19:32:23\", \"updated_at\": \"2026-12-09 19:32:23\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 13}', NULL, '2026-12-09 23:32:28'),
(6, 'inventory_items', 14, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 14, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 19:40:04\", \"updated_at\": \"2026-12-09 19:40:04\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 14}', NULL, '2026-12-09 23:40:10'),
(7, 'inventory_items', 15, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 15, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 19:46:11\", \"updated_at\": \"2026-12-09 19:46:11\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 15}', NULL, '2026-12-09 23:46:16'),
(8, 'inventory_items', 16, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 16, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 19:49:32\", \"updated_at\": \"2026-12-09 19:49:32\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 16}', NULL, '2026-12-09 23:49:37'),
(9, 'inventory_items', 17, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 17, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 19:51:39\", \"updated_at\": \"2026-12-09 19:51:39\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 17}', NULL, '2026-12-09 23:51:44'),
(10, 'inventory_items', 18, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 18, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 20:26:52\", \"updated_at\": \"2026-12-09 20:26:52\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 18}', NULL, '2026-12-10 00:26:56'),
(11, 'inventory_items', 19, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 19, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-09 20:28:55\", \"updated_at\": \"2026-12-09 20:28:55\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 19}', NULL, '2026-12-10 00:29:01'),
(12, 'inventory_items', 20, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 20, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-10 12:35:30\", \"updated_at\": \"2026-12-10 12:35:30\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 20}', NULL, '2026-12-10 16:35:34'),
(13, 'inventory_items', 21, 'update', '{\"tipo\": \"ingrediente\", \"unit\": \"kg\", \"active\": 1, \"nombre\": \"QA Insumo temporal\", \"item_id\": 21, \"stock_max\": \"1000.00\", \"stock_min\": \"10.00\", \"created_at\": \"2026-12-10 13:16:16\", \"updated_at\": \"2026-12-10 13:16:16\", \"descripcion\": null, \"urgent_alert\": 1, \"stock_on_hand\": \"0.00\", \"stock_reserved\": \"0.00\"}', '{\"active\": 0, \"item_id\": 21}', NULL, '2026-12-10 17:16:20'),
(14, 'orders_clientes', 18, 'consume_bom', NULL, '{\"3\": 2, \"6\": 0.25, \"7\": 0.1, \"8\": 0.03, \"9\": 1}', 12, '2026-12-10 21:01:08'),
(15, 'orders_clientes', 19, 'consume_bom', NULL, '{\"1\": 1, \"2\": 5, \"3\": 5, \"4\": 0.25, \"5\": 0.15, \"8\": 0.1, \"9\": 5}', 12, '2026-12-11 00:21:42'),
(16, 'orders_clientes', 20, 'consume_bom', NULL, '{\"1\": 0.4, \"2\": 2, \"3\": 2, \"4\": 0.1, \"5\": 0.06, \"8\": 0.04, \"9\": 2}', 31, '2026-12-11 15:07:13'),
(17, 'orders_clientes', 21, 'consume_bom', NULL, '{\"1\": 0.2, \"2\": 1, \"3\": 1, \"4\": 0.05, \"5\": 0.03, \"8\": 0.02, \"9\": 1}', 33, '2026-12-11 15:31:22'),
(18, 'orders_clientes', 23, 'consume_bom', NULL, '{\"3\": 6, \"6\": 0.75, \"7\": 0.30000000000000004, \"8\": 0.09, \"9\": 3}', 12, '2026-12-11 19:20:20'),
(19, 'orders_clientes', 24, 'consume_bom', NULL, '{\"3\": 4, \"6\": 0.5, \"7\": 0.2, \"8\": 0.06, \"9\": 2}', 12, '2026-12-11 19:49:57'),
(20, 'orders_clientes', 25, 'consume_bom', NULL, '{\"3\": 6, \"6\": 0.75, \"7\": 0.30000000000000004, \"8\": 0.09, \"9\": 3}', 12, '2026-12-11 19:53:57'),
(21, 'orders_clientes', 26, 'consume_bom', NULL, '{\"1\": 0.3, \"2\": 2, \"3\": 2, \"6\": 0.4, \"7\": 0.1, \"8\": 0.04, \"9\": 2}', 12, '2026-12-11 20:12:15'),
(22, 'orders_clientes', 27, 'consume_bom', NULL, '{\"1\": 0.8999999999999999, \"2\": 6, \"3\": 6, \"4\": 0.24, \"5\": 0.15000000000000002, \"8\": 0.12, \"9\": 3}', 12, '2026-12-11 22:02:00'),
(23, 'orders_clientes', 34, 'consume_bom', NULL, '{\"1\": 1.4, \"2\": 8, \"3\": 8, \"4\": 0.36, \"5\": 0.22, \"8\": 0.16, \"9\": 6}', 12, '2026-12-12 02:45:35');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_batches`
--

DROP TABLE IF EXISTS `inventory_batches`;
CREATE TABLE IF NOT EXISTS `inventory_batches` (
  `batch_id` bigint NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `location_id` int DEFAULT NULL,
  `batch_code` varchar(100) NOT NULL,
  `quantity_on_hand` decimal(12,2) NOT NULL DEFAULT '0.00',
  `quantity_reserved` decimal(12,2) NOT NULL DEFAULT '0.00',
  `received_at` date DEFAULT NULL,
  `expires_at` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`batch_id`),
  KEY `idx_item_expiry` (`item_id`,`expires_at`),
  KEY `fk_batch_location` (`location_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_batches`
--

INSERT INTO `inventory_batches` (`batch_id`, `item_id`, `location_id`, `batch_code`, `quantity_on_hand`, `quantity_reserved`, `received_at`, `expires_at`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'CARNE-20260721-A', 2500.00, 100.00, '2026-07-21', '2026-07-28', '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(2, 2, 1, 'PAN-20260721-A', 1200.00, 50.00, '2026-07-21', '2026-07-24', '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(3, 3, 2, 'QUESO-20260721-A', 900.00, 20.00, '2026-07-21', '2026-08-05', '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(4, 5, 2, 'LECHUGA-20260721-A', 900.00, 20.00, '2026-07-21', '2026-07-23', '2026-07-21 17:52:54', '2026-07-21 17:52:54');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_counts`
--

DROP TABLE IF EXISTS `inventory_counts`;
CREATE TABLE IF NOT EXISTS `inventory_counts` (
  `count_id` bigint NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `location_id` int DEFAULT NULL,
  `counted_qty` decimal(12,2) NOT NULL,
  `system_qty` decimal(12,2) NOT NULL,
  `difference_qty` decimal(12,2) NOT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `counted_by` int DEFAULT NULL,
  `counted_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`count_id`),
  KEY `fk_count_item` (`item_id`),
  KEY `fk_count_location` (`location_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_counts`
--

INSERT INTO `inventory_counts` (`count_id`, `item_id`, `location_id`, `counted_qty`, `system_qty`, `difference_qty`, `notes`, `counted_by`, `counted_at`) VALUES
(1, 1, 1, 4500.00, 4500.00, 0.00, 'Coincide con sistema', 1, '2026-07-21 17:52:54'),
(2, 5, 2, 890.00, 900.00, -10.00, 'Merma pequeña detectada', 1, '2026-07-21 17:52:54'),
(3, 7, 1, 780.00, 800.00, -20.00, 'Diferencia por consumo', 1, '2026-07-21 17:52:54');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_items`
--

DROP TABLE IF EXISTS `inventory_items`;
CREATE TABLE IF NOT EXISTS `inventory_items` (
  `item_id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(150) NOT NULL,
  `descripcion` text,
  `tipo` enum('ingrediente','instrumento') NOT NULL DEFAULT 'ingrediente',
  `unit` varchar(50) NOT NULL DEFAULT 'unidad',
  `stock_on_hand` decimal(12,2) NOT NULL DEFAULT '0.00',
  `stock_reserved` decimal(12,2) NOT NULL DEFAULT '0.00',
  `stock_min` decimal(12,2) NOT NULL DEFAULT '1000.00',
  `stock_max` decimal(12,2) NOT NULL DEFAULT '0.00',
  `urgent_alert` tinyint(1) NOT NULL DEFAULT '1',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`item_id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_items`
--

INSERT INTO `inventory_items` (`item_id`, `nombre`, `descripcion`, `tipo`, `unit`, `stock_on_hand`, `stock_reserved`, `stock_min`, `stock_max`, `urgent_alert`, `active`, `created_at`, `updated_at`) VALUES
(1, 'Carne de res', 'Materia prima principal para hamburguesas', 'ingrediente', 'kg', 4495.80, 300.00, 1000.00, 8000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-12 02:45:34'),
(2, 'Pan brioche', 'Pan para hamburguesas', 'ingrediente', 'unid', 2176.00, 150.00, 1000.00, 6000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-12 02:45:34'),
(3, 'Queso cheddar', 'Láminas de queso', 'ingrediente', 'unid', 1758.00, 80.00, 1000.00, 5000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-12 02:45:34'),
(4, 'Tomate', 'Rodajas para preparación', 'ingrediente', 'kg', 1399.00, 40.00, 1000.00, 3000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-12 02:45:34'),
(5, 'Lechuga', 'Hojas frescas', 'ingrediente', 'kg', 899.39, 20.00, 1000.00, 2500.00, 1, 1, '2026-07-21 17:52:54', '2026-12-12 02:45:34'),
(6, 'Papas fritas', 'Guarnición principal', 'ingrediente', 'kg', 3197.35, 200.00, 1000.00, 7000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-11 20:12:15'),
(7, 'Aceite vegetal', 'Aceite de fritura', 'ingrediente', 'litro', 999.00, 0.00, 1000.00, 4000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-11 20:12:15'),
(8, 'Salsa especial', 'Salsa de la casa', 'ingrediente', 'litro', 599.25, 0.00, 1000.00, 2000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-12 02:45:34'),
(9, 'Empaques para hamburguesa', 'Caja o envoltura para entrega', 'instrumento', 'unid', 4972.00, 500.00, 1000.00, 15000.00, 1, 1, '2026-07-21 17:52:54', '2026-12-12 02:45:34'),
(10, 'Guantes desechables', 'Protección para manipulación', 'instrumento', 'caja', 300.00, 0.00, 1000.00, 3000.00, 1, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(11, 'Cebolla', 'Cebolla picada para toppings', 'ingrediente', 'kg', 0.00, 0.00, 1000.00, 3000.00, 1, 1, '2026-08-26 14:51:39', '2026-08-26 14:51:39'),
(12, 'QA UI Insumo temp', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-09 23:27:45', '2026-12-09 23:28:37'),
(13, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-09 23:32:23', '2026-12-09 23:32:28'),
(14, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-09 23:40:04', '2026-12-09 23:40:10'),
(15, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-09 23:46:11', '2026-12-09 23:46:16'),
(16, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-09 23:49:32', '2026-12-09 23:49:37'),
(17, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-09 23:51:39', '2026-12-09 23:51:44'),
(18, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-10 00:26:52', '2026-12-10 00:26:56'),
(19, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-10 00:28:55', '2026-12-10 00:29:01'),
(20, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-10 16:35:30', '2026-12-10 16:35:34'),
(21, 'QA Insumo temporal', NULL, 'ingrediente', 'kg', 0.00, 0.00, 10.00, 1000.00, 1, 0, '2026-12-10 17:16:16', '2026-12-10 17:16:20'),
(22, 'Baso de plastico', NULL, 'instrumento', 'unid', 0.00, 0.00, 10.00, 1000.00, 1, 1, '2026-12-11 16:32:32', '2026-12-11 16:32:32'),
(23, 'Vaso', NULL, 'instrumento', 'unid', 0.00, 0.00, 10.00, 1000.00, 1, 1, '2026-12-11 20:13:58', '2026-12-11 20:13:58');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_locations`
--

DROP TABLE IF EXISTS `inventory_locations`;
CREATE TABLE IF NOT EXISTS `inventory_locations` (
  `location_id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`location_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_locations`
--

INSERT INTO `inventory_locations` (`location_id`, `nombre`, `descripcion`, `active`, `created_at`) VALUES
(1, 'Depósito principal', 'Almacén general de ingredientes e instrumentos', 1, '2026-07-21 17:52:54'),
(2, 'Cocina fría', 'Productos refrigerados y perecederos', 1, '2026-07-21 17:52:54'),
(3, 'Cocina caliente', 'Área de preparación principal', 1, '2026-07-21 17:52:54'),
(4, 'Barra', 'Ingredientes y utensilios del área de bebidas', 1, '2026-07-21 17:52:54');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_movements`
--

DROP TABLE IF EXISTS `inventory_movements`;
CREATE TABLE IF NOT EXISTS `inventory_movements` (
  `movement_id` bigint NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `movement_type` enum('in','out','reserve','release','adjust') NOT NULL,
  `quantity` decimal(12,2) NOT NULL,
  `reference_type` varchar(50) NOT NULL,
  `reference_id` bigint NOT NULL DEFAULT '0',
  `notes` varchar(255) DEFAULT NULL,
  `created_by` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`movement_id`),
  KEY `idx_item_date` (`item_id`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=75 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_movements`
--

INSERT INTO `inventory_movements` (`movement_id`, `item_id`, `movement_type`, `quantity`, `reference_type`, `reference_id`, `notes`, `created_by`, `created_at`) VALUES
(1, 1, 'in', 4500.00, 'initial_load', 0, 'Carga inicial de carne', 1, '2026-07-21 17:52:54'),
(2, 2, 'in', 2200.00, 'initial_load', 0, 'Carga inicial de pan', 1, '2026-07-21 17:52:54'),
(3, 3, 'in', 1800.00, 'initial_load', 0, 'Carga inicial de queso', 1, '2026-07-21 17:52:54'),
(4, 4, 'in', 1400.00, 'initial_load', 0, 'Carga inicial de tomate', 1, '2026-07-21 17:52:54'),
(5, 5, 'in', 900.00, 'initial_load', 0, 'Carga inicial de lechuga', 1, '2026-07-21 17:52:54'),
(6, 6, 'in', 3200.00, 'initial_load', 0, 'Carga inicial de papas', 1, '2026-07-21 17:52:54'),
(7, 7, 'in', 800.00, 'initial_load', 0, 'Carga inicial de aceite', 1, '2026-07-21 17:52:54'),
(8, 8, 'in', 600.00, 'initial_load', 0, 'Carga inicial de salsa', 1, '2026-07-21 17:52:54'),
(9, 9, 'in', 5000.00, 'initial_load', 0, 'Carga inicial de empaques', 1, '2026-07-21 17:52:54'),
(10, 10, 'in', 300.00, 'initial_load', 0, 'Carga inicial de guantes', 1, '2026-07-21 17:52:54'),
(11, 7, 'in', 10.00, 'manual', 0, '', NULL, '2026-08-26 14:59:46'),
(12, 7, 'in', 190.00, 'manual', 0, '', NULL, '2026-08-26 15:00:20'),
(13, 3, 'out', 2.00, 'order_cliente', 18, 'Descuento automático por orden pagada', 12, '2026-12-10 21:01:08'),
(14, 6, 'out', 0.25, 'order_cliente', 18, 'Descuento automático por orden pagada', 12, '2026-12-10 21:01:08'),
(15, 7, 'out', 0.10, 'order_cliente', 18, 'Descuento automático por orden pagada', 12, '2026-12-10 21:01:08'),
(16, 8, 'out', 0.03, 'order_cliente', 18, 'Descuento automático por orden pagada', 12, '2026-12-10 21:01:08'),
(17, 9, 'out', 1.00, 'order_cliente', 18, 'Descuento automático por orden pagada', 12, '2026-12-10 21:01:08'),
(18, 1, 'out', 1.00, 'order_cliente', 19, 'Descuento automático por orden pagada', 12, '2026-12-11 00:21:42'),
(19, 2, 'out', 5.00, 'order_cliente', 19, 'Descuento automático por orden pagada', 12, '2026-12-11 00:21:42'),
(20, 3, 'out', 5.00, 'order_cliente', 19, 'Descuento automático por orden pagada', 12, '2026-12-11 00:21:42'),
(21, 4, 'out', 0.25, 'order_cliente', 19, 'Descuento automático por orden pagada', 12, '2026-12-11 00:21:42'),
(22, 5, 'out', 0.15, 'order_cliente', 19, 'Descuento automático por orden pagada', 12, '2026-12-11 00:21:42'),
(23, 8, 'out', 0.10, 'order_cliente', 19, 'Descuento automático por orden pagada', 12, '2026-12-11 00:21:42'),
(24, 9, 'out', 5.00, 'order_cliente', 19, 'Descuento automático por orden pagada', 12, '2026-12-11 00:21:42'),
(25, 1, 'out', 0.40, 'order_cliente', 20, 'Descuento automático por orden pagada', 31, '2026-12-11 15:07:13'),
(26, 2, 'out', 2.00, 'order_cliente', 20, 'Descuento automático por orden pagada', 31, '2026-12-11 15:07:13'),
(27, 3, 'out', 2.00, 'order_cliente', 20, 'Descuento automático por orden pagada', 31, '2026-12-11 15:07:13'),
(28, 4, 'out', 0.10, 'order_cliente', 20, 'Descuento automático por orden pagada', 31, '2026-12-11 15:07:13'),
(29, 5, 'out', 0.06, 'order_cliente', 20, 'Descuento automático por orden pagada', 31, '2026-12-11 15:07:13'),
(30, 8, 'out', 0.04, 'order_cliente', 20, 'Descuento automático por orden pagada', 31, '2026-12-11 15:07:13'),
(31, 9, 'out', 2.00, 'order_cliente', 20, 'Descuento automático por orden pagada', 31, '2026-12-11 15:07:13'),
(32, 1, 'out', 0.20, 'order_cliente', 21, 'Descuento automático por orden pagada', 33, '2026-12-11 15:31:22'),
(33, 2, 'out', 1.00, 'order_cliente', 21, 'Descuento automático por orden pagada', 33, '2026-12-11 15:31:22'),
(34, 3, 'out', 1.00, 'order_cliente', 21, 'Descuento automático por orden pagada', 33, '2026-12-11 15:31:22'),
(35, 4, 'out', 0.05, 'order_cliente', 21, 'Descuento automático por orden pagada', 33, '2026-12-11 15:31:22'),
(36, 5, 'out', 0.03, 'order_cliente', 21, 'Descuento automático por orden pagada', 33, '2026-12-11 15:31:22'),
(37, 8, 'out', 0.02, 'order_cliente', 21, 'Descuento automático por orden pagada', 33, '2026-12-11 15:31:22'),
(38, 9, 'out', 1.00, 'order_cliente', 21, 'Descuento automático por orden pagada', 33, '2026-12-11 15:31:22'),
(39, 3, 'out', 6.00, 'order_cliente', 23, 'Descuento automático por orden pagada', 12, '2026-12-11 19:20:20'),
(40, 6, 'out', 0.75, 'order_cliente', 23, 'Descuento automático por orden pagada', 12, '2026-12-11 19:20:20'),
(41, 7, 'out', 0.30, 'order_cliente', 23, 'Descuento automático por orden pagada', 12, '2026-12-11 19:20:20'),
(42, 8, 'out', 0.09, 'order_cliente', 23, 'Descuento automático por orden pagada', 12, '2026-12-11 19:20:20'),
(43, 9, 'out', 3.00, 'order_cliente', 23, 'Descuento automático por orden pagada', 12, '2026-12-11 19:20:20'),
(44, 3, 'out', 4.00, 'order_cliente', 24, 'Descuento automático por orden pagada', 12, '2026-12-11 19:49:57'),
(45, 6, 'out', 0.50, 'order_cliente', 24, 'Descuento automático por orden pagada', 12, '2026-12-11 19:49:57'),
(46, 7, 'out', 0.20, 'order_cliente', 24, 'Descuento automático por orden pagada', 12, '2026-12-11 19:49:57'),
(47, 8, 'out', 0.06, 'order_cliente', 24, 'Descuento automático por orden pagada', 12, '2026-12-11 19:49:57'),
(48, 9, 'out', 2.00, 'order_cliente', 24, 'Descuento automático por orden pagada', 12, '2026-12-11 19:49:57'),
(49, 3, 'out', 6.00, 'order_cliente', 25, 'Descuento automático por orden pagada', 12, '2026-12-11 19:53:57'),
(50, 6, 'out', 0.75, 'order_cliente', 25, 'Descuento automático por orden pagada', 12, '2026-12-11 19:53:57'),
(51, 7, 'out', 0.30, 'order_cliente', 25, 'Descuento automático por orden pagada', 12, '2026-12-11 19:53:57'),
(52, 8, 'out', 0.09, 'order_cliente', 25, 'Descuento automático por orden pagada', 12, '2026-12-11 19:53:57'),
(53, 9, 'out', 3.00, 'order_cliente', 25, 'Descuento automático por orden pagada', 12, '2026-12-11 19:53:57'),
(54, 1, 'out', 0.30, 'order_cliente', 26, 'Descuento automático por orden pagada', 12, '2026-12-11 20:12:15'),
(55, 2, 'out', 2.00, 'order_cliente', 26, 'Descuento automático por orden pagada', 12, '2026-12-11 20:12:15'),
(56, 3, 'out', 2.00, 'order_cliente', 26, 'Descuento automático por orden pagada', 12, '2026-12-11 20:12:15'),
(57, 6, 'out', 0.40, 'order_cliente', 26, 'Descuento automático por orden pagada', 12, '2026-12-11 20:12:15'),
(58, 7, 'out', 0.10, 'order_cliente', 26, 'Descuento automático por orden pagada', 12, '2026-12-11 20:12:15'),
(59, 8, 'out', 0.04, 'order_cliente', 26, 'Descuento automático por orden pagada', 12, '2026-12-11 20:12:15'),
(60, 9, 'out', 2.00, 'order_cliente', 26, 'Descuento automático por orden pagada', 12, '2026-12-11 20:12:15'),
(61, 1, 'out', 0.90, 'order_cliente', 27, 'Descuento automático por orden pagada', 12, '2026-12-11 22:02:00'),
(62, 2, 'out', 6.00, 'order_cliente', 27, 'Descuento automático por orden pagada', 12, '2026-12-11 22:02:00'),
(63, 3, 'out', 6.00, 'order_cliente', 27, 'Descuento automático por orden pagada', 12, '2026-12-11 22:02:00'),
(64, 4, 'out', 0.24, 'order_cliente', 27, 'Descuento automático por orden pagada', 12, '2026-12-11 22:02:00'),
(65, 5, 'out', 0.15, 'order_cliente', 27, 'Descuento automático por orden pagada', 12, '2026-12-11 22:02:00'),
(66, 8, 'out', 0.12, 'order_cliente', 27, 'Descuento automático por orden pagada', 12, '2026-12-11 22:02:00'),
(67, 9, 'out', 3.00, 'order_cliente', 27, 'Descuento automático por orden pagada', 12, '2026-12-11 22:02:00'),
(68, 1, 'out', 1.40, 'order_cliente', 34, 'Descuento automático por orden pagada', 12, '2026-12-12 02:45:34'),
(69, 2, 'out', 8.00, 'order_cliente', 34, 'Descuento automático por orden pagada', 12, '2026-12-12 02:45:34'),
(70, 3, 'out', 8.00, 'order_cliente', 34, 'Descuento automático por orden pagada', 12, '2026-12-12 02:45:34'),
(71, 4, 'out', 0.36, 'order_cliente', 34, 'Descuento automático por orden pagada', 12, '2026-12-12 02:45:34'),
(72, 5, 'out', 0.22, 'order_cliente', 34, 'Descuento automático por orden pagada', 12, '2026-12-12 02:45:34'),
(73, 8, 'out', 0.16, 'order_cliente', 34, 'Descuento automático por orden pagada', 12, '2026-12-12 02:45:34'),
(74, 9, 'out', 6.00, 'order_cliente', 34, 'Descuento automático por orden pagada', 12, '2026-12-12 02:45:35');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_reservations`
--

DROP TABLE IF EXISTS `inventory_reservations`;
CREATE TABLE IF NOT EXISTS `inventory_reservations` (
  `reservation_id` bigint NOT NULL AUTO_INCREMENT,
  `item_id` int NOT NULL,
  `order_type` enum('cliente','shop') NOT NULL,
  `order_id` bigint NOT NULL,
  `quantity` decimal(12,2) NOT NULL,
  `status` enum('active','released','consumed','cancelled') NOT NULL DEFAULT 'active',
  `expires_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`reservation_id`),
  KEY `idx_item_status` (`item_id`,`status`),
  KEY `idx_order` (`order_type`,`order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_reservations`
--

INSERT INTO `inventory_reservations` (`reservation_id`, `item_id`, `order_type`, `order_id`, `quantity`, `status`, `expires_at`, `created_at`, `updated_at`) VALUES
(1, 1, 'cliente', 1001, 20.00, 'active', '2026-07-21 15:52:54', '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(2, 2, 'cliente', 1001, 100.00, 'active', '2026-07-21 15:52:54', '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(3, 3, 'cliente', 1002, 50.00, 'active', '2026-07-21 14:52:54', '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(4, 9, 'shop', 2001, 200.00, 'active', '2026-07-21 17:52:54', '2026-07-21 17:52:54', '2026-07-21 17:52:54');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventory_settings`
--

DROP TABLE IF EXISTS `inventory_settings`;
CREATE TABLE IF NOT EXISTS `inventory_settings` (
  `setting_id` int NOT NULL AUTO_INCREMENT,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` varchar(255) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `setting_key` (`setting_key`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `inventory_settings`
--

INSERT INTO `inventory_settings` (`setting_id`, `setting_key`, `setting_value`, `description`, `updated_at`) VALUES
(1, 'min_stock_default', '1000', 'Mínimo urgente global por defecto', '2026-07-21 17:43:44'),
(2, 'reservation_mode', 'strict', 'Modo estricto de reservas', '2026-07-21 17:43:44'),
(3, 'alert_critical_enabled', '1', 'Activar alertas críticas', '2026-07-21 17:43:44');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `invoices`
--

DROP TABLE IF EXISTS `invoices`;
CREATE TABLE IF NOT EXISTS `invoices` (
  `invoice_id` int NOT NULL AUTO_INCREMENT,
  `invoice_number` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `control_number` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `order_id` int NOT NULL,
  `customer_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `customer_cedula` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `customer_email` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `customer_phone` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `currency` enum('USD','VES') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'USD',
  `exchange_rate` decimal(12,6) DEFAULT NULL,
  `subtotal` decimal(12,2) NOT NULL DEFAULT '0.00',
  `delivery_fee` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `issue_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status` enum('emitida','pagada','anulada') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'emitida',
  `pdf_url` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `image_url` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  PRIMARY KEY (`invoice_id`),
  UNIQUE KEY `invoice_number` (`invoice_number`),
  UNIQUE KEY `control_number` (`control_number`),
  KEY `order_id` (`order_id`)
) ENGINE=MyISAM AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `invoices`
--

INSERT INTO `invoices` (`invoice_id`, `invoice_number`, `control_number`, `order_id`, `customer_name`, `customer_cedula`, `customer_email`, `customer_phone`, `currency`, `exchange_rate`, `subtotal`, `delivery_fee`, `tax_total`, `total`, `issue_date`, `status`, `pdf_url`, `image_url`) VALUES
(1, 'FAC-2026-0001', 'CNT-0001', 1, 'Juan Pérez', 'V-12345678', 'juan.perez@mail.com', '0414-1234567', 'USD', 38.500000, 22.00, 0.00, 3.52, 25.52, '2026-05-01 10:16:00', 'pagada', '/storage/invoices/FAC-2026-0001.pdf', '/storage/invoices/FAC-2026-0001.png'),
(2, 'FAC-2026-0002', 'CNT-0002', 2, 'María García', 'V-87654321', 'maria.garcia@mail.com', '0412-9876543', 'VES', 38.500000, 450.00, 0.00, 72.00, 522.00, '2026-05-02 11:21:00', 'emitida', '/storage/invoices/FAC-2026-0002.pdf', '/storage/invoices/FAC-2026-0002.png'),
(3, 'FAC-2026-0003', 'CNT-0003', 3, 'Carlos González', 'V-11223344', 'carlos.gonzalez@mail.com', '0424-4567890', 'USD', 38.500000, 18.00, 0.00, 2.88, 20.88, '2026-05-03 14:06:00', 'pagada', '/storage/invoices/FAC-2026-0003.pdf', '/storage/invoices/FAC-2026-0003.png'),
(4, 'FAC-2026-0004', 'CNT-0004', 4, 'Ana Martínez', 'V-55667788', 'ana.martinez@mail.com', '0416-1122334', 'VES', 38.500000, 980.00, 0.00, 156.80, 1111.80, '2026-05-04 09:31:00', 'pagada', '/storage/invoices/FAC-2026-0004.pdf', '/storage/invoices/FAC-2026-0004.png'),
(5, 'FAC-2026-0005', 'CNT-0005', 5, 'Luis Hernández', 'V-99887766', 'luis.hernandez@mail.com', '0414-5556677', 'USD', 38.500000, 12.50, 0.00, 2.00, 14.50, '2026-05-05 17:41:00', 'anulada', '/storage/invoices/FAC-2026-0005.pdf', '/storage/invoices/FAC-2026-0005.png'),
(6, 'FAC-2026-P-0003', 'CNT-P-0003', 0, 'Carlos Pérez', 'V-11223344', NULL, NULL, 'VES', NULL, 1200.00, 0.00, 0.00, 1200.00, '2026-05-11 22:28:52', 'pagada', NULL, NULL),
(7, 'FAC-2026-00016', 'CNT-00016', 16, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 9.50, 0.00, 0.00, 9.50, '2026-12-10 16:57:34', 'pagada', NULL, NULL),
(8, 'FAC-2026-00017', 'CNT-00017', 17, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 9.50, 0.00, 0.00, 9.50, '2026-12-10 16:59:14', 'pagada', NULL, NULL),
(9, 'FAC-2026-00018', 'CNT-00018', 18, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 9.50, 0.00, 0.00, 9.50, '2026-12-10 17:01:08', 'pagada', NULL, NULL),
(10, 'FAC-2026-00019', 'CNT-00019', 19, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 13.75, 5.25, 0.00, 19.00, '2026-12-10 20:21:42', 'pagada', NULL, NULL),
(11, 'FAC-2026-00020', 'CNT-00020', 20, 'Cliente Prueba', 'N/A', 'cliente.notif.1797001583@test.local', '04140000000', 'USD', NULL, 5.50, 0.00, 0.00, 5.50, '2026-12-11 11:07:13', 'pagada', NULL, NULL),
(12, 'FAC-2026-00021', 'CNT-00021', 21, 'Cliente UI', 'N/A', 'cliente.ui.1797003081@test.local', '04140000002', 'USD', NULL, 2.75, 0.00, 0.00, 2.75, '2026-12-11 11:31:22', 'pagada', NULL, NULL),
(13, 'FAC-2026-00022', 'CNT-00022', 22, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 4.00, 0.00, 0.00, 4.00, '2026-12-11 15:19:54', 'pagada', NULL, NULL),
(14, 'FAC-2026-00023', 'CNT-00023', 23, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 28.50, 0.00, 0.00, 28.50, '2026-12-11 15:20:20', 'pagada', NULL, NULL),
(15, 'FAC-2026-00024', 'CNT-00024', 24, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 19.00, 0.00, 0.00, 19.00, '2026-12-11 15:49:57', 'pagada', NULL, NULL),
(16, 'FAC-2026-00025', 'CNT-00025', 25, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 28.50, 2.00, 0.00, 30.50, '2026-12-11 15:53:57', 'pagada', NULL, NULL),
(17, 'FAC-2026-00026', 'CNT-00026', 26, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 23.68, 76.00, 0.00, 99.68, '2026-12-11 16:12:15', 'pagada', NULL, NULL),
(18, 'FAC-2026-00027', 'CNT-00027', 27, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 0.00, 2.75, 0.00, 2.75, '2026-12-11 18:02:00', 'pagada', NULL, NULL),
(19, 'FAC-2026-00034', 'CNT-00034', 34, 'Juan De abreu', 'N/A', 'juancliente@gmail.com', '+58 4144145969', 'USD', NULL, 11.00, 74.75, 0.00, 85.75, '2026-12-11 22:45:34', 'pagada', NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `orders_clientes`
--

DROP TABLE IF EXISTS `orders_clientes`;
CREATE TABLE IF NOT EXISTS `orders_clientes` (
  `order_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `address_id` int DEFAULT NULL,
  `delivery_address` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `delivery_reference` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci,
  `delivery_lat` decimal(10,8) DEFAULT NULL,
  `delivery_lng` decimal(11,8) DEFAULT NULL,
  `distance_km` decimal(8,2) DEFAULT NULL,
  `invoice_id` int DEFAULT NULL,
  `order_number` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `order_type` enum('income') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'income',
  `payment_status` enum('pendiente','pagada','rechazada','anulada') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'pendiente',
  `currency` enum('USD','VES') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'USD',
  `payment_method` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `subtotal` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `delivery_fee` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `kitchen_status` enum('pendiente','en_cocina','cocinado','entregado','cancelado') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'pendiente',
  `cooked_at` datetime DEFAULT NULL,
  `chef_user_id` int DEFAULT NULL,
  `driver_user_id` int DEFAULT NULL,
  `driver_vehicle_id` int DEFAULT NULL,
  `driver_assigned_at` datetime DEFAULT NULL,
  `served_at` datetime DEFAULT NULL,
  `client_delivery_status` enum('pendiente','confirmada','rechazada') COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'pendiente',
  `client_confirmed_at` datetime DEFAULT NULL,
  `client_dispute_reason` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci,
  `kitchen_notes` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci,
  `assigned_at` datetime DEFAULT NULL,
  `delayed_notified` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`order_id`),
  UNIQUE KEY `uq_order_number` (`order_number`),
  KEY `idx_user` (`user_id`),
  KEY `idx_invoice` (`invoice_id`),
  KEY `idx_kitchen_status` (`kitchen_status`),
  KEY `idx_chef_user_id` (`chef_user_id`),
  KEY `idx_payment_status` (`payment_status`),
  KEY `idx_orders_clientes_address` (`address_id`),
  KEY `idx_orders_clientes_driver_user` (`driver_user_id`),
  KEY `idx_orders_clientes_driver_vehicle` (`driver_vehicle_id`),
  KEY `idx_orders_clientes_client_delivery` (`user_id`,`client_delivery_status`)
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `orders_clientes`
--

INSERT INTO `orders_clientes` (`order_id`, `user_id`, `address_id`, `delivery_address`, `delivery_reference`, `delivery_lat`, `delivery_lng`, `distance_km`, `invoice_id`, `order_number`, `order_type`, `payment_status`, `currency`, `payment_method`, `subtotal`, `tax_total`, `discount_total`, `delivery_fee`, `total`, `created_at`, `updated_at`, `kitchen_status`, `cooked_at`, `chef_user_id`, `driver_user_id`, `driver_vehicle_id`, `driver_assigned_at`, `served_at`, `client_delivery_status`, `client_confirmed_at`, `client_dispute_reason`, `kitchen_notes`, `assigned_at`, `delayed_notified`) VALUES
(1, 1, 1, 'Calle D, Manzana F, Urb. La Esmeralda', 'Casa de portón blanco frente al parque, tiene un árbol de mango afuera.', 10.24351200, -67.95421000, NULL, 1, 'ORD-C-0001', 'income', 'pagada', 'USD', 'pagomovil', 22.00, 3.52, 0.00, 0.00, 25.52, '2026-05-01 14:15:00', '2026-12-10 19:59:22', 'cocinado', '2026-07-26 22:04:39', 13, 16, 1, '2026-07-26 22:05:00', NULL, 'pendiente', NULL, NULL, NULL, '2026-07-26 22:04:22', 0),
(2, 2, 2, 'Av. Principal, Conjunto Residencial El Remanso', 'Edificio A, Piso 3, Apto 3-B. Tocar intercomunicador #32.', 10.25100200, -67.94880100, NULL, 2, 'ORD-C-0002', 'income', 'pendiente', 'VES', 'efectivo', 450.00, 72.00, 0.00, 0.00, 522.00, '2026-05-02 15:20:00', '2026-12-10 19:59:22', 'pendiente', NULL, NULL, 17, 2, '2026-05-02 15:25:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(3, 3, 3, 'Vereda 8, Urb. Los Jarales', 'Casa color azul, rejas negras. Al lado de la bodega.', 10.22984500, -67.96123400, NULL, 3, 'ORD-C-0003', 'income', 'pagada', 'USD', 'zelle', 18.00, 2.88, 0.00, 0.00, 20.88, '2026-05-03 18:05:00', '2026-12-10 19:59:22', 'cocinado', '2026-07-26 22:37:49', 13, 18, 3, '2026-07-26 22:38:00', NULL, 'pendiente', NULL, NULL, NULL, '2026-07-26 22:37:32', 0),
(4, 4, 4, 'Av. Don Julio Centeno, CC Fin de Siglo', 'Entregar en la entrada principal del banco, llamar al llegar.', 10.23567800, -67.95912300, NULL, 4, 'ORD-C-0004', 'income', 'pagada', 'VES', 'tarjeta', 980.00, 156.80, 25.00, 0.00, 1111.80, '2026-05-04 13:30:00', '2026-12-12 02:12:18', 'cocinado', '2026-12-11 22:08:25', 13, 19, 4, '2026-07-27 02:05:00', NULL, 'confirmada', NULL, NULL, NULL, '2026-12-11 22:08:23', 0),
(5, 5, 5, 'Av. Andrés Eloy Blanco, Res. Laste', 'Dejar en vigilancia. Decir que es para la familia Rodríguez.', 10.21567800, -68.00123400, NULL, 5, 'ORD-C-0005', 'income', 'rechazada', 'USD', 'paypal', 12.50, 2.00, 0.00, 0.00, 14.50, '2026-05-05 21:40:00', '2026-12-10 19:59:22', 'pendiente', NULL, NULL, 21, 6, '2026-05-05 21:45:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(6, 6, 6, 'Calle 140, Urb. El Morro II', 'Casa de esquina color beige. Cuidado con el perro.', 10.23123400, -67.95111100, NULL, NULL, 'ORD-C-0006', 'income', 'pagada', 'USD', 'pagomovil', 17.00, 2.72, 0.00, 0.00, 19.72, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'entregado', NULL, 13, 21, 6, '2026-08-10 13:15:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(7, 7, 7, 'Calle Los Pinos, Res. Monteserino 12', 'Torre B, Planta Baja. El timbre no sirve, por favor llamar.', 10.23890100, -67.95678900, NULL, NULL, 'ORD-C-0007', 'income', 'pagada', 'USD', 'zelle', 25.50, 4.08, 0.00, 0.00, 29.58, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'entregado', NULL, 13, 22, 7, '2026-08-11 19:10:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(8, 8, 8, 'Calle 90, Res. Portales de Shalimar', 'Entregar al guardia de seguridad en la garita.', 10.22234500, -68.01234500, NULL, NULL, 'ORD-C-0008', 'income', 'pagada', 'VES', 'pagomovil', 840.00, 134.40, 0.00, 0.00, 974.40, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'cocinado', NULL, 13, 23, 8, '2026-08-12 20:05:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(9, 9, 9, 'Av. Universidad, Campus UJAP', 'Entregar en la entrada peatonal frente al estacionamiento.', 10.24890000, -67.94560000, NULL, NULL, 'ORD-C-0009', 'income', 'pagada', 'USD', 'efectivo', 11.00, 1.76, 0.00, 0.00, 12.76, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'entregado', NULL, 13, 24, 9, '2026-08-13 12:40:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(10, 10, 10, 'Calle Real de Campo Solo', 'Casa amarilla de dos pisos, puerta de madera.', 10.25567800, -67.96543200, NULL, NULL, 'ORD-C-0010', 'income', 'pagada', 'USD', 'pagomovil', 14.00, 2.24, 0.00, 0.00, 16.24, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'entregado', NULL, 13, 26, 11, '2026-08-14 18:20:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(11, 12, 1, 'Calle D, Manzana F, Urb. La Esmeralda', 'Portón gris, tocar timbre dos veces.', 10.24351200, -67.95421000, NULL, NULL, 'ORD-C-0011', 'income', 'pagada', 'USD', 'zelle', 23.00, 3.68, 0.00, 0.00, 26.68, '2026-12-10 19:59:22', '2026-12-12 02:30:36', 'cocinado', '2026-12-11 22:30:36', 13, 27, 12, '2026-08-15 21:00:00', NULL, 'pendiente', NULL, NULL, NULL, '2026-12-11 22:30:27', 0),
(12, 1, 1, 'Calle D, Manzana F, Urb. La Esmeralda', 'Entregar en la terraza lateral.', 10.24351200, -67.95421000, NULL, NULL, 'ORD-C-0012', 'income', 'pagada', 'USD', 'efectivo', 18.00, 2.88, 0.00, 0.00, 20.88, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'entregado', NULL, 13, 28, 13, '2026-08-16 14:15:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(13, 2, 2, 'Av. Principal, Conjunto Residencial El Remanso', 'Edificio A, Piso 3, Apto 3-B.', 10.25100200, -67.94880100, NULL, NULL, 'ORD-C-0013', 'income', 'pendiente', 'VES', 'efectivo', 520.00, 83.20, 0.00, 0.00, 603.20, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'pendiente', NULL, NULL, 29, 14, '2026-08-17 19:50:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(14, 3, 3, 'Vereda 8, Urb. Los Jarales', 'Casa color azul, rejas negras.', 10.22984500, -67.96123400, NULL, NULL, 'ORD-C-0014', 'income', 'pagada', 'USD', 'pagomovil', 9.50, 1.52, 0.00, 0.00, 11.02, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'entregado', NULL, 13, 16, 1, '2026-08-18 13:05:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(15, 4, 4, 'Av. Don Julio Centeno, CC Fin de Siglo', 'Llamar al llegar a la entrada principal.', 10.23567800, -67.95912300, NULL, NULL, 'ORD-C-0015', 'income', 'pagada', 'USD', 'tarjeta', 16.00, 2.56, 0.00, 0.00, 18.56, '2026-12-10 19:59:22', '2026-12-10 19:59:22', 'entregado', NULL, 13, 19, 4, '2026-08-19 20:30:00', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(18, 12, 13, 'Urbanización Quintas de Flor Amarillo, Urbanización Industrial El Recreo, Flor Amarillo, Parroquia Rafael Urdaneta, Municipio Valencia, Estado Carabobo, 2003, Venezuela', NULL, 10.13856440, -67.94862300, NULL, 9, 'ORD-C-20261210210108-339', 'income', 'pagada', 'USD', 'pagado', 9.50, 0.00, 0.00, 0.00, 9.50, '2026-12-10 21:01:08', '2026-12-10 23:46:20', 'entregado', '2026-12-10 17:06:04', 13, 15, 16, '2026-12-10 18:20:17', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(19, 12, 13, 'Urbanización Quintas de Flor Amarillo, Urbanización Industrial El Recreo, Flor Amarillo, Parroquia Rafael Urdaneta, Municipio Valencia, Estado Carabobo, 2003, Venezuela', NULL, 10.13841377, -67.94854284, 9.94, 10, 'ORD-C-20261211002142-540', 'income', 'pagada', 'USD', 'pagado', 13.75, 0.00, 0.00, 5.25, 19.00, '2026-12-11 00:21:42', '2026-12-12 02:44:58', 'entregado', '2026-12-11 22:38:40', 13, 15, 16, '2026-12-11 22:43:39', NULL, 'confirmada', '2026-12-11 22:44:58', NULL, NULL, NULL, 0),
(20, 31, 14, 'Calle Prueba 123', 'Prueba notificaciones', 10.24350000, -67.95420000, NULL, 11, 'ORD-C-20261211150713-290', 'income', 'pagada', 'USD', 'pagado', 5.50, 0.00, 0.00, 0.00, 5.50, '2026-12-11 15:07:13', '2026-12-11 15:09:09', 'entregado', '2026-12-11 11:07:48', NULL, NULL, NULL, NULL, '2026-12-11 11:08:03', 'confirmada', '2026-12-11 11:09:09', NULL, NULL, NULL, 0),
(21, 33, 15, 'Calle UI 123', 'Prueba UI', 10.24350000, -67.95420000, NULL, 12, 'ORD-C-20261211153122-239', 'income', 'pagada', 'USD', 'pagado', 2.75, 0.00, 0.00, 0.00, 2.75, '2026-12-11 15:31:22', '2026-12-11 20:58:11', 'entregado', NULL, NULL, 15, 16, '2026-12-11 16:38:07', NULL, 'pendiente', NULL, NULL, NULL, NULL, 0),
(23, 12, 17, 'Avenida Francisco Lazo Martí, Colinas de Santa Mónica, Santa Mónica, Los Rosales, Caracas, Parroquia San Pedro, Municipio Libertador, Distrito Metropolitano de Caracas, Distrito Capital, 1041, Venezuela', NULL, 10.47179506, -66.89013367, NULL, 14, 'ORD-C-20261211192020-498', 'income', 'pagada', 'USD', 'pagado', 28.50, 0.00, 0.00, 0.00, 28.50, '2026-12-11 19:20:20', '2026-12-11 19:48:16', 'entregado', '2026-12-11 15:21:02', 13, 15, 16, '2026-12-11 15:21:20', NULL, 'confirmada', '2026-12-11 15:48:16', NULL, NULL, '2026-12-11 15:20:51', 0),
(24, 12, 18, 'Avenida Principal La Vivienda, La Vivienda Popular, Sector Antonieta de Celli, Los Guayos, Parroquia Los Guayos, Municipio Los Guayos, Estado Carabobo, 2011, Venezuela', NULL, 10.17802781, -67.93545625, NULL, 15, 'ORD-C-20261211194957-306', 'income', 'pagada', 'USD', 'pagado', 19.00, 0.00, 0.00, 0.00, 19.00, '2026-12-11 19:49:57', '2026-12-11 19:53:30', 'entregado', NULL, NULL, 15, 16, '2026-12-11 15:53:21', NULL, 'confirmada', '2026-12-11 15:53:30', NULL, NULL, NULL, 0),
(25, 12, 19, 'calle colombia, San Blas, Valencia, Parroquia San Blas, Municipio Valencia, Estado Carabobo, 2001, Venezuela', NULL, 10.18702996, -67.98396119, 2.77, 16, 'ORD-C-20261211195357-184', 'income', 'pagada', 'USD', 'pagado', 28.50, 0.00, 0.00, 2.00, 30.50, '2026-12-11 19:53:57', '2026-12-11 21:15:57', 'entregado', NULL, NULL, 15, 16, '2026-12-11 17:06:51', NULL, 'confirmada', '2026-12-11 17:15:57', NULL, NULL, NULL, 0),
(26, 12, 20, 'Avenida Santa Ana, Sector Bello Campo, Barrio La Cruz, Caracas, Municipio Chacao, Distrito Metropolitano de Caracas, Estado Miranda, 1060, Venezuela', NULL, 10.49220048, -66.85137813, 167.19, 17, 'ORD-C-20261211201215-699', 'income', 'pagada', 'USD', 'pagado', 23.68, 0.00, 0.00, 76.00, 99.68, '2026-12-11 20:12:15', '2026-12-11 20:12:54', 'entregado', NULL, NULL, 15, 16, '2026-12-11 16:12:22', NULL, 'confirmada', '2026-12-11 16:12:54', NULL, NULL, NULL, 0),
(27, 12, 21, 'Avenida San Juan, Barrio Ambrosio Plaza, Barrio Ruiz Pineda II, Valencia, Parroquia Miguel Peña, Municipio Valencia, Estado Carabobo, 2001, Venezuela', 'bajo tu culo', 10.15308411, -68.00860948, 4.30, 18, 'ORD-C-20261211220200-282', 'income', 'pagada', 'USD', 'pagado', 0.00, 0.00, 0.00, 2.75, 2.75, '2026-12-11 22:02:00', '2026-12-11 22:31:34', 'entregado', NULL, NULL, 15, 16, '2026-12-11 18:03:26', NULL, 'confirmada', '2026-12-11 18:31:34', NULL, NULL, NULL, 0),
(34, 12, 22, 'Calle C, Caracas, Residencias Valle Arriba Golf, Los Campitos, Santa Fe, Parroquia Nuestra Señora del Rosario, Municipio Baruta, Distrito Metropolitano de Caracas, Estado Miranda, 1080, Venezuela', NULL, 10.46890643, -66.86681872, 164.26, 19, 'ORD-C-20261212024534-383', 'income', 'pagada', 'USD', 'pagado', 11.00, 0.00, 0.00, 74.75, 85.75, '2026-12-12 02:45:34', '2026-12-12 02:46:44', 'entregado', '2026-12-11 22:46:13', 13, 15, 16, '2026-12-11 22:46:32', NULL, 'confirmada', '2026-12-11 22:46:44', NULL, NULL, '2026-12-11 22:45:57', 0);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `orders_shop`
--

DROP TABLE IF EXISTS `orders_shop`;
CREATE TABLE IF NOT EXISTS `orders_shop` (
  `shop_order_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `order_number` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `order_type` enum('expense') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'expense',
  `expense_category` enum('proveedores','insumos','mantenimiento','marketing','servicios','otros') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'otros',
  `payment_status` enum('pendiente','pagada','rechazada','anulada') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'pendiente',
  `currency` enum('USD','VES') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'USD',
  `payment_method` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `subtotal` decimal(12,2) NOT NULL DEFAULT '0.00',
  `tax_total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `discount_total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `note` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`shop_order_id`),
  UNIQUE KEY `uq_shop_order_number` (`order_number`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `orders_shop`
--

INSERT INTO `orders_shop` (`shop_order_id`, `user_id`, `order_number`, `order_type`, `expense_category`, `payment_status`, `currency`, `payment_method`, `subtotal`, `tax_total`, `discount_total`, `total`, `note`, `created_at`, `updated_at`) VALUES
(1, 1, 'ORD-S-0001', 'expense', 'proveedores', 'pagada', 'USD', 'transferencia', 120.00, 19.20, 0.00, 139.20, 'Compra de insumos para cocina', '2026-05-06 12:10:00', '2026-05-13 01:29:50'),
(2, 5, 'ORD-S-0002', 'expense', 'servicios', 'pagada', 'VES', 'pago movil', 1850.00, 296.00, 0.00, 2146.00, 'Pago de gas y electricidad', '2026-05-06 16:45:00', '2026-05-13 01:29:55'),
(3, 8, 'ORD-S-0003', 'expense', 'mantenimiento', 'pendiente', 'USD', 'efectivo', 85.00, 13.60, 0.00, 98.60, 'Reparación de extractor', '2026-05-07 13:25:00', '2026-05-13 01:29:59'),
(4, 1, 'ORD-S-0004', 'expense', 'marketing', 'anulada', 'VES', 'transferencia', 2400.00, 384.00, 0.00, 2784.00, 'Campaña promocional cancelada', '2026-05-07 19:30:00', '2026-05-13 01:30:01'),
(5, 1, 'ORD-S-0005', 'expense', 'insumos', 'pendiente', 'USD', 'tarjeta', 42.50, 6.80, 0.00, 49.30, 'Compra de empaques y servilletas', '2026-05-08 14:05:00', '2026-05-13 01:30:03');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `order_alerts`
--

DROP TABLE IF EXISTS `order_alerts`;
CREATE TABLE IF NOT EXISTS `order_alerts` (
  `alert_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `user_id` int NOT NULL,
  `message` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `seen` int NOT NULL,
  PRIMARY KEY (`alert_id`)
) ENGINE=MyISAM AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `order_alerts`
--

INSERT INTO `order_alerts` (`alert_id`, `order_id`, `user_id`, `message`, `created_at`, `seen`) VALUES
(1, 3, 3, 'su orden ya esta en cocina', '2026-07-27 02:37:32', 0),
(2, 3, 3, 'su orden esta lista', '2026-07-27 02:37:49', 0),
(3, 18, 12, 'su orden ya esta en cocina', '2026-12-10 21:05:50', 0),
(4, 18, 12, 'su orden esta lista', '2026-12-10 21:06:04', 0),
(5, 23, 12, 'su orden ya esta en cocina', '2026-12-11 19:20:51', 0),
(6, 23, 12, 'su orden esta lista', '2026-12-11 19:21:02', 0),
(7, 4, 4, 'su orden ya esta en cocina', '2026-12-12 02:08:23', 0),
(8, 4, 4, 'su orden esta lista', '2026-12-12 02:08:25', 0),
(9, 11, 12, 'su orden ya esta en cocina', '2026-12-12 02:30:27', 0),
(10, 11, 12, 'su orden esta lista', '2026-12-12 02:30:36', 0),
(11, 34, 12, 'su orden ya esta en cocina', '2026-12-12 02:45:57', 0),
(12, 34, 12, 'su orden esta lista', '2026-12-12 02:46:13', 0);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `order_items_clientes`
--

DROP TABLE IF EXISTS `order_items_clientes`;
CREATE TABLE IF NOT EXISTS `order_items_clientes` (
  `order_item_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `product_id` int NOT NULL,
  `product_name` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `original_unit_price` decimal(12,2) DEFAULT NULL,
  `discount_percent` decimal(5,2) NOT NULL DEFAULT '0.00',
  `line_total` decimal(12,2) NOT NULL,
  PRIMARY KEY (`order_item_id`),
  KEY `idx_order` (`order_id`),
  KEY `idx_product` (`product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `order_items_clientes`
--

INSERT INTO `order_items_clientes` (`order_item_id`, `order_id`, `product_id`, `product_name`, `quantity`, `unit_price`, `original_unit_price`, `discount_percent`, `line_total`) VALUES
(1, 1, 4, 'Burger Clásica', 2, 8.50, 8.50, 0.00, 17.00),
(2, 1, 10, 'Perro Caliente Especial', 1, 4.00, 4.00, 0.00, 4.00),
(3, 2, 7, 'The Monster Burguer', 1, 14.00, 14.00, 0.00, 14.00),
(4, 2, 9, 'Salchipapa Especial', 1, 9.50, 9.50, 0.00, 9.50),
(5, 2, 6, 'Combo Ejecutivo Burguer', 1, 10.00, 10.00, 0.00, 10.00),
(6, 3, 1, 'Arepa Pabellón', 2, 5.50, 5.50, 0.00, 11.00),
(7, 3, 2, 'Desayuno Americano', 1, 7.00, 7.00, 0.00, 7.00),
(8, 4, 8, 'BBQ Bacon Burguer', 2, 11.50, 11.50, 0.00, 23.00),
(9, 4, 5, 'Crispy Chicken Sandwich', 3, 9.00, 9.00, 0.00, 27.00),
(10, 5, 10, 'Perro Caliente Especial', 3, 4.00, 4.00, 0.00, 12.00),
(13, 18, 9, 'Salchipapa Especial', 1, 9.50, 9.50, 0.00, 9.50),
(14, 19, 1, 'Arepa Pabellón', 5, 2.75, 5.50, 50.00, 13.75),
(15, 20, 1, 'Arepa Pabellón', 2, 2.75, 5.50, 50.00, 5.50),
(16, 21, 1, 'Arepa Pabellón', 1, 2.75, 5.50, 50.00, 2.75),
(18, 23, 9, 'Salchipapa Especial', 3, 9.50, 9.50, 0.00, 28.50),
(19, 24, 9, 'Salchipapa Especial', 2, 9.50, 9.50, 0.00, 19.00),
(20, 25, 9, 'Salchipapa Especial', 3, 9.50, 9.50, 0.00, 28.50),
(21, 26, 6, 'Combo Ejecutivo Burguer', 2, 11.84, 16.00, 26.00, 23.68),
(22, 27, 7, 'The Monster Burguer', 3, 0.00, 14.00, 100.00, 0.00),
(23, 34, 1, 'Arepa Pabellón', 4, 2.75, 5.50, 50.00, 11.00),
(24, 34, 7, 'The Monster Burguer', 2, 0.00, 14.00, 100.00, 0.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `order_notifications`
--

DROP TABLE IF EXISTS `order_notifications`;
CREATE TABLE IF NOT EXISTS `order_notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `user_id` int NOT NULL,
  `message` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  UNIQUE KEY `uq_order_event` (`order_id`,`type`),
  KEY `idx_user_read` (`user_id`,`is_read`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=98 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `order_notifications`
--

INSERT INTO `order_notifications` (`notification_id`, `order_id`, `user_id`, `message`, `type`, `is_read`, `created_at`) VALUES
(1, 1, 1, 'Disculpe la tardanza hemos tenido ligeras complicaciones en su preparación', 'delay', 0, '2026-07-26 22:04:39'),
(2, 1, 1, 'su orden esta lista', 'ready', 0, '2026-07-26 22:04:39'),
(12, 20, 31, 'Tu pedido ORD-C-20261211150713-290 entró en cocina.', 'kitchen_accepted', 0, '2026-12-11 11:09:09'),
(13, 20, 31, 'Tu pedido ORD-C-20261211150713-290 salió de cocina.', 'kitchen_completed', 0, '2026-12-11 11:09:09'),
(38, 21, 33, 'Tu pedido ORD-C-20261211153122-239 entró en cocina.', 'kitchen_accepted', 0, '2026-12-11 16:38:07'),
(39, 21, 33, 'Un repartidor tomó tu pedido ORD-C-20261211153122-239.', 'driver_assigned', 0, '2026-12-11 16:38:07'),
(41, 21, 33, 'Tu pedido ORD-C-20261211153122-239 salió de cocina.', 'kitchen_completed', 0, '2026-12-11 16:58:11'),
(43, 21, 33, 'El Uber marcó como entregado tu pedido ORD-C-20261211153122-239. Confirma si lo recibiste.', 'delivery_pending_confirm', 0, '2026-12-11 16:58:11'),
(56, 4, 4, 'Tu pedido ORD-C-0004 entró en cocina.', 'kitchen_accepted', 0, '2026-12-11 22:08:23'),
(57, 4, 4, 'Un repartidor tomó tu pedido ORD-C-0004.', 'driver_assigned', 0, '2026-12-11 22:08:23'),
(59, 4, 4, 'Tu pedido ORD-C-0004 salió de cocina.', 'kitchen_completed', 0, '2026-12-11 22:08:25'),
(61, 32, 12, 'Tu pedido ORD-T-041367-E entró en cocina.', 'kitchen_accepted', 0, '2026-12-11 22:10:06'),
(62, 32, 12, 'Tu pedido ORD-T-041367-E salió de cocina.', 'kitchen_completed', 0, '2026-12-11 22:10:06'),
(63, 32, 12, 'Un repartidor tomó tu pedido ORD-T-041367-E.', 'driver_assigned', 0, '2026-12-11 22:10:06'),
(64, 32, 12, 'El Uber marcó como entregado tu pedido ORD-T-041367-E. Confirma si lo recibiste.', 'delivery_pending_confirm', 0, '2026-12-11 22:10:06'),
(65, 31, 12, 'Tu pedido ORD-T-041367-D entró en cocina.', 'kitchen_accepted', 0, '2026-12-11 22:11:22'),
(66, 31, 12, 'Tu pedido ORD-T-041367-D salió de cocina.', 'kitchen_completed', 0, '2026-12-11 22:11:22'),
(67, 31, 12, 'Un repartidor tomó tu pedido ORD-T-041367-D.', 'driver_assigned', 0, '2026-12-11 22:11:22');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `payments_personal`
--

DROP TABLE IF EXISTS `payments_personal`;
CREATE TABLE IF NOT EXISTS `payments_personal` (
  `payment_id` int NOT NULL AUTO_INCREMENT,
  `employee_name` varchar(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `employee_cedula` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `order_id` int DEFAULT NULL,
  `driver_user_id` int DEFAULT NULL,
  `role_name` varchar(80) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `payment_type` enum('sueldo','bono','comision','vacaciones','utilidades') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'sueldo',
  `payment_status` enum('pendiente','pagada','anulada') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'pendiente',
  `currency` enum('USD','VES') CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL DEFAULT 'USD',
  `payment_method` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci DEFAULT NULL,
  `amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci,
  `paid_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `uq_payment_order_driver` (`order_id`,`driver_user_id`,`payment_type`),
  KEY `idx_employee` (`employee_cedula`),
  KEY `idx_paid_at` (`paid_at`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `payments_personal`
--

INSERT INTO `payments_personal` (`payment_id`, `employee_name`, `employee_cedula`, `order_id`, `driver_user_id`, `role_name`, `payment_type`, `payment_status`, `currency`, `payment_method`, `amount`, `description`, `paid_at`, `created_at`) VALUES
(1, 'José Martínez', 'V-12345678', NULL, NULL, 'Delivery', 'sueldo', 'pagada', 'USD', 'transferencia', 180.00, 'Pago quincenal', '2026-05-05 18:00:00', '2026-05-11 15:19:58'),
(2, 'María González', 'V-87654321', NULL, NULL, 'Cajera', 'sueldo', 'pagada', 'USD', 'zelle', 220.00, 'Nómina de abril', '2026-05-05 18:10:00', '2026-05-11 15:19:58'),
(3, 'Carlos Pérez', 'V-11223344', NULL, NULL, 'Chef', 'bono', 'pagada', 'VES', 'efectivo', 1200.00, 'Bonificación por producción', NULL, '2026-05-11 15:19:58'),
(4, 'Ana López', 'V-55667788', NULL, NULL, 'Atención al cliente', 'comision', 'pagada', 'VES', 'pago movil', 850.00, 'Comisión por ventas', '2026-05-06 09:00:00', '2026-05-11 15:19:58'),
(5, 'Luis Torres', 'V-99887766', NULL, NULL, 'Supervisor', 'utilidades', 'anulada', 'USD', 'transferencia', 300.00, 'Pago anulado por corrección', NULL, '2026-05-11 15:19:58'),
(6, 'juan uber de abreu', NULL, 26, 15, 'Delivery', 'comision', 'pagada', 'USD', 'sistema_entrega', 76.00, 'Pago por entrega confirmada del pedido ORD-C-20261211201215-699 (167.19 km)', '2026-12-11 16:12:54', '2026-12-11 20:12:54'),
(7, 'juan uber de abreu', NULL, 25, 15, 'Delivery', 'comision', 'pagada', 'USD', 'sistema_entrega', 2.00, 'Pago por entrega confirmada del pedido ORD-C-20261211195357-184 (2.77 km)', '2026-12-11 17:15:57', '2026-12-11 21:15:57'),
(8, 'juan uber de abreu', NULL, 27, 15, 'Delivery', 'comision', 'pagada', 'USD', 'sistema_entrega', 2.75, 'Pago por entrega confirmada del pedido ORD-C-20261211220200-282 (4.30 km)', '2026-12-11 18:31:34', '2026-12-11 22:31:34'),
(9, 'juan uber de abreu', NULL, 19, 15, 'Delivery', 'comision', 'pagada', 'USD', 'sistema_entrega', 5.25, 'Pago por entrega confirmada del pedido ORD-C-20261211002142-540 (9.94 km)', '2026-12-11 22:44:58', '2026-12-12 02:44:58'),
(10, 'juan uber de abreu', NULL, 34, 15, 'Delivery', 'comision', 'pagada', 'USD', 'sistema_entrega', 74.75, 'Pago por entrega confirmada del pedido ORD-C-20261212024534-383 (164.26 km)', '2026-12-11 22:46:44', '2026-12-12 02:46:44');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `products`
--

DROP TABLE IF EXISTS `products`;
CREATE TABLE IF NOT EXISTS `products` (
  `product_id` int NOT NULL AUTO_INCREMENT,
  `category_id` int DEFAULT NULL,
  `nombre` varchar(150) NOT NULL,
  `descripcion` text,
  `precio` decimal(10,2) NOT NULL,
  `descuento` float NOT NULL DEFAULT '0',
  `is_trending` tinyint(1) DEFAULT '0',
  `image_url` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`product_id`),
  KEY `category_id` (`category_id`)
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb3;

--
-- Volcado de datos para la tabla `products`
--

INSERT INTO `products` (`product_id`, `category_id`, `nombre`, `descripcion`, `precio`, `descuento`, `is_trending`, `image_url`) VALUES
(1, 1, 'Arepa Pabellón', 'Arepa rellena con carne mechada, caraotas negras, tajadas y queso blanco rallado.', 5.50, 50, 1, '/uploads/products/product_6aa9b5fdb567a3_42535301_webp'),
(2, 1, 'Desayuno Americano', 'Dos huevos fritos, tocineta crujiente, pan tostado y mermelada de la casa.', 7.00, 0, 0, '/uploads/products/product_6aa9b5ec401cb1_64980645_webp'),
(3, 1, 'Empanadas Trio', 'Set de 3 empanadas (queso, carne y pollo) acompañadas con salsa guasacaca.', 4.50, 50, 1, '/uploads/products/product_6aa9b50e05ef30_65208514_webp'),
(4, 3, 'Burger Clásica', 'Carne de res 150g, queso cheddar, lechuga fresh, tomate y cebolla morada.', 8.50, 50, 0, '/uploads/products/product_6aa9b4fe5c60d0_83931253_webp'),
(5, 2, 'Crispy Chicken Sandwich', 'Pechuga de pollo apanada, salsa de miel y mostaza, pepinillos y pan brioche.', 9.00, 0, 1, '/uploads/products/product_6aa9b4cd24b698_33090111_webp'),
(6, 2, 'Combo Ejecutivo Burguer', 'Hamburguesa sencilla con papas fritas y bebida de 350ml.', 16.00, 26, 0, '/uploads/products/product_6a98c5aa083350_20651349_webp'),
(7, 3, 'The Monster Burguer', 'Doble carne de res (300g total), doble tocino, huevo frito, aros de cebolla y salsa especial.', 14.00, 100, 1, '/uploads/products/6a98bf85ee6b1.webp'),
(8, 3, 'BBQ Bacon Burguer', 'Carne de res, bañado en salsa BBQ artesanal, cebolla caramelizada y mucho tocino.', 11.50, 0, 1, '/uploads/products/6a98c0b717fb6.webp'),
(9, 3, 'Salchipapa Especial', 'Cama de papas fritas con salchicha troceada, queso fundido, maíz tierno y salsas.', 9.50, 0, 0, '/uploads/products/6a9629b80132e.webp'),
(10, 3, 'Perro Caliente Especial', 'Salchicha de primera, cebolla picadita, papas ralladas, queso parmesano y trío de salsas.', 4.00, 0, 0, '/uploads/products/6a9622db18637.webp'),
(13, 1, 'salchicagada', '', 9.87, 0, 0, '/uploads/products/6a962b3adaa2d.webp'),
(26, 4, 'Coca Cola', 'Tamaño L', 2.00, 0, 0, '/uploads/products/product_11d19eb23d8fd758.webp');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `product_bom`
--

DROP TABLE IF EXISTS `product_bom`;
CREATE TABLE IF NOT EXISTS `product_bom` (
  `bom_id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `item_id` int NOT NULL,
  `quantity_required` decimal(12,2) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`bom_id`),
  UNIQUE KEY `uq_product_item` (`product_id`,`item_id`),
  KEY `fk_bom_item` (`item_id`)
) ENGINE=InnoDB AUTO_INCREMENT=70 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Volcado de datos para la tabla `product_bom`
--

INSERT INTO `product_bom` (`bom_id`, `product_id`, `item_id`, `quantity_required`, `active`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 0.20, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(2, 1, 2, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(3, 1, 3, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(4, 1, 4, 0.05, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(5, 1, 5, 0.03, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(6, 1, 8, 0.02, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(7, 1, 9, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(8, 2, 1, 0.15, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(9, 2, 2, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(10, 2, 3, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(11, 2, 6, 0.20, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(12, 2, 8, 0.02, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(13, 2, 9, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(14, 3, 2, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(15, 3, 6, 0.25, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(16, 3, 7, 0.05, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(17, 3, 9, 1.00, 1, '2026-07-21 17:52:54', '2026-07-21 17:52:54'),
(18, 4, 1, 0.15, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(19, 4, 2, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(20, 4, 3, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(21, 4, 4, 0.05, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(22, 4, 5, 0.03, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(23, 4, 8, 0.02, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(24, 4, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(25, 5, 2, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(26, 5, 3, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(27, 5, 5, 0.03, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(28, 5, 7, 0.05, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(29, 5, 8, 0.03, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(30, 5, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(31, 6, 1, 0.15, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(32, 6, 2, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(33, 6, 3, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(34, 6, 6, 0.20, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(35, 6, 7, 0.05, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(36, 6, 8, 0.02, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(37, 6, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(38, 7, 1, 0.30, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(39, 7, 2, 2.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(40, 7, 3, 2.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(41, 7, 4, 0.08, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(42, 7, 5, 0.05, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(43, 7, 8, 0.04, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(44, 7, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(45, 8, 1, 0.20, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(46, 8, 2, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(47, 8, 3, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(48, 8, 8, 0.04, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(49, 8, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(50, 9, 6, 0.25, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(51, 9, 3, 2.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(52, 9, 7, 0.10, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(53, 9, 8, 0.03, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(54, 9, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(55, 10, 2, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(56, 10, 6, 0.10, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(57, 10, 8, 0.03, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(58, 10, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(59, 13, 2, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(60, 13, 6, 0.20, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(61, 13, 7, 0.08, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(62, 13, 8, 0.03, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(63, 13, 9, 1.00, 1, '2026-12-10 21:00:19', '2026-12-10 21:00:19'),
(69, 26, 23, 1.00, 1, '2026-12-11 20:19:44', '2026-12-11 20:19:44');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `product_ingredients`
--

DROP TABLE IF EXISTS `product_ingredients`;
CREATE TABLE IF NOT EXISTS `product_ingredients` (
  `product_ingredient_id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `item_id` int NOT NULL,
  `quantity_required` decimal(10,2) NOT NULL,
  `unit` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`product_ingredient_id`),
  UNIQUE KEY `unique_product_ingredient` (`product_id`,`item_id`),
  KEY `item_id` (`item_id`)
) ENGINE=MyISAM AUTO_INCREMENT=70 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `product_ingredients`
--

INSERT INTO `product_ingredients` (`product_ingredient_id`, `product_id`, `item_id`, `quantity_required`, `unit`, `active`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 0.20, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(2, 1, 4, 0.05, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(3, 1, 5, 0.03, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(4, 1, 6, 0.10, 'kg', 0, '2026-08-26 14:51:38', '2026-09-15 21:16:10'),
(5, 2, 1, 0.15, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(6, 2, 6, 0.20, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(7, 2, 7, 0.05, 'litro', 0, '2026-08-26 14:51:38', '2026-09-15 21:16:31'),
(8, 3, 1, 0.08, 'kg', 0, '2026-08-26 14:51:38', '2026-09-15 21:13:20'),
(9, 3, 6, 0.25, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(10, 3, 7, 0.05, 'litro', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(11, 4, 1, 0.15, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(12, 4, 2, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(13, 4, 3, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(14, 4, 4, 0.05, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(15, 4, 5, 0.03, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(16, 5, 2, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(17, 5, 3, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(18, 5, 5, 0.03, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(19, 5, 8, 0.03, 'litro', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(20, 6, 1, 0.15, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(21, 6, 2, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(22, 6, 3, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(23, 6, 6, 0.20, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(24, 7, 1, 0.30, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(25, 7, 2, 2.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(26, 7, 3, 2.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(27, 7, 4, 0.08, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(28, 7, 5, 0.05, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(29, 8, 1, 0.20, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(30, 8, 2, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(31, 8, 3, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(32, 8, 8, 0.04, 'litro', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(33, 9, 6, 0.25, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(34, 9, 3, 2.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(35, 9, 7, 0.10, 'litro', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(36, 10, 2, 1.00, 'unid', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(37, 10, 6, 0.10, 'kg', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(38, 10, 8, 0.03, 'litro', 1, '2026-08-26 14:51:38', '2026-12-11 19:14:27'),
(39, 4, 11, 0.05, 'kg', 0, '2026-08-26 14:51:39', '2026-09-15 21:13:02'),
(40, 14, 2, 10.00, 'unid', 0, '2026-09-03 00:58:45', '2026-09-04 22:21:32'),
(41, 1, 2, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(42, 1, 3, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(43, 1, 8, 0.02, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(44, 1, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(45, 2, 2, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(46, 2, 3, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(47, 2, 8, 0.02, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(48, 2, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(49, 3, 2, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(50, 3, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(51, 4, 8, 0.02, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(52, 4, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(53, 5, 7, 0.05, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(54, 5, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(55, 6, 7, 0.05, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(56, 6, 8, 0.02, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(57, 6, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(58, 7, 8, 0.04, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(59, 7, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(60, 8, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(61, 9, 8, 0.03, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(62, 9, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(63, 10, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(64, 13, 2, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(65, 13, 6, 0.20, 'kg', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(66, 13, 7, 0.08, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(67, 13, 8, 0.03, 'litro', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(68, 13, 9, 1.00, 'unid', 1, '2026-12-11 19:14:27', '2026-12-11 19:14:27'),
(69, 26, 23, 1.00, 'unid', 1, '2026-12-11 20:19:44', '2026-12-11 20:19:44');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `product_inventory`
--

DROP TABLE IF EXISTS `product_inventory`;
CREATE TABLE IF NOT EXISTS `product_inventory` (
  `inventory_id` int NOT NULL AUTO_INCREMENT,
  `product_id` int NOT NULL,
  `stock_on_hand` decimal(12,2) NOT NULL DEFAULT '0.00',
  `stock_reserved` decimal(12,2) NOT NULL DEFAULT '0.00',
  `stock_min` decimal(12,2) NOT NULL DEFAULT '1000.00',
  `stock_max` decimal(12,2) NOT NULL DEFAULT '0.00',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`inventory_id`),
  UNIQUE KEY `uq_product_inventory` (`product_id`)
) ENGINE=MyISAM AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `product_inventory`
--

INSERT INTO `product_inventory` (`inventory_id`, `product_id`, `stock_on_hand`, `stock_reserved`, `stock_min`, `stock_max`, `updated_at`) VALUES
(1, 1, 50.00, 0.00, 5.00, 200.00, '2026-12-11 14:31:21'),
(2, 3, 50.00, 0.00, 5.00, 200.00, '2026-12-11 14:31:21'),
(3, 4, 50.00, 0.00, 5.00, 200.00, '2026-12-11 14:31:21'),
(4, 6, 50.00, 0.00, 5.00, 200.00, '2026-12-11 14:31:21'),
(5, 7, 50.00, 0.00, 5.00, 200.00, '2026-12-11 14:31:21');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `shop_order_items`
--

DROP TABLE IF EXISTS `shop_order_items`;
CREATE TABLE IF NOT EXISTS `shop_order_items` (
  `item_id` int NOT NULL AUTO_INCREMENT,
  `shop_order_id` int NOT NULL,
  `concept_name` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish2_ci NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `unit_price` decimal(12,2) NOT NULL,
  `line_total` decimal(12,2) NOT NULL,
  PRIMARY KEY (`item_id`),
  KEY `idx_shop_order` (`shop_order_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_spanish2_ci;

--
-- Volcado de datos para la tabla `shop_order_items`
--

INSERT INTO `shop_order_items` (`item_id`, `shop_order_id`, `concept_name`, `quantity`, `unit_price`, `line_total`) VALUES
(1, 1, 'Harina y proteína', 10, 12.00, 120.00),
(2, 2, 'Servicio eléctrico', 1, 1850.00, 1850.00),
(3, 3, 'Reparación de extractor', 1, 85.00, 85.00),
(4, 4, 'Publicidad en redes', 1, 2400.00, 2400.00),
(5, 5, 'Empaques biodegradables', 5, 8.50, 42.50);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `rol` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb3;

--
-- Volcado de datos para la tabla `users`
--

INSERT INTO `users` (`user_id`, `nombre`, `email`, `password`, `telefono`, `created_at`, `rol`) VALUES
(1, 'Juan Pérez', 'juan.perez@gmail.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0414-1234567', '2026-01-20 14:10:46', 0),
(2, 'María Rodríguez', 'maria.rod@hotmail.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0412-9876543', '2026-01-20 14:10:46', 0),
(3, 'Carlos González', 'carlos.gonzalez@yahoo.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0424-4567890', '2026-01-20 14:10:46', 0),
(4, 'Ana Martínez', 'ana.martinez@outlook.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0416-1122334', '2026-01-20 14:10:46', 0),
(5, 'Luis Hernández', 'luis.hernandez@gmail.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0414-5556677', '2026-01-20 14:10:46', 0),
(6, 'Elena Gómez', 'elena.gomez@empresa.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0412-3344556', '2026-01-20 14:10:46', 0),
(7, 'Miguel Torres', 'miguel.torres@gmail.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0424-9988776', '2026-01-20 14:10:46', 0),
(8, 'Laura Díaz', 'laura.diaz@icloud.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0414-2223344', '2026-01-20 14:10:46', 0),
(9, 'David Ruiz', 'david.ruiz@ujap.edu.ve', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0412-7778899', '2026-01-20 14:10:46', 0),
(10, 'Sofía Castro', 'sofia.castro@gmail.com', '$2b$10$EpOuJdQa...HASH_SIMULADO_DE_123456', '0416-0001122', '2026-01-20 14:10:46', 0),
(11, 'juan jose de abreu diaz', 'juanadmin@gmail.com', '$2y$12$FkhiRv6HXyACNuR5woZI5ulMgdhp/M6qkK1/nFkUeUovzghJkg6S.', '+58 4144145969', '2026-03-03 17:48:42', 4),
(12, 'Juan De abreu', 'juancliente@gmail.com', '$2y$12$/.rb5BNksrFd0QmPdaGfnuBF73IGFoTF8/LMG8XnodHU86nE.QBd.', '+58 4144145969', '2026-03-30 00:26:01', 0),
(13, 'juan chef de abreu', 'juanchef@gmail.com', '$2y$12$AbxIjnXwmrav/V56qJrs9u9PhGWQETnn/fpnb53/JVBsBD2IKHqDq', '+58 4144145969', '2026-07-21 18:52:05', 2),
(14, 'juan contador de abreu', 'juancontador@gmail.com', '$2y$12$TFwbEJ/qz7XyGU3gSTBq3edzCvM6tnwxbF36g4g7Zd8dszCuCotnm', '+58 4144145969', '2026-07-27 01:44:02', 3),
(15, 'juan uber de abreu', 'juanuber@gmail.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '+58 4144145969', '2026-11-10 13:12:48', 1),
(16, 'José Martínez', 'jose.martinez.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0414-3011101', '2026-12-10 19:59:22', 1),
(17, 'Alejandro Silva', 'alejandro.silva.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0412-3011102', '2026-12-10 19:59:22', 1),
(18, 'Ricardo Gómez', 'ricardo.gomez.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0424-3011103', '2026-12-10 19:59:22', 1),
(19, 'Luis Rodríguez', 'luis.rodriguez.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0416-3011104', '2026-12-10 19:59:22', 1),
(20, 'Daniel Blanco', 'daniel.blanco.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0414-3011105', '2026-12-10 19:59:22', 1),
(21, 'Kevin Mendoza', 'kevin.mendoza.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0412-3011106', '2026-12-10 19:59:22', 1),
(22, 'Andrés Rivas', 'andres.rivas.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0424-3011107', '2026-12-10 19:59:22', 1),
(23, 'Carlos Herrera', 'carlos.herrera.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0416-3011108', '2026-12-10 19:59:22', 1),
(24, 'Yonathan Pérez', 'yonathan.perez.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0414-3011109', '2026-12-10 19:59:22', 1),
(25, 'Brayan Castillo', 'brayan.castillo.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0412-3011110', '2026-12-10 19:59:22', 1),
(26, 'Samuel Quintero', 'samuel.quintero.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0424-3011111', '2026-12-10 19:59:22', 1),
(27, 'Gabriel Linares', 'gabriel.linares.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0416-3011112', '2026-12-10 19:59:22', 1),
(28, 'Javier Morales', 'javier.morales.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0414-3011113', '2026-12-10 19:59:22', 1),
(29, 'Diego Contreras', 'diego.contreras.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0412-3011114', '2026-12-10 19:59:22', 1),
(30, 'Oscar Fuentes', 'oscar.fuentes.uber@dbburguer.com', '$2y$12$BGo4dRw4dOlbTzur6aLtRODqrjSc.E7llNa7gW3IxC3lmf8Rhpkcu', '0424-3011115', '2026-12-10 19:59:22', 1),
(31, 'Cliente Prueba', 'cliente.notif.1797001583@test.local', '$2y$12$YI/URIFzMXfrPxgqlzfu6.WmAkioHL3l0OAiQ5qW49Ms.aMCGkipO', '04140000000', '2026-12-11 15:06:23', 0),
(32, 'Cliente Logout', 'cliente.logout.1797002971@test.local', '$2y$12$WbiJN7TEeD0VTm76.DLX2eN/Y6kXkd4V2ZCn8P2nhz.1OrMJ6OgAG', '04140000001', '2026-12-11 15:29:31', 0),
(33, 'Cliente UI', 'cliente.ui.1797003081@test.local', '$2y$12$FAjuKpNcNGT2FVIvUCLaIuxCOO.JpQ0CQqIAEGGiQA5niTw0.qzRS', '04140000002', '2026-12-11 15:31:22', 0);

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `addresses`
--
ALTER TABLE `addresses`
  ADD CONSTRAINT `addresses_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `drivers`
--
ALTER TABLE `drivers`
  ADD CONSTRAINT `fk_drivers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `driver_vehicles`
--
ALTER TABLE `driver_vehicles`
  ADD CONSTRAINT `fk_driver_vehicles_driver` FOREIGN KEY (`driver_id`) REFERENCES `drivers` (`driver_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_driver_vehicles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Filtros para la tabla `inventory_alerts`
--
ALTER TABLE `inventory_alerts`
  ADD CONSTRAINT `fk_alert_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`item_id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `inventory_audit_log`
--
ALTER TABLE `inventory_audit_log`
  ADD CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL;

--
-- Filtros para la tabla `inventory_batches`
--
ALTER TABLE `inventory_batches`
  ADD CONSTRAINT `fk_batch_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`item_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_batch_location` FOREIGN KEY (`location_id`) REFERENCES `inventory_locations` (`location_id`) ON DELETE SET NULL;

--
-- Filtros para la tabla `inventory_counts`
--
ALTER TABLE `inventory_counts`
  ADD CONSTRAINT `fk_count_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`item_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_count_location` FOREIGN KEY (`location_id`) REFERENCES `inventory_locations` (`location_id`) ON DELETE SET NULL;

--
-- Filtros para la tabla `inventory_movements`
--
ALTER TABLE `inventory_movements`
  ADD CONSTRAINT `fk_mov_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`item_id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `inventory_reservations`
--
ALTER TABLE `inventory_reservations`
  ADD CONSTRAINT `fk_res_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`item_id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `orders_clientes`
--
ALTER TABLE `orders_clientes`
  ADD CONSTRAINT `fk_orders_clientes_address` FOREIGN KEY (`address_id`) REFERENCES `addresses` (`address_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_orders_clientes_driver_user` FOREIGN KEY (`driver_user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_orders_clientes_driver_vehicle` FOREIGN KEY (`driver_vehicle_id`) REFERENCES `driver_vehicles` (`vehicle_id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Filtros para la tabla `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `products_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`);

--
-- Filtros para la tabla `product_bom`
--
ALTER TABLE `product_bom`
  ADD CONSTRAINT `fk_bom_item` FOREIGN KEY (`item_id`) REFERENCES `inventory_items` (`item_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_bom_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`product_id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
