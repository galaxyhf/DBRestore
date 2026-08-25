import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./button";

export function Dialog({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onOpenChange(false); }} onClose={() => onOpenChange(false)} className="m-auto w-[min(92vw,520px)] rounded-lg border bg-popover p-0 text-foreground backdrop:bg-black/55">
      <div className="flex items-start justify-between gap-4 border-b p-5">
        <div><h2 className="text-base font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>
        <Button variant="ghost" size="icon" aria-label="Fechar" onClick={() => onOpenChange(false)}><X className="size-4" /></Button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
