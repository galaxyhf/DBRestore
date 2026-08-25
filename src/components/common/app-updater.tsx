import { useCallback, useEffect, useState } from "react";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";
import { AlertTriangle, Download, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isTauri } from "@/services/tauri";

type UpdateState =
  | { phase: "idle" }
  | { phase: "checking" }
  | { phase: "downloading"; version: string; downloaded: number; total?: number }
  | { phase: "installing"; version: string }
  | { phase: "error"; message: string };

export function AppUpdater() {
  const [state, setState] = useState<UpdateState>({ phase: "idle" });
  const [dismissed, setDismissed] = useState(false);

  const updateApplication = useCallback(async () => {
    if (!isTauri() || import.meta.env.DEV) return;

    setDismissed(false);
    setState({ phase: "checking" });

    try {
      const update = await check();
      if (!update) {
        setState({ phase: "idle" });
        return;
      }

      let downloaded = 0;
      let total: number | undefined;
      setState({ phase: "downloading", version: update.version, downloaded });

      await update.downloadAndInstall((event) => {
        if (event.event === "Started") {
          total = event.data.contentLength;
          setState({ phase: "downloading", version: update.version, downloaded, total });
        } else if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          setState({ phase: "downloading", version: update.version, downloaded, total });
        } else if (event.event === "Finished") {
          setState({ phase: "installing", version: update.version });
        }
      });

      await relaunch();
    } catch (error) {
      setState({
        phase: "error",
        message: error instanceof Error ? error.message : "Não foi possível instalar a atualização.",
      });
    }
  }, []);

  useEffect(() => {
    void updateApplication();
  }, [updateApplication]);

  if (state.phase === "idle") return null;
  if (dismissed) return null;

  const progress = state.phase === "downloading" && state.total
    ? Math.min(100, Math.round((state.downloaded / state.total) * 100))
    : undefined;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/65 p-4" role="dialog" aria-modal="true" aria-labelledby="update-title">
      <div className="w-full max-w-md rounded-lg bg-popover p-6 text-popover-foreground shadow-lg">
        <div className="mb-4 grid size-10 place-items-center rounded-lg bg-accent text-primary">
          {state.phase === "error" ? <AlertTriangle className="size-5 text-destructive" /> : state.phase === "downloading" ? <Download className="size-5" /> : <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" />}
        </div>

        <h2 id="update-title" className="text-base font-semibold">
          {state.phase === "error" ? "A atualização não foi concluída" : state.phase === "checking" ? "Verificando atualizações" : state.phase === "installing" ? "Instalando atualização" : `Atualizando para a versão ${state.version}`}
        </h2>

        {state.phase === "error" ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">{state.message}</p>
            <p className="mt-2 text-xs text-muted-foreground">Verifique sua conexão e tente novamente. O aplicativo atual continuará disponível.</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setDismissed(true)}>Continuar nesta versão</Button>
              <Button onClick={() => void updateApplication()}><RefreshCw className="size-4" />Tentar novamente</Button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              {state.phase === "checking" ? "Confirmando se esta é a versão mais recente do DBRestore." : state.phase === "installing" ? "Aguarde enquanto os arquivos são instalados. O DBRestore reiniciará automaticamente." : "Baixando a atualização assinada. Não feche o aplicativo."}
            </p>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-secondary" aria-label="Progresso da atualização" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} role="progressbar">
              {progress === undefined ? <div className="indeterminate-progress h-full" /> : <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${progress}%` }} />}
            </div>
            <p className="mt-2 text-right text-xs text-muted-foreground">{progress === undefined ? "Preparando…" : `${progress}%`}</p>
          </>
        )}
      </div>
    </div>
  );
}
