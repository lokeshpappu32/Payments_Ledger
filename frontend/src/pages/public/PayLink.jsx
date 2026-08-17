import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { ScrollText, ShieldCheck, Lock, CheckCircle2, AlertTriangle, KeyRound, CreditCard } from "lucide-react";
import { api, apiErrorMessage } from "../../lib/api";
import { formatCurrency, formatMonth } from "../../lib/format";
import { Alert, Button, Spinner } from "../../components/ui";

const STAGES = {
  LOADING: "loading",
  ERROR: "error",
  REQUEST_OTP: "request_otp",
  ENTER_OTP: "enter_otp",
  GATEWAY: "gateway",
  PAYING: "paying",
  SUCCESS: "success",
};

export default function PayLink() {
  const { token } = useParams();
  const [stage, setStage] = useState(STAGES.LOADING);
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSentOnce, setOtpSentOnce] = useState(false);

  const loadSession = useCallback(async () => {
    setStage(STAGES.LOADING);
    setError("");
    try {
      const res = await api.get(`/public/payment/${token}`);
      setSession(res.data.session);
      if (res.data.session.status === "paid") {
        setStage(STAGES.SUCCESS);
      } else if (res.data.session.otp_verified) {
        setStage(STAGES.GATEWAY);
      } else {
        setStage(STAGES.REQUEST_OTP);
      }
    } catch (err) {
      setError(apiErrorMessage(err, "This payment link could not be verified."));
      setStage(STAGES.ERROR);
    }
  }, [token]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  async function handleSendOtp() {
    setSendingOtp(true);
    setOtpError("");
    try {
      await api.post(`/public/payment/${token}/send-otp`);
      setOtpSentOnce(true);
      setStage(STAGES.ENTER_OTP);
    } catch (err) {
      setOtpError(apiErrorMessage(err, "Could not send the OTP. Please try again."));
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setVerifyingOtp(true);
    setOtpError("");
    try {
      const res = await api.post(`/public/payment/${token}/verify-otp`, { otp });
      setSession(res.data.session);
      setStage(STAGES.GATEWAY);
    } catch (err) {
      setOtpError(apiErrorMessage(err, "Incorrect OTP."));
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handlePay() {
    setStage(STAGES.PAYING);
    setError("");
    try {
      const res = await api.post(`/public/payment/${token}/pay`);
      setSession(res.data.session);
      setStage(STAGES.SUCCESS);
    } catch (err) {
      setError(apiErrorMessage(err, "Payment could not be completed."));
      setStage(STAGES.GATEWAY);
    }
  }

  return (
    <div className="min-h-screen bg-navy flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="w-11 h-11 rounded-lg bg-emerald flex items-center justify-center mb-3">
            <ScrollText size={20} className="text-white" />
          </div>
          <h1 className="font-display text-xl text-white tracking-tight">DeepAI Automation Technologies</h1>
          <p className="text-white/45 text-xs mt-1 flex items-center gap-1.5">
            <ShieldCheck size={12} /> Secure Payment Portal
          </p>
        </div>

        <div className="bg-white rounded-xl border border-line p-6">
          {stage === STAGES.LOADING && (
            <div className="flex items-center justify-center py-10 text-ink-soft">
              <Spinner size={20} className="mr-2" /> Verifying your payment link...
            </div>
          )}

          {stage === STAGES.ERROR && (
            <div className="text-center py-6">
              <AlertTriangle size={32} className="text-rust mx-auto mb-3" />
              <p className="font-display text-lg text-ink mb-1">Link not valid</p>
              <p className="text-sm text-ink-soft">{error}</p>
            </div>
          )}

          {session && stage !== STAGES.LOADING && stage !== STAGES.ERROR && (
            <InvoiceSummary session={session} />
          )}

          {stage === STAGES.REQUEST_OTP && (
            <div className="mt-5">
              {otpError && (
                <div className="mb-3">
                  <Alert type="error">{otpError}</Alert>
                </div>
              )}
              <p className="text-sm text-ink-soft mb-4">
                For your security, we'll email a one-time passcode to your registered email address before you
                can proceed to payment.
              </p>
              <Button onClick={handleSendOtp} disabled={sendingOtp} className="w-full">
                {sendingOtp ? <Spinner size={15} /> : <KeyRound size={15} />}
                {sendingOtp ? "Sending code..." : "Send verification code"}
              </Button>
            </div>
          )}

          {stage === STAGES.ENTER_OTP && (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              {otpError && <Alert type="error">{otpError}</Alert>}
              <div>
                <label className="block text-xs font-medium text-ink-soft uppercase tracking-wide mb-1.5">
                  Enter 6-digit code
                </label>
                <input
                  autoFocus
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  className="input text-center text-2xl tracking-[0.5em] font-mono"
                  placeholder="——————"
                />
                <p className="text-xs text-ink-soft mt-2">
                  We emailed a code to {maskEmail(session?.company_name)}. It expires shortly, and never share
                  it with anyone.
                </p>
              </div>
              <Button type="submit" disabled={verifyingOtp || otp.length !== 6} className="w-full">
                {verifyingOtp ? <Spinner size={15} /> : <Lock size={15} />}
                {verifyingOtp ? "Verifying..." : "Verify & Continue"}
              </Button>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="w-full text-center text-xs text-emerald hover:underline"
              >
                {sendingOtp ? "Resending..." : "Resend code"}
              </button>
            </form>
          )}

          {stage === STAGES.GATEWAY && (
            <div className="mt-5">
              {error && (
                <div className="mb-3">
                  <Alert type="error">{error}</Alert>
                </div>
              )}
              <div className="rounded-lg border border-emerald/30 bg-emerald-soft px-4 py-3 mb-4 flex items-center gap-2 text-sm text-emerald">
                <CheckCircle2 size={16} /> Identity verified. You're ready to pay.
              </div>
              <p className="text-xs text-ink-soft mb-4 leading-relaxed">
                This is a demo payment gateway for proof-of-concept purposes. In production this step hands off
                to a real payment processor (e.g. Razorpay / PayU / UPI).
              </p>
              <Button onClick={handlePay} className="w-full">
                <CreditCard size={16} /> Pay {formatCurrency(session.amount, session.currency)} Now
              </Button>
            </div>
          )}

          {stage === STAGES.PAYING && (
            <div className="flex items-center justify-center py-10 text-ink-soft">
              <Spinner size={20} className="mr-2" /> Processing payment...
            </div>
          )}

          {stage === STAGES.SUCCESS && (
            <div className="text-center py-4 mt-2">
              <div className="w-14 h-14 rounded-full bg-emerald-soft border border-emerald/30 flex items-center justify-center mx-auto mb-4 animate-stamp">
                <CheckCircle2 size={28} className="text-emerald" />
              </div>
              <p className="font-display text-xl text-ink mb-1">Payment Successful</p>
              <p className="text-sm text-ink-soft">
                A confirmation has been sent to your email. Thank you for your business.
              </p>
            </div>
          )}
        </div>

        <p className="text-center text-white/35 text-xs mt-6">
          Always confirm this page's link matches the one from our official emails before entering any code.
        </p>
      </div>
    </div>
  );
}

function InvoiceSummary({ session }) {
  return (
    <div className="rounded-lg border border-line divide-y divide-line overflow-hidden mb-1">
      <Row label="Company" value={session.company_name} />
      <Row label="Invoice" value={session.invoice_number} mono />
      <Row label="Billing Month" value={formatMonth(session.month)} />
      {session.product_details && <Row label="Goods / Services" value={session.product_details} />}
      <div className="flex items-center justify-between px-4 py-3 bg-paper-dim">
        <span className="text-sm font-medium text-ink">Amount Due</span>
        <span className="amount-figure text-lg font-semibold text-emerald">
          {formatCurrency(session.amount, session.currency)}
        </span>
      </div>
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5 text-sm">
      <span className="text-ink-soft">{label}</span>
      <span className={mono ? "font-mono text-xs text-ink" : "text-ink"}>{value}</span>
    </div>
  );
}

function maskEmail(name) {
  return "the email on file for " + (name || "this company");
}
