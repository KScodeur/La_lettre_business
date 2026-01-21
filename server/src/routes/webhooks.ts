import { Router } from "express";

export const webhooksRouter = Router();

webhooksRouter.post("/stripe", (_req, res) => {
  res.status(200).json({ received: true });
});
