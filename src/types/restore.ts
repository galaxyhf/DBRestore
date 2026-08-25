export type ProviderKind = "postgres" | "firebird" | "nasajon";
export type RestoreStatus = "idle" | "validating" | "ready" | "starting" | "running" | "cancelling" | "cancelled" | "success" | "failed";

export interface AppError {
  code: string;
  message: string;
  detail?: string;
}

export interface LogEvent {
  restoreId: string;
  stream: "stdout" | "stderr" | "system";
  message: string;
  timestamp: string;
}

export interface RestoreHistoryItem {
  id: string;
  provider: ProviderKind;
  startedAt: string;
  finishedAt?: string;
  durationSeconds?: number;
  server?: string;
  port?: number;
  database?: string;
  file: string;
  fileSize?: number;
  tool?: string;
  toolVersion?: string;
  status: Exclude<RestoreStatus, "idle" | "validating" | "ready" | "starting" | "running" | "cancelling">;
  exitCode?: number;
  logs: LogEvent[];
}

export interface ToolInstallation {
  version: string;
  binDirectory: string;
  pgRestore?: string;
  psql?: string;
  gbak?: string;
}

export interface AppSettings {
  theme: "system" | "light" | "dark";
  saveLastDirectory: boolean;
  saveLastHost: boolean;
  saveLastUser: boolean;
  confirmDestructive: boolean;
  logTimestamps: boolean;
  postgresTool?: ToolInstallation;
  firebirdTool?: ToolInstallation;
}
