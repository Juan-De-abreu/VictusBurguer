import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  clearNotificationHistory,
  confirmDelivery as confirmDeliveryRequest,
  fetchClientNotifications,
  markNotificationRead,
} from '../api/clientNotifications';
import {
  applyClearHistory,
  applyMarkRead,
  buildNotificationsViewModel,
  computeUnreadCount,
  mergeSnapshot,
  nextBackoff,
} from './notificationLogic';

const POLL_MS = 10000;

const EMPTY_STATE = {
  data: null,
  error: null,
  stale: false,
  loading: false,
  unauthorized: false,
};

export function useClientNotifications({ enabled = true, onUnauthorized } = {}) {
  const [state, setState] = useState(EMPTY_STATE);
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const attemptRef = useRef(0);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!enabledRef.current) {
      return false;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (!silent) {
      setState((previous) => ({ ...previous, loading: !previous.data }));
    }

    try {
      const data = await fetchClientNotifications({ signal: controller.signal });
      if (controller.signal.aborted) {
        return false;
      }

      setState((previous) => ({
        ...mergeSnapshot(previous, data, null),
        loading: false,
        unauthorized: false,
      }));
      attemptRef.current = 0;
      return true;
    } catch (error) {
      if (controller.signal.aborted || error?.name === 'AbortError') {
        return false;
      }

      const unauthorized = [401, 403].includes(Number(error?.status));

      setState((previous) => ({
        ...mergeSnapshot(previous, null, error),
        loading: false,
        unauthorized,
      }));
      if (unauthorized) {
        onUnauthorizedRef.current?.();
      }
      attemptRef.current += 1;
      return false;
    }
  }, []);

  const scheduleNextRef = useRef(() => {});

  const scheduleNext = useCallback((delay) => {
    clearTimer();
    timerRef.current = setTimeout(async () => {
      if (!enabledRef.current) {
        return;
      }

      if (document.visibilityState !== 'visible') {
        scheduleNextRef.current(POLL_MS);
        return;
      }

      const ok = await refresh({ silent: true });
      if (!enabledRef.current) {
        return;
      }
      scheduleNextRef.current(
        ok ? POLL_MS : nextBackoff(Math.max(0, attemptRef.current - 1)) * 1000,
      );
    }, Math.max(0, delay));
  }, [clearTimer, refresh]);

  scheduleNextRef.current = scheduleNext;

  useEffect(() => {
    if (!enabled) {
      clearTimer();
      abortRef.current?.abort();
      setState(EMPTY_STATE);
      return undefined;
    }

    let cancelled = false;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refresh({ silent: true }).then((ok) => {
          if (!cancelled && enabledRef.current) {
            scheduleNextRef.current(
              ok ? POLL_MS : nextBackoff(Math.max(0, attemptRef.current - 1)) * 1000,
            );
          }
        });
      } else {
        clearTimer();
      }
    };

    refresh().then((ok) => {
      if (!cancelled && enabledRef.current) {
        scheduleNextRef.current(
          ok ? POLL_MS : nextBackoff(Math.max(0, attemptRef.current - 1)) * 1000,
        );
      }
    });

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      clearTimer();
      abortRef.current?.abort();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, refresh, clearTimer]);

  const markRead = useCallback(async (notificationId) => {
    setState((previous) => {
      if (!previous.data) {
        return previous;
      }
      const notifications = applyMarkRead(previous.data.notifications, notificationId);
      return {
        ...previous,
        data: {
          ...previous.data,
          notifications,
          unread_count: computeUnreadCount(notifications),
        },
        error: null,
      };
    });

    try {
      const data = await markNotificationRead(notificationId);
      setState((previous) => {
        if (!previous.data) {
          return previous;
        }
        return {
          ...previous,
          data: {
            ...previous.data,
            unread_count: Number(data?.unread_count ?? computeUnreadCount(previous.data.notifications)),
          },
          error: null,
        };
      });
      return true;
    } catch (error) {
      setState((previous) => ({ ...previous, error: error?.message || 'No pudimos completar la acción' }));
      return false;
    }
  }, []);

  const clearHistory = useCallback(async () => {
    setState((previous) => {
      if (!previous.data) {
        return previous;
      }
      const notifications = applyClearHistory(previous.data.notifications);
      return {
        ...previous,
        data: {
          ...previous.data,
          notifications,
          unread_count: computeUnreadCount(notifications),
        },
        error: null,
      };
    });

    try {
      const data = await clearNotificationHistory();
      setState((previous) => {
        if (!previous.data) {
          return previous;
        }
        return {
          ...previous,
          data: {
            ...previous.data,
            unread_count: Number(data?.unread_count ?? computeUnreadCount(previous.data.notifications)),
          },
          error: null,
        };
      });
      return true;
    } catch (error) {
      setState((previous) => ({ ...previous, error: error.message }));
      return false;
    }
  }, []);

  const confirmDelivery = useCallback(async (orderId, decision, reason = '') => {
    try {
      const data = await confirmDeliveryRequest(orderId, decision, reason);
      setState((previous) => {
        if (!previous.data) {
          return previous;
        }

        const notifications = (previous.data.notifications || []).map((notification) => (
          Number(notification.order_id) === Number(orderId)
            && notification.type === 'delivery_pending_confirm'
            ? {
                ...notification,
                is_read: 1,
                client_delivery_status: data.client_delivery_status,
              }
            : notification
        ));

        const delivery = (previous.data.delivery || []).map((item) => (
          Number(item.order_id) === Number(orderId)
            ? {
                ...item,
                client_delivery_status: data.client_delivery_status,
                client_confirmed_at: data.client_confirmed_at,
                can_confirm: false,
              }
            : item
        ));

        const orders = (previous.data.orders || []).map((order) => (
          Number(order.order_id) === Number(orderId)
            ? {
                ...order,
                client_delivery_status: data.client_delivery_status,
                client_confirmed_at: data.client_confirmed_at,
              }
            : order
        ));

        return {
          ...previous,
          data: {
            ...previous.data,
            notifications,
            delivery,
            orders,
            unread_count: computeUnreadCount(notifications),
          },
          error: null,
        };
      });

      return { ok: true, data };
    } catch (error) {
      setState((previous) => ({ ...previous, error: error.message }));
      return { ok: false, error: error.message };
    }
  }, []);

  const model = useMemo(
    () => buildNotificationsViewModel(state.data || {}, new Date()),
    [state.data],
  );

  return {
    snapshot: state.data,
    model,
    loading: state.loading,
    error: state.error,
    stale: state.stale,
    unauthorized: state.unauthorized,
    refresh,
    markRead,
    clearHistory,
    confirmDelivery,
  };
}
