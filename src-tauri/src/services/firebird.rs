use crate::models::ToolInstallation;
pub fn detect_tools() -> Vec<ToolInstallation> {
    #[cfg(target_os = "windows")]
    {
        let mut result = Vec::new();
        if let Some(program_files) = std::env::var_os("ProgramFiles") {
            let root = std::path::PathBuf::from(program_files).join("Firebird");
            if let Ok(entries) = std::fs::read_dir(root) {
                for entry in entries.flatten() {
                    let path = entry.path().join("bin").join("gbak.exe");
                    if path.is_file() {
                        result.push(ToolInstallation {
                            version: entry.file_name().to_string_lossy().to_string(),
                            bin_directory: path
                                .parent()
                                .map(|value| value.to_string_lossy().to_string())
                                .unwrap_or_default(),
                            pg_restore: None,
                            psql: None,
                            gbak: Some(path.to_string_lossy().to_string()),
                        });
                    }
                }
            }
        }
        result
    }
    #[cfg(not(target_os = "windows"))]
    Vec::new()
}
