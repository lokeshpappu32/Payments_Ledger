import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Send, Building2, Wallet, TrendingUp, ChevronRight, PlusCircle } from "lucide-react";
import Layout from "../components/Layout";
import { api, apiErrorMessage } from "../lib/api";
import { formatCurrency } from "../lib/format";
import { Alert, Button, EmptyState, Spinner, StatCard, StatusPill } from "../components/ui";

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sendingId, setSendingId] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryRes, companiesRes] = await Promise.all([
        api.get("/invoices/summary"),
        api.get("/companies"),
      ]);
      setSummary(summaryRes.data);
      setCompanies(companiesRes.data.companies);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load dashboard data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSendReminder(companyId) {
    // Find the most relevant pending invoice for this company via companies detail on demand
    setSendingId(companyId);
    setNotice(null);
    try {
      const res = await api.get(`/companies/${companyId}`);
      const pending = res.data.company.invoices.find((i) => i.status !== "paid");
      if (!pending) {
        setNotice({ type: "info", text: "This company has no pending invoice to send." });
        return;
      }
      await api.post(`/emails/send/${pending.id}`);
      setNotice({ type: "success", text: `Payment email sent to ${res.data.company.name}.` });
      load();
    } catch (err) {
      setNotice({ type: "error", text: apiErrorMessage(err, "Could not send the email.") });
    } finally {
      setSendingId(null);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24 text-ink-soft">
          <Spinner size={22} className="mr-2" /> Loading dashboard...
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl text-ink tracking-tight">Dashboard</h1>
          <p className="text-ink-soft text-sm mt-1">
            Overview of what's owed to DeepAI Automation Technologies.
          </p>
        </div>
        <Link to="/send-emails">
          <Button>
            <Send size={16} /> Send Bulk Emails
          </Button>
        </Link>
      </div>

      {error && (
        <div className="mb-6">
          <Alert type="error">{error}</Alert>
        </div>
      )}
      {notice && (
        <div className="mb-6">
          <Alert type={notice.type} onClose={() => setNotice(null)}>
            {notice.text}
          </Alert>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Total Outstanding"
            value={formatCurrency(summary.total_pending)}
            sub={`${summary.pending_invoice_count} invoice(s) pending`}
            accent="amber"
          />
          <StatCard
            label="Total Collected"
            value={formatCurrency(summary.total_paid)}
            sub="All-time payments received"
            accent="emerald"
          />
          <StatCard label="Companies" value={summary.companies_count} sub="On file" accent="ink" />
          <StatCard
            label="Pending Invoices"
            value={summary.pending_invoice_count}
            sub="Awaiting payment"
            accent="rust"
          />
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-xl text-ink">Companies</h2>
        <Link to="/companies/new" className="text-sm text-emerald font-medium flex items-center gap-1 hover:underline">
          <PlusCircle size={15} /> Add company
        </Link>
      </div>

      {companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies yet"
          description="Add the companies that owe you money to start sending payment requests."
          action={
            <Link to="/companies/new">
              <Button>
                <PlusCircle size={16} /> Add your first company
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="ledger-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-paper-dim/60 text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Pending</th>
                <th className="px-5 py-3 font-medium">Paid to date</th>
                <th className="px-5 py-3 font-medium">Invoices</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0 hover:bg-paper-dim/40">
                  <td className="px-5 py-4">
                    <Link to={`/companies/${c.id}`} className="flex items-center gap-3 group">
                      <div className="w-8 h-8 rounded-full bg-navy text-white flex items-center justify-center text-xs font-mono shrink-0">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-ink group-hover:text-emerald transition-colors">{c.name}</p>
                        <p className="text-xs text-ink-soft">{c.email}</p>
                      </div>
                    </Link>
                  </td>
                  <td className="px-5 py-4 amount-figure text-rust font-medium">
                    {formatCurrency(c.pending_amount)}
                  </td>
                  <td className="px-5 py-4 amount-figure text-emerald">{formatCurrency(c.paid_amount)}</td>
                  <td className="px-5 py-4">
                    <StatusPill status={c.pending_amount > 0 ? "pending" : "paid"} />
                    <span className="text-xs text-ink-soft ml-2">{c.invoice_count} total</span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="secondary"
                        className="!px-3 !py-1.5 text-xs"
                        disabled={sendingId === c.id || c.pending_amount === 0}
                        onClick={() => handleSendReminder(c.id)}
                      >
                        {sendingId === c.id ? <Spinner size={13} /> : <Send size={13} />}
                        Send Email
                      </Button>
                      <Link to={`/companies/${c.id}`}>
                        <Button variant="ghost" className="!px-2 !py-1.5">
                          <ChevronRight size={16} />
                        </Button>
                      </Link>
                    </div>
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
