import { cn } from "@/lib/utils";
import type { ReviewStatus } from "@/types/database";

const styles: Record<ReviewStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  approved: "bg-emerald-100 text-emerald-900",
  rejected: "bg-red-100 text-red-900",
};

export function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 font-sans text-xs font-medium capitalize", styles[status])}>{status}</span>
  );
}
