# DBRestore

Aplicativo desktop para Windows que centraliza restaurações PostgreSQL, Firebird e Nasajon em uma interface segura para equipes de suporte.

O PostgreSQL possui o fluxo funcional completo: conexão local ou remota, listagem e criação de databases, criação/validação da role `ALTERDATA_GROUP_NOMEDABASE`, privilégios `CREATE`, `TEMPORARY` e `CONNECT` (CTc), inspeção do backup, execução de `pg_restore` ou `psql`, logs em tempo real, cancelamento e histórico local. Firebird já possui provider e detecção de `gbak`; o processo Nasajon aguarda a especificação oficial e não inventa comandos.

## Stack

- Tauri 2 e Rust
- React 19 e TypeScript strict
- Vite
- Tailwind CSS v4
- componentes no padrão shadcn/ui
- Lucide Icons
- Zod e React Hook Form

O projeto não utiliza Electron.

## Requisitos

### Desenvolvimento

- Node.js 20 ou superior
- npm 10 ou superior
- Rust stable e Cargo
- dependências do [Tauri 2 para Windows](https://v2.tauri.app/start/prerequisites/), incluindo Microsoft C++ Build Tools e WebView2

### PostgreSQL

Instale as ferramentas cliente compatíveis com o backup e o servidor:

- `pg_restore.exe` para dumps custom e tar;
- `psql.exe` para SQL puro ou `.gz` contendo SQL;
- acesso de rede e permissões administrativas suficientes para criar databases/roles quando esse fluxo for utilizado.

O aplicativo procura instalações em `C:\Program Files\PostgreSQL\<versão>\bin` e no `PATH`. Também é possível configurar caminhos manuais.

### Firebird

Instale o Firebird e disponibilize `gbak.exe`. A detecção procura instalações em `C:\Program Files\Firebird`. A tela e o executor específico FBK → FDB serão expandidos conforme as regras do ambiente forem confirmadas.

## Instalação

```bash
git clone https://github.com/SEU_USUARIO/dbrestore.git
cd dbrestore
npm install
```

## Desenvolvimento

Frontend no navegador (recursos nativos ficam indisponíveis):

```bash
npm run dev
```

Aplicativo Tauri:

```bash
npm run tauri:dev
```

## Validação

```bash
npm run check
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml
```

## Gerar o `.exe`

Execute em uma máquina Windows ou no workflow do GitHub Actions:

```bash
npm ci
npm run tauri:build
```

Os instaladores NSIS/MSI ficam em `src-tauri/target/release/bundle/`. O build nativo do macOS/Linux não gera um instalador Windows; use o runner `windows-latest` incluído em `.github/workflows/release.yml`.

## Publicação e atualização automática

O aplicativo consulta, na inicialização, o manifesto assinado publicado em:

```text
https://github.com/galaxyhf/DBRestore/releases/latest/download/latest.json
```

Quando encontra uma versão mais recente, o DBRestore bloqueia temporariamente a interface, baixa o instalador assinado, instala em modo passivo e reinicia. Se a rede estiver indisponível, a versão instalada continua utilizável e permite tentar novamente.

Antes do primeiro release, crie no repositório GitHub o secret `TAURI_SIGNING_PRIVATE_KEY` com o conteúdo do arquivo local ignorado pelo Git:

```text
.tauri/dbrestore.key
```

Não publique, versione ou perca essa chave. Sem ela, novas versões não poderão atualizar instalações existentes que confiam na chave pública atual.

Para publicar, crie uma tag SemVer. O workflow sincroniza automaticamente a versão do frontend, Tauri e Cargo, valida o projeto, produz `.exe`/`.msi`, gera `latest.json` e publica a GitHub Release:

```bash
git tag v0.2.0
git push origin v0.2.0
```

Somente instalações feitas a partir da primeira versão que contém o updater receberão atualizações automáticas. Executáveis anteriores precisam ser instalados novamente uma vez.

## Funcionamento do PostgreSQL

1. Conecte ao servidor PostgreSQL.
2. Selecione uma database existente ou crie uma nova.
3. Para databases criadas pelo aplicativo, a role é obrigatoriamente `ALTERDATA_GROUP_NOMEDABASE` e recebe CTc.
4. Selecione o backup; o conteúdo é inspecionado, sem confiar somente na extensão.
5. Revise ferramenta, destino, role, privilégios e opções.
6. Confirme o uso de `--clean`, quando habilitado.
7. Acompanhe logs, duração e eventos, ou cancele o processo.
8. O exit code determina sucesso ou falha e o resultado é salvo no histórico local.

Arquivos Gzip de SQL são descompactados em arquivo temporário com nome aleatório antes da execução do `psql`; o temporário é removido ao final.

## Segurança

- Processos são iniciados diretamente pelo Rust, com argumentos separados; CMD e PowerShell não interpretam entrada do usuário.
- Identificadores SQL são validados e escapados; valores consultados usam parâmetros.
- A senha nunca entra nos argumentos, no histórico ou nos logs.
- `PGPASSWORD` existe somente no ambiente do processo filho.
- Apenas executáveis selecionados/detectados e argumentos definidos pelo backend podem ser executados.
- O backend repete as validações críticas antes de restaurar.
- O histórico é local e não contém credenciais.

Relate vulnerabilidades conforme [SECURITY.md](SECURITY.md), sem abrir uma issue pública com detalhes sensíveis.

## Temas

O DBRestore oferece tema claro, escuro e automático conforme o sistema operacional. A preferência é local, e todos os estados importantes usam texto/ícones além da cor.

## Estrutura

```text
src/
├── components/       # UI, layout e componentes de restauração
├── features/         # PostgreSQL e módulos isolados por provider
├── hooks/            # tema e hooks compartilhados
├── pages/            # rotas do aplicativo
├── services/         # Tauri e persistência local
├── types/            # contratos compartilhados
└── App.tsx

src-tauri/src/
├── commands/         # superfície Tauri validada
├── models/           # requests, eventos e erros
├── process/          # executor/cancelamento centralizado
├── services/         # providers PostgreSQL, Firebird e Nasajon
├── utils/            # validação e identificadores
└── lib.rs
```

## Limitações atuais

- O PostgreSQL precisa estar configurado para aceitar conexões da máquina do técnico (`listen_addresses`, `pg_hba.conf` e firewall).
- Compatibilidade entre versões de dump e ferramenta continua sendo responsabilidade do PostgreSQL; prefira uma versão de `pg_restore` igual ou mais recente que a origem.
- Firebird está arquiteturalmente preparado, mas o formulário final será concluído após confirmar parâmetros e políticas do ambiente.
- Nasajon aguarda a definição do processo oficial.
- A geração de `.exe` deve ser validada em Windows.

## Licença

[MIT](LICENSE)
