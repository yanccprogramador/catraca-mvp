import type { FastifyReply, FastifyRequest } from "fastify";
import { HttpError } from "../httpError.js";
import { sendError } from "./eventController.js";
import {
  listParticipantTickets,
  purchaseStorefrontTicket,
} from "../services/purchaseService.js";
import { findTicketById } from "../repositories/ticketRepository.js";

export async function purchaseEventController(request: FastifyRequest, reply: FastifyReply) {
  try {
    if (!request.user) {
      throw new HttpError(401, "unauthenticated");
    }
    const { id } = request.params as { id: string };
    const body = (request.body ?? {}) as { cardNumber?: unknown };
    const ticket = await purchaseStorefrontTicket(request.user, id, body.cardNumber);
    return reply.code(202).send({
      ticket: {
        id: ticket.id,
        eventId: ticket.eventId,
        status: ticket.status,
        code: ticket.code,
        checkedIn: ticket.checkedIn,
      },
    });
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function myTicketsController(request: FastifyRequest, reply: FastifyReply) {
  try {
    if (!request.user) {
      throw new HttpError(401, "unauthenticated");
    }
    const tickets = await listParticipantTickets(request.user);
    return reply.send({ tickets });
  } catch (error) {
    return sendError(reply, error);
  }
}

export async function getTicketController(request: FastifyRequest, reply: FastifyReply) {
  try {
    if (!request.user) {
      throw new HttpError(401, "unauthenticated");
    }
    const { id } = request.params as { id: string };
    const ticket = await findTicketById(id);
    if (!ticket || ticket.participantId !== request.user.id) {
      throw new HttpError(404, "ticket_not_found");
    }
    return reply.send({
      ticket: {
        id: ticket.id,
        eventId: ticket.eventId,
        status: ticket.status,
        code: ticket.code,
        checkedIn: ticket.checkedIn,
      },
    });
  } catch (error) {
    return sendError(reply, error);
  }
}
