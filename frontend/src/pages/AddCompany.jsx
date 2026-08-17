import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, ArrowLeft } from "lucide-react";
import Layout from "../components/Layout";
import { api, apiErrorMessage } from "../lib/api";
import { Alert, Button, Spinner } from "../components/ui";

const initial = { name: "", email: "", contact_person: "", phone: "", address: "", gstin: "", notes: "" };

export default function AddCompany() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/companies", form);
      navigate(`/companies/${res.data.company.id}`);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not create the company."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink mb-5"
      >
        <ArrowLeft size={15} /> Back
      </button>

      <div className="max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-emerald-soft flex items-center justify-center">
            <Building2 size={18} className="text-emerald" />
          </div>
          <div>
            <h1 className="font-display text-2xl text-ink tracking-tight">Add Company</h1>
            <p className="text-ink-soft text-sm">Add a company you invoice for goods or services.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="ledger-card p-6 space-y-4">
          {error && <Alert type="error">{error}</Alert>}

          <div className="grid grid-cols-2 gap-4">
            <Field label="Company Name" required>
              <input
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                className="input"
                placeholder="Acme Traders Pvt Ltd"
              />
            </Field>
            <Field label="Billing Email" required>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className="input"
                placeholder="payments@acme.example"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Contact Person">
              <input
                value={form.contact_person}
                onChange={(e) => update("contact_person", e.target.value)}
                className="input"
                placeholder="Rahul Sharma"
              />
            </Field>
            <Field label="Phone">
              <input
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                className="input"
                placeholder="+91 98765 43210"
              />
            </Field>
          </div>

          <Field label="Address">
            <textarea
              value={form.address}
              onChange={(e) => update("address", e.target.value)}
              className="input min-h-[70px] resize-none"
              placeholder="Registered office address"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="GSTIN / Tax ID">
              <input
                value={form.gstin}
                onChange={(e) => update("gstin", e.target.value)}
                className="input"
                placeholder="Optional"
              />
            </Field>
          </div>

          <Field label="Internal Notes">
            <textarea
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
              className="input min-h-[60px] resize-none"
              placeholder="Optional notes for your own reference"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Spinner size={14} />}
              Save Company
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-ink-soft uppercase tracking-wide mb-1.5">
        {label} {required && <span className="text-rust">*</span>}
      </span>
      {children}
    </label>
  );
}
