use crate::{
    models::{
        AppError, BackupInspection, DatabaseInfo, PostgresConnection, PostgresRestoreRequest,
        ToolInstallation,
    },
    services::provider::{PreparedProcess, RestoreProvider},
    utils::{expected_role, quote_identifier, validate_connection, validate_identifier},
};
use flate2::read::GzDecoder;
use std::{
    fs::File,
    io::{Read, Write},
    path::{Path, PathBuf},
};
use tokio_postgres::{Client, Config, NoTls};

async fn connect(connection: &PostgresConnection, database: &str) -> Result<Client, AppError> {
    validate_connection(connection)?;
    let mut config = Config::new();
    config
        .host(&connection.host)
        .port(connection.port)
        .user(&connection.username)
        .password(&connection.password)
        .dbname(database)
        .connect_timeout(std::time::Duration::from_secs(8));
    let (client, connection_task) = config.connect(NoTls).await.map_err(map_db_error)?;
    tauri::async_runtime::spawn(async move {
        let _ = connection_task.await;
    });
    Ok(client)
}

fn map_db_error(error: tokio_postgres::Error) -> AppError {
    let message = if error.to_string().contains("password authentication failed") {
        "Usuário ou senha inválidos."
    } else if error.to_string().contains("Connection refused") {
        "O servidor recusou a conexão."
    } else {
        "Não foi possível conectar ao PostgreSQL."
    };
    AppError::Database(format!("{message} Detalhes: {error}"))
}

pub async fn test_connection(connection: &PostgresConnection) -> Result<(), AppError> {
    connect(connection, "postgres")
        .await?
        .simple_query("SELECT 1")
        .await
        .map_err(map_db_error)?;
    Ok(())
}

pub async fn list_databases(connection: &PostgresConnection) -> Result<Vec<String>, AppError> {
    let client = connect(connection, "postgres").await?;
    let rows = client
        .query(
            "SELECT datname FROM pg_database WHERE datistemplate = false ORDER BY datname",
            &[],
        )
        .await
        .map_err(map_db_error)?;
    Ok(rows.into_iter().map(|row| row.get(0)).collect())
}

pub async fn inspect_database(
    connection: &PostgresConnection,
    database: &str,
) -> Result<DatabaseInfo, AppError> {
    validate_identifier(database, "Nome da database")?;
    let client = connect(connection, "postgres").await?;
    let exists = client
        .query_opt("SELECT 1 FROM pg_database WHERE datname = $1", &[&database])
        .await
        .map_err(map_db_error)?
        .is_some();
    if !exists {
        return Err(AppError::Database(
            "A database selecionada não existe mais.".into(),
        ));
    }
    let role = expected_role(database);
    let row = client.query_one(
        "SELECT EXISTS(SELECT 1 FROM pg_roles WHERE rolname = $2), has_database_privilege($2, $1, 'CONNECT'), has_database_privilege($2, $1, 'CREATE'), has_database_privilege($2, $1, 'TEMPORARY')",
        &[&database, &role],
    ).await.map_err(map_db_error)?;
    Ok(DatabaseInfo {
        name: database.into(),
        expected_role: role,
        role_exists: row.get(0),
        can_connect: row.get(1),
        can_create: row.get(2),
        can_temporary: row.get(3),
    })
}

