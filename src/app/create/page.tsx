import { Suspense } from "react";
import { Creator } from "@/components/creator";

export default function CreatePage() {
  return (
    <Suspense fallback={<p className="empty">Opening the constructor…</p>}>
      <Creator />
    </Suspense>
  );
}
