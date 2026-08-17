import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Send,
  PlusCircle,
  CheckCircle2,
  Mail,
  Phone,
  MapPin,
  Trash2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import Layout from "../components/Layout";
import { api, apiErrorMessage } from "../lib/api";
import { formatCurrency, formatMonth, formatDate, currentMonth } from "../lib/format";
import { Alert, Button, Modal, Spinner, StatusPill, EmptyState } from "../components/ui";

export default function CompanyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [busyInvoiceId, setBusyInvoiceId] = useState(null);
  const [showAddMoney, setShowAddMoney] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [companyRes, historyRes] = await Promise.all([
        api.get(`/companies/${id}`),
        api.get(`/companies/${id}/monthly-history`),
      ]);
      setCompany(companyRes.data.company);
      setHistory(historyRes.data.history);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load company details."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSendEmail(invoiceId) {
    setBusyInvoiceId(invoiceId);
    setNotice(null);
    try {
      await api.post(`/emails/send/${invoiceId}`);
      setNotice({ type: "success", text: "Payment request email sent." });
      load();
    } catch (err) {
      setNotice({ type: "error", text: apiErrorMessage(err, "Could not send the email.") });
    } finally {
      setBusyInvoiceId(null);
    }
  }

  async function handleMarkPaid(invoiceId) {
    setBusyInvoiceId(invoiceId);
    setNotice(null);
    try {
      await api.post(`/invoices/${invoiceId}/mark-paid`);
      setNotice({ type: "success", text: "Invoice marked as paid." });
      load();
    } catch (err) {
      setNotice({ type: "error", text: apiErrorMessage(err, "Could not update the invoice.") });
    } finally {
      setBusyInvoiceId(null);
    }
  }

  async function handleDeleteInvoice(invoiceId) {
    if (!window.confirm("Delete this invoice entry? This cannot be undone.")) return;
    setBusyInvoiceId(invoiceId);
    try {
      await api.delete(`/invoices/${invoiceId}`);
      load();
    } catch (err) {
      setNotice({ type: "error", text: apiErrorMessage(err, "Could not delete the invoice.") });
    } finally {
      setBusyInvoiceId(null);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24 text-ink-soft">
          <Spinner size={22} className="mr-2" /> Loading company...
        </div>
      </Layout>
    );
  }

  if (error && !company) {
    return (
      <Layout>
        <Alert type="error">{error}</Alert>
      </Layout>
    );
  }

  const chartData = history.map((h) => ({
    month: formatMonth(h.month),
    amount: h.amount,
    status: h.status,
  }));

  return (
    <Layout>
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink mb-5"
      >
        <ArrowLeft size={15} /> Back to dashboard
      </button>

      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-navy text-white flex items-center justify-center text-lg font-mono">
            {company.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl text-ink tracking-tight">{company.name}</h1>
            <div className="flex items-center gap-4 text-sm text-ink-soft mt-1">
              <span className="flex items-center gap-1.5">
                <Mail size={13} /> {company.email}
              </span>
              {company.phone && (
                <span className="flex items-center gap-1.5">
                  <Phone size={13} /> {company.phone}
                </span>
              )}
            </div>
          </div>
        </div>
        <Button onClick={() => setShowAddMoney(true)}>
          <PlusCircle size={16} /> Add Charge
        </Button>
      </div>

      {company.address && (
        <p className="flex items-center gap-1.5 text-sm text-ink-soft mb-6">
          <MapPin size={13} /> {company.address}
        </p>
      )}

      {notice && (
        <div className="mb-6">
          <Alert type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Alert>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="ledger-card px-5 py-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft mb-1.5">Pending</p>
          <p className="amount-figure text-xl font-semibold text-rust">{formatCurrency(company.pending_amount)}</p>
        </div>
        <div className="ledger-card px-5 py-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft mb-1.5">Paid to date</p>
          <p className="amount-figure text-xl font-semibold text-emerald">{formatCurrency(company.paid_amount)}</p>
        </div>
        <div className="ledger-card px-5 py-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft mb-1.5">Total invoices</p>
          <p className="amount-figure text-xl font-semibold text-ink">{company.invoice_count}</p>
        </div>
      </div>

      <div className="ledger-card p-6 mb-8">
        <h2 className="font-display text-lg text-ink mb-4">Monthly Payment History</h2>
        {chartData.length === 0 ? (
          <p className="text-sm text-ink-soft py-8 text-center">No billing history yet for this company.</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3e0d4" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#4b5468" }} axisLine={{ stroke: "#e3e0d4" }} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#4b5468" }} axisLine={false} tickLine={false} width={70} />
              <Tooltip
                formatter={(value) => [formatCurrency(value), "Amount"]}
                contentStyle={{ borderRadius: 8, border: "1px solid #e3e0d4", fontSize: 13 }}
              />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={entry.status === "paid" ? "#1f7a5c" : "#b8863b"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <h2 className="font-display text-lg text-ink mb-4">Invoices</h2>
      {company.invoices.length === 0 ? (
        <EmptyState
          icon={PlusCircle}
          title="No charges yet"
          description="Add a monthly charge for goods or services to start billing this company."
          action={
            <Button onClick={() => setShowAddMoney(true)}>
              <PlusCircle size={16} /> Add first charge
            </Button>
          }
        />
      ) : (
        <div className="ledger-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-paper-dim/60 text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3 font-medium">Invoice</th>
                <th className="px-5 py-3 font-medium">Month</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Paid On</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {[...company.invoices].reverse().map((inv) => (
                <tr key={inv.id} className="border-b border-line last:border-0 hover:bg-paper-dim/40">
                  <td className="px-5 py-4">
                    <p className="font-mono text-xs text-ink">{inv.invoice_number}</p>
                    <p className="text-xs text-ink-soft mt-0.5">{inv.product_details || "—"}</p>
                  </td>
                  <td className="px-5 py-4 text-ink-soft">{formatMonth(inv.month)}</td>
                  <td className="px-5 py-4 amount-figure font-medium">{formatCurrency(inv.amount, inv.currency)}</td>
                  <td className="px-5 py-4">
                    <StatusPill status={inv.status} />
                  </td>
                  <td className="px-5 py-4 text-ink-soft">{inv.paid_at ? formatDate(inv.paid_at) : "—"}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {inv.status !== "paid" && (
                        <>
                          <Button
                            variant="secondary"
                            className="!px-2.5 !py-1.5 text-xs"
                            disabled={busyInvoiceId === inv.id}
                            onClick={() => handleSendEmail(inv.id)}
                            title="Send payment request email"
                          >
                            {busyInvoiceId === inv.id ? <Spinner size={12} /> : <Send size={12} />}
                          </Button>
                          <Button
                            variant="secondary"
                            className="!px-2.5 !py-1.5 text-xs"
                            disabled={busyInvoiceId === inv.id}
                            onClick={() => handleMarkPaid(inv.id)}
                            title="Mark as paid manually"
                          >
                            <CheckCircle2 size={12} />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        className="!px-2 !py-1.5 text-xs text-rust"
                        disabled={busyInvoiceId === inv.id}
                        onClick={() => handleDeleteInvoice(inv.id)}
                        title="Delete invoice"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AddMoneyModal
        open={showAddMoney}
        onClose={() => setShowAddMoney(false)}
        companyId={id}
        onCreated={() => {
          setShowAddMoney(false);
          load();
        }}
      />
    </Layout>
  );
}

function AddMoneyModal({ open, onClose, companyId, onCreated }) {
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [productDetails, setProductDetails] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/invoices", {
        company_id: companyId,
        amount: Number(amount),
        month,
        product_details: productDetails,
      });
      setAmount("");
      setProductDetails("");
      onCreated();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not add the charge."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Charge">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert type="error">{error}</Alert>}
        <label className="block">
          <span className="block text-xs font-medium text-ink-soft uppercase tracking-wide mb-1.5">
            Amount (INR)
          </span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="input"
            placeholder="45000"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-ink-soft uppercase tracking-wide mb-1.5">
            Billing Month
          </span>
          <input
            type="month"
            required
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-ink-soft uppercase tracking-wide mb-1.5">
            Goods / Services Details
          </span>
          <textarea
            value={productDetails}
            onChange={(e) => setProductDetails(e.target.value)}
            className="input min-h-[70px] resize-none"
            placeholder="e.g. Industrial sensors — batch #221, 500 units"
          />
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading && <Spinner size={14} />}
            Add Charge
          </Button>
        </div>
      </form>
    </Modal>
  );
}