pub async fn create_database(
    connection: &PostgresConnection,
    database: &str,
) -> Result<DatabaseInfo, AppError> {
    validate_identifier(database, "Nome da database")?;
    let role = expected_role(database);
    validate_identifier(&role, "Nome da role")?;
    let client = connect(connection, "postgres").await?;
    if client
        .query_opt("SELECT 1 FROM pg_database WHERE datname = $1", &[&database])
        .await
        .map_err(map_db_error)?
        .is_some()
    {
        return Err(AppError::Validation(
            "Já existe uma database com esse nome.".into(),
        ));
    }
    if client
        .query_opt("SELECT 1 FROM pg_roles WHERE rolname = $1", &[&role])
        .await
        .map_err(map_db_error)?
        .is_none()
    {
        client
            .batch_execute(&format!("CREATE ROLE {} NOLOGIN", quote_identifier(&role)))
            .await
            .map_err(map_db_error)?;
    }
    client
        .batch_execute(&format!("CREATE DATABASE {}", quote_identifier(database)))
        .await
        .map_err(map_db_error)?;
    if let Err(error) = client
        .batch_execute(&format!(
            "GRANT CREATE, TEMPORARY, CONNECT ON DATABASE {} TO {}",
            quote_identifier(database),
            quote_identifier(&role)
        ))
        .await
    {
        return Err(AppError::Database(format!("A database foi criada, mas os privilégios CTc não foram aplicados. Verifique manualmente. Detalhes: {error}")));
    }
    inspect_database(connection, database).await
}

pub fn detect_tools() -> Vec<ToolInstallation> {
    let mut installations = Vec::new();
    #[cfg(target_os = "windows")]
    if let Some(program_files) = std::env::var_os("ProgramFiles") {
        let root = PathBuf::from(program_files).join("PostgreSQL");
        if let Ok(entries) = std::fs::read_dir(root) {
            for entry in entries.flatten() {
                add_installation(
                    &mut installations,
                    entry.path().join("bin"),
                    entry.file_name().to_string_lossy().to_string(),
                );
            }
        }
    }
    if let Some(path) = std::env::var_os("PATH") {
        for directory in std::env::split_paths(&path) {
            add_installation(&mut installations, directory, "PATH".into());
        }
    }
    installations.sort_by(|a, b| b.version.cmp(&a.version));
    installations.dedup_by(|a, b| a.bin_directory == b.bin_directory);
    installations
}

fn add_installation(target: &mut Vec<ToolInstallation>, directory: PathBuf, version: String) {
    let pg_restore = executable(&directory, "pg_restore");
    let psql = executable(&directory, "psql");
    if pg_restore.is_some() || psql.is_some() {
        target.push(ToolInstallation {
            version,
            bin_directory: directory.to_string_lossy().to_string(),
            pg_restore,
            psql,
            gbak: None,
        });
    }
}
fn executable(directory: &Path, name: &str) -> Option<String> {
    let candidate = directory.join(if cfg!(windows) {
        format!("{name}.exe")
    } else {
        name.into()
    });
    candidate
        .is_file()
        .then(|| candidate.to_string_lossy().to_string())
}

pub fn inspect_backup(path: &str) -> Result<BackupInspection, AppError> {
    let path_buf = PathBuf::from(path);
    let metadata = std::fs::metadata(&path_buf).map_err(|_| {
        AppError::Validation("O arquivo de backup não foi encontrado ou não pode ser lido.".into())
    })?;
    if !metadata.is_file() {
        return Err(AppError::Validation(
            "Selecione um arquivo de backup válido.".into(),
        ));
    }
    let mut file = File::open(&path_buf)?;
    let mut header = vec![0u8; 512];
    let read = file.read(&mut header)?;
    header.truncate(read);
    let (format, tool) = if header.starts_with(b"PGDMP") {
        ("custom", Some("pg_restore"))
    } else if header.len() > 262 && &header[257..262] == b"ustar" {
        ("tar", Some("pg_restore"))
    } else if header.starts_with(&[0x1f, 0x8b]) {
        let mut decoder = GzDecoder::new(File::open(&path_buf)?);
        let mut decoded_header = vec![0u8; 4096];
        let decoded = decoder.read(&mut decoded_header).map_err(|_| {
            AppError::Validation("O arquivo Gzip está corrompido ou não pode ser lido.".into())
        })?;
        decoded_header.truncate(decoded);
        if looks_like_sql(&decoded_header) {
            ("gzip-sql", Some("psql"))
        } else {
            ("unknown", None)
        }
    } else if looks_like_sql(&header) {
        ("plain-sql", Some("psql"))
    } else {
        ("unknown", None)
    };
    Ok(BackupInspection {
        path: path.into(),
        file_name: path_buf
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string(),
        size: metadata.len(),
        format: format.into(),
        readable: true,
        tool: tool.map(str::to_string),
    })
}

