"use client";

import { Lock } from "lucide-react";

interface AdminOnlyLockCardProps {
  title: string;
  description: string;
  onSwitchToAdmin?: () => void;
}

export function AdminOnlyLockCard({
  title,
  description,
  onSwitchToAdmin,
}: AdminOnlyLockCardProps) {
  return (
    <div className="rounded-xl border border-[#C2590C]/30 bg-[#FFF4EB] p-8 text-center space-y-3">
      <Lock className="h-7 w-7 text-[#C2590C] mx-auto" aria-hidden="true" />
      <h2 className="font-display text-lg font-bold text-[#141829]">{title}</h2>
      <p className="text-sm text-[#334155] max-w-lg mx-auto">{description}</p>
      {onSwitchToAdmin && (
        <button
          type="button"
          onClick={onSwitchToAdmin}
          className="rounded-lg bg-[#242464] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1A1A4E]"
        >
          Admin Rolüne Geçip İncele
        </button>
      )}
    </div>
  );
}
