import "server-only";
import { prisma } from "@/db/prisma";
import { hashValue } from "@/lib/rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 10;
const MAX_PER_EMAIL = 5;

const keys = (ip: string, email: string) => ({
  ipHash: hashValue(`ip:${ip}`),
  emailHash: hashValue(`email:${email.trim().toLowerCase()}`),
});

export async function isLoginBlocked(ip: string, email: string) {
  const { ipHash, emailHash } = keys(ip, email);
  const since = new Date(Date.now() - WINDOW_MS);
  const [byIp, byEmail] = await Promise.all([
    prisma.loginAttempt.count({ where: { ipHash, createdAt: { gte: since } } }),
    prisma.loginAttempt.count({
      where: { emailHash, createdAt: { gte: since } },
    }),
  ]);
  return byIp >= MAX_PER_IP || byEmail >= MAX_PER_EMAIL;
}

export async function recordLoginFailure(ip: string, email: string) {
  await prisma.loginAttempt.create({ data: keys(ip, email) });
  if (Math.random() < 0.05) {
    await prisma.loginAttempt.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    });
  }
}

export async function clearLoginFailures(email: string) {
  await prisma.loginAttempt.deleteMany({
    where: { emailHash: keys("", email).emailHash },
  });
}
