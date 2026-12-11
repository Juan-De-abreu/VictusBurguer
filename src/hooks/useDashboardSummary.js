import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL } from "../config/api";
import { getMonthRange, minutesSince } from "../lib/format";

const fetchJson = async (url, signal) => {
  const response = await fetch(url, { signal });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    throw new Error(data?.error || `No se pudo cargar (${response.status})`);
  }
  return data;
};

const safe = async (promise) => {
  try {
    return { data: await promise, error: null };
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    return { data: null, error: error?.message || "Error de red" };
  }
};

const emptyCurrency = () => ({
  USD: { collected: 0, pending: 0, expenses: 0 },
  VES: { collected: 0, pending: 0, expenses: 0 },
});

const summarizeRecords = (rows = []) => {
  const totals = emptyCurrency();

  rows.forEach((row) => {
    const currency = row.currency === "VES" ? "VES" : "USD";
    const amount = Number(row.total || 0);
    const status = String(row.payment_status || "").toLowerCase();

    if (row.source_type === "income") {
      if (status === "pagada") totals[currency].collected += amount;
      else if (status === "pendiente") totals[currency].pending += amount;
    } else if (row.source_type === "expense" && !["anulada", "rechazada"].includes(status)) {
      totals[currency].expenses += amount;
    }
  });

  return {
    totals,
    balance: {
      USD: totals.USD.collected - totals.USD.expenses,
      VES: totals.VES.collected - totals.VES.expenses,
    },
  };
};

const sortByDateDesc = (rows = []) =>
  [...rows].sort((a, b) => {
    const first = new Date(String(a.record_date || a.created_at || "").replace(" ", "T")).getTime();
    const second = new Date(String(b.record_date || b.created_at || "").replace(" ", "T")).getTime();
    return (Number.isNaN(second) ? 0 : second) - (Number.isNaN(first) ? 0 : first);
  });

/**
 * Resumen por rol para la portada del panel.
 * Usa `allSettled` para que un endpoint caído no invente ceros: deja `null`
 * y la UI muestra "—" o el aviso de datos parciales.
 */
export function useDashboardSummary(role, user) {
  const [state, setState] = useState({
    loading: true,
    error: "",
    partialError: "",
    data: null,
  });
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const userId = user?.user_id ?? user?.id ?? 0;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const load = async () => {
      setState((previous) => ({ ...previous, loading: true, error: "", partialError: "" }));

      try {
        if (role === 3 || role === 4) {
          const { from, to } = getMonthRange();
          const query = new URLSearchParams({ date_from: from, date_to: to });

          const [records, critical, top] = await Promise.all([
            safe(fetchJson(`${API_BASE_URL}/dashboard_records?${query.toString()}`, signal)),
            safe(fetchJson(`${API_BASE_URL}/inventory_critical`, signal)),
            safe(fetchJson(`${API_BASE_URL}/top_products`, signal)),
          ]);

          if (signal.aborted) return;

          const errors = [records, critical, top].filter((result) => result.error);
          if (errors.length === 3) {
            throw new Error(errors[0].error);
          }

          const rows = records.data?.data ?? [];
          const { totals, balance } = summarizeRecords(rows);

          setState({
            loading: false,
            error: "",
            partialError: errors.length
              ? "Algunos datos no se pudieron cargar. El resto está actualizado."
              : "",
            data: {
              kind: "finanzas",
              rows: sortByDateDesc(rows),
              totals,
              balance,
              critical: critical.data?.data ?? null,
              top: top.data?.data ?? null,
              range: { from, to },
            },
          });
          return;
        }

        if (role === 2) {
          const chefId = Number(userId || 0);
          const mineUrl =
            chefId > 0
              ? `${API_BASE_URL}/chef_orders?action=mine&chef_user_id=${chefId}`
              : null;

          const [pending, mine, low] = await Promise.all([
            safe(fetchJson(`${API_BASE_URL}/chef_orders?action=pending`, signal)),
            mineUrl
              ? safe(fetchJson(mineUrl, signal))
              : Promise.resolve({ data: null, error: chefId > 0 ? "" : "Sin usuario de cocina" }),
            safe(fetchJson(`${API_BASE_URL}/inventory?status=low`, signal)),
          ]);

          if (signal.aborted) return;

          const lowItems = low.data?.data ?? null;
          const mineOrders = mine.data?.data ?? [];
          const errors = [pending, mine, low].filter((result) => result.error);
          if (errors.length === 3) {
            throw new Error(errors[0].error);
          }

          setState({
            loading: false,
            error: "",
            partialError: errors.length
              ? "Algunos datos no se pudieron cargar. El resto está actualizado."
              : "",
            data: {
              kind: "cocina",
              pending: pending.data?.data ?? null,
              mine: mine.data ? mineOrders : null,
              delayed: mine.data
                ? mineOrders.filter(
                    (order) =>
                      order.kitchen_status === "en_cocina" &&
                      minutesSince(order.assigned_at) > 20
                  ).length
                : null,
              low: lowItems,
            },
          });
          return;
        }

        if (signal.aborted) return;
        setState({
          loading: false,
          error: "",
          partialError: "",
          data: { kind: "reparto" },
        });
      } catch (error) {
        if (error?.name === "AbortError") return;
        setState({
          loading: false,
          error: error?.message || "No se pudo cargar el panel",
          partialError: "",
          data: null,
        });
      }
    };

    load();

    return () => controller.abort();
  }, [role, userId, reloadKey]);

  return { ...state, reload };
}
