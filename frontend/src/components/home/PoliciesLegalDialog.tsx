"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import type { clubPolicies } from "@/lib/clubPolicies";

export default function PoliciesLegalDialog({
  initialPolicy,
  policies,
  onClose,
}: {
  initialPolicy: string;
  policies: ReturnType<typeof clubPolicies>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(initialPolicy);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="club-policies-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-auto rounded-3xl border border-[#F5C724]/35 bg-[#0B1E16] text-[#F7F4EB] shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div>
        <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#122B21] px-5 py-4 sm:px-7">
          <h2 id="club-policies-title" className="flex items-center gap-2 text-xl font-bold">
            <ShieldCheck className="size-5 text-[#F5C724]" aria-hidden="true" />
            Policies &amp; Legal
          </h2>
          <button type="button" aria-label="Close policies" className="grid size-11 place-items-center rounded-full border border-white/15 hover:bg-white/10" onClick={onClose}>
            <X className="size-4" />
          </button>
        </div>
        <div aria-label="Policy sections" className="flex flex-wrap gap-2 border-b border-white/10 px-5 py-3 sm:px-7">
          {policies.map(policy => (
            <button
              key={policy.id}
              type="button"
              aria-pressed={selected === policy.id}
              className="min-h-11 rounded-full border border-white/20 px-4 text-xs font-bold aria-pressed:bg-[#F5C724] aria-pressed:text-[#122B21]"
              onClick={() => setSelected(policy.id)}
            >
              {policy.title}
            </button>
          ))}
        </div>
        <div className="px-5 py-5 sm:px-7">
          {policies.filter(policy => policy.id === selected).map(policy => (
            <section key={policy.id} className="space-y-2 rounded-2xl border border-white/10 bg-[#10251C] p-4 sm:p-5">
              <h3 className="text-sm font-bold text-[#F5C724]">{policy.title}</h3>
              <p className="text-sm leading-relaxed">{policy.description}</p>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
