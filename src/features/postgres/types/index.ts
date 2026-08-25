import type { RestoreStatus, ToolInstallation } from "@/types/restore";

export interface PostgresConnection {
  host: string;
  port: number;
  username: string;
  password: string;
}

export interface DatabaseInfo {
  name: string;
  expectedRole: string;
  roleExists: boolean;
  canConnect: boolean;
  canCreate: boolean;
  canTemporary: boolean;
}

export type BackupFormat = "custom" | "tar" | "plain-sql" | "gzip-sql" | "unknown";

export interface BackupInspection {
  path: string;
  fileName: string;
  size: number;
  format: BackupFormat;
  readable: boolean;
  tool: "pg_restore" | "psql" | null;
}

export interface PostgresRestoreRequest {
  restoreId: string;
  connection: PostgresConnection;
  database: string;
  role: string;
  backupPath: string;
  format: BackupFormat;
  tool: ToolInstallation;
  clean: boolean;
  verbose: boolean;
}

export interface RestoreRuntime {
  status: RestoreStatus;
  startedAt?: number;
  eventCount: number;
  exitCode?: number;
  error?: string;
}
