use crate::models::AppError;

pub trait RestoreProvider {
    type Request;
    fn validate(request: &Self::Request) -> Result<(), AppError>;
    fn prepare(request: &Self::Request) -> Result<PreparedProcess, AppError>;
}

#[derive(Debug)]
pub struct PreparedProcess {
    pub program: String,
    pub args: Vec<String>,
    pub environment: Vec<(String, String)>,
    pub cleanup_file: Option<std::path::PathBuf>,
}
