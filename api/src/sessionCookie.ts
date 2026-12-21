export const SESSION_COOKIE = "catraca_session";

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
};
