import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { LogEvent } from "@/types/restore";

export const isTauri = () => "__TAURI_INTERNALS__" in window;

export async function command<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri()) throw new Error("Este recurso está disponível apenas no aplicativo desktop.");
  return invoke<T>(name, args);
}

export async function listenToRestoreLogs(callback: (event: LogEvent) => void): Promise<UnlistenFn> {
  if (!isTauri()) return () => undefined;
  return listen<LogEvent>("restore-log", ({ payload }) => callback(payload));
}
