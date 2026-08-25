import { z } from "zod";

export const postgresConnectionSchema = z.object({
  host: z.string().trim().min(1, "Informe o host.").max(253, "Host muito longo."),
  port: z.number().int().min(1, "Porta inválida.").max(65535, "Porta inválida."),
  username: z.string().trim().min(1, "Informe o usuário.").max(63, "Usuário muito longo."),
  password: z.string().min(1, "Informe a senha."),
});

export const databaseNameSchema = z.string()
  .trim()
  .min(1, "Informe o nome da database.")
  .max(63, "Use no máximo 63 caracteres.")
  .refine((value) => !value.includes("\0"), "Nome inválido.");
