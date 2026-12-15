import { ReactNode } from "react";

interface OperatorGateProps {
  open: boolean;
  children: ReactNode;
}

export default function OperatorGate({ open, children }: OperatorGateProps) {

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto overscroll-contain bg-slate-900/20">
      <div className="flex min-h-dvh items-center justify-center p-4">{children}</div>
    </div>
  );
}
