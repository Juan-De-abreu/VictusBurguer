import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Filter,
  Receipt,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { API_BASE_URL } from "../../config/api";
import { formatDate, formatMoney, formatNumber } from "../../lib/format";
import { calculateValenciaDelivery } from "../../lib/valenciaDelivery";
import PageHeader from "../../Components/dashboard/PageHeader";
import Panel from "../../Components/dashboard/Panel";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  StatusPill,
} from "../../Components/dashboard/States";
import { Button } from "@/Components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/Components/ui/dialog";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";

const EMPTY_FILTERS = {
  orderType: "all",
  recordTypes: [],
  currencies: [],
  paymentStatuses: [],
  searchField: "",
  searchValue: "",
  dateFrom: "",
  dateTo: "",
};

const PAYMENT_STATUSES = ["pagada", "pendiente", "rechazada", "anulada"];

const TYPE_OPTIONS = [
  { key: "orders", label: "Órdenes", entity: "orders_clientes" },
  { key: "inventory", label: "Compras", entity: "orders_shop" },
  { key: "empleados", label: "Personal", entity: "payments_personal" },
  { key: "fixed_costs", label: "Costos fijos", entity: "fixed_costs" },
];

const sourceLabel = (entity) => {
  if (entity === "orders_clientes") return "Orden";
  if (entity === "payments_personal") return "Personal";
  if (entity === "orders_shop") return "Compra";
  if (entity === "fixed_costs") return "Costo fijo";
  return entity || "N/D";
};

const statusTone = (status) => {
  const value = String(status || "").toLowerCase();
  if (value === "pagada") return "success";
  if (value === "pendiente") return "warning";
  if (["anulada", "rechazada"].includes(value)) return "danger";
  return "neutral";
};

const pick = (...values) => {
  const found = values.find(
    (value) => value !== undefined && value !== null && String(value).trim() !== ""
  );
  return found ?? "N/D";
};

const getAmount = (record) => Number(record.total || record.amount || 0);
const getCurrency = (record) =>
  String(record.currency || "USD").toUpperCase() === "VES" ? "VES" : "USD";
const getRecordStatus = (record) =>
  String(record.payment_status || record.status || record.invoice_status || "pendiente").toLowerCase();
const getRecordDate = (record) =>
  record.record_date ||
  record.issue_date ||
  record.created_at ||
  record.paid_at ||
  record.due_date ||
  "";

const getClientName = (record) => {
  if (record.source_entity === "orders_clientes") {
    return record.customer_name || record.client_name || record.order_name || "N/D";
  }
  if (record.source_entity === "payments_personal") return record.employee_name || "N/D";
  if (record.source_entity === "orders_shop") {
    return record.user_nombre || record.nombre || record.supplier_name || "N/D";
  }
  if (record.source_entity === "fixed_costs") return record.cost_name || "N/D";
  return record.customer_name || record.employee_name || record.cost_name || "N/D";
};

const getDocument = (record) => {
  if (record.source_entity === "orders_clientes") {
    return record.customer_cedula || record.cedula || "N/D";
  }
  if (record.source_entity === "payments_personal") {
    return record.employee_cedula || record.cedula || "N/D";
  }
  return record.customer_cedula || record.employee_cedula || record.cedula || "N/D";
};

const getMonthBounds = (monthFrom, monthTo) => {
  if (!monthFrom || !monthTo) return { valid: false, error: "Selecciona el mes inicial y final." };
  const [y1, m1] = monthFrom.split("-").map(Number);
  const [y2, m2] = monthTo.split("-").map(Number);
  if (!y1 || !m1 || !y2 || !m2) {
    return { valid: false, error: "Formato de mes inválido." };
  }

  const startIndex = y1 * 12 + (m1 - 1);
  const endIndex = y2 * 12 + (m2 - 1);
  const monthSpan = endIndex - startIndex + 1;

  if (endIndex < startIndex || monthSpan < 1) {
    return {
      valid: false,
      error: "El intervalo debe ser de mínimo 1 mes (el mes final no puede ser anterior al inicial).",
    };
  }

  const startDate = `${String(y1).padStart(4, "0")}-${String(m1).padStart(2, "0")}-01`;
  const lastDay = new Date(y2, m2, 0).getDate();
  const endDate = `${String(y2).padStart(4, "0")}-${String(m2).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  return { valid: true, startDate, endDate, monthSpan };
};

const triggerBlobDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

const FilterChip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
      active
        ? "border-brand bg-brand text-white"
        : "border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground"
    }`}
  >
    {children}
  </button>
);

