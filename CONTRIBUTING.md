# Como contribuir

1. Crie uma branch a partir de `main`.
2. Mantenha providers isolados e não exponha credenciais em logs ou fixtures.
3. Antes do pull request, execute `npm run check` e `cargo test --manifest-path src-tauri/Cargo.toml`.
4. Descreva o cenário restaurado, riscos destrutivos e validação realizada.

Mudanças no fluxo PostgreSQL devem preservar a regra `ALTERDATA_GROUP_NOMEDABASE` e os privilégios CTc, salvo decisão explícita documentada.
