import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#0B1F19] px-6 text-center">
      <div className="max-w-md space-y-4">
        <p className="text-sm font-bold uppercase tracking-widest text-[#F5C724]">Error 404</p>
        <h1 className="text-3xl font-bold text-white">We couldn&apos;t find that page</h1>
        <p className="text-sm text-[#B5C7BF]">The address may be wrong, or the page has moved. Let&apos;s get you back to the club.</p>
        <Link href="/" className="inline-block rounded-full bg-[#F5C724] px-6 py-3 text-sm font-bold text-[#081116]">
          Back to Home
        </Link>
      </div>
    </main>
  );
}
