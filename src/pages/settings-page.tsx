import { useState } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTheme } from "@/hooks/use-theme";
import { settingsStore } from "@/services/storage";
import type { AppSettings } from "@/types/restore";
import { cn } from "@/lib/utils";

const themeOptions = [{ value: "system", label: "Sistema", icon: Monitor }, { value: "light", label: "Claro", icon: Sun }, { value: "dark", label: "Escuro", icon: Moon }] as const;
export function SettingsPage() {
  const [settings, setSettings] = useState(() => settingsStore.get());
  const { setTheme } = useTheme();
  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => setSettings((current) => ({ ...current, [key]: value }));
  const save = () => { settingsStore.set(settings); setTheme(settings.theme); toast.success("Configurações salvas."); };
  return <><PageHeader title="Configurações" description="Preferências locais de ferramentas, aparência e segurança. Credenciais não são salvas." actions={<Button onClick={save}><Check className="size-4" />Salvar alterações</Button>} />
    <div className="space-y-4"><Card><CardHeader><CardTitle>Aparência</CardTitle></CardHeader><CardContent><Label>Tema do aplicativo</Label><div className="flex flex-wrap gap-2">{themeOptions.map(({ value, label, icon: Icon }) => <Button key={value} type="button" variant={settings.theme === value ? "default" : "outline"} onClick={() => update("theme", value)} aria-pressed={settings.theme === value}><Icon className="size-4" />{label}</Button>)}</div></CardContent></Card>
      <Card><CardHeader><CardTitle>PostgreSQL</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2"><div><Label htmlFor="pg-restore">pg_restore.exe</Label><Input id="pg-restore" value={settings.postgresTool?.pgRestore || ""} onChange={(event) => update("postgresTool", { version: settings.postgresTool?.version || "Manual", binDirectory: settings.postgresTool?.binDirectory || "", ...settings.postgresTool, pgRestore: event.target.value })} placeholder="Detectado automaticamente ou caminho manual" /></div><div><Label htmlFor="psql">psql.exe</Label><Input id="psql" value={settings.postgresTool?.psql || ""} onChange={(event) => update("postgresTool", { version: settings.postgresTool?.version || "Manual", binDirectory: settings.postgresTool?.binDirectory || "", ...settings.postgresTool, psql: event.target.value })} placeholder="Detectado automaticamente ou caminho manual" /></div></CardContent></Card>
      <Card><CardHeader><CardTitle>Firebird</CardTitle></CardHeader><CardContent><Label htmlFor="gbak">gbak.exe</Label><Input id="gbak" value={settings.firebirdTool?.gbak || ""} onChange={(event) => update("firebirdTool", { version: settings.firebirdTool?.version || "Manual", binDirectory: settings.firebirdTool?.binDirectory || "", ...settings.firebirdTool, gbak: event.target.value })} placeholder="Detectado automaticamente ou caminho manual" /></CardContent></Card>
      <Card><CardHeader><CardTitle>Comportamento e segurança</CardTitle></CardHeader><CardContent className="space-y-3">{[
        ["saveLastDirectory", "Salvar último diretório utilizado"], ["saveLastHost", "Salvar último host"], ["saveLastUser", "Salvar último usuário"], ["confirmDestructive", "Confirmar restaurações destrutivas"], ["logTimestamps", "Exibir timestamps nos logs"],
      ].map(([key, label]) => <label key={key} className={cn("flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted")}><input type="checkbox" className="size-4 accent-primary" checked={Boolean(settings[key as keyof AppSettings])} onChange={(event) => update(key as keyof AppSettings, event.target.checked as never)} /><span>{label}</span></label>)}</CardContent></Card>
    </div></>;
}