const DetailItem = ({ label, children }) => (
  <div>
    <dt className="text-[11px] text-muted-foreground">{label}</dt>
    <dd className="mt-0.5 text-sm font-medium break-words text-foreground">{children ?? "N/D"}</dd>
  </div>
);

const Facturas = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedDetails, setSelectedDetails] = useState({
    invoice: null,
    items: [],
    loading: false,
    error: "",
    extra: null,
  });
  const [savingStatusId, setSavingStatusId] = useState(null);

  const currentMonthStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }, []);

  const [monthModalOpen, setMonthModalOpen] = useState(false);
  const [monthFrom, setMonthFrom] = useState(currentMonthStr);
  const [monthTo, setMonthTo] = useState(currentMonthStr);
  const [monthError, setMonthError] = useState("");
  const [downloadingMonths, setDownloadingMonths] = useState(false);

  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.orderType !== "all") params.append("order_type", filters.orderType);
    if (filters.recordTypes.length) params.append("record_types", filters.recordTypes.join(","));
    if (filters.currencies.length) params.append("currency", filters.currencies.join(","));
    if (filters.paymentStatuses.length) params.append("payment_status", filters.paymentStatuses.join(","));
    if (filters.dateFrom) params.append("date_from", filters.dateFrom);
    if (filters.dateTo) params.append("date_to", filters.dateTo);
    if (filters.searchField && filters.searchValue) {
      params.append(filters.searchField, filters.searchValue);
    }
    return params;
  }, [filters]);

  const fetchRecords = useCallback(
    async (signal) => {
      try {
        const response = await fetch(`${API_BASE_URL}/dashboard_records?${queryParams.toString()}`, {
          signal,
          credentials: "include",
        });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) {
          throw new Error(data?.error || "No se pudieron cargar los registros");
        }
        setRecords(Array.isArray(data.data) ? data.data : []);
        setError("");
      } catch (err) {
        if (err.name === "AbortError") return;
        setRecords([]);
        setError(err.message || "Error de red");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [queryParams]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      fetchRecords(controller.signal);
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchRecords, reloadKey]);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  };

  const handleDownloadConsolidatedTablePdf = async (event) => {
    event.preventDefault();
    setMonthError("");

    const bounds = getMonthBounds(monthFrom, monthTo);
    if (!bounds.valid) {
      setMonthError(bounds.error);
      return;
    }

    const orderedRows = records
      .filter((record) => {
        const dateStr = String(getRecordDate(record)).slice(0, 10);
        if (!dateStr) return false;
        return dateStr >= bounds.startDate && dateStr <= bounds.endDate;
      })
      .sort((a, b) => {
        const da = String(getRecordDate(a));
        const db = String(getRecordDate(b));
        if (da !== db) return da.localeCompare(db);
        return Number(a.source_id || 0) - Number(b.source_id || 0);
      })
      .map((record) => ({
        source_entity: record.source_entity || "",
        source_id: Number(record.source_id || 0),
        invoice_id: Number(record.invoice_id || 0),
        date: String(getRecordDate(record)).slice(0, 10),
        type: sourceLabel(record.source_entity),
        invoice_no: pick(record.invoice_number, record.order_number, record.reference),
        control_no: pick(record.control_number, record.order_number, record.reference),
        name: getClientName(record),
        cedula: getDocument(record),
        currency: getCurrency(record),
        subtotal: Number(record.subtotal ?? getAmount(record)),
        delivery: Number(record.delivery_fee ?? 0),
        tax: Number(record.tax_total ?? 0),
        total: getAmount(record),
        status: getRecordStatus(record),
      }));

    if (orderedRows.length === 0) {
      setMonthError(`No hay facturas ni registros entre ${monthFrom} y ${monthTo}.`);
      return;
    }

    setDownloadingMonths(true);
    try {
      const response = await fetch(`${API_BASE_URL}/invoices?action=export_months_pdf`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month_from: monthFrom,
          month_to: monthTo,
          rows: orderedRows,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || "No se pudo generar el PDF consolidado");
      }

      const pdfBlob = await response.blob();
      triggerBlobDownload(pdfBlob, `Facturas_Tabla_${monthFrom}_a_${monthTo}.pdf`);

      setMonthModalOpen(false);
      setFeedback({
        type: "success",
        text: `PDF consolidado descargado con ${orderedRows.length} registros ordenados (${monthFrom} a ${monthTo}).`,
      });
    } catch (err) {
      setMonthError(err.message || "Error al generar el PDF");
    } finally {
      setDownloadingMonths(false);
    }
  };

  const fetchDetails = async (record) => {
    setSelectedDetails({ invoice: null, items: [], loading: true, error: "", extra: null });

    const getJson = async (url) => {
      const response = await fetch(url, { credentials: "include" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || `No se pudo cargar (${response.status})`);
      return data;
    };

    try {
      if (record.source_entity === "orders_clientes") {
        const [order, items] = await Promise.all([
          getJson(`${API_BASE_URL}/orders_clientes?order_id=${record.source_id}`),
          getJson(`${API_BASE_URL}/order_items_clientes?order_id=${record.source_id}`),
        ]);
        const invoiceId = order?.invoice_id || record.invoice_id;
        const invoice = invoiceId
          ? await getJson(`${API_BASE_URL}/invoices?invoice_id=${invoiceId}`)
          : null;

        setSelectedDetails({
          invoice: invoice && invoice.invoice_id ? invoice : null,
          items: Array.isArray(items) ? items : [],
          loading: false,
          error: "",
          extra: order || null,
        });
        return;
      }

      if (record.source_entity === "payments_personal") {
        const payment = await getJson(
          `${API_BASE_URL}/payments_personal?payment_id=${record.source_id}`
        );
        setSelectedDetails({
          invoice: null,
          items: [],
          loading: false,
          error: "",
          extra: payment || null,
        });
        return;
      }

      if (record.source_entity === "orders_shop") {
        const [shop, items] = await Promise.all([
          getJson(`${API_BASE_URL}/orders_shop?shop_order_id=${record.source_id}`),
          getJson(`${API_BASE_URL}/shop_order_items?shop_order_id=${record.source_id}`),
        ]);
        setSelectedDetails({
          invoice: null,
          items: Array.isArray(items) ? items : [],
          loading: false,
          error: "",
          extra: shop || null,
        });
        return;
      }

      if (record.source_entity === "fixed_costs") {
        const cost = await getJson(`${API_BASE_URL}/fixed_costs?cost_id=${record.source_id}`);
        setSelectedDetails({
          invoice: null,
          items: [],
          loading: false,
          error: "",
          extra: cost || null,
        });
        return;
      }

      setSelectedDetails({
        invoice: null,
        items: [],
        loading: false,
        error: "Este registro no tiene detalle disponible.",
        extra: null,
      });
    } catch (err) {
      setSelectedDetails({
        invoice: null,
        items: [],
        loading: false,
        error: err.message || "No se pudo cargar el detalle",
        extra: null,
      });
    }
  };

  const openDetail = (record) => {
    setSelectedRecord(record);
    fetchDetails(record);
  };

  const updateOriginStatus = async (record, newStatus) => {
    const endpoints = {
      orders_clientes: { endpoint: "orders_clientes", key: "order_id" },
      payments_personal: { endpoint: "payments_personal", key: "payment_id" },
      orders_shop: { endpoint: "orders_shop", key: "shop_order_id" },
      fixed_costs: { endpoint: "fixed_costs", key: "cost_id" },
    };
    const target = endpoints[record.source_entity];
    if (!target || newStatus === getRecordStatus(record)) return;

    setSavingStatusId(record.source_id);
    setFeedback(null);

    try {
      const body = new URLSearchParams();
      body.append(target.key, record.source_id);
      body.append("payment_status", newStatus);

      const response = await fetch(`${API_BASE_URL}/${target.endpoint}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.error) {
        throw new Error(data?.error || "No se pudo actualizar el estado");
      }

      const patch = (item) =>
        item.source_entity === record.source_entity && item.source_id === record.source_id
          ? {
              ...item,
              payment_status: newStatus,
              status: newStatus,
              invoice_status: newStatus,
              paid_date: data?.paid_date || item.paid_date,
              due_date: data?.next_due_date || item.due_date,
            }
          : item;

      setRecords((previous) => previous.map(patch));
      setSelectedRecord((previous) => (previous ? patch(previous) : previous));
      setFeedback({ type: "success", text: `Estado actualizado a ${newStatus}.` });
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Error de red" });
    } finally {
      setSavingStatusId(null);
    }
  };

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const entity = record.source_entity || "";
      const status = getRecordStatus(record);
      const currency = getCurrency(record);

      const matchesOrderType =
        filters.orderType === "all" ||
        (filters.orderType === "income" && record.source_type === "income") ||
        (filters.orderType === "expense" && record.source_type === "expense");

      const matchesRecordType =
        filters.recordTypes.length === 0 ||
        filters.recordTypes.some(
          (type) => TYPE_OPTIONS.find((option) => option.key === type)?.entity === entity
        );

      const matchesCurrency =
        filters.currencies.length === 0 || filters.currencies.includes(currency);

      const matchesStatus =
        filters.paymentStatuses.length === 0 || filters.paymentStatuses.includes(status);

      const recordDate = String(getRecordDate(record)).slice(0, 10);
      const matchesFrom = !filters.dateFrom || recordDate >= filters.dateFrom;
      const matchesTo = !filters.dateTo || recordDate <= filters.dateTo;

      const fieldValue = (() => {
        if (!filters.searchField) return "";
        if (filters.searchField === "customer_name") {
          return record.customer_name || record.client_name || record.order_name || "";
        }
        if (filters.searchField === "customer_cedula") {
          return record.customer_cedula || record.cedula || "";
        }
        if (filters.searchField === "invoice_number") return record.invoice_number || "";
        if (filters.searchField === "order_number") return record.order_number || "";
        if (filters.searchField === "employee_name") return record.employee_name || "";
        if (filters.searchField === "cost_name") return record.cost_name || "";
        return "";
      })();

      const matchesSearch =
        !filters.searchField ||
        !filters.searchValue ||
        String(fieldValue).toLowerCase().includes(filters.searchValue.toLowerCase());

      return (
        matchesOrderType &&
        matchesRecordType &&
        matchesCurrency &&
        matchesStatus &&
        matchesFrom &&
        matchesTo &&
        matchesSearch
      );
    });
  }, [records, filters]);

  const totals = useMemo(() => {
    const base = {
      USD: { income: 0, expense: 0, net: 0 },
      VES: { income: 0, expense: 0, net: 0 },
    };

    filteredRecords.forEach((record) => {
      if (getRecordStatus(record) !== "pagada") return;
      const currency = getCurrency(record);
      const amount = getAmount(record);
      if (record.source_type === "income") base[currency].income += amount;
      else if (record.source_type === "expense") base[currency].expense += amount;
    });

    base.USD.net = base.USD.income - base.USD.expense;
    base.VES.net = base.VES.income - base.VES.expense;
    return base;
  }, [filteredRecords]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const paginatedRecords = filteredRecords.slice(pageStart, pageStart + pageSize);
  const rangeStart = filteredRecords.length === 0 ? 0 : pageStart + 1;
  const rangeEnd = Math.min(pageStart + pageSize, filteredRecords.length);

  const toggleArrayFilter = (key, value) =>
    setFilters((previous) => ({
      ...previous,
      [key]: previous[key].includes(value)
        ? previous[key].filter((item) => item !== value)
        : [...previous[key], value],
    }));

  const activeFilters = useMemo(() => {
    const active = [];
    if (filters.orderType !== "all") {
      active.push({
        key: "orderType",
        label: filters.orderType === "income" ? "Ingresos" : "Egresos",
      });
    }
    filters.recordTypes.forEach((type) =>
      active.push({ key: "recordTypes", value: type, label: TYPE_OPTIONS.find((option) => option.key === type)?.label || type })
    );
    filters.currencies.forEach((currency) =>
      active.push({ key: "currencies", value: currency, label: currency })
    );
    filters.paymentStatuses.forEach((status) =>
      active.push({ key: "paymentStatuses", value: status, label: status })
    );
    if (filters.searchField && filters.searchValue) {
      active.push({ key: "search", label: `${filters.searchField}: ${filters.searchValue}` });
    }
    if (filters.dateFrom || filters.dateTo) {
      active.push({
        key: "date",
        label: `${filters.dateFrom || "…"} → ${filters.dateTo || "…"}`,
      });
    }
    return active;
  }, [filters]);

  const clearOne = (key, value) => {
    setFilters((previous) => {
      if (key === "orderType") return { ...previous, orderType: "all" };
      if (key === "recordTypes" || key === "currencies" || key === "paymentStatuses") {
        return { ...previous, [key]: previous[key].filter((item) => item !== value) };
      }
      if (key === "search") return { ...previous, searchField: "", searchValue: "" };
      if (key === "date") return { ...previous, dateFrom: "", dateTo: "" };
      return previous;
    });
  };

  const invoice = selectedDetails.invoice;
  const extra = selectedDetails.extra;
  const modalCurrency = selectedRecord ? getCurrency(selectedRecord) : "USD";
  const modalTotal = selectedRecord ? getAmount(selectedRecord) : 0;
  const rateValue =
    selectedRecord?.exchange_rate ?? extra?.exchange_rate ?? invoice?.exchange_rate ?? null;
  const hasRate =
    rateValue !== null &&
    rateValue !== undefined &&
    String(rateValue).trim() !== "" &&
    Number(rateValue) > 0;
  const itemsSubtotal = selectedDetails.items.reduce((sum, item) => {
    const quantity = Number(item.quantity || item.cantidad || 1);
    const price = Number(item.unit_price || item.precio_unitario || item.price || 0);
    return sum + Number(item.line_total || quantity * price || 0);
  }, 0);

  const extraPricing =
    extra && (extra.delivery_lat || extra.delivery_lng || extra.delivery_fee || extra.distance_km)
      ? calculateValenciaDelivery(
          extra.delivery_lat,
          extra.delivery_lng,
          modalCurrency,
          hasRate ? Number(rateValue) : 38.5
        )
      : null;

  const deliveryFeeValue =
    extra?.delivery_fee !== undefined && extra?.delivery_fee !== null && Number(extra.delivery_fee) > 0
      ? Number(extra.delivery_fee)
      : extraPricing?.deliveryFee ?? 0;

  const distanceKmValue =
    extra?.distance_km !== undefined && extra?.distance_km !== null
      ? extra.distance_km
      : extraPricing?.distanceKm ?? null;

  const previewBounds = useMemo(() => getMonthBounds(monthFrom, monthTo), [monthFrom, monthTo]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Facturas y movimientos"
        description="Ingresos, egresos y cobros del negocio. Los totales se muestran separados por moneda para no mezclar USD y bolívares."
        meta="Administración"
        actions={
          <>
            <StatusPill tone="neutral">{filteredRecords.length} registros</StatusPill>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setMonthError("");
                setMonthModalOpen(true);
              }}
              disabled={loading || downloadingMonths}
            >
              <Download className="size-4" aria-hidden="true" />
              Descargar tabla PDF
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={reload} disabled={loading || downloadingMonths}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Actualizar
            </Button>
          </>
        }
      />

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-destructive/25 bg-destructive/[0.05] text-destructive"
              : "border-success/30 bg-success/10 text-success"
          }`}
        >
          <span className="flex items-start gap-2">
            {feedback.type === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs underline underline-offset-4">
            Cerrar
          </button>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {["USD", "VES"].map((currency) => (
          <div key={currency} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Cobrado en {currency === "USD" ? "dólares" : "bolívares"}
              </p>
              <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                {currency}
              </span>
            </div>
            <p
              className={`mt-2 font-display text-2xl leading-none tabular-nums ${
                totals[currency].net >= 0 ? "text-foreground" : "text-brand-soft"
              }`}
            >
              {formatMoney(totals[currency].net, currency)}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-2 text-xs">
              <div>
                <dt className="text-muted-foreground">Ingresos</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                  {formatMoney(totals[currency].income, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Egresos</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                  {formatMoney(totals[currency].expense, currency)}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Solo registros pagados dentro de la vista actual.
            </p>
          </div>
        ))}
      </div>

      <Panel
        title="Filtros"
        description="Combiná tipo, moneda, estado y fechas. Los filtros activos aparecen abajo."
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setFilters(EMPTY_FILTERS)}
            disabled={activeFilters.length === 0}
          >
            <X className="size-4" aria-hidden="true" />
            Limpiar
          </Button>
        }
        contentClassName="space-y-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="size-4 text-muted-foreground" aria-hidden="true" />
          {[
            { value: "all", label: "Ambos" },
            { value: "income", label: "Ingresos" },
            { value: "expense", label: "Egresos" },
          ].map((option) => (
            <FilterChip
              key={option.value}
              active={filters.orderType === option.value}
              onClick={() => setFilters((previous) => ({ ...previous, orderType: option.value }))}
            >
              {option.label}
            </FilterChip>
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          {TYPE_OPTIONS.map((option) => (
            <FilterChip
              key={option.key}
              active={filters.recordTypes.includes(option.key)}
              onClick={() => toggleArrayFilter("recordTypes", option.key)}
            >
              {option.label}
            </FilterChip>
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          {["USD", "VES"].map((currency) => (
            <FilterChip
              key={currency}
              active={filters.currencies.includes(currency)}
              onClick={() => toggleArrayFilter("currencies", currency)}
            >
              {currency}
            </FilterChip>
          ))}
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          {PAYMENT_STATUSES.map((status) => (
            <FilterChip
              key={status}
              active={filters.paymentStatuses.includes(status)}
              onClick={() => toggleArrayFilter("paymentStatuses", status)}
            >
              {status}
            </FilterChip>
          ))}
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="factura-search-field">Buscar por</Label>
            <select
              id="factura-search-field"
              value={filters.searchField}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  searchField: event.target.value,
                  searchValue: "",
                }))
              }
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="">Sin filtro de texto</option>
              <option value="customer_name">Nombre del cliente</option>
              <option value="customer_cedula">Cédula / RIF</option>
              <option value="invoice_number">Número de factura</option>
              <option value="order_number">Número de orden</option>
              <option value="employee_name">Empleado</option>
              <option value="cost_name">Costo fijo</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="factura-search-value">Término</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="factura-search-value"
                type="search"
                value={filters.searchValue}
                onChange={(event) =>
                  setFilters((previous) => ({ ...previous, searchValue: event.target.value }))
                }
                placeholder={filters.searchField ? "Escribí para buscar" : "Elegí un campo primero"}
                disabled={!filters.searchField}
                className="pl-8"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="factura-date-from">Desde</Label>
            <Input
              id="factura-date-from"
              type="date"
              value={filters.dateFrom}
              onChange={(event) =>
                setFilters((previous) => ({ ...previous, dateFrom: event.target.value }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="factura-date-to">Hasta</Label>
            <Input
              id="factura-date-to"
              type="date"
              value={filters.dateTo}
              onChange={(event) =>
                setFilters((previous) => ({ ...previous, dateTo: event.target.value }))
              }
            />
          </div>
        </div>

        {activeFilters.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeFilters.map((filter) => (
              <span
                key={`${filter.key}-${filter.value || filter.label}`}
                className="flex items-center gap-1 rounded-full border border-brand/25 bg-brand/[0.06] py-0.5 pr-1 pl-2.5 text-xs text-foreground"
              >
                {filter.label}
                <button
                  type="button"
                  onClick={() => clearOne(filter.key, filter.value)}
                  aria-label={`Quitar filtro ${filter.label}`}
                  className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-brand/10 hover:text-brand-soft"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </Panel>

      <Panel
        title="Registros"
        description={
          loading
            ? "Cargando movimientos…"
            : `${rangeStart}–${rangeEnd} de ${filteredRecords.length} registros`
        }
        contentClassName="p-0"
      >
        {loading ? (
          <div className="px-5 py-4">
            <LoadingState label="Cargando facturas y movimientos…" rows={8} />
          </div>
        ) : error ? (
          <div className="px-5 py-4">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : filteredRecords.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No hay registros"
            description="Probá cambiando los filtros o ampliando el rango de fechas."
            action={
              <Button type="button" variant="outline" size="sm" onClick={() => setFilters(EMPTY_FILTERS)}>
                Limpiar filtros
              </Button>
            }
          />
        ) : (
          <>
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-muted/40 text-left text-xs text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Tipo</th>
                    <th className="px-4 py-3 font-medium">Referencia</th>
                    <th className="px-4 py-3 font-medium">Nombre / CI</th>
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 text-right font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 text-right font-medium">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {paginatedRecords.map((record) => {
                    const status = getRecordStatus(record);
                    const editable = ["orders_clientes", "payments_personal"].includes(
                      record.source_entity
                    );
                    const key = `${record.source_entity}-${record.source_id}`;
                    return (
                      <tr key={key} className="transition-colors hover:bg-muted/40">
                        <td className="px-4 py-3">
                          <StatusPill
                            tone={record.source_type === "income" ? "brand" : "neutral"}
                          >
                            {sourceLabel(record.source_entity)}
                          </StatusPill>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {pick(
                            record.reference,
                            record.invoice_number,
                            record.order_number,
                            record.cost_name
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[220px] truncate font-medium text-foreground">
                            {getClientName(record)}
                          </p>
                          <p className="text-xs text-muted-foreground">CI/RIF: {getDocument(record)}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {getRecordDate(record) ? formatDate(getRecordDate(record)) : "Sin fecha"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <p className="font-medium tabular-nums text-foreground">
                            {formatMoney(getAmount(record), getCurrency(record))}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {record.source_type === "income" ? "Ingreso" : "Egreso"}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          {editable ? (
                            <label className="sr-only" htmlFor={`status-${key}`}>
                              Estado del registro {getClientName(record)}
                            </label>
                          ) : null}
                          {editable ? (
                            <select
                              id={`status-${key}`}
                              value={status}
                              onChange={(event) => updateOriginStatus(record, event.target.value)}
                              disabled={savingStatusId === record.source_id}
                              className="h-8 rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
                            >
                              {PAYMENT_STATUSES.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <StatusPill tone={statusTone(status)}>{status}</StatusPill>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button type="button" variant="outline" size="sm" onClick={() => openDetail(record)}>
                            Ver
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>Filas</span>
                <select
                  aria-label="Filas por página"
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {[10, 20, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <span>
                  {rangeStart}–{rangeEnd} de {formatNumber(filteredRecords.length, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setPage(1)}
                  disabled={safePage <= 1}
                  aria-label="Primera página"
                >
                  <ChevronsLeft className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  aria-label="Página anterior"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Button>
                <span className="px-2 tabular-nums">
                  Página {safePage} de {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  aria-label="Página siguiente"
                >
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setPage(totalPages)}
                  disabled={safePage >= totalPages}
                  aria-label="Última página"
                >
                  <ChevronsRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Panel>

      <Dialog
        open={monthModalOpen}
        onOpenChange={(open) => {
          if (!downloadingMonths) setMonthModalOpen(open);
        }}
      >
        <DialogContent className="bg-card font-sans sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              Exportar facturas en tabla PDF
            </DialogTitle>
            <DialogDescription className="leading-6">
              Elegí un intervalo de mínimo 1 mes. Se generará un solo archivo PDF con formato de tabla tipo Excel y todas las facturas ordenadas cronológicamente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDownloadConsolidatedTablePdf} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="month-from">Mes desde</Label>
                <Input
                  id="month-from"
                  type="month"
                  value={monthFrom}
                  onChange={(event) => {
                    setMonthFrom(event.target.value);
                    setMonthError("");
                  }}
                  disabled={downloadingMonths}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="month-to">Mes hasta</Label>
                <Input
                  id="month-to"
                  type="month"
                  value={monthTo}
                  onChange={(event) => {
                    setMonthTo(event.target.value);
                    setMonthError("");
                  }}
                  disabled={downloadingMonths}
                  required
                />
              </div>
            </div>

            {previewBounds.valid ? (
              <p className="text-xs text-muted-foreground">
                Intervalo seleccionado: <strong className="text-foreground">{previewBounds.monthSpan}</strong>{" "}
                {previewBounds.monthSpan === 1 ? "mes" : "meses"} ({previewBounds.startDate} al{" "}
                {previewBounds.endDate}).
              </p>
            ) : null}

            {monthError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/[0.05] px-3 py-2 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{monthError}</span>
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMonthModalOpen(false)}
                disabled={downloadingMonths}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={downloadingMonths || !previewBounds.valid}>
                <Download className="size-4" aria-hidden="true" />
                {downloadingMonths ? "Generando PDF…" : "Descargar PDF consolidado"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedRecord)}
        onOpenChange={(open) => (!open ? setSelectedRecord(null) : null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card font-sans sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-normal tracking-tight">
              {selectedRecord ? sourceLabel(selectedRecord.source_entity) : "Detalle"} ·{" "}
              {selectedRecord
                ? pick(
                    selectedRecord.reference,
                    selectedRecord.invoice_number,
                    selectedRecord.order_number,
                    selectedRecord.cost_name
                  )
                : ""}
            </DialogTitle>
            <DialogDescription className="leading-6">
              {selectedRecord ? getClientName(selectedRecord) : ""} ·{" "}
              {selectedRecord ? getRecordStatus(selectedRecord) : ""}
            </DialogDescription>
          </DialogHeader>

          {selectedDetails.loading ? (
            <LoadingState label="Cargando detalle…" rows={4} />
          ) : selectedDetails.error ? (
            <ErrorState message={selectedDetails.error} />
          ) : selectedRecord ? (
            <div className="space-y-5">
              <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-4 sm:grid-cols-3">
                <DetailItem label="Nombre">{getClientName(selectedRecord)}</DetailItem>
                <DetailItem label="Documento">{getDocument(selectedRecord)}</DetailItem>
                <DetailItem label="Fecha">
                  {getRecordDate(selectedRecord) ? formatDate(getRecordDate(selectedRecord)) : "N/D"}
                </DetailItem>
                <DetailItem label="Moneda">{modalCurrency}</DetailItem>
                {distanceKmValue !== null ? (
                  <DetailItem label="Distancia Valencia">{distanceKmValue} km</DetailItem>
                ) : null}
                {deliveryFeeValue > 0 ? (
                  <DetailItem label="Delivery">
                    {formatMoney(deliveryFeeValue, modalCurrency)}
                  </DetailItem>
                ) : null}
                {hasRate ? (
                  <DetailItem label="Tasa">{formatNumber(rateValue)}</DetailItem>
                ) : null}
              </dl>

              {selectedDetails.items.length > 0 ? (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-foreground">Ítems</h3>
                  <ul className="divide-y divide-border/60 rounded-lg border border-border/70">
                    {selectedDetails.items.map((item, idx) => {
                      const quantity = Number(item.quantity || item.cantidad || 1);
                      const price = Number(item.unit_price || item.precio_unitario || item.price || 0);
                      const lineTotal = Number(item.line_total || quantity * price || 0);
                      return (
                        <li
                          key={item.order_item_id || item.id || `${item.product_id}-${idx}`}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                        >
                          <span className="text-foreground">
                            {pick(item.product_name, item.nombre, item.item_name)}
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {quantity} × {formatMoney(price, modalCurrency)} ={" "}
                            {formatMoney(lineTotal, modalCurrency)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}

              <div className="space-y-1.5 rounded-lg border border-border/70 p-4 text-sm">
                {itemsSubtotal > 0 ? (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatMoney(itemsSubtotal, modalCurrency)}</span>
                  </div>
                ) : null}
                {deliveryFeeValue > 0 ? (
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      Delivery
                      {distanceKmValue !== null ? ` (${distanceKmValue} km desde centro Valencia)` : ""}
                    </span>
                    <span className="tabular-nums">
                      {formatMoney(deliveryFeeValue, modalCurrency)}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-baseline justify-between border-t border-border/60 pt-2">
                  <span className="text-xs text-muted-foreground">Total</span>
                  <span className="text-lg font-semibold tabular-nums text-foreground">
                    {formatMoney(modalTotal, modalCurrency)}
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Facturas;