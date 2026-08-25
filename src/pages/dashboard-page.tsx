import { ArrowRight, DatabaseBackup, FireExtinguisher, History as HistoryIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { cn, formatDuration } from "@/lib/utils";
import { historyStore } from "@/services/storage";

const providers = [
  { title: "PostgreSQL", description: "Restaure backups PostgreSQL em servidores locais ou remotos.", path: "/postgres", action: "Restaurar PostgreSQL", icon: DatabaseBackup, available: true },
  { title: "Firebird", description: "Restaure arquivos FBK e gere bancos FDB.", path: "/firebird", action: "Restaurar Firebird", icon: FireExtinguisher, available: true },
  { title: "Nasajon", description: "Restaure backups de bancos utilizados pelo sistema Nasajon.", path: "/nasajon", action: "Abrir módulo Nasajon", icon: DatabaseBackup, available: false },
];

export function DashboardPage() {
  const history = historyStore.get().slice(0, 5);
  return <>
    <PageHeader title="Central de restauração" description="Escolha um mecanismo, valide o destino e acompanhe a execução em um único lugar." />
    <section aria-labelledby="providers-title"><h2 id="providers-title" className="mb-3 text-base font-semibold">Iniciar restauração</h2><div className="flex flex-wrap gap-4">{providers.map(({ icon: Icon, ...provider }) => <Card key={provider.title} className="flex min-h-52 min-w-[280px] flex-1 basis-[300px] flex-col"><CardHeader><div className="mb-3 grid size-9 place-items-center rounded-md bg-accent text-primary"><Icon className="size-5" /></div><CardTitle>{provider.title}</CardTitle><CardDescription>{provider.description}</CardDescription></CardHeader><CardContent className="mt-auto"><Link to={provider.path} className={cn(buttonVariants({ variant: provider.available ? "default" : "secondary" }), "w-full")}>{provider.action}<ArrowRight className="size-4" /></Link></CardContent></Card>)}</div></section>
    <section className="mt-8" aria-labelledby="recent-title"><div className="mb-3 flex items-center justify-between"><h2 id="recent-title" className="text-base font-semibold">Últimas restaurações</h2><Link to="/history" className="text-sm font-medium text-primary hover:underline">Ver histórico</Link></div>
      <Card>{history.length === 0 ? <div className="flex flex-col items-center px-5 py-12 text-center"><HistoryIcon className="mb-3 size-7 text-muted-foreground" /><p className="font-medium">Nenhuma restauração registrada</p><p className="mt-1 text-sm text-muted-foreground">As execuções concluídas aparecerão aqui com status e duração.</p></div> : <div className="divide-y">{history.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-medium">{item.database || item.file}</p><p className="text-xs text-muted-foreground">{new Date(item.startedAt).toLocaleString("pt-BR")} · {item.provider}</p></div><div className="flex items-center gap-4"><span className="text-xs text-muted-foreground">{formatDuration(item.durationSeconds)}</span><StatusBadge status={item.status} /></div></div>)}</div>}</Card>
    </section>
  </>;
}
