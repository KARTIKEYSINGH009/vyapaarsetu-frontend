import type { ReactNode } from "react";
export const metadata = { title: "VyapaarSetu — Business Bridge for any business" };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
