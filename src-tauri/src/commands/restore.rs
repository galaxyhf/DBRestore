use crate::{
    models::AppError,
    process::runner::{self, RestoreState},
};
use tauri::State;
#[tauri::command]
pub async fn cancel_restore(
    state: State<'_, RestoreState>,
    restore_id: String,
) -> Result<(), AppError> {
    runner::cancel(state.inner(), &restore_id).await
}
