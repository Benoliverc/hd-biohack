import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "See how your designs click · Baseline Soul",
  description:
    "Compare your Human Design with someone who invited you. Your birth details stay private.",
  openGraph: {
    title: "See how your designs click · Baseline Soul",
    description:
      "Compare your Human Design with someone who invited you. Your birth details stay private.",
    url: "https://hdbaseline.com/meet",
    siteName: "HD Baseline",
    type: "website",
    images: [
      {
        url: "/og/soul-invite-1200x630.png",
        width: 1200,
        height: 630,
        alt: "Baseline Soul: See how your designs click.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "See how your designs click · Baseline Soul",
    description:
      "Compare your Human Design with someone who invited you. Your birth details stay private.",
    images: ["/og/soul-invite-1200x630.png"],
  },
};

export default function MeetLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
