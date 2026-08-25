import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Circle, Code2, LoaderCircle, Play, RotateCcw, Square } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { ElapsedTime } from "@/components/common/elapsed-time";
import { StatusBadge } from "@/components/common/status-badge";
import { RestoreLog } from "@/components/restore/restore-log";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { expectedRole } from "@/lib/utils";
import { settingsStore } from "@/services/storage";
import type { ToolInstallation } from "@/types/restore";
import { BackupSelector } from "@/features/postgres/components/backup-selector";
import { ConnectionForm } from "@/features/postgres/components/connection-form";
import { DatabaseSelector } from "@/features/postgres/components/database-selector";
import { usePostgresRestore } from "@/features/postgres/hooks/use-postgres-restore";
import { postgresService } from "@/features/postgres/services/postgres";
import type { BackupInspection, DatabaseInfo, PostgresConnection } from "@/features/postgres/types";

export function PostgresPage() {
  const [connection, setConnection] = useState<PostgresConnection | null>(null);
  const [database, setDatabase] = useState<DatabaseInfo | null>(null);
  const [backup, setBackup] = useState<BackupInspection | null>(null);
  const [tools, setTools] = useState<ToolInstallation[]>([]);
  const [toolIndex, setToolIndex] = useState(0);
  const [clean, setClean] = useState(true);
  const [verbose, setVerbose] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const { runtime, logs, start, cancel, clearLogs } = usePostgresRestore();
  const active = ["starting", "running", "cancelling"].includes(runtime.status);
  const tool = tools[toolIndex] || settingsStore.get().postgresTool;
  useEffect(() => { postgresService.detectTools().then(setTools).catch(() => undefined); }, []);
  useEffect(() => {
    if (!active) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [active]);
  const validations = useMemo(() => [
    { label: "Conexão ativa", ok: Boolean(connection) },
    { label: "Database encontrada", ok: Boolean(database) },
    { label: "Role esperada encontrada", ok: Boolean(database?.roleExists) },
    { label: "Privilégios CREATE, TEMPORARY e CONNECT", ok: Boolean(database?.canCreate && database.canTemporary && database.canConnect) },
    { label: "Backup legível e reconhecido", ok: Boolean(backup?.readable && backup.tool) },
    { label: "Ferramenta compatível encontrada", ok: Boolean(tool && (backup?.tool === "pg_restore" ? tool.pgRestore : backup?.tool === "psql" ? tool.psql : false)) },
    { label: "Nenhuma restauração em andamento", ok: !active },
  ], [connection, database, backup, tool, active]);
  const ready = validations.every((item) => item.ok);
  const commandPreview = backup && database && connection && tool ? [backup.tool === "pg_restore" ? tool.pgRestore : tool.psql, "--host", connection.host, "--port", String(connection.port), "--username", connection.username, "--dbname", database.name, ...(backup.tool === "pg_restore" ? ["--role", expectedRole(database.name), ...(clean ? ["--clean"] : []), ...(verbose ? ["--verbose"] : [])] : []), backup.path].filter(Boolean).map((part) => JSON.stringify(part)).join(" ") : "Complete as etapas para visualizar o comando.";
  const begin = async () => { if (!ready || !connection || !database || !backup || !tool) return; setConfirmOpen(false); await start({ restoreId: crypto.randomUUID(), connection, database: database.name, role: expectedRole(database.name), backupPath: backup.path, format: backup.format, tool, clean, verbose }); };
  return <><PageHeader title="PostgreSQL" description="Restaure dumps custom, tar ou SQL puro com validação de destino e logs em tempo real." actions={<StatusBadge status={ready && runtime.status === "idle" ? "ready" : runtime.status} />} />
    <div className="space-y-4"><ConnectionForm connected={Boolean(connection)} locked={active} onConnected={(value) => { setConnection(value); setDatabase(null); }} onDisconnected={() => { setConnection(null); setDatabase(null); }} />
      <div className="grid gap-4 xl:grid-cols-2"><DatabaseSelector connection={connection} locked={active} value={database} onChange={setDatabase} /><BackupSelector value={backup} tool={tool} locked={active} onChange={setBackup} /></div>
      <Card><CardHeader><CardTitle>Ferramenta e opções</CardTitle><CardDescription>A senha será enviada somente ao processo filho por PGPASSWORD e nunca aparecerá no comando ou nos logs.</CardDescription></CardHeader><CardContent><div className="grid gap-4 md:grid-cols-2"><div><label htmlFor="tool" className="mb-1.5 block text-sm font-medium">Instalação PostgreSQL</label><select id="tool" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={toolIndex} onChange={(event) => setToolIndex(Number(event.target.value))} disabled={active || tools.length === 0}>{tools.length === 0 ? <option>Nenhuma instalação detectada</option> : tools.map((item, index) => <option value={index} key={item.binDirectory}>PostgreSQL {item.version} — {item.binDirectory}</option>)}</select></div><div className="flex items-end gap-5 pb-2"><label className="flex items-center gap-2"><input type="checkbox" checked={clean} onChange={(event) => setClean(event.target.checked)} disabled={active} className="size-4 accent-primary" />Clean (--clean)</label><label className="flex items-center gap-2"><input type="checkbox" checked={verbose} onChange={(event) => setVerbose(event.target.checked)} disabled={active} className="size-4 accent-primary" />Verbose (--verbose)</label></div></div><details className="mt-4 rounded-md border"><summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-medium"><span className="inline-flex items-center gap-2"><Code2 className="size-4" />Mostrar comando seguro</span><ChevronDown className="size-4" /></summary><pre className="overflow-auto border-t bg-muted p-4 font-mono text-xs whitespace-pre-wrap">{commandPreview}</pre></details></CardContent></Card>
      <Card><CardHeader><CardTitle>Validação antes da restauração</CardTitle><CardDescription>Todos os requisitos precisam estar confirmados pelo backend.</CardDescription></CardHeader><CardContent><div className="grid gap-2 md:grid-cols-2">{validations.map((item) => <div key={item.label} className="flex items-center gap-2 text-sm">{item.ok ? <Check className="size-4 text-success" /> : <Circle className="size-4 text-muted-foreground" />}<span className={item.ok ? "" : "text-muted-foreground"}>{item.label}</span></div>)}</div>
        {active && <div className="mt-5 rounded-md bg-muted p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><p className="font-medium">Restauração em andamento</p><p className="text-xs text-muted-foreground">Processando objetos do banco…</p></div><LoaderCircle className="size-5 animate-spin text-primary motion-reduce:animate-none" /></div><div className="indeterminate-progress h-1.5 rounded-full bg-secondary" /><div className="mt-3 flex gap-6 text-xs"><span>Tempo: <strong><ElapsedTime startedAt={runtime.startedAt} active={active} /></strong></span><span>Eventos: <strong>{runtime.eventCount.toLocaleString("pt-BR")}</strong></span></div></div>}
        {runtime.error && <div className="mt-4 flex gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" /><div><p className="font-medium">Falha na restauração</p><p className="mt-1 text-muted-foreground">{runtime.error}</p>{runtime.exitCode !== undefined && <p className="mt-1 text-xs">Exit code: {runtime.exitCode}</p>}</div></div>}
        <div className="mt-5 flex flex-wrap gap-2">{active ? <Button variant="destructive" onClick={() => setCancelOpen(true)} disabled={runtime.status === "cancelling"}><Square className="size-4" />Cancelar restauração</Button> : <Button onClick={() => setConfirmOpen(true)} disabled={!ready}><Play className="size-4" />Iniciar restauração</Button>}{["success", "failed", "cancelled"].includes(runtime.status) && <Button variant="outline" onClick={() => { setBackup(null); clearLogs(); toast.info("Fluxo preparado para uma nova restauração."); }}><RotateCcw className="size-4" />Nova restauração</Button>}</div>
      </CardContent></Card>
      <RestoreLog logs={logs} onClear={clearLogs} timestamps={settingsStore.get().logTimestamps} />
    </div>
    <Dialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Confirmar restauração" description="Revise o destino antes de iniciar."><div className="space-y-4"><dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Backup</dt><dd className="break-all font-medium">{backup?.fileName}</dd></div><div><dt className="text-muted-foreground">Database</dt><dd className="font-medium">{database?.name}</dd></div><div><dt className="text-muted-foreground">Servidor</dt><dd>{connection?.host}:{connection?.port}</dd></div><div><dt className="text-muted-foreground">Role</dt><dd className="break-all font-mono text-xs">{database && expectedRole(database.name)}</dd></div></dl>{clean && <div className="flex gap-2 rounded-md bg-destructive/10 p-3 text-sm"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" /><p>A opção <strong>--clean</strong> poderá remover objetos existentes antes de recriá-los.</p></div>}<div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancelar</Button><Button onClick={() => void begin()}>Iniciar restauração</Button></div></div></Dialog>
    <Dialog open={cancelOpen} onOpenChange={setCancelOpen} title="Cancelar restauração" description="O processo filho será encerrado."><p className="text-sm">A database poderá ficar parcialmente restaurada. Deseja cancelar mesmo assim?</p><div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setCancelOpen(false)}>Continuar restauração</Button><Button variant="destructive" onClick={() => { setCancelOpen(false); void cancel(); }}>Cancelar processo</Button></div></Dialog>
  </>;
}
