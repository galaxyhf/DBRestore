use crate::{models::ToolInstallation, services::firebird};
#[tauri::command]
pub fn detect_firebird_tools() -> Vec<ToolInstallation> {
    firebird::detect_tools()
}
