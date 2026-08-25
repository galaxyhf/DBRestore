import { command } from "@/services/tauri";
import type { BackupInspection, DatabaseInfo, PostgresConnection, PostgresRestoreRequest } from "../types";
import type { ToolInstallation } from "@/types/restore";

export const postgresService = {
  detectTools: () => command<ToolInstallation[]>("detect_postgres_tools"),
  testConnection: (connection: PostgresConnection) => command<void>("test_postgres_connection", { connection }),
  listDatabases: (connection: PostgresConnection) => command<string[]>("list_postgres_databases", { connection }),
  inspectDatabase: (connection: PostgresConnection, database: string) =>
    command<DatabaseInfo>("inspect_postgres_database", { connection, database }),
  createDatabase: (connection: PostgresConnection, database: string) =>
    command<DatabaseInfo>("create_postgres_database", { connection, database }),
  inspectBackup: (path: string, tool?: ToolInstallation) =>
    command<BackupInspection>("inspect_postgres_backup", { path, tool }),
  startRestore: (request: PostgresRestoreRequest) => command<void>("start_postgres_restore", { request }),
  cancelRestore: (restoreId: string) => command<void>("cancel_restore", { restoreId }),
};
