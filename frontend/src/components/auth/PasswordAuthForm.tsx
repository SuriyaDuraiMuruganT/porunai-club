"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { API_BASE_URL as API_BASE } from "@/lib/api";
import type { AuthUser } from "./AuthContext";

export interface PasswordAuthResult {
  user: AuthUser;
  token: string;
  isNewUser: boolean;
}

/** Mobile number + password: log in, or create an account. */
export default function PasswordAuthForm({ onDone }: { onDone: (r: PasswordAuthResult) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const digits = phone.replace(/\D/g, "").slice(-10);
  // Say what is missing as soon as the customer has typed something, instead of a silently greyed-out button.
  const phoneHint = phone && digits.length < 10 ? "Enter all 10 digits of your mobile number." : null;
  const passwordHint = mode === "register" && password && password.length < 8 ? "Use at least 8 characters." : null;
  const valid = digits.length === 10 && password.length >= (mode === "register" ? 8 : 1) && (mode === "login" || name.trim().length >= 2);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(mode === "login" ? { phone: digits, password } : { phone: digits, password, full_name: name.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }
      onDone({ user: data.user as AuthUser, token: String(data.token || ""), isNewUser: Boolean(data.isNewUser) });
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "w-full rounded-2xl border border-[#F5C724]/25 bg-[#081116]/90 px-3.5 py-3 text-base font-semibold text-white placeholder:text-white/25 focus:outline-none focus:border-[#F5C724]";

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5 pr-8">
        <h2 className="text-2xl font-bold tracking-tight text-white">
          {mode === "login" ? "Log in" : "Create your account"}
        </h2>
        <p className="text-xs text-[#B5C7BF] leading-relaxed">Use your mobile number and a password.</p>
      </div>

      {mode === "register" && (
        <div className="space-y-1.5">
          <label htmlFor="porunai-auth-name" className="text-xs font-semibold text-[#B5C7BF]">Full name</label>
          <input id="porunai-auth-name" className={field} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="porunai-auth-phone" className="text-xs font-semibold text-[#B5C7BF]">Mobile number (+91)</label>
        <input
          id="porunai-auth-phone"
          className={field}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={12}
          placeholder="98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={Boolean(phoneHint)}
          aria-describedby={phoneHint ? "porunai-auth-phone-hint" : undefined}
        />
        {phoneHint && <p id="porunai-auth-phone-hint" className="text-xs text-amber-200">{phoneHint}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="porunai-auth-password" className="text-xs font-semibold text-[#B5C7BF]">
          Password{mode === "register" ? " (at least 8 characters)" : ""}
        </label>
        <div className="relative">
          <input
            id="porunai-auth-password"
            className={`${field} pr-12`}
            type={showPassword ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(passwordHint)}
            aria-describedby={passwordHint ? "porunai-auth-password-hint" : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#B5C7BF] hover:text-white cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {passwordHint && <p id="porunai-auth-password-hint" className="text-xs text-amber-200">{passwordHint}</p>}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={!valid || busy}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F5C724] to-[#ffd644] px-6 py-3.5 text-sm font-bold text-[#081116] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? "Log in" : "Create account"}
      </button>

      {mode === "login" && (
        <p className="text-center text-xs text-[#B5C7BF]">
          Forgot your password? Please contact the club and we will help you.
        </p>
      )}

      <button
        type="button"
        onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          setError(null);
        }}
        className="w-full text-center text-xs font-semibold text-[#F5C724] hover:underline cursor-pointer"
      >
        {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
      </button>
    </form>
  );
}
