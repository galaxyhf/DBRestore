use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PostgresConnection {
    pub host: String,
    pub port: u16,
    pub username: String,
    pub password: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DatabaseInfo {
    pub name: String,
    pub expected_role: String,
    pub role_exists: bool,
    pub can_connect: bool,
    pub can_create: bool,
    pub can_temporary: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolInstallation {
    pub version: String,
    pub bin_directory: String,
    pub pg_restore: Option<String>,
    pub psql: Option<String>,
    pub gbak: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupInspection {
    pub path: String,
    pub file_name: String,
    pub size: u64,
    pub format: String,
    pub readable: bool,
    pub tool: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PostgresRestoreRequest {
    pub restore_id: String,
    pub connection: PostgresConnection,
    pub database: String,
    pub role: String,
    pub backup_path: String,
    pub format: String,
    pub tool: ToolInstallation,
    pub clean: bool,
    pub verbose: bool,
}
