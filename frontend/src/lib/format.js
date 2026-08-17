export function formatCurrency(amount, currency = "INR") {
  const symbols = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
  const symbol = symbols[currency] || currency + " ";
  const value = Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${value}`;
}

export function formatMonth(monthStr) {
  if (!monthStr) return "";
  const [year, month] = monthStr.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function formatDate(dateStr) {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function statusLabel(status) {
  const map = {
    pending: "Pending",
    email_sent: "Email Sent",
    paid: "Paid",
    cancelled: "Cancelled",
  };
  return map[status] || status;
}

export function statusColors(status) {
  const map = {
    pending: "bg-amber-soft text-amber border border-amber/30",
    email_sent: "bg-sky-50 text-sky-700 border border-sky-200",
    paid: "bg-emerald-soft text-emerald border border-emerald/30",
    cancelled: "bg-rust-soft text-rust border border-rust/30",
  };
  return map[status] || "bg-paper-dim text-ink-soft border border-line";
}
