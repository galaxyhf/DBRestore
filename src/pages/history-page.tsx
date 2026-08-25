import { useMemo, useState } from "react";
import { Clipboard, FileText, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/common/status-badge";
import { Dialog } from "@/components/ui/dialog";
import { historyStore } from "@/services/storage";
import type { RestoreHistoryItem, RestoreStatus } from "@/types/restore";
import { formatBytes, formatDuration } from "@/lib/utils";

export function HistoryPage() {
  const [items, setItems] = useState(() => historyStore.get());
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | RestoreStatus>("all");
  const [selected, setSelected] = useState<RestoreHistoryItem | null>(null);
  const filtered = useMemo(() => items.filter((item) => {
    const matchesQuery = [item.database, item.server, item.file, item.provider].some((value) => value?.toLowerCase().includes(query.toLowerCase()));
    return matchesQuery && (status === "all" || item.status === status);
  }), [items, query, status]);
  return <>
    <PageHeader title="Histórico" description="Consulte resultados, dados de execução e logs locais. Senhas nunca são registradas." actions={items.length > 0 && <Button variant="outline" onClick={() => { if (confirm("Remover todo o histórico local?")) { historyStore.clear(); setItems([]); } }}><Trash2 className="size-4" />Limpar histórico</Button>} />
    <div className="mb-4 flex flex-wrap gap-3"><div className="relative min-w-[240px] flex-1"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar database, servidor ou arquivo" aria-label="Buscar no histórico" /></div><select value={status} onChange={(event) => setStatus(event.target.value as typeof status)} className="h-9 rounded-md border bg-background px-3 text-sm" aria-label="Filtrar por status"><option value="all">Todos os status</option><option value="success">Concluído</option><option value="failed">Falhou</option><option value="cancelled">Cancelado</option></select></div>
    <Card className="overflow-hidden">{filtered.length === 0 ? <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center"><FileText className="mb-3 size-7 text-muted-foreground" /><p className="font-medium">Nenhum registro encontrado</p><p className="mt-1 text-sm text-muted-foreground">Ajuste os filtros ou execute uma restauração.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-muted text-xs text-muted-foreground"><tr><th className="px-4 py-3 font-medium">Início</th><th className="px-4 py-3 font-medium">Tipo</th><th className="px-4 py-3 font-medium">Destino</th><th className="px-4 py-3 font-medium">Arquivo</th><th className="px-4 py-3 font-medium">Duração</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3"><span className="sr-only">Ações</span></th></tr></thead><tbody className="divide-y">{filtered.map((item) => <tr key={item.id}><td className="whitespace-nowrap px-4 py-3">{new Date(item.startedAt).toLocaleString("pt-BR")}</td><td className="px-4 py-3 capitalize">{item.provider}</td><td className="px-4 py-3">{item.database || "—"}</td><td className="max-w-60 truncate px-4 py-3" title={item.file}>{item.file}</td><td className="px-4 py-3">{formatDuration(item.durationSeconds)}</td><td className="px-4 py-3"><StatusBadge status={item.status} /></td><td className="px-4 py-3 text-right"><Button variant="ghost" size="sm" onClick={() => setSelected(item)}>Detalhes</Button></td></tr>)}</tbody></table></div>}</Card>
    <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)} title="Detalhes da restauração" description={selected?.id}>{selected && <div className="space-y-4"><dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Servidor</dt><dd>{selected.server || "—"}{selected.port ? `:${selected.port}` : ""}</dd></div><div><dt className="text-muted-foreground">Database</dt><dd>{selected.database || "—"}</dd></div><div><dt className="text-muted-foreground">Arquivo</dt><dd className="break-all">{selected.file}</dd></div><div><dt className="text-muted-foreground">Tamanho</dt><dd>{formatBytes(selected.fileSize)}</dd></div><div><dt className="text-muted-foreground">Ferramenta</dt><dd>{selected.tool || "—"} {selected.toolVersion || ""}</dd></div><div><dt className="text-muted-foreground">Exit code</dt><dd>{selected.exitCode ?? "—"}</dd></div></dl><div><div className="mb-2 flex items-center justify-between"><h3 className="font-medium">Logs</h3><Button variant="outline" size="sm" onClick={() => { void navigator.clipboard.writeText(selected.logs.map((log) => `[${log.timestamp}] ${log.message}`).join("\n")); toast.success("Logs copiados."); }}><Clipboard className="size-3.5" />Copiar</Button></div><pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap">{selected.logs.length ? selected.logs.map((log) => `[${new Date(log.timestamp).toLocaleTimeString("pt-BR")}] ${log.message}`).join("\n") : "Nenhum log disponível."}</pre></div></div>}</Dialog>
  </>;
}
