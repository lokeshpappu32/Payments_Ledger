import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle, Building2 } from "lucide-react";
import Layout from "../components/Layout";
import { api, apiErrorMessage } from "../lib/api";
import { formatCurrency } from "../lib/format";
import { Alert, Button, EmptyState, Spinner } from "../components/ui";

export default function CompaniesList() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api
      .get("/companies")
      .then((res) => setCompanies(res.data.companies))
      .catch((err) => setError(apiErrorMessage(err, "Could not load companies.")))
      .finally(() => setLoading(false));
  }, []);

  const filtered = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl text-ink tracking-tight">Companies</h1>
          <p className="text-ink-soft text-sm mt-1">All companies you invoice, with billing details.</p>
        </div>
        <Link to="/companies/new">
          <Button>
            <PlusCircle size={16} /> Add Company
          </Button>
        </Link>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name or email..."
        className="input max-w-sm mb-6"
      />

      {error && (
        <div className="mb-6">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24 text-ink-soft">
          <Spinner size={20} className="mr-2" /> Loading companies...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies found"
          description="Try a different search, or add a new company."
          action={
            <Link to="/companies/new">
              <Button>
                <PlusCircle size={16} /> Add Company
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <Link key={c.id} to={`/companies/${c.id}`} className="ledger-card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-navy text-white flex items-center justify-center text-sm font-mono shrink-0">
                  {c.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-ink truncate">{c.name}</p>
                  <p className="text-xs text-ink-soft truncate">{c.email}</p>
                </div>
              </div>
              <div className="flex justify-between text-sm pt-3 border-t border-line">
                <div>
                  <p className="text-xs text-ink-soft">Pending</p>
                  <p className="amount-figure font-medium text-rust">{formatCurrency(c.pending_amount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-ink-soft">Paid</p>
                  <p className="amount-figure font-medium text-emerald">{formatCurrency(c.paid_amount)}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
