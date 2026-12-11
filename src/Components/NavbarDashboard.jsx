import { NavLink } from "react-router-dom";
import { LogOut, Settings } from "lucide-react";
import logo from "../assets/img/LOGOSINFONDO.png";
import { useAuth } from "../contexts/AuthContext";
import { getDashboardMenu } from "../config/dashboardMenu";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/Components/ui/avatar";

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "VB";

const NavItem = ({ item, onNavigate }) => {
  const Icon = item.icon;

  if (item.disabled) {
    return (
      <div
        aria-disabled="true"
        className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/45"
        title={item.description}
      >
        <Icon className="size-[18px] shrink-0" aria-hidden="true" />
        <span className="truncate">{item.label}</span>
        <span className="ml-auto rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-medium tracking-wide text-sidebar-foreground/55">
          {item.hint || "Pronto"}
        </span>
      </div>
    );
  }

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={item.description}
      className={({ isActive }) =>
        cn(
          "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
          isActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-brand-soft"
            : "text-sidebar-foreground/72 hover:bg-white/[0.06] hover:text-sidebar-foreground"
        )
      }
    >
      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="truncate">{item.label}</span>
    </NavLink>
  );
};

const GroupLabel = ({ children }) => (
  <p className="px-3 pb-2 pt-5 text-[11px] font-semibold text-sidebar-foreground/45">
    {children}
  </p>
);

const NavbarDashboard = ({ onNavigate, onOpenAjustes }) => {
  const { user, logout } = useAuth();
  const role = Number(user?.role ?? user?.rol ?? 0);
  const menu = getDashboardMenu(role);
  const RoleIcon = menu?.icon;

  const handleNavigate = () => onNavigate?.();
  const handleLogout = () => {
    onNavigate?.();
    logout();
  };

  return (
    <aside className="dashboard-rail flex h-full w-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5 pr-12 lg:pr-5">
        <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.04]">
          <img
            src={logo}
            alt=""
            className="size-9 object-contain"
            width="36"
            height="36"
          />
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-lg leading-none text-sidebar-foreground">
            Victus
          </p>
          <p className="mt-1 text-[11px] text-sidebar-foreground/55">Panel interno</p>
        </div>
      </div>

      {menu ? (
        <>
          <div className="mx-3 mt-4 rounded-xl border border-sidebar-border bg-white/[0.04] p-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand-soft">
                {RoleIcon ? <RoleIcon className="size-4" aria-hidden="true" /> : null}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-sidebar-foreground">
                  {user?.nombre || menu.label}
                </p>
                <p className="truncate text-[11px] text-sidebar-foreground/55">
                  {menu.label} · {menu.description}
                </p>
              </div>
            </div>
          </div>

          <nav
            aria-label="Navegación del panel"
            className="mt-1 flex-1 overflow-y-auto px-3 pb-4"
          >
            <GroupLabel>General</GroupLabel>
            <div className="space-y-1">
              {menu.items
                .filter((item) => item.end)
                .map((item) => (
                  <NavItem key={item.to} item={item} onNavigate={handleNavigate} />
                ))}
            </div>

            <GroupLabel>{menu.section}</GroupLabel>
            <div className="space-y-1">
              {menu.items
                .filter((item) => !item.end)
                .map((item) => (
                  <NavItem key={item.to} item={item} onNavigate={handleNavigate} />
                ))}
            </div>
          </nav>
        </>
      ) : (
        <div className="flex-1 px-5 py-6">
          <p className="text-sm text-sidebar-foreground/70">
            Tu cuenta no tiene un panel asignado. Cierra sesión y contacta al administrador.
          </p>
        </div>
      )}

      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <Avatar className="size-9 border border-white/15">
            <AvatarFallback className="bg-white/10 text-[11px] font-semibold text-sidebar-foreground">
              {initials(user?.nombre)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium leading-tight text-sidebar-foreground">
              {user?.nombre || "Usuario"}
            </p>
            <p className="truncate text-[11px] text-sidebar-foreground/55">
              {user?.email || menu?.label || "Sin correo"}
            </p>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            onClick={() => {
              onOpenAjustes?.();
              onNavigate?.();
            }}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-sidebar-border bg-white/[0.04] px-3 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-white/[0.08]"
          >
            <Settings className="size-4" aria-hidden="true" />
            Mi cuenta
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-sidebar-border text-sidebar-foreground/75 transition-colors hover:bg-white/[0.08] hover:text-sidebar-foreground"
          >
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default NavbarDashboard;
