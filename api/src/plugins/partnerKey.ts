import { timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";

function partnerKey(): string {
  return process.env.PARTNER_API_KEY ?? "catraca-partner-key";
}

function matches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function requirePartnerKey(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const header = request.headers["x-api-key"];
  const provided = Array.isArray(header) ? header[0] : header;
  if (typeof provided !== "string" || !matches(provided, partnerKey())) {
    return reply.code(401).send({ error: "unauthorized" });
  }
}
