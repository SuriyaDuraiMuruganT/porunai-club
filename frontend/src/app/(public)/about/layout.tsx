import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About the Club",
  description: "The story behind Porunai Sports & Recreation Club and the founders who built it in Tirunelveli.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
