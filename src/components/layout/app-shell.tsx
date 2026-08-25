import { useEffect, useState, type ReactNode } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { DatabaseBackup, FireExtinguisher, History, Home, Menu, Moon, Settings, Sun, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";
import { isTauri } from "@/services/tauri";

const navigation = [
  { to: "/", label: "Início", icon: Home },
  { to: "/postgres", label: "PostgreSQL", icon: DatabaseBackup },
  { to: "/firebird", label: "Firebird", icon: FireExtinguisher },
  { to: "/nasajon", label: "Nasajon", icon: DatabaseBackup },
  { to: "/history", label: "Histórico", icon: History },
  { to: "/settings", label: "Configurações", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState("0.1.0");
  const { resolvedTheme, setTheme } = useTheme();
  useEffect(() => {
    if (isTauri()) void getVersion().then(setVersion).catch(() => undefined);
  }, []);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Button variant="outline" size="icon" className="fixed left-4 top-4 z-40 md:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu className="size-4" /></Button>
      {open && <button className="fixed inset-0 z-40 bg-black/50 md:hidden" aria-label="Fechar menu" onClick={() => setOpen(false)} />}
      <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r bg-card transition-transform duration-200 md:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-16 items-center justify-between border-b px-4">
          <div className="flex items-center gap-2.5"><span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground"><DatabaseBackup className="size-4" /></span><div><div className="font-semibold">DBRestore</div><div className="text-[11px] text-muted-foreground">Console de restauração</div></div></div>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu"><X className="size-4" /></Button>
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Navegação principal">
          {navigation.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)} className={({ isActive }) => cn("flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", isActive && "bg-accent text-foreground")}><Icon className="size-4" />{label}</NavLink>)}
        </nav>
        <div className="border-t p-3">
          <Button variant="ghost" className="w-full justify-start" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} aria-label={`Ativar tema ${resolvedTheme === "dark" ? "claro" : "escuro"}`}>
            {resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}{resolvedTheme === "dark" ? "Tema claro" : "Tema escuro"}
          </Button>
          <p className="mt-2 px-3 text-xs text-muted-foreground">Versão {version}</p>
        </div>
      </aside>
      <main className="min-h-screen md:pl-60"><div className="mx-auto max-w-[1440px] px-4 pb-10 pt-20 md:p-6 lg:p-8">{children}</div></main>
    </div>
  );
}
