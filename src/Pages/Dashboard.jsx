import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { CalendarDays, Menu, X } from "lucide-react";
import NavbarDashboard from "../Components/NavbarDashboard";
import FooterPersonal from "../Components/FooterPersonal";
import AjustesModal from "./Dashboard/AjustesPersonal";
import { useAuth } from "../contexts/AuthContext";
import { findCurrentItem, getDashboardMenu } from "../config/dashboardMenu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/Components/ui/breadcrumb";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/Components/ui/sheet";
import { Button } from "@/Components/ui/button";

const todayLabel = new Intl.DateTimeFormat("es-VE", {
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(new Date());

const Dashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [ajustesModalOpen, setAjustesModalOpen] = useState(false);

  const menu = getDashboardMenu(user?.role ?? user?.rol);
  const current = findCurrentItem(menu, location.pathname);
  const currentLabel = current?.label ?? "Panel";

  useEffect(() => {
    const previous = document.title;
    document.title = `${currentLabel} · Panel | Victus Burguer`;
    return () => {
      document.title = previous;
    };
  }, [currentLabel]);

  return (
    <div className="dashboard-shell">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <div className="lg:pl-[272px]">
        <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block lg:w-[272px]">
          <NavbarDashboard
            onNavigate={() => setMobileOpen(false)}
            onOpenAjustes={() => setAjustesModalOpen(true)}
          />
        </div>

        <div className="flex min-h-dvh flex-col">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
            <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="-ml-2 lg:hidden"
                aria-label="Abrir menú de navegación"
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>

              <Breadcrumb className="min-w-0">
                <BreadcrumbList className="flex-nowrap">
                  <BreadcrumbItem className="hidden sm:inline-flex">
                    <BreadcrumbLink asChild>
                      <Link to="/dashboard">Panel</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden sm:block" />
                  <BreadcrumbItem className="min-w-0">
                    <BreadcrumbPage className="truncate">{currentLabel}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>

              <div className="ml-auto hidden items-center gap-2 rounded-full border border-border/80 bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground md:flex">
                <CalendarDays className="size-3.5 text-brand-soft" aria-hidden="true" />
                <span className="first-letter:uppercase">{todayLabel}</span>
              </div>
            </div>
          </header>

          <main id="contenido" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-[1440px]">
              <Outlet />
            </div>
          </main>

          <FooterPersonal />
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[300px] max-w-[85vw] gap-0 border-0 bg-sidebar p-0 text-sidebar-foreground shadow-2xl"
        >
          <SheetTitle className="sr-only">Menú del panel</SheetTitle>
          <SheetDescription className="sr-only">
            Navegación principal del panel interno de Victus Burguer.
          </SheetDescription>
          <SheetClose className="absolute right-3 top-3 z-10 inline-flex size-8 items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-white/10 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-white/40">
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">Cerrar menú</span>
          </SheetClose>
          <NavbarDashboard
            onNavigate={() => setMobileOpen(false)}
            onOpenAjustes={() => setAjustesModalOpen(true)}
          />
        </SheetContent>
      </Sheet>

      <AjustesModal isOpen={ajustesModalOpen} onClose={() => setAjustesModalOpen(false)} />
    </div>
  );
};

export default Dashboard;
