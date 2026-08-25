mod commands;
mod models;
mod process;
mod services;
mod utils;

use process::runner::RestoreState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(RestoreState::default())
        .invoke_handler(tauri::generate_handler![
            commands::postgres::test_postgres_connection,
            commands::postgres::list_postgres_databases,
            commands::postgres::inspect_postgres_database,
            commands::postgres::create_postgres_database,
            commands::postgres::detect_postgres_tools,
            commands::postgres::inspect_postgres_backup,
            commands::postgres::start_postgres_restore,
            commands::firebird::detect_firebird_tools,
            commands::restore::cancel_restore,
        ])
        .run(tauri::generate_context!())
        .expect("erro ao executar o DBRestore");
}
