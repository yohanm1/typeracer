import rateLimit from "express-rate-limit";

/** Limit room creation to 10 rooms per IP per minute. */
export const createRoomLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many rooms created. Please wait a moment." },
});
