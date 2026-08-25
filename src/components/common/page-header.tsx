import type { ReactNode } from "react";
export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <header className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-[-0.02em] text-balance">{title}</h1><p className="mt-1 max-w-[70ch] text-sm text-muted-foreground text-pretty">{description}</p></div>{actions}</header>;
}
