const pad = (value) => String(value).padStart(2, "0");

export const toDate = (value) => {
  if (!value) return null;
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatNumber = (value, options = {}) => {
  const number = Number(value);
  if (value === null || value === undefined || Number.isNaN(number)) return "—";
  return number.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
  });
};

export const formatMoney = (value, currency = "USD") => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  const amount = Number(value);
  const formatted = formatNumber(Math.abs(amount));
  const sign = amount < 0 ? "-" : "";
  return currency === "USD" ? `${sign}$${formatted}` : `${sign}Bs. ${formatted}`;
};

export const formatDateTime = (value) => {
  const date = toDate(value);
  if (!date) return "Sin fecha";
  return date.toLocaleString("es-VE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatFullDate = (date = new Date()) =>
  new Intl.DateTimeFormat("es-VE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

export const monthLabel = (date = new Date()) =>
  new Intl.DateTimeFormat("es-VE", { month: "long", year: "numeric" }).format(date);

export const getMonthRange = (date = new Date()) => {
  const from = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-01`;
  const to = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return { from, to };
};

export const getRecentRange = (days = 7, date = new Date()) => {
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const start = new Date(end);
  start.setDate(start.getDate() - (Math.max(1, days) - 1));
  const asParam = (value) =>
    `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  return { from: asParam(start), to: asParam(end) };
};

export const formatDate = (value) => {
  const date = toDate(value);
  if (!date) return "—";
  return date.toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const minutesSince = (value) => {
  const date = toDate(value);
  if (!date) return 0;
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
};

export const greetingForHour = (hour = new Date().getHours()) => {
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
};

export const firstName = (name = "") => name.trim().split(/\s+/)[0] || "";
