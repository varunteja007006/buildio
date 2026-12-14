import type { ReactNode } from "react";

import { LibraryAccess } from "@/components/library-access";

export default function LibraryLayout({ children }: { children: ReactNode }) {
  return <LibraryAccess>{children}</LibraryAccess>;
}
