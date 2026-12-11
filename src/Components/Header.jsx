import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config/api";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import NotificationsBell from "./notifications/NotificationsBell";
import NotificationsPanel from "./notifications/NotificationsPanel";
import DeliveryConfirmDialog from "./notifications/DeliveryConfirmDialog";
import { useClientNotifications } from "../notifications/useClientNotifications";

const CLIENT_ROLE = 0;
const PRIMARY_CATEGORIES_COUNT = 3;

const SECTION_ICONS = {
  desayuno: `<path d="m19,22H5c-1.1,0-2-.9-2-2v-10.68c-.6-.75-.95-1.66-1-2.62-.05-1.14.36-2.22,1.15-3.05,1.02-1.07,2.59-1.66,4.42-1.66h9.73c1.29,0,2.55.54,3.45,1.48.85.89,1.29,2.04,1.24,3.23h0c-.04.96-.39,1.87-1,2.62v10.68c0,1.1-.9,2-2,2ZM7.58,4c-1.28,0-2.34.37-2.98,1.04-.42.44-.63.98-.6,1.58.03.61.28,1.19.71,1.63.18.19.28.44.28.7v11.06h14v-11.06c0-.26.1-.51.28-.7.43-.44.69-1.02.71-1.63h0c.03-.64-.21-1.26-.68-1.75-.52-.55-1.25-.86-2-.86H7.58Z"/><path d="M12 7A1 1 0 1 0 12 9 1 1 0 1 0 12 7z"/><path d="M15.5 10A.5.5 0 1 0 15.5 11 .5.5 0 1 0 15.5 10z"/><path d="M16 6A1 1 0 1 0 16 8 1 1 0 1 0 16 6z">`,
  desayunos: `<path d="m19,22H5c-1.1,0-2-.9-2-2v-10.68c-.6-.75-.95-1.66-1-2.62-.05-1.14.36-2.22,1.15-3.05,1.02-1.07,2.59-1.66,4.42-1.66h9.73c1.29,0,2.55.54,3.45,1.48.85.89,1.29,2.04,1.24,3.23h0c-.04.96-.39,1.87-1,2.62v10.68c0,1.1-.9,2-2,2ZM7.58,4c-1.28,0-2.34.37-2.98,1.04-.42.44-.63.98-.6,1.58.03.61.28,1.19.71,1.63.18.19.28.44.28.7v11.06h14v-11.06c0-.26.1-.51.28-.7.43-.44.69-1.02.71-1.63h0c.03-.64-.21-1.26-.68-1.75-.52-.55-1.25-.86-2-.86H7.58Z"/><path d="M12 7A1 1 0 1 0 12 9 1 1 0 1 0 12 7z"/><path d="M15.5 10A.5.5 0 1 0 15.5 11 .5.5 0 1 0 15.5 10z"/><path d="M16 6A1 1 0 1 0 16 8 1 1 0 1 0 16 6z">`,
  almuerzo: `<path d="m14,2h-2v7h-2V2h-2v7h-2V2h-2v8c0,1.65,1.35,3,3,3h1v9h2v-9h1c1.65,0,3-1.35,3-3V2Z"/><path d="m17,13h1v9h2V3c0-.55-.45-1-1-1-1.65,0-3,1.35-3,3v7c0,.55.45,1,1,1Z">`,
  almuerzos: `<path d="m14,2h-2v7h-2V2h-2v7h-2V2h-2v8c0,1.65,1.35,3,3,3h1v9h2v-9h1c1.65,0,3-1.35,3-3V2Z"/><path d="m17,13h1v9h2V3c0-.55-.45-1-1-1-1.65,0-3,1.35-3,3v7c0,.55.45,1,1,1Z">`,
  "comida rapida": `<path d="m16,2h-8c-3.31,0-6,2.69-6,6,0,.55.45,1,1,1h18c.55,0,1-.45,1-1,0-3.31-2.69-6-6-6ZM4.13,7c.45-1.72,2.01-3,3.87-3h8c1.86,0,3.43,1.28,3.87,3H4.13Z"/><path d="m21,15H3c-.55,0-1,.45-1,1,0,3.31,2.69,6,6,6h8c3.31,0,6-2.69,6-6,0-.55-.45-1-1-1Zm-5,5h-8c-1.86,0-3.43-1.28-3.87-3h15.75c-.45,1.72-2.01,3-3.87,3Z"/><path d="m17,10c-1.6,0-2.45.68-3.12,1.22-.59.47-.98.78-1.88.78s-1.29-.31-1.88-.78c-.68-.54-1.52-1.22-3.13-1.22s-2.45.68-3.13,1.22c-.59.47-.98.78-1.88.78v2c1.6,0,2.45-.68,3.13-1.22.59-.47.98-.78,1.88-.78s1.29.31,1.88.78c.68.54,1.52,1.22,3.13,1.22s2.45-.68,3.12-1.22c.59-.47.98-.78,1.87-.78s1.29.31,1.87.78c.68.54,1.52,1.22,3.12,1.22v-2c-.9,0-1.29-.31-1.87-.78-.68-.54-1.52-1.22-3.12-1.22Z"></path>`,
  "comida rápida": `<path d="m16,2h-8c-3.31,0-6,2.69-6,6,0,.55.45,1,1,1h18c.55,0,1-.45,1-1,0-3.31-2.69-6-6-6ZM4.13,7c.45-1.72,2.01-3,3.87-3h8c1.86,0,3.43,1.28,3.87,3H4.13Z"/><path d="m21,15H3c-.55,0-1,.45-1,1,0,3.31,2.69,6,6,6h8c3.31,0,6-2.69,6-6,0-.55-.45-1-1-1Zm-5,5h-8c-1.86,0-3.43-1.28-3.87-3h15.75c-.45,1.72-2.01,3-3.87,3Z"/><path d="m17,10c-1.6,0-2.45.68-3.12,1.22-.59.47-.98.78-1.88.78s-1.29-.31-1.88-.78c-.68-.54-1.52-1.22-3.13-1.22s-2.45.68-3.13,1.22c-.59.47-.98.78-1.88.78v2c1.6,0,2.45-.68,3.13-1.22.59-.47.98-.78,1.88-.78s1.29.31,1.88.78c.68.54,1.52,1.22,3.13,1.22s2.45-.68,3.12-1.22c.59-.47.98-.78,1.87-.78s1.29.31,1.87.78c.68.54,1.52,1.22,3.12,1.22v-2c-.9,0-1.29-.31-1.87-.78-.68-.54-1.52-1.22-3.12-1.22Z"></path>`,
};

