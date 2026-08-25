import { useCallback, useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { historyStore } from "@/services/storage";
import { isTauri, listenToRestoreLogs } from "@/services/tauri";
import type { LogEvent } from "@/types/restore";
import { postgresService } from "../services/postgres";
import type { PostgresRestoreRequest, RestoreRuntime } from "../types";

interface RestoreFinished { restoreId: string; exitCode: number | null; cancelled: boolean; durationSeconds: number; error?: string; }
export function usePostgresRestore() {
  const [runtime, setRuntime] = useState<RestoreRuntime>({ status: "idle", eventCount: 0 });
  const [logs, setLogs] = useState<LogEvent[]>([]);
  const requestRef = useRef<PostgresRestoreRequest | null>(null);
  useEffect(() => {
    let unlistenLog: () => void = () => {};
    let unlistenFinished: () => void = () => {};
    void listenToRestoreLogs((event) => {
      if (event.restoreId !== requestRef.current?.restoreId) return;
      setLogs((current) => [...current, event]);
      setRuntime((current) => ({ ...current, eventCount: current.eventCount + 1 }));
    }).then((fn) => { unlistenLog = fn; });
    if (isTauri()) void listen<RestoreFinished>("restore-finished", ({ payload }) => {
      const request = requestRef.current;
      if (!request || payload.restoreId !== request.restoreId) return;
      const status = payload.cancelled ? "cancelled" : payload.exitCode === 0 ? "success" : "failed";
      setRuntime((current) => ({ ...current, status, exitCode: payload.exitCode ?? undefined, error: payload.error }));
      setLogs((current) => {
        historyStore.add({ id: request.restoreId, provider: "postgres", startedAt: new Date(Date.now() - payload.durationSeconds * 1000).toISOString(), finishedAt: new Date().toISOString(), durationSeconds: payload.durationSeconds, server: request.connection.host, port: request.connection.port, database: request.database, file: request.backupPath, tool: request.format === "plain-sql" || request.format === "gzip-sql" ? "psql" : "pg_restore", toolVersion: request.tool.version, status, exitCode: payload.exitCode ?? undefined, logs: current });
        return current;
      });
    }).then((fn) => { unlistenFinished = fn; });
    return () => { unlistenLog(); unlistenFinished(); };
  }, []);
  const start = useCallback(async (request: PostgresRestoreRequest) => {
    requestRef.current = request; setLogs([]); setRuntime({ status: "starting", eventCount: 0, startedAt: Date.now() });
    try { await postgresService.startRestore(request); setRuntime((current) => ({ ...current, status: "running" })); }
    catch (error) { setRuntime((current) => ({ ...current, status: "failed", error: error instanceof Error ? error.message : String(error) })); }
  }, []);
  const cancel = useCallback(async () => { const id = requestRef.current?.restoreId; if (!id) return; setRuntime((current) => ({ ...current, status: "cancelling" })); try { await postgresService.cancelRestore(id); } catch (error) { setRuntime((current) => ({ ...current, status: "failed", error: error instanceof Error ? error.message : String(error) })); } }, []);
  return { runtime, logs, start, cancel, clearLogs: () => setLogs([]) };
}
