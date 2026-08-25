import { Construction, DatabaseBackup } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ProviderPage({ provider, description, ready }: { provider: string; description: string; ready?: boolean }) {
  return <><PageHeader title={provider} description={description} actions={<Badge>{ready ? "Estrutura disponível" : "Aguardando especificação"}</Badge>} /><Card className="flex min-h-72 flex-col items-center justify-center p-8 text-center"><div className="mb-4 grid size-11 place-items-center rounded-lg bg-accent text-primary">{ready ? <DatabaseBackup className="size-5" /> : <Construction className="size-5" />}</div><h2 className="text-base font-semibold">{ready ? "Provider isolado e pronto para integração" : "Fluxo preservado para a próxima etapa"}</h2><p className="mt-2 max-w-xl text-sm text-muted-foreground">{ready ? "A detecção de ferramentas e o executor compartilhado estão preparados no backend. As regras específicas podem evoluir sem interferir no PostgreSQL." : "Nenhum comando foi inventado. Assim que o processo Nasajon for informado, ele será implementado sobre o contrato de provider já definido."}</p></Card></>;
}
