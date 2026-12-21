import { applyGatewayDecision } from "../repositories/ticketRepository.js";

function delayMs(cardNumber: string): number {
  const suffix = cardNumber.slice(-4);
  const slow = suffix === "0003" || suffix === "0004";
  if (process.env.GATEWAY_FAST === "1") {
    return slow ? 40 : 20;
  }
  if (slow) {
    return 30_000 + Math.floor(Math.random() * 10_001);
  }
  return 2_000 + Math.floor(Math.random() * 3_001);
}

function approved(cardNumber: string): boolean {
  const suffix = cardNumber.slice(-4);
  return suffix === "0001" || suffix === "0003";
}

export function scheduleGatewayDecision(ticketId: string, cardNumber: string): void {
  const wait = delayMs(cardNumber);
  setTimeout(() => {
    const status = approved(cardNumber) ? "confirmed" : "declined";
    applyGatewayDecision(ticketId, status).catch((error) => {
      console.error(error);
    });
  }, wait);
}
