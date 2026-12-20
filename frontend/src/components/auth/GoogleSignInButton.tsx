"use client";

import React, { useEffect, useRef, useState } from "react";
import { API_BASE_URL as API_BASE } from "@/lib/api";
import type { AuthUser } from "./AuthContext";
import type { PasswordAuthResult } from "./PasswordAuthForm";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const GSI_SRC = "https://accounts.google.com/gsi/client";

type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
};
type WindowWithGoogle = Window & { google?: { accounts: { id: GoogleId } } };

/** "Sign in with Google" button. Renders nothing until NEXT_PUBLIC_GOOGLE_CLIENT_ID is set. */
export default function GoogleSignInButton({ onDone }: { onDone: (r: PasswordAuthResult) => void }) {
  const box = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!CLIENT_ID || !box.current) return;
    const el = box.current;

    const start = () => {
      const id = (window as WindowWithGoogle).google?.accounts.id;
      if (!id) return;
      id.initialize({
        client_id: CLIENT_ID,
        callback: async ({ credential }) => {
          setError(null);
          try {
            const res = await fetch(`${API_BASE}/api/auth/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ credential }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              setError(data.error || "Google sign-in failed. Please try again.");
              return;
            }
            doneRef.current({ user: data.user as AuthUser, token: String(data.token || ""), isNewUser: Boolean(data.isNewUser) });
          } catch {
            setError("Could not reach the server. Check your connection and try again.");
          }
        },
      });
      id.renderButton(el, { theme: "filled_black", size: "large", shape: "pill", text: "continue_with", width: 280 });
    };

    if ((window as WindowWithGoogle).google) {
      start();
      return;
    }
    let script = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", start);
    return () => script?.removeEventListener("load", start);
  }, []);

  if (!CLIENT_ID) return null;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 text-[11px] text-[#d4e0da]">
        <span className="h-px flex-1 bg-white/15" />
        or
        <span className="h-px flex-1 bg-white/15" />
      </div>
      <div ref={box} className="flex justify-center" />
      {error && (
        <div role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}
    </div>
  );
}