fn looks_like_sql(bytes: &[u8]) -> bool {
    let content = String::from_utf8_lossy(bytes).to_uppercase();
    [
        "POSTGRESQL DATABASE DUMP",
        "CREATE TABLE",
        "CREATE SCHEMA",
        "SET SESSION",
        "COPY ",
        "INSERT INTO",
    ]
    .iter()
    .any(|marker| content.contains(marker))
}

pub struct PostgresProvider;
impl RestoreProvider for PostgresProvider {
    type Request = PostgresRestoreRequest;
    fn validate(request: &Self::Request) -> Result<(), AppError> {
        validate_connection(&request.connection)?;
        validate_identifier(&request.database, "Database")?;
        validate_identifier(&request.role, "Role")?;
        if request.role != expected_role(&request.database) {
            return Err(AppError::Validation(
                "A role não corresponde à regra ALTERDATA_GROUP_NOMEDABASE.".into(),
            ));
        }
        if !Path::new(&request.backup_path).is_file() {
            return Err(AppError::Validation(
                "O arquivo de backup não existe.".into(),
            ));
        }
        Ok(())
    }
    fn prepare(request: &Self::Request) -> Result<PreparedProcess, AppError> {
        Self::validate(request)?;
        let restore_format = request.format.as_str();
        let (program, mut args) = if matches!(restore_format, "custom" | "tar") {
            let program = request
                .tool
                .pg_restore
                .clone()
                .ok_or_else(|| AppError::Validation("pg_restore não foi encontrado.".into()))?;
            let mut args = vec![
                "--host".into(),
                request.connection.host.clone(),
                "--port".into(),
                request.connection.port.to_string(),
                "--username".into(),
                request.connection.username.clone(),
                "--dbname".into(),
                request.database.clone(),
                "--role".into(),
                request.role.clone(),
            ];
            if request.clean {
                args.push("--clean".into());
            }
            if request.verbose {
                args.push("--verbose".into());
            }
            (program, args)
        } else {
            let program = request
                .tool
                .psql
                .clone()
                .ok_or_else(|| AppError::Validation("psql não foi encontrado.".into()))?;
            let mut args = vec![
                "--host".into(),
                request.connection.host.clone(),
                "--port".into(),
                request.connection.port.to_string(),
                "--username".into(),
                request.connection.username.clone(),
                "--dbname".into(),
                request.database.clone(),
                "--set".into(),
                "ON_ERROR_STOP=on".into(),
            ];
            args.extend([
                "--command".into(),
                format!("SET ROLE {};", quote_identifier(&request.role)),
            ]);
            (program, args)
        };
        let cleanup_file = if restore_format == "gzip-sql" {
            let destination =
                std::env::temp_dir().join(format!("dbrestore-{}.sql", request.restore_id));
            let mut decoder = GzDecoder::new(File::open(&request.backup_path)?);
            let mut output = File::create(&destination)?;
            std::io::copy(&mut decoder, &mut output)?;
            output.flush()?;
            args.extend(["--file".into(), destination.to_string_lossy().to_string()]);
            Some(destination)
        } else {
            args.push(if matches!(restore_format, "plain-sql") {
                "--file".into()
            } else {
                request.backup_path.clone()
            });
            if restore_format == "plain-sql" {
                args.push(request.backup_path.clone());
            }
            None
        };
        Ok(PreparedProcess {
            program,
            args,
            environment: vec![("PGPASSWORD".into(), request.connection.password.clone())],
            cleanup_file,
        })
    }
}
