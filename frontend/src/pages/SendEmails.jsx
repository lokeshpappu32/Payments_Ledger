import { useEffect, useState, useCallback } from "react";
import { Send, CheckCircle2, XCircle, Filter } from "lucide-react";
import Layout from "../components/Layout";
import { api, apiErrorMessage } from "../lib/api";
import { formatCurrency, formatMonth, currentMonth } from "../lib/format";
import { Alert, Button, Spinner, EmptyState, StatusPill } from "../components/ui";

export default function SendEmails() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [sendingAll, setSendingAll] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [result, setResult] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/invoices", { params: monthFilter ? { month: monthFilter } : {} });
      const pending = res.data.invoices.filter((i) => i.status !== "paid");
      setInvoices(pending);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load invoices."));
    } finally {
      setLoading(false);
    }
  }, [monthFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSendOne(invoiceId) {
    setSendingId(invoiceId);
    setResult(null);
    try {
      await api.post(`/emails/send/${invoiceId}`);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not send this email."));
    } finally {
      setSendingId(null);
    }
  }

  async function handleSendBulk() {
    if (!window.confirm(`Send payment request emails to all ${invoices.length} pending invoice(s)?`)) return;
    setSendingAll(true);
    setResult(null);
    setError("");
    try {
      const res = await api.post("/emails/send-bulk", monthFilter ? { month: monthFilter } : {});
      setResult(res.data);
      load();
    } catch (err) {
      setError(apiErrorMessage(err, "Bulk send failed."));
    } finally {
      setSendingAll(false);
    }
  }

  const totalDue = invoices.reduce((sum, i) => sum + i.amount, 0);

  return (
    <Layout>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl text-ink tracking-tight">Send Emails</h1>
          <p className="text-ink-soft text-sm mt-1">
            Send secure payment request links to every company with money owed.
          </p>
        </div>
        <Button onClick={handleSendBulk} disabled={sendingAll || invoices.length === 0}>
          {sendingAll ? <Spinner size={15} /> : <Send size={16} />}
          Send Bulk Emails ({invoices.length})
        </Button>
      </div>

      <div className="flex items-center gap-3 mb-6">
        <Filter size={14} className="text-ink-soft" />
        <input
          type="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="input !w-auto"
          placeholder="All months"
        />
        {monthFilter && (
          <button onClick={() => setMonthFilter("")} className="text-xs text-emerald hover:underline">
            Clear filter
          </button>
        )}
        <button
          onClick={() => setMonthFilter(currentMonth())}
          className="text-xs text-ink-soft hover:text-ink"
        >
          This month
        </button>
      </div>

      {error && (
        <div className="mb-6">
          <Alert type="error" onClose={() => setError("")}>
            {error}
          </Alert>
        </div>
      )}

      {result && (
        <div className="mb-6 space-y-2">
          {result.sent.length > 0 && (
            <Alert type="success">
              Sent successfully to {result.sent.length} compan{result.sent.length === 1 ? "y" : "ies"}:{" "}
              {result.sent.join(", ")}
            </Alert>
          )}
          {result.failed.length > 0 && (
            <Alert type="error">
              Failed for {result.failed.length} invoice(s):{" "}
              {result.failed.map((f) => `${f.invoice_number} (${f.error})`).join("; ")}
            </Alert>
          )}
        </div>
      )}

      {!loading && invoices.length > 0 && (
        <div className="ledger-card px-5 py-4 mb-6 flex items-center justify-between">
          <span className="text-sm text-ink-soft">Total outstanding for this list</span>
          <span className="amount-figure text-lg font-semibold text-rust">{formatCurrency(totalDue)}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24 text-ink-soft">
          <Spinner size={20} className="mr-2" /> Loading invoices...
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Nothing pending"
          description="Every invoice in this view is already paid. Nice work."
        />
      ) : (
        <div className="ledger-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-paper-dim/60 text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Invoice</th>
                <th className="px-5 py-3 font-medium">Month</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-b border-line last:border-0 hover:bg-paper-dim/40">
                  <td className="px-5 py-4">
                    <p className="font-medium text-ink">{inv.company_name}</p>
                    <p className="text-xs text-ink-soft">{inv.company_email}</p>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs">{inv.invoice_number}</td>
                  <td className="px-5 py-4 text-ink-soft">{formatMonth(inv.month)}</td>
                  <td className="px-5 py-4 amount-figure font-medium">{formatCurrency(inv.amount, inv.currency)}</td>
                  <td className="px-5 py-4">
                    <StatusPill status={inv.status} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Button
                      variant="secondary"
                      className="!px-3 !py-1.5 text-xs"
                      disabled={sendingId === inv.id}
                      onClick={() => handleSendOne(inv.id)}
                    >
                      {sendingId === inv.id ? <Spinner size={12} /> : <Send size={12} />}
                      {inv.status === "email_sent" ? "Resend" : "Send"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
