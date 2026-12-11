import { Bell } from 'lucide-react';

export function NotificationsBell({ unreadCount = 0, open = false, onClick, buttonRef }) {
  const count = Math.max(0, Number(unreadCount) || 0);
  const label = count > 0
    ? `Notificaciones, ${count} aviso${count === 1 ? '' : 's'} sin leer`
    : 'Notificaciones, sin avisos sin leer';

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      className="relative rounded-full p-2 text-white transition-all duration-300 hover:scale-110 hover:text-[var(--segundario)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--segundario)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--primario)]"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls="client-notifications-panel"
      title="Notificaciones"
    >
      <Bell size={28} strokeWidth={2} aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-1 -top-1 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-none text-white"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
      <span className="sr-only" aria-live="polite">
        {count > 0 ? `${count} aviso${count === 1 ? '' : 's'} sin leer` : 'Sin avisos sin leer'}
      </span>
    </button>
  );
}

export default NotificationsBell;
