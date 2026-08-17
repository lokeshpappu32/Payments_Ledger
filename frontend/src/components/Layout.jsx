import { NavLink, useNavigate } from "react-router-dom";
import { LayoutGrid, Building2, PlusCircle, Send, LogOut, ScrollText } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true },
  { to: "/companies", label: "Companies", icon: Building2 },
  { to: "/companies/new", label: "Add Company", icon: PlusCircle },
  { to: "/send-emails", label: "Send Emails", icon: Send },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-paper flex">
      <aside className="w-64 shrink-0 bg-navy text-paper flex flex-col">
        <div className="px-6 py-7 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-emerald flex items-center justify-center">
              <ScrollText size={18} className="text-white" />
            </div>
            <div>
              <p className="font-display text-[15px] leading-tight tracking-tight">DeepAI Automation</p>
              <p className="text-[11px] text-white/50 tracking-wide uppercase">Payments Ledger</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                  isActive
                    ? "bg-emerald text-white font-medium"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-5 border-t border-white/10">
          <div className="px-3 py-2 mb-2">
            <p className="text-sm text-white/90 truncate">{user?.name}</p>
            <p className="text-xs text-white/45 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-white/70 hover:text-white hover:bg-white/5 transition-colors"
          >
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
