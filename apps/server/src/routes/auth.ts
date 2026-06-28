import { Router } from "express";
import { prisma } from "../db";
import { hashPassword, signToken, verifyPassword } from "../auth/auth";
import { requireAuth } from "../auth/middleware";
import { loginSchema, registerSchema } from "../validation";
import { toColonyDTO, toUserDTO } from "../mappers";
import { getColonyByUserId } from "../services/colony-service";

export const authRouter = Router();

authRouter.post("/auth/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ogiltiga registreringsuppgifter.", details: parsed.error.flatten() });
    return;
  }
  const { username, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });
  if (existing) {
    res.status(409).json({ error: "Användarnamnet eller e-postadressen är redan registrerad." });
    return;
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({ data: { username, email, passwordHash } });
  const token = signToken({ userId: user.id, username: user.username });
  res.status(201).json({ token, user: toUserDTO(user) });
});

authRouter.post("/auth/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ogiltiga inloggningsuppgifter." });
    return;
  }
  const { identifier, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: { OR: [{ username: identifier }, { email: identifier }] },
  });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    res.status(401).json({ error: "Fel användarnamn eller lösenord." });
    return;
  }

  const token = signToken({ userId: user.id, username: user.username });
  res.json({ token, user: toUserDTO(user) });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user) {
    res.status(404).json({ error: "Användaren hittades inte." });
    return;
  }
  const colony = await getColonyByUserId(user.id);
  res.json({ user: toUserDTO(user), colony: colony ? toColonyDTO(colony) : null });
});
