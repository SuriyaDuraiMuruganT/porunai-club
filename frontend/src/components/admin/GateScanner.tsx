"use client";

import { useEffect, useRef, useState } from "react";

/** Opens the rear camera and calls onScan once with the decoded QR text. */
export default function GateScanner({ onScan, onClose }: { onScan: (text: string) => void; onClose: () => void }) {
  const [error, setError] = useState("");
  const done = useRef(false);
  const onScanRef = useRef(onScan);
  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;
    let cancelled = false;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      scanner = new Html5Qrcode("gate-scanner-view");
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (text) => {
            if (done.current) return;
            done.current = true;
            onScanRef.current(text.trim());
          },
          () => {}
        );
      } catch {
        setError("Camera unavailable. Allow camera access (needs HTTPS) or type the code.");
      }
    })();
    return () => {
      cancelled = true;
      // stop() rejects if scanning never started; nothing to clean up then
      scanner?.stop().then(() => scanner?.clear()).catch(() => {});
    };
  }, []);

  return (
    <div className="rounded-2xl border border-white/15 bg-[#0f1e26] p-3 space-y-2">
      <div id="gate-scanner-view" className="w-full max-w-sm mx-auto overflow-hidden rounded-xl" />
      {error && <p className="text-xs text-red-300">{error}</p>}
      <button
        type="button"
        onClick={onClose}
        className="rounded-xl border border-white/20 px-4 py-2 text-xs font-bold text-white cursor-pointer"
      >
        Close camera
      </button>
    </div>
  );
}
