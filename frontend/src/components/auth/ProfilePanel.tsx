"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import ProfileContent from "./ProfileContent";

export default function ProfilePanel({ onClose, onLogout }: { onClose: () => void; onLogout: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closePanel = () => {
    dialogRef.current?.close();
    onClose();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="My profile"
      onCancel={(event) => {
        event.preventDefault();
        closePanel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closePanel();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-lg overflow-y-auto overscroll-contain border-l border-[#F5C724]/30 bg-[#081116] text-white backdrop:bg-black/65"
    >
      <div className="min-h-full">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#081116] px-5 py-3">
          <h2 className="text-lg font-bold">My profile</h2>
          <button type="button" aria-label="Close profile" onClick={closePanel} className="cursor-pointer rounded-full p-2 text-[#B5C7BF] hover:bg-white/10 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </header>
        <ProfileContent onClose={closePanel} onLogout={() => {
          dialogRef.current?.close();
          onLogout();
        }} />
      </div>
    </dialog>
  );
}
