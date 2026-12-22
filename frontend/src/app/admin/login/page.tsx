"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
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
  const reduced = useReducedMotion();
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
    <main className="relative min-h-screen overflow-hidden bg-[#07130E] flex items-center justify-center p-4">
      <div aria-hidden="true" className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[#1a4937]/60 blur-3xl motion-safe:animate-pulse" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 h-[26rem] w-[26rem] rounded-full bg-[#F5C724]/20 blur-3xl motion-safe:animate-pulse" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: "linear-gradient(to right, #F5C724 1px, transparent 1px), linear-gradient(to bottom, #F5C724 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />
      <motion.form
        onSubmit={handleLogin}
        initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md rounded-3xl border border-[#F5C724]/35 bg-[#0C1E17]/90 backdrop-blur-2xl p-6 sm:p-8 space-y-5 shadow-[0_30px_80px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#17362A] text-[#F5C724]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-white leading-tight">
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
        <div className="text-right text-xs">
          <Link href="/" className="text-[#B5C7BF] hover:text-white transition">Back to Website</Link>
        </div>
      </motion.form>
    </main>
  );
}
