import { z } from "zod";
import { asset, count, id, name, text } from "./sheets";

export const evidenceTypes = [
  "Fotografia",
  "Carta",
  "Diário",
  "Jornal",
  "Documento",
  "Documento policial",
  "Gravação",
  "Objeto",
  "Símbolo",
  "Mapa",
  "Mensagem",
] as const;
export const documentSchema = z.object({
  name: text.min(1).max(240),
  mime: z.enum([
    "application/pdf",
    "text/plain",
    "audio/mpeg",
    "audio/ogg",
    "audio/wav",
  ]),
  data: text.regex(/^[A-Za-z0-9+/=]+$/).max(14_000_000),
});
export const evidenceSchema = z
  .object({
    id,
    title: name,
    type: text,
    publicText: text,
    secret: text,
    revealed: z.boolean(),
    discovered: z.boolean().default(false),
    image: asset.nullable().default(null),
    document: documentSchema.nullable().default(null),
    shareMedia: z.boolean().default(false),
    locationId: id.nullable().default(null),
    npcId: id.nullable().default(null),
    sessionId: id.nullable().default(null),
    suggestedTest: text.default(""),
    difficulty: count.nullable().default(null),
    notes: text.default(""),
    discovery: text.default(""),
  })
  .transform((record) =>
    record.revealed && !record.discovered
      ? { ...record, discovered: true }
      : record,
  );
export type Evidence = z.infer<typeof evidenceSchema>;
export type EvidenceDocument = z.infer<typeof documentSchema>;
