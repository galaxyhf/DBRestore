import { useEffect, useRef, useState } from "react";
import { Clipboard, Pause, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { LogEvent } from "@/types/restore";

export function RestoreLog({ logs, onClear, timestamps = true }: { logs: LogEvent[]; onClear: () => void; timestamps?: boolean }) {
  const [autoScroll, setAutoScroll] = useState(true);
  const container = useRef<HTMLPreElement>(null);
  useEffect(() => { if (autoScroll && container.current) container.current.scrollTop = container.current.scrollHeight; }, [logs, autoScroll]);
  const text = logs.map((log) => `${timestamps ? `[${new Date(log.timestamp).toLocaleTimeString("pt-BR")}] ` : ""}${log.message}`).join("\n");
  return <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card px-4 py-2"><div><h3 className="text-sm font-semibold">Console de execução</h3><p className="text-xs text-muted-foreground">{logs.length.toLocaleString("pt-BR")} eventos</p></div><div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => setAutoScroll((value) => !value)}>{autoScroll ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}{autoScroll ? "Pausar rolagem" : "Retomar rolagem"}</Button><Button variant="ghost" size="sm" onClick={() => { void navigator.clipboard.writeText(text); toast.success("Logs copiados."); }} disabled={!logs.length}><Clipboard className="size-3.5" />Copiar</Button><Button variant="ghost" size="icon" onClick={onClear} disabled={!logs.length} aria-label="Limpar logs"><Trash2 className="size-3.5" /></Button></div></div><pre ref={container} tabIndex={0} aria-label="Logs da restauração" className="h-72 overflow-auto bg-[oklch(0.09_0_0)] p-4 font-mono text-xs leading-5 text-[oklch(0.88_0_0)] whitespace-pre-wrap selection:bg-primary/40">{text || "Os logs da restauração aparecerão aqui em tempo real."}</pre></Card>;
}