const FAVORITES_ICON = `<path fill-rule="evenodd" clip-rule="evenodd" d="M8.55284 3.00012C7.93598 3.00012 7.23841 3.06514 6.57209 3.29224C2.55494 4.60387 1.26341 8.894 2.39877 12.43L2.40354 12.4448L2.40877 12.4595C3.03435 14.2174 4.04226 15.8127 5.35336 17.1249L5.36091 17.1324L5.36862 17.1398C7.23782 18.9323 9.27254 20.4953 11.4756 21.8515L11.9934 22.1703L12.5147 21.8573C14.7226 20.5315 16.7964 18.9254 18.6432 17.1474L18.649 17.1419L18.6547 17.1362C19.9771 15.8215 20.9851 14.2144 21.6015 12.4549L21.6066 12.4402L21.6113 12.4253C22.7251 8.89703 21.4401 4.60176 17.4507 3.30948C16.7976 3.09221 16.1236 3.00012 15.4648 3.00012C13.9828 3.00011 12.8858 3.62064 12.0004 4.25309C11.1219 3.62545 10.0176 3.00012 8.55284 3.00012Z" fill="#FFFFF">`;

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const formatCategoryLabel = (name) => {
  const clean = String(name || "").trim();
  if (!clean) return "";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const Header = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  const rawRole = user?.role ?? user?.rol;
  const userRole = rawRole !== undefined && rawRole !== null ? Number(rawRole) : null;
  const canUseClientNotifications = Boolean(
    isAuthenticated && user && userRole === CLIENT_ROLE
  );

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [categories, setCategories] = useState([]);
  const [cascadeOpen, setCascadeOpen] = useState(false);
  const [mobileCascadeOpen, setMobileCascadeOpen] = useState(false);

  const cascadeRef = useRef(null);

  const handleSessionExpired = useCallback(() => {
    logout();
    setNotificationsOpen(false);
    setConfirmTarget(null);
  }, [logout]);

  const notifications = useClientNotifications({
    enabled: canUseClientNotifications,
    onUnauthorized: handleSessionExpired,
  });

  useEffect(() => {
    const controller = new AbortController();

    const loadCategories = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/categories?action=get_all`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) return;
        setCategories(normalizeList(data));
      } catch (err) {
        if (err.name !== "AbortError") {
          // Conserva estructura base si falla la petición
        }
      }
    };

    loadCategories();

    return () => controller.abort();
  }, []);

  const dbCategoryLinks = useMemo(() => {
    return categories
      .map((category) => {
        const rawName = String(category?.nombre_categoria || "").trim();
        const label = formatCategoryLabel(rawName);
        if (!rawName || !label) return null;

        const keyLower = rawName.toLowerCase();
        return {
          key: `cat-${category.category_id ?? rawName}`,
          label,
          to: `/menu?categoria=${encodeURIComponent(rawName)}`,
          svg: SECTION_ICONS[keyLower] || "",
        };
      })
      .filter(Boolean);
  }, [categories]);

  const primaryCategories = dbCategoryLinks.slice(0, PRIMARY_CATEGORIES_COUNT);
  const extraCategories = dbCategoryLinks.slice(PRIMARY_CATEGORIES_COUNT);

  const navItems = useMemo(
    () => [
      { to: "/", label: "Inicio", svg: "" },
      ...primaryCategories,
      { to: "/favoritos", label: "Favoritos", svg: FAVORITES_ICON },
    ],
    [primaryCategories]
  );

  const [MenuisOpen, setMenuIsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const userMenuRef = useRef(null);

  const toggleMenu = () => setMenuIsOpen((prev) => !prev);
  const toggleUserMenu = () => setUserMenuOpen((prev) => !prev);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (MenuisOpen && menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuIsOpen(false);
        setMobileCascadeOpen(false);
      }
      if (userMenuOpen && userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (cascadeOpen && cascadeRef.current && !cascadeRef.current.contains(event.target)) {
        setCascadeOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [MenuisOpen, userMenuOpen, cascadeOpen]);

  useEffect(() => {
    const handleScroll = () => {
      if (MenuisOpen) {
        setMenuIsOpen(false);
        setMobileCascadeOpen(false);
      }
      if (userMenuOpen) setUserMenuOpen(false);
      if (cascadeOpen) setCascadeOpen(false);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [MenuisOpen, userMenuOpen, cascadeOpen]);

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    setMenuIsOpen(false);
    setCascadeOpen(false);
    setMobileCascadeOpen(false);
    setNotificationsOpen(false);
    setConfirmTarget(null);
    navigate("/");
  };

  const handleOpenCart = () => {
    setMenuIsOpen(false);
    setUserMenuOpen(false);
    setCascadeOpen(false);
    navigate("/carrito");
  };

  const handleOpenNotifications = () => {
    setMenuIsOpen(false);
    setUserMenuOpen(false);
    setCascadeOpen(false);
    setNotificationsOpen(true);
    notifications.refresh({ silent: true });
  };

  const handleRequestConfirm = (notification) => {
    if (!notification?.can_confirm) return;

    setConfirmTarget(notification);
    notifications.markRead(notification.notification_id);
  };

  const handleSubmitConfirmation = async (notification, decision, reason) => {
    const result = await notifications.confirmDelivery(notification.order_id, decision, reason);

    if (result.ok) {
      setConfirmTarget(null);
    }

    return result;
  };

  const handleNotificationsOpenChange = (nextOpen) => {
    setNotificationsOpen(nextOpen);
  };

  const handleConfirmDialogOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setConfirmTarget(null);
    }
  };

  return (
    <>
      <nav
        ref={menuRef}
        className="fixed top-0 left-0 right-0 z-50 bg-[var(--primario)] backdrop-blur-md shadow-lg border-b border-red-500/30"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-4 h-16 sm:h-20 lg:h-24 min-w-0">
            {/* Logo */}
            <Link
              to="/"
              className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-serif italic font-bold text-red-600 hover:text-red-500 transition-colors duration-300 shrink-0 whitespace-nowrap"
            >
              Victu&apos;s Burgers
            </Link>

            {/* Menú desktop en una sola línea */}
            <div className="hidden lg:flex flex-1 justify-center items-center min-w-0 px-2">
              <ul className="flex items-center gap-1 xl:gap-2 min-w-0">
                {navItems.map((item) => (
                  <li key={`${item.to}-${item.label}`} className="shrink-0">
                    <Link
                      to={item.to}
                      className="flex items-center whitespace-nowrap px-2.5 xl:px-3.5 py-2 text-sm xl:text-base font-medium text-[var(--letra)] hover:text-red-500 border-b-2 border-transparent hover:border-red-500 rounded-lg transition-all duration-200 group"
                    >
                      <span>{item.label}</span>
                      {item.svg !== "" && (
                        <svg
                          className="w-4 h-4 xl:w-5 xl:h-5 ml-1.5 group-hover:scale-110 transition-transform fill-current shrink-0"
                          viewBox="0 0 24 24"
                          dangerouslySetInnerHTML={{ __html: item.svg }}
                        />
                      )}
                    </Link>
                  </li>
                ))}

                {extraCategories.length > 0 && (
                  <li ref={cascadeRef} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setCascadeOpen((prev) => !prev)}
                      aria-expanded={cascadeOpen}
                      aria-haspopup="menu"
                      className="flex items-center whitespace-nowrap px-2.5 xl:px-3.5 py-2 text-sm xl:text-base font-medium text-[var(--letra)] hover:text-red-500 border-b-2 border-transparent hover:border-red-500 rounded-lg transition-all duration-200"
                    >
                      <span>Más</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        className={`ml-1 transition-transform duration-200 ${cascadeOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      >
                        <path d="M12 15.5a1 1 0 0 1-.71-.3l-4-4a1 1 0 0 1 1.42-1.42L12 13.29l3.29-3.3a1 1 0 0 1 1.42 1.42l-4 4a1 1 0 0 1-.71.29z" />
                      </svg>
                    </button>

                    {cascadeOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 top-full mt-2 w-52 max-h-72 overflow-y-auto bg-[var(--primario)]/95 backdrop-blur-md border border-white/20 rounded-2xl shadow-2xl shadow-black/50 py-2 z-50"
                      >
                        {extraCategories.map((extra) => (
                          <Link
                            key={extra.key}
                            to={extra.to}
                            role="menuitem"
                            onClick={() => setCascadeOpen(false)}
                            className="block px-4 py-2 text-sm font-medium text-[var(--letra)] hover:bg-white/10 hover:text-red-500 transition-colors"
                          >
                            {extra.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </li>
                )}
              </ul>
            </div>

            {/* Acciones escritorio: notificaciones + carrito + usuario */}
            <div className="hidden lg:flex items-center gap-2 relative shrink-0" ref={userMenuRef}>
              {canUseClientNotifications && (
                <NotificationsBell
                  unreadCount={notifications.model.unread_count}
                  open={notificationsOpen}
                  onClick={handleOpenNotifications}
                />
              )}

              {isAuthenticated && user && (
                <button
                  type="button"
                  onClick={handleOpenCart}
                  className="relative p-2 rounded-full text-white hover:text-[var(--segundario)] transition-colors duration-200 shrink-0"
                  title="Ver Carrito"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M7 4h-2l-1 2h-2v2h2l3.6 7.59-1.35 2.45c-.16.29-.25.63-.25.96 0 1.1.9 2 2 2h12v-2h-12l1.1-2h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.3.12-.47 0-.55-.45-1-1-1h-14zm0 14c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm11 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                  </svg>
                  {totalItems > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-[11px] text-white min-w-4 h-4 px-1 flex items-center justify-center rounded-full font-bold">
                      {totalItems}
                    </span>
                  )}
                </button>
              )}

              {isAuthenticated && user ? (
                <>
                  <button
                    type="button"
                    onClick={toggleUserMenu}
                    className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full hover:bg-white/20 transition-colors duration-200 cursor-pointer shrink-0"
                  >
                    <span className="text-white font-semibold text-sm truncate max-w-[110px]">
                      {user.nombre || user.email}
                    </span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 24 24" className={`text-white transition-transform duration-200 ${userMenuOpen ? "rotate-180" : ""}`}>
                      <path d="M12 15.5a1 1 0 0 1-.71-.3l-4-4a1 1 0 0 1 1.42-1.42L12 13.29l3.29-3.3a1 1 0 0 1 1.42 1.42l-4 4a1 1 0 0 1-.71.29z" />
                    </svg>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute top-full right-0 mt-2 w-52 bg-[var(--primario)]/95 backdrop-blur-md border border-white/20 rounded-2xl shadow-2xl shadow-black/50 py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-white/10">
                        <p className="text-white/90 font-semibold text-sm truncate">{user.nombre || user.email}</p>
                        <p className="text-white/60 text-xs mt-0.5 truncate">{user.email}</p>
                      </div>
                      <div className="py-1 text-sm">
                        <button
                          type="button"
                          onClick={() => { setUserMenuOpen(false); navigate("/ajustes"); }}
                          className="w-full text-left px-4 py-2.5 text-white/90 hover:bg-white/10 hover:text-white transition-colors"
                        >
                          Ajustes
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full text-left px-4 py-2.5 text-red-300 hover:bg-red-500/20 hover:text-red-100 transition-colors"
                        >
                          Cerrar Sesión
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  className="text-[var(--letra)] hover:text-[var(--segundario)] p-2 rounded-full transition-colors duration-200 whitespace-nowrap shrink-0"
                  title="Iniciar Sesión"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5m0-8c1.65 0 3 1.35 3 3s-1.35 3-3 3-3-1.35-3-3 1.35-3 3-3M4 22h16c.55 0 1-.45 1-1v-1c0-3.86-3.14-7-7-7h-4c-3.86 0-7 3.14-7 7v1c0 .55.45 1 1 1m6-7h4c2.76 0 5 2.24 5 5H5c0-2.76 2.24-5 5-5"></path>
                  </svg>
                </Link>
              )}
            </div>

            {/* Mobile: notificaciones + carrito/login + hamburguesa en fila compacta */}
            <div className="flex lg:hidden items-center gap-1 sm:gap-2 shrink-0">
              {canUseClientNotifications && (
                <NotificationsBell
                  unreadCount={notifications.model.unread_count}
                  open={notificationsOpen}
                  onClick={handleOpenNotifications}
                />
              )}

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleOpenCart}
                  className="relative p-2 rounded-full text-white hover:text-[var(--segundario)] transition-colors duration-200 shrink-0"
                  title="Ver Carrito"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M7 4h-2l-1 2h-2v2h2l3.6 7.59-1.35 2.45c-.16.29-.25.63-.25.96 0 1.1.9 2 2 2h12v-2h-12l1.1-2h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.3.12-.47 0-.55-.45-1-1-1h-14zm0 14c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm11 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                  </svg>
                  {totalItems > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-[11px] text-white min-w-4 h-4 px-1 flex items-center justify-center rounded-full font-bold">
                      {totalItems}
                    </span>
                  )}
                </button>
              )}

              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="text-[var(--letra)] hover:text-[var(--segundario)] p-2 rounded-full transition-colors duration-200 shrink-0"
                  title="Iniciar Sesión"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5m0-8c1.65 0 3 1.35 3 3s-1.35 3-3 3-3-1.35-3-3 1.35-3 3-3M4 22h16c.55 0 1-.45 1-1v-1c0-3.86-3.14-7-7-7h-4c-3.86 0-7 3.14-7 7v1c0 .55.45 1 1 1m6-7h4c2.76 0 5 2.24 5 5H5c0-2.76 2.24-5 5-5"></path>
                  </svg>
                </Link>
              )}

              <button
                type="button"
                className="p-2 rounded-md transition-colors duration-200 text-white hover:text-red-400 shrink-0"
                onClick={toggleMenu}
                aria-label="Toggle navigation"
                aria-expanded={MenuisOpen}
              >
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    className={`${MenuisOpen ? "hidden" : ""}`}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    className={`${MenuisOpen ? "" : "hidden"}`}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>

          {/* Menú móvil desplegable */}
          <div
            className={`lg:hidden overflow-hidden transition-all duration-300 ease-in-out ${
              MenuisOpen
                ? "max-h-[80vh] overflow-y-auto opacity-100 visible pb-4"
                : "max-h-0 opacity-0 invisible"
            }`}
          >
            <div className="bg-[var(--primario)] border-t border-red-500/30 pt-3 pb-4 rounded-b-2xl">
              {isAuthenticated && user && (
                <div className="px-4 mb-3 pb-3 border-b border-white/15">
                  <p className="text-white font-semibold text-base truncate">{user.nombre || user.email}</p>
                  <p className="text-xs text-white/70 truncate">{user.email}</p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setMenuIsOpen(false); setMobileCascadeOpen(false); navigate("/ajustes"); }}
                      className="flex-1 bg-white/10 text-white px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-white/20 transition"
                    >
                      Ajustes
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex-1 bg-red-500/20 text-red-100 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-red-500/30 transition"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              )}

              <ul className="space-y-1 px-3">
                {navItems.map((item) => (
                  <li key={`${item.to}-${item.label}`}>
                    <Link
                      to={item.to}
                      className="flex justify-center items-center py-2.5 px-4 text-base font-medium text-[var(--letra)] hover:bg-red-600/20 rounded-xl transition-colors duration-200"
                      onClick={() => {
                        setMenuIsOpen(false);
                        setMobileCascadeOpen(false);
                      }}
                    >
                      <span>{item.label}</span>
                      {item.svg !== "" && (
                        <svg
                          className="w-5 h-5 ml-2.5 fill-current shrink-0"
                          viewBox="0 0 24 24"
                          dangerouslySetInnerHTML={{ __html: item.svg }}
                        />
                      )}
                    </Link>
                  </li>
                ))}

                {extraCategories.length > 0 && (
                  <li className="pt-1">
                    <button
                      type="button"
                      onClick={() => setMobileCascadeOpen((prev) => !prev)}
                      aria-expanded={mobileCascadeOpen}
                      className="w-full flex justify-center items-center py-2.5 px-4 text-base font-medium text-[var(--letra)] hover:bg-red-600/20 rounded-xl transition-colors duration-200"
                    >
                      <span>Más categorías</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        className={`ml-1.5 transition-transform duration-200 ${mobileCascadeOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      >
                        <path d="M12 15.5a1 1 0 0 1-.71-.3l-4-4a1 1 0 0 1 1.42-1.42L12 13.29l3.29-3.3a1 1 0 0 1 1.42 1.42l-4 4a1 1 0 0 1-.71.29z" />
                      </svg>
                    </button>

                    {mobileCascadeOpen && (
                      <div className="mt-1 space-y-1 border-l-2 border-red-500/40 ml-6 pl-3">
                        {extraCategories.map((extra) => (
                          <Link
                            key={extra.key}
                            to={extra.to}
                            className="block py-2 px-3 text-sm text-[var(--letra)] hover:bg-red-600/20 rounded-xl transition-colors duration-200"
                            onClick={() => {
                              setMobileCascadeOpen(false);
                              setMenuIsOpen(false);
                            }}
                          >
                            {extra.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </nav>

      {canUseClientNotifications && (
        <>
          <NotificationsPanel
            open={notificationsOpen}
            onOpenChange={handleNotificationsOpenChange}
            model={notifications.model}
            loading={notifications.loading}
            error={notifications.error}
            stale={notifications.stale}
            onMarkRead={notifications.markRead}
            onClearHistory={notifications.clearHistory}
            onRequestConfirm={handleRequestConfirm}
          />
          {confirmTarget && (
            <DeliveryConfirmDialog
              notification={confirmTarget}
              onOpenChange={handleConfirmDialogOpenChange}
              onSubmit={handleSubmitConfirmation}
            />
          )}
        </>
      )}

      {/* Overlay transparente para cerrar al tocar fuera (solo móvil) */}
      {MenuisOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => {
            setMenuIsOpen(false);
            setMobileCascadeOpen(false);
          }}
        />
      )}
    </>
  );
};

export default Header;