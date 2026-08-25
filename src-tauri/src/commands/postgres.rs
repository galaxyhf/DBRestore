use crate::{
    models::{
        AppError, BackupInspection, DatabaseInfo, PostgresConnection, PostgresRestoreRequest,
        ToolInstallation,
    },
    process::runner::{self, RestoreState},
    services::{
        postgres::{self, PostgresProvider},
        provider::RestoreProvider,
    },
};
use tauri::{AppHandle, State};

#[tauri::command]
pub async fn test_postgres_connection(connection: PostgresConnection) -> Result<(), AppError> {
    postgres::test_connection(&connection).await
}

#[tauri::command]
pub async fn list_postgres_databases(
    connection: PostgresConnection,
) -> Result<Vec<String>, AppError> {
    postgres::list_databases(&connection).await
}

#[tauri::command]
pub async fn inspect_postgres_database(
    connection: PostgresConnection,
    database: String,
) -> Result<DatabaseInfo, AppError> {
    postgres::inspect_database(&connection, &database).await
}

#[tauri::command]
pub async fn create_postgres_database(
    connection: PostgresConnection,
    database: String,
) -> Result<DatabaseInfo, AppError> {
    postgres::create_database(&connection, &database).await
}

#[tauri::command]
pub fn detect_postgres_tools() -> Vec<ToolInstallation> {
    postgres::detect_tools()
}

#[tauri::command]
pub fn inspect_postgres_backup(
    path: String,
    _tool: Option<ToolInstallation>,
) -> Result<BackupInspection, AppError> {
    postgres::inspect_backup(&path)
}

#[tauri::command]
pub async fn start_postgres_restore(
    app: AppHandle,
    state: State<'_, RestoreState>,
    request: PostgresRestoreRequest,
) -> Result<(), AppError> {
    postgres::inspect_database(&request.connection, &request.database)
        .await
        .and_then(|info| {
            if info.role_exists && info.can_connect && info.can_create && info.can_temporary {
                Ok(())
            } else {
                Err(AppError::Validation(
                    "A role esperada não possui todos os privilégios CTc.".into(),
                ))
            }
        })?;
    let prepared = PostgresProvider::prepare(&request)?;
    runner::run(app, state.inner().clone(), request.restore_id, prepared).await
}
