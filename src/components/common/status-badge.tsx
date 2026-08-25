import { AlertTriangle, Check, Circle, LoaderCircle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RestoreStatus } from "@/types/restore";

const labels: Record<RestoreStatus, string> = { idle: "Aguardando", validating: "Validando", ready: "Pronto", starting: "Iniciando", running: "Em andamento", cancelling: "Cancelando", cancelled: "Cancelado", success: "Concluído", failed: "Falhou" };
export function StatusBadge({ status }: { status: RestoreStatus }) {
  const success = status === "success" || status === "ready";
  const danger = status === "failed";
  const warning = status === "cancelled" || status === "cancelling";
  const active = ["validating", "starting", "running"].includes(status);
  const Icon = success ? Check : danger ? X : warning ? AlertTriangle : active ? LoaderCircle : Circle;
  return <Badge className={cn(success && "text-success", danger && "text-destructive", warning && "text-warning", active && "text-primary")}><Icon className={cn("size-3", active && "animate-spin motion-reduce:animate-none")} />{labels[status]}</Badge>;
}
