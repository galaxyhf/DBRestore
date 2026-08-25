# Design System

## Direction

Sala de operações em plantão noturno: superfícies neutras, hierarquia compacta e sinais de estado inequívocos. A cor aparece para orientar ações e riscos, não para decorar.

## Theme

- Tema inicial: preferência do sistema operacional.
- Alternância manual: claro, escuro ou sistema; persistida localmente.
- Estratégia: restrained, com neutros de chroma zero e vermelho-crimson reservado a destruição/erro.

## Color

Todos os tokens usam OKLCH. No claro, o fundo é branco puro; no escuro, quase preto neutro. Acento de interação em azul oferece leitura operacional distinta do vermelho de risco.

```css
:root {
  --background: oklch(1 0 0);
  --surface: oklch(0.975 0 0);
  --surface-strong: oklch(0.94 0 0);
  --foreground: oklch(0.18 0 0);
  --muted-foreground: oklch(0.43 0 0);
  --primary: oklch(0.53 0.16 255);
  --primary-foreground: oklch(1 0 0);
  --destructive: oklch(0.55 0.18 20);
  --destructive-foreground: oklch(1 0 0);
}

.dark {
  --background: oklch(0.11 0 0);
  --surface: oklch(0.15 0 0);
  --surface-strong: oklch(0.2 0 0);
  --foreground: oklch(0.96 0 0);
  --muted-foreground: oklch(0.7 0 0);
  --primary: oklch(0.68 0.14 250);
  --primary-foreground: oklch(0.1 0 0);
  --destructive: oklch(0.65 0.17 20);
  --destructive-foreground: oklch(0.1 0 0);
}
```

Estados semânticos complementares: verde para sucesso, âmbar para atenção e azul para informação. Ícone e texto sempre acompanham a cor.

## Typography

Uma única família sans-serif de sistema (`Inter`, `Segoe UI`, `system-ui`) e monoespaçada de sistema para logs. Escala fixa e compacta: 12, 13, 14, 16, 20 e 24 px. Corpo padrão em 14 px; títulos de página em 24 px.

## Layout

- Sidebar de 240 px em telas amplas, recolhida abaixo de 900 px.
- Conteúdo com largura útil máxima de 1440 px e espaçamento de 24 px.
- Formulários em uma coluna até 720 px e duas colunas quando o contexto permite.
- Console de logs cresce para ocupar o espaço disponível sem estourar a janela.

## Components

- Raio de 8 px em controles e 12 px em painéis.
- Bordas discretas sem sombra decorativa.
- Botão primário preenchido; secundário neutro; destrutivo vermelho apenas quando necessário.
- Foco com anel de 2 px e offset visível nos dois temas.
- Transições de estado entre 150 e 200 ms, removidas com `prefers-reduced-motion`.
- Skeletons em conteúdo carregando; spinner apenas em ações compactas.
- Alertas críticos persistem no fluxo; toasts servem somente para confirmação breve.
