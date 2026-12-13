import { HumanDesignGuide } from "./HumanDesignGuide";

/** The hero stays in page.tsx. This guide is the v5 section below it. */
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <HumanDesignGuide />
    </>
  );
}
