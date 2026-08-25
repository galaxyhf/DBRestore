import { useState } from "react";
import { Eye, EyeOff, LoaderCircle, Plug, Unplug } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postgresConnectionSchema } from "../schemas/connection";
import { postgresService } from "../services/postgres";
import type { PostgresConnection } from "../types";

export function ConnectionForm({ connected, locked, onConnected, onDisconnected }: { connected: boolean; locked: boolean; onConnected: (connection: PostgresConnection) => void; onDisconnected: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [action, setAction] = useState<"test" | "connect" | null>(null);
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<PostgresConnection>({ resolver: zodResolver(postgresConnectionSchema), defaultValues: { host: "localhost", port: 5432, username: "postgres", password: "" } });

  const execute = async (mode: "test" | "connect") => {
    const result = postgresConnectionSchema.safeParse(getValues());
    if (!result.success) return void handleSubmit(() => undefined)();
    setAction(mode);
    try {
      await postgresService.testConnection(result.data);
      if (mode === "connect") onConnected(result.data);
      toast.success(mode === "test" ? "Conexão validada com sucesso." : "Conectado ao PostgreSQL.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível conectar ao PostgreSQL.");
    } finally { setAction(null); }
  };

  return <Card><CardHeader><div className="flex items-center justify-between gap-3"><div><CardTitle>Conexão</CardTitle><CardDescription>As credenciais são mantidas apenas em memória durante esta sessão.</CardDescription></div><span className={`inline-flex items-center gap-1.5 text-xs font-medium ${connected ? "text-success" : "text-muted-foreground"}`}>{connected ? <Plug className="size-3.5" /> : <Unplug className="size-3.5" />}{connected ? "Conectado" : "Não conectado"}</span></div></CardHeader><CardContent><form className="grid gap-4 lg:grid-cols-[1fr_110px_1fr_1fr]" onSubmit={(event) => event.preventDefault()}>
    <div><Label htmlFor="host">Host</Label><Input id="host" autoComplete="off" disabled={locked || connected} {...register("host")} aria-invalid={Boolean(errors.host)} />{errors.host && <p className="mt-1 text-xs text-destructive">{errors.host.message}</p>}</div>
    <div><Label htmlFor="port">Porta</Label><Input id="port" type="number" disabled={locked || connected} {...register("port", { valueAsNumber: true })} aria-invalid={Boolean(errors.port)} />{errors.port && <p className="mt-1 text-xs text-destructive">{errors.port.message}</p>}</div>
    <div><Label htmlFor="username">Usuário</Label><Input id="username" autoComplete="username" disabled={locked || connected} {...register("username")} aria-invalid={Boolean(errors.username)} />{errors.username && <p className="mt-1 text-xs text-destructive">{errors.username.message}</p>}</div>
    <div><Label htmlFor="password">Senha</Label><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="pr-10" disabled={locked || connected} {...register("password")} aria-invalid={Boolean(errors.password)} /><Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}>{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</Button></div>{errors.password && <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>}</div>
    <div className="flex flex-wrap gap-2 lg:col-span-4">{connected ? <Button type="button" variant="outline" onClick={onDisconnected} disabled={locked}>Desconectar</Button> : <><Button type="button" variant="outline" onClick={() => void execute("test")} disabled={Boolean(action)}>{action === "test" && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />}Testar conexão</Button><Button type="button" onClick={() => void execute("connect")} disabled={Boolean(action)}>{action === "connect" && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />}Conectar</Button></>}</div>
  </form></CardContent></Card>;
}
