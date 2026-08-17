import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ScrollText, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../lib/api";
import { Alert, Button, Spinner } from "../components/ui";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      const dest = location.state?.from || "/";
      navigate(dest, { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "Could not sign in. Check your credentials."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-navy flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-lg bg-emerald flex items-center justify-center mb-4">
            <ScrollText size={22} className="text-white" />
          </div>
          <h1 className="font-display text-2xl text-white tracking-tight">DeepAI Automation Technologies</h1>
          <p className="text-white/50 text-sm mt-1">Payments Ledger — Admin Access</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-line p-7 space-y-4">
          {error && <Alert type="error">{error}</Alert>}

          <div>
            <label className="block text-xs font-medium text-ink-soft uppercase tracking-wide mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@deepai-automation.com"
              className="w-full px-3.5 py-2.5 rounded-md border border-line text-sm focus:border-emerald outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-soft uppercase tracking-wide mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-md border border-line text-sm focus:border-emerald outline-none"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full mt-2">
            {loading ? <Spinner /> : <Lock size={15} />}
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="text-center text-white/35 text-xs mt-6">
          Access restricted to authorized finance administrators.
        </p>
      </div>
    </div>
  );
}
