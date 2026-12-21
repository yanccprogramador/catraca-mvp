import type { FastifyReply, FastifyRequest } from "fastify";
import { sendError } from "./eventController.js";
import { buyPartnerTicket, getPartnerTicket, listPartnerEvents } from "../services/partnerService.js";

export async function listPartnerEventsController(_request: FastifyRequest, reply: FastifyReply) {
  const events = await listPartnerEvents();
  return reply.send(events);
}

export async function partnerPurchaseController(request: FastifyRequest, reply: FastifyReply) {
  const { eventId } = request.params as { eventId: string };
  try {
    const purchase = await buyPartnerTicket(eventId, request.body);
    return reply.code(202).send(purchase);
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function getPartnerTicketController(request: FastifyRequest, reply: FastifyReply) {
  const { ticketId } = request.params as { ticketId: string };
  try {
    const ticket = await getPartnerTicket(ticketId);
    return reply.send(ticket);
  } catch (error) {
    return sendError(reply, error);
  }
}
