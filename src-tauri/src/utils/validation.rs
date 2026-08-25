use crate::models::{AppError, PostgresConnection};

pub fn validate_connection(connection: &PostgresConnection) -> Result<(), AppError> {
    if connection.host.trim().is_empty() || connection.host.len() > 253 {
        return Err(AppError::Validation(
            "Informe um host PostgreSQL válido.".into(),
        ));
    }
    if connection.username.trim().is_empty() || connection.username.len() > 63 {
        return Err(AppError::Validation(
            "Informe um usuário PostgreSQL válido.".into(),
        ));
    }
    if connection.password.is_empty() {
        return Err(AppError::Validation("Informe a senha PostgreSQL.".into()));
    }
    Ok(())
}

pub fn validate_identifier(value: &str, label: &str) -> Result<(), AppError> {
    if value.trim().is_empty() || value.as_bytes().contains(&0) || value.chars().count() > 63 {
        return Err(AppError::Validation(format!(
            "{label} inválido. Use de 1 a 63 caracteres."
        )));
    }
    Ok(())
}

pub fn quote_identifier(value: &str) -> String {
    format!("\"{}\"", value.replace('"', "\"\""))
}

pub fn expected_role(database: &str) -> String {
    format!("ALTERDATA_GROUP_{}", database.to_uppercase())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quotes_postgres_identifiers_without_sql_escape() {
        assert_eq!(quote_identifier("empresa\"teste"), "\"empresa\"\"teste\"");
    }

    #[test]
    fn derives_required_role() {
        assert_eq!(expected_role("123_restore"), "ALTERDATA_GROUP_123_RESTORE");
    }

    #[test]
    fn rejects_empty_and_oversized_identifiers() {
        assert!(validate_identifier("", "Database").is_err());
        assert!(validate_identifier(&"x".repeat(64), "Database").is_err());
    }
}
