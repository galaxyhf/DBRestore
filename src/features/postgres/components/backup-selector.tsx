import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { FileArchive, FolderOpen, LoaderCircle, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes } from "@/lib/utils";
import { isTauri } from "@/services/tauri";
import type { ToolInstallation } from "@/types/restore";
import { postgresService } from "../services/postgres";
import type { BackupInspection } from "../types";

const formatLabels: Record<BackupInspection["format"], string> = { custom: "PostgreSQL Custom Dump", tar: "PostgreSQL Tar Dump", "plain-sql": "SQL puro", "gzip-sql": "SQL compactado com Gzip", unknown: "Formato não reconhecido" };
export function BackupSelector({ value, tool, locked, onChange }: { value: BackupInspection | null; tool?: ToolInstallation; locked: boolean; onChange: (value: BackupInspection | null) => void }) {
  const [inspecting, setInspecting] = useState(false);
  const inspect = async (path: string) => { setInspecting(true); try { onChange(await postgresService.inspectBackup(path, tool)); } catch (error) { onChange(null); toast.error(error instanceof Error ? error.message : "Não foi possível analisar o backup."); } finally { setInspecting(false); } };
  const select = async () => { if (!isTauri()) return toast.info("A seleção nativa de arquivos funciona no aplicativo desktop."); const path = await open({ multiple: false, filters: [{ name: "Backups", extensions: ["backup", "dump", "sql", "tar", "gz"] }] }); if (path) await inspect(path); };
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    void import("@tauri-apps/api/webviewWindow").then(({ getCurrentWebviewWindow }) => getCurrentWebviewWindow().onDragDropEvent((event) => {
      if (event.payload.type === "drop" && event.payload.paths[0]) void inspect(event.payload.paths[0]);
    })).then((fn) => { unlisten = fn; });
    return () => unlisten?.();
  }, [tool]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Card><CardHeader><CardTitle>Arquivo de backup</CardTitle><CardDescription>Selecione ou arraste um arquivo. O conteúdo será analisado; a extensão não é usada como única evidência.</CardDescription></CardHeader><CardContent><button type="button" disabled={locked || inspecting} onClick={() => void select()} className="flex min-h-28 w-full items-center justify-center rounded-lg border border-dashed bg-background p-5 text-center transition-colors hover:bg-muted disabled:opacity-60"><div>{inspecting ? <LoaderCircle className="mx-auto mb-2 size-6 animate-spin text-primary motion-reduce:animate-none" /> : value ? <FileArchive className="mx-auto mb-2 size-6 text-primary" /> : <FolderOpen className="mx-auto mb-2 size-6 text-muted-foreground" />}<p className="font-medium">{value?.fileName || (inspecting ? "Analisando arquivo..." : "Solte o backup aqui ou clique para selecionar")}</p><p className="mt-1 text-xs text-muted-foreground">{value ? `${formatLabels[value.format]} · ${formatBytes(value.size)}` : ".backup, .dump, .sql, .tar ou .gz"}</p></div></button>{value && <div className="mt-3 flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-2 text-xs"><span className="truncate" title={value.path}>{value.path}</span><span className={`shrink-0 font-medium ${value.tool ? "text-success" : "text-destructive"}`}>{value.tool ? `${value.tool} selecionado` : "Formato não suportado"}</span></div>}<Button className="mt-3" variant="outline" onClick={() => void select()} disabled={locked || inspecting}><Search className="size-4" />Escolher outro arquivo</Button></CardContent></Card>;
}
