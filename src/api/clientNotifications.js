import { API_BASE_URL } from '../config/api';

const REQUEST_TIMEOUT_MS = 12000;

export class ClientNotificationsError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = 'ClientNotificationsError';
    this.status = status;
    this.payload = payload;
  }
}

async function request(path, { method = 'GET', body = null, signal = null } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const abortFromCaller = () => controller.abort();

  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', abortFromCaller, { once: true });
    }
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const raw = await response.text();
    let payload = {};
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      payload = {};
    }

    if (!response.ok || payload.success === false) {
      throw new ClientNotificationsError(
        payload.error || `Error HTTP ${response.status}`,
        response.status,
        payload,
      );
    }

    return payload.data ?? payload;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ClientNotificationsError('La solicitud tardó demasiado', 0, null);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    if (signal) {
      signal.removeEventListener('abort', abortFromCaller);
    }
  }
}

export function fetchClientNotifications({ signal } = {}) {
  return request('/client_notifications', { signal });
}

export function markNotificationRead(notificationId) {
  return request('/client_notifications', {
    method: 'POST',
    body: { action: 'mark_read', notification_id: notificationId },
  });
}

export function clearNotificationHistory() {
  return request('/client_notifications', {
    method: 'POST',
    body: { action: 'clear_history' },
  });
}

export function confirmDelivery(orderId, decision, reason = '') {
  return request('/client_delivery_confirmation', {
    method: 'POST',
    body: {
      order_id: orderId,
      decision,
      reason: reason.trim(),
    },
  });
}
