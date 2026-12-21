"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import {
  API_BASE_URL,
  StaffProfile,
  getStaffSession,
  setStaffSession,
} from "@/lib/api";

const LAST_ADMIN_KEY = "porunai_last_admin_id";

// Digits-only input shows as "900 000 0000"; names like PSC-STF-014 are left alone.
const formatId = (v: string) => {
  if (!/^[\d\s]*$/.test(v)) return v;
  const d = v.replace(/\s/g, "").slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(" ");
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (getStaffSession()) {
      router.replace("/admin");
      return;
    }
    // Same-device autofill: username only; the browser's password manager fills the password.
    const last = localStorage.getItem(LAST_ADMIN_KEY);
    if (last) setIdentifier(formatId(last));
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const sendId = /^[\d\s]+$/.test(identifier) ? identifier.replace(/\s/g, "") : identifier.trim();
    try {
      const res = await fetch(`${API_BASE_URL}/api/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: sendId, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        user?: StaffProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setError(
          res.status === 401
            ? "Invalid Username / Staff ID or Password"
            : data.error || "Sign-in failed. Please try again."
        );
        return;
      }
      localStorage.setItem(LAST_ADMIN_KEY, sendId);
      setStaffSession({ token: data.token, user: data.user });
      router.push("/admin");
    } catch {
      setError("Cannot reach the server. Check that the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#0b1b14] via-[#122B21] to-[#081116] flex items-center justify-center p-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-3xl border border-[#F5C724]/30 bg-[#081116]/85 backdrop-blur-2xl p-8 space-y-5 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#17362A] text-[#F5C724]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[#F4F6F5]">
              Porunai Command Studio
            </h1>
            <p className="text-xs text-[#B5C7BF]">
              Staff &amp; Super Admin Sign In
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-300"
          >
            {error}
          </div>
        )}

        <div className="space-y-3">
          <input
            type="text"
            name="username"
            inputMode="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(formatId(e.target.value))}
            placeholder="900 000 0000 or Staff ID"
            className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-4 py-3 text-xs text-white focus:border-[#F5C724] focus:outline-none"
          />
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              name="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-white/15 bg-[#0f1e26] px-4 py-3 pr-11 text-xs text-white focus:border-[#F5C724] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-3 flex items-center text-[#B5C7BF] hover:text-[#F5C724] cursor-pointer"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-[#F5C724] hover:bg-[#ffd644] disabled:opacity-60 py-3 text-xs font-bold text-[#081116] transition cursor-pointer"
        >
          {busy ? "Signing in…" : "Sign In to Command Studio"}
        </button>
      </form>
    </main>
  );
}
