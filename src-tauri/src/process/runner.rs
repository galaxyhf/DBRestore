use crate::{
    models::{AppError, LogEvent, RestoreFinished},
    services::provider::PreparedProcess,
};
use chrono::Utc;
use std::{
    collections::HashMap,
    process::Stdio,
    sync::{Arc, Mutex},
    time::Instant,
};
use tauri::{AppHandle, Emitter};
use tokio::{
    io::{AsyncBufReadExt, BufReader},
    process::Command,
};

#[derive(Clone, Default)]
pub struct RestoreState {
    active: Arc<Mutex<HashMap<String, ActiveProcess>>>,
}

#[derive(Clone)]
struct ActiveProcess {
    pid: u32,
    cancelled: bool,
}

impl RestoreState {
    pub fn is_busy(&self) -> bool {
        self.active
            .lock()
            .map(|map| !map.is_empty())
            .unwrap_or(true)
    }
    pub fn register(&self, id: String, pid: u32) -> Result<(), AppError> {
        let mut active = self
            .active
            .lock()
            .map_err(|_| AppError::Process("O estado do executor ficou indisponível.".into()))?;
        if !active.is_empty() {
            return Err(AppError::Process(
                "Já existe uma restauração em andamento.".into(),
            ));
        }
        active.insert(
            id,
            ActiveProcess {
                pid,
                cancelled: false,
            },
        );
        Ok(())
    }
    pub fn finish(&self, id: &str) -> bool {
        self.active
            .lock()
            .ok()
            .and_then(|mut map| map.remove(id))
            .map(|process| process.cancelled)
            .unwrap_or(false)
    }
    pub fn mark_cancelled(&self, id: &str) -> Result<u32, AppError> {
        let mut active = self
            .active
            .lock()
            .map_err(|_| AppError::Process("O estado do executor ficou indisponível.".into()))?;
        let process = active
            .get_mut(id)
            .ok_or_else(|| AppError::Process("A restauração não está mais em execução.".into()))?;
        process.cancelled = true;
        Ok(process.pid)
    }
}

pub async fn run(
    app: AppHandle,
    state: RestoreState,
    restore_id: String,
    prepared: PreparedProcess,
) -> Result<(), AppError> {
    if state.is_busy() {
        return Err(AppError::Process(
            "Já existe uma restauração em andamento.".into(),
        ));
    }
    let mut command = Command::new(&prepared.program);
    command
        .args(&prepared.args)
        .envs(prepared.environment)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    let mut child = command.spawn().map_err(|error| {
        AppError::Process(format!("Não foi possível iniciar a ferramenta: {error}"))
    })?;
    let pid = child
        .id()
        .ok_or_else(|| AppError::Process("Não foi possível obter o PID do processo.".into()))?;
    state.register(restore_id.clone(), pid)?;
    emit_log(
        &app,
        &restore_id,
        "system",
        format!("Processo iniciado (PID {pid})."),
    );
    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    if let Some(stream) = stdout {
        let app = app.clone();
        let id = restore_id.clone();
        tauri::async_runtime::spawn(read_stream(app, id, "stdout", stream));
    }
    if let Some(stream) = stderr {
        let app = app.clone();
        let id = restore_id.clone();
        tauri::async_runtime::spawn(read_stream(app, id, "stderr", stream));
    }
    let started = Instant::now();
    tauri::async_runtime::spawn(async move {
        let result = child.wait().await;
        let cancelled = state.finish(&restore_id);
        let (exit_code, error) = match result {
            Ok(status) => (status.code(), None),
            Err(error) => (None, Some(error.to_string())),
        };
        if let Some(path) = prepared.cleanup_file {
            let _ = tokio::fs::remove_file(path).await;
        }
        let message = if cancelled {
            "Restauração cancelada."
        } else if exit_code == Some(0) {
            "Restauração concluída com sucesso."
        } else {
            "A ferramenta encerrou com falha."
        };
        emit_log(&app, &restore_id, "system", message.into());
        let _ = app.emit(
            "restore-finished",
            RestoreFinished {
                restore_id,
                exit_code,
                cancelled,
                duration_seconds: started.elapsed().as_secs(),
                error,
            },
        );
    });
    Ok(())
}

async fn read_stream<R: tokio::io::AsyncRead + Unpin>(
    app: AppHandle,
    restore_id: String,
    stream_name: &'static str,
    stream: R,
) {
    let mut lines = BufReader::new(stream).lines();
    while let Ok(Some(line)) = lines.next_line().await {
        emit_log(&app, &restore_id, stream_name, redact(&line));
    }
}

fn emit_log(app: &AppHandle, restore_id: &str, stream: &str, message: String) {
    let _ = app.emit(
        "restore-log",
        LogEvent {
            restore_id: restore_id.into(),
            stream: stream.into(),
            message,
            timestamp: Utc::now().to_rfc3339(),
        },
    );
}

fn redact(message: &str) -> String {
    let upper = message.to_uppercase();
    if upper.contains("PGPASSWORD") || upper.contains("PASSWORD=") {
        "[conteúdo sensível removido]".into()
    } else {
        message.into()
    }
}

pub async fn cancel(state: &RestoreState, restore_id: &str) -> Result<(), AppError> {
    let pid = state.mark_cancelled(restore_id)?;
    #[cfg(target_os = "windows")]
    let status = Command::new("taskkill")
        .args(["/PID", &pid.to_string(), "/T", "/F"])
        .status()
        .await;
    #[cfg(not(target_os = "windows"))]
    let status = Command::new("kill")
        .args(["-TERM", &pid.to_string()])
        .status()
        .await;
    match status {
        Ok(status) if status.success() => Ok(()),
        Ok(status) => Err(AppError::Process(format!(
            "Não foi possível encerrar o processo (status {status})."
        ))),
        Err(error) => Err(AppError::Process(format!(
            "Não foi possível encerrar o processo: {error}"
        ))),
    }
}
