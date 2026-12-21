import { Suspense } from "react";
import ConditionalFooter from "@/components/home/ConditionalFooter";
import { TrayProvider } from "@/components/booking/TrayContext";
import TrayDrawer from "@/components/booking/TrayDrawer";
import { BookingSheetProvider } from "@/components/booking/BookingSheetContext";
import { AuthProvider } from "@/components/auth/AuthContext";
import AuthModal from "@/components/auth/AuthModal";
import PublicLayoutShell from "@/components/home/PublicLayoutShell";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <TrayProvider>
        <BookingSheetProvider>
          <PublicLayoutShell>
            <Suspense fallback={<div className="min-h-[60vh]" />}>{children}</Suspense>
            <ConditionalFooter />
          </PublicLayoutShell>
          <TrayDrawer />
          <AuthModal />
        </BookingSheetProvider>
      </TrayProvider>
    </AuthProvider>
  );
}
