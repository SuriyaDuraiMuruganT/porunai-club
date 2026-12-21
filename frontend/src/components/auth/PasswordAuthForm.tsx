"use client";

import React, { useEffect, useState } from "react";
import { Check, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { API_BASE_URL as API_BASE } from "@/lib/api";
import type { AuthUser } from "./AuthContext";
import GoogleSignInButton, { LAST_LOGIN_KEY, readLastLogin } from "./GoogleSignInButton";

export interface PasswordAuthResult {
  user: AuthUser;
  token: string;
  isNewUser: boolean;
}

const REMEMBER_KEY = "porunai_phone";

// Accept pasted "+91 98765 43210", "91…" or "0…" and keep only the 10-digit mobile number.
function toTenDigits(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  else if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

// 9000000000 -> "900 000 0000"
const formatPhone = (d: string) => [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(" ");

function passwordStrength(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[a-zA-Z]/.test(pw)) score++;
  if (pw.length >= 12 || /[^a-zA-Z0-9]/.test(pw)) score++;
  if (pw.length < 8) score = Math.min(score, 1);
  return { score, label: ["Too short", "Weak", "Okay", "Good", "Strong"][score] };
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
  const [capsOn, setCapsOn] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [remember, setRemember] = useState(true);
  const [usedBefore] = useState(() => typeof window !== "undefined" && readLastLogin() === "password");

  // Prefill the number saved on this device (never the password: that is the browser/password manager's job).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved && /^[6-9]\d{9}$/.test(saved)) setPhone(saved);
    } catch {
      /* storage blocked: nothing to prefill */
    }
  }, []);

  const digits = phone; // state already holds only the 10-digit number
  const strength = passwordStrength(password);
  // Say what is missing as soon as the customer has typed something, instead of a silently greyed-out button.
  const phoneHint = !digits
    ? null
    : !/^[6-9]/.test(digits)
      ? "Indian mobile numbers start with 6, 7, 8 or 9."
      : digits.length < 10
        ? `${10 - digits.length} more digit${10 - digits.length === 1 ? "" : "s"} to go.`
        : null;
  const nameHint = mode === "register" && nameTouched && name.trim().length < 2 ? "Please enter your name." : null;
  const passwordHint = mode === "register" && password && password.length < 8 ? "Use at least 8 characters." : null;
  const valid = /^[6-9]\d{9}$/.test(digits) && password.length >= (mode === "register" ? 8 : 1) && (mode === "login" || name.trim().length >= 2);

  const switchMode = (m: "login" | "register") => {
    setMode(m);
    setError(null);
    setShowPassword(false);
  };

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
      try {
        if (remember) localStorage.setItem(REMEMBER_KEY, digits);
        else localStorage.removeItem(REMEMBER_KEY);
        localStorage.setItem(LAST_LOGIN_KEY, "password");
      } catch {
        /* ignore */
      }
      onDone({ user: data.user as AuthUser, token: String(data.token || ""), isNewUser: Boolean(data.isNewUser) });
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "w-full rounded-2xl border border-[#F5C724]/25 bg-[#081116]/90 px-3.5 py-3 text-base font-semibold text-white placeholder:text-white/45 focus:outline-none focus:border-[#F5C724]";

  return (
    <form onSubmit={submit} method="post" className="space-y-4 font-[family-name:var(--font-dm-sans)]">
      <div className="space-y-3 pr-8">
        <h2 className="font-editorial text-2xl font-bold tracking-tight text-white">
          {mode === "login" ? "Welcome back" : "Join Porunai Club"}
        </h2>
        <div role="tablist" aria-label="Log in or create an account" className="grid grid-cols-2 rounded-full border border-[#F5C724]/25 bg-[#081116]/70 p-1 text-xs font-bold">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`rounded-full py-2 transition cursor-pointer ${mode === m ? "bg-[#F5C724] text-[#081116]" : "text-[#B5C7BF] hover:text-white"}`}
            >
              {m === "login" ? "Log in" : "Create account"}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#d4e0da] leading-relaxed">
          {mode === "login" ? "Use your mobile number and password." : "It takes 20 seconds. No OTP needed."}
        </p>
      </div>

      {mode === "register" && (
        <div className="space-y-1.5">
          <label htmlFor="porunai-auth-name" className="text-xs font-semibold text-[#F4F6F5]">Full name</label>
          <input
            id="porunai-auth-name"
            name="name"
            className={field}
            autoComplete="name"
            autoFocus
            maxLength={140}
            placeholder="As you want it on bookings"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setNameTouched(true)}
            aria-invalid={Boolean(nameHint)}
          />
          {nameHint && <p className="text-xs text-amber-200">{nameHint}</p>}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="porunai-auth-phone" className="text-xs font-semibold text-[#F4F6F5]">Mobile number (+91)</label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-2 pl-3.5 text-base font-semibold text-white/70">
            +91<span className="h-5 w-px bg-white/20" />
          </span>
          <input
            id="porunai-auth-phone"
            name="phone"
            className={`${field} pl-16 tracking-wide tabular-nums`}
            type="tel"
            inputMode="numeric"
            // "username" lets password managers save and refill the number together with the password
            autoComplete={mode === "login" ? "username" : "tel-national"}
            autoFocus={mode === "login"}
            placeholder="900 000 0000"
            value={formatPhone(phone)}
            onChange={(e) => setPhone(toTenDigits(e.target.value))}
            aria-invalid={Boolean(phoneHint)}
            aria-describedby={phoneHint ? "porunai-auth-phone-hint" : undefined}
          />
          {digits.length === 10 && !phoneHint && (
            <Check className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300" />
          )}
        </div>
        {phoneHint && <p id="porunai-auth-phone-hint" role="status" className="text-xs text-amber-200">{phoneHint}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="porunai-auth-password" className="text-xs font-semibold text-[#F4F6F5]">
          Password{mode === "register" ? " (at least 8 characters)" : ""}
        </label>
        <div className="relative">
          <input
            id="porunai-auth-password"
            name="password"
            className={`${field} pr-12`}
            type={showPassword ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyUp={(e) => setCapsOn(e.getModifierState("CapsLock"))}
            onBlur={() => setCapsOn(false)}
            maxLength={128}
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
        {capsOn && <p className="text-xs text-amber-200">Caps Lock is on.</p>}
        {passwordHint && <p id="porunai-auth-password-hint" className="text-xs text-amber-200">{passwordHint}</p>}
        {mode === "register" && password && (
          <div className="space-y-1" aria-live="polite">
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    i <= strength.score
                      ? strength.score <= 1 ? "bg-rose-400" : strength.score === 2 ? "bg-amber-300" : "bg-emerald-400"
                      : "bg-white/10"
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] text-[#d4e0da]">
              {strength.label}. Mix letters, numbers or a symbol for a stronger password.
            </p>
          </div>
        )}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-xs text-[#d4e0da]">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="h-4 w-4 accent-[#F5C724]"
        />
        Remember my mobile number on this device
      </label>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={!valid || busy}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F5C724] to-[#ffd644] px-6 py-3.5 text-sm font-bold text-[#081116] disabled:from-[#1d3a2d] disabled:to-[#1d3a2d] disabled:text-[#F5C724] disabled:border disabled:border-[#F5C724]/40 disabled:cursor-not-allowed cursor-pointer"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? "Log in" : "Create account"}
      </button>

      {usedBefore && mode === "login" && (
        <p className="-mt-2 text-center text-[11px] text-emerald-300">✓ You used mobile and password last time</p>
      )}

      <GoogleSignInButton onDone={onDone} />

      {mode === "login" && (
        <p className="text-center text-xs text-[#d4e0da]">
          Forgot your password? Please contact the club and we will help you.
        </p>
      )}

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#d4e0da]">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
        Your password is stored encrypted. We never see it.
      </p>
    </form>
  );
}
