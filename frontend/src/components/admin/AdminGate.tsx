"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  API_BASE_URL,
  StaffProfile,
  clearStaffSession,
  getStaffSession,
  setStaffSession,
} from "@/lib/api";
import AdminCommandStudio from "./AdminCommandStudio";
import StaffScanner from "./StaffScanner";
import type { StaffUser } from "./AdminTypes";

/** Only renders the admin studio for a verified, signed-in staff member. */
export default function AdminGate() {
  const router = useRouter();
  const [user, setUser] = useState<StaffProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    const session = getStaffSession();
    if (!session) {
      router.replace("/admin/login");
      return;
    }
    fetch(`${API_BASE_URL}/api/staff/me`, {
      headers: { Authorization: `Bearer ${session.token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("expired");
        const data = (await res.json()) as { user: StaffProfile };
        if (cancelled) return;
        setStaffSession({ token: session.token, user: data.user });
        setUser(data.user);
      })
      .catch(() => {
        clearStaffSession();
        if (!cancelled) router.replace("/admin/login");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const signOut = () => {
    clearStaffSession();
    router.replace("/admin/login");
  };

  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#081116] text-xs text-[#B5C7BF]">
        Checking your sign-in…
      </main>
    );
  }
  return (
    <>
      <AdminCommandStudio sessionUser={user as StaffUser} onSignOut={signOut} />
      <StaffScanner staffName={user.full_name} />
    </>
  );
}
