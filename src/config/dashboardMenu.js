import {
  AlertTriangle,
  Bike,
  Car,
  CheckCheck,
  ChefHat,
  ClipboardList as ClipboardListIcon,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Navigation,
  Package,
  Receipt,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

const inicio = {
  to: "/dashboard",
  label: "Inicio",
  icon: LayoutDashboard,
  description: "Resumen del turno y accesos rápidos",
  end: true,
};

export const dashboardMenus = {
  1: {
    label: "Uber",
    section: "Reparto",
    icon: Bike,
    description: "Entregas y pedidos culminados",
    items: [
      inicio,
      {
        to: "/dashboard/pedidos-por-entregar",
        label: "Pedidos por entregar",
        icon: MapPin,
        description: "Pedidos pagados listos para tomar y entregar",
      },
      {
        to: "/dashboard/pedido-asignado",
        label: "Pedido asignado",
        icon: Navigation,
        description: "Entrega activa en curso y ruta al cliente",
      },
      {
        to: "/dashboard/pedidos-culminados-uber",
        label: "Pedidos culminados",
        icon: CheckCheck,
        description: "Historial de pedidos entregados",
      },
      {
        to: "/dashboard/vehiculos",
        label: "Vehículos",
        icon: Car,
        description: "Registrá y gestioná tu carro, moto o bicicleta",
      },
    ],
  },
  2: {
    label: "Chef",
    section: "Cocina",
    icon: ChefHat,
    description: "Producción y stock de cocina",
    items: [
      inicio,
      {
        to: "/dashboard/pedidos-pendientes",
        label: "Pedidos pendientes",
        icon: ClipboardList,
        description: "Órdenes en espera y en cocina",
      },
      {
        to: "/dashboard/pedidos-culminados",
        label: "Pedidos culminados",
        icon: CheckCheck,
        description: "Órdenes despachadas hoy",
      },
      {
        to: "/dashboard/inventariochef",
        label: "Inventario resumido",
        icon: Package,
        description: "Insumos por debajo del mínimo",
      },
    ],
  },
  3: {
    label: "Contador",
    section: "Administración",
    icon: Receipt,
    description: "Cobros, inventario y ventas",
    items: [
      inicio,
      {
        to: "/dashboard/facturas",
        label: "Facturas",
        icon: Receipt,
        description: "Ingresos, egresos y cobros del mes",
      },
      {
        to: "/dashboard/inventario",
        label: "Inventario",
        icon: Package,
        description: "Stock, movimientos y ajustes",
      },
      {
        to: "/dashboard/inventario-critico",
        label: "Inventario crítico",
        icon: AlertTriangle,
        description: "Insumos agotados o urgentes",
      },
      {
        to: "/dashboard/mas-vendido",
        label: "Más vendido",
        icon: TrendingUp,
        description: "Productos con mejor rotación",
      },
      {
        to: "/dashboard/menos-vendido",
        label: "Menos vendido",
        icon: TrendingDown,
        description: "Productos que no se mueven",
      },
      {
        to: "/dashboard/menu-ajustes",
        label: "Ajustes del menú",
        icon: SlidersHorizontal,
        description: "Precios, disponibilidad y recetas",
      },
    ],
  },
  4: {
    label: "Admin",
    section: "Administración",
    icon: Users,
    description: "Operación completa del negocio",
    items: [
      inicio,
      {
        to: "/dashboard/facturas",
        label: "Facturas",
        icon: Receipt,
        description: "Ingresos, egresos y cobros del mes",
      },
      {
        to: "/dashboard/cuentas",
        label: "Cuentas",
        icon: Users,
        description: "Equipo, roles y accesos",
      },
      {
        to: "/dashboard/mas-vendido",
        label: "Más vendido",
        icon: TrendingUp,
        description: "Productos con mejor rotación",
      },
      {
        to: "/dashboard/menos-vendido",
        label: "Menos vendido",
        icon: TrendingDown,
        description: "Productos que no se mueven",
      },
      {
        to: "/dashboard/inventario",
        label: "Inventario",
        icon: Package,
        description: "Stock, movimientos y ajustes",
      },
    ],
  },
};

export const getDashboardMenu = (role) => dashboardMenus[Number(role)] ?? null;

export const findCurrentItem = (menu, pathname) => {
  if (!menu) return null;
  const items = menu.items.filter((item) => !item.disabled);
  const exact = items.find((item) => item.to === pathname);
  if (exact) return exact;
  return items.find((item) => item.to !== "/dashboard" && pathname.startsWith(`${item.to}/`)) ?? null;
};