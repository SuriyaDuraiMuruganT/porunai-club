"use client";

import Link from "next/link";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#0B1F19] px-6 text-center">
      <div role="alert" className="max-w-md space-y-4">
        <h1 className="text-3xl font-bold text-white">Something went wrong</h1>
        <p className="text-sm text-[#B5C7BF]">This page could not load. Please try again. If it keeps happening, contact the club.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => retry()} className="rounded-full bg-[#F5C724] px-6 py-3 text-sm font-bold text-[#081116] cursor-pointer">
            Try again
          </button>
          <Link href="/" className="rounded-full border border-white/25 px-6 py-3 text-sm font-bold text-white">
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
