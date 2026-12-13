import { HumanDesignGuide } from "./HumanDesignGuide";
import { LoginLocaleProvider } from "./loginLocale";

/** The hero stays in page.tsx. This guide is the section below it. */
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <LoginLocaleProvider>
      {children}
      <HumanDesignGuide />
    </LoginLocaleProvider>
  );
}
