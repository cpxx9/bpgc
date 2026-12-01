import NextAuth, { CredentialsSignin } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/db/prisma";
import { compare } from "bcrypt-ts-edge";
import { cookies, headers } from "next/headers";
import { authConfig } from "@/auth.config";
import { signInFormSchema } from "@/lib/validators";
import { getClientIp } from "@/lib/rate-limit";
import {
  clearLoginFailures,
  isLoginBlocked,
  recordLoginFailure,
} from "@/lib/rate-limit-login";

const DUMMY_HASH =
  "$2a$10$L7E5A7tsdrdvZXKnU02S7u/yi8cSf3R2PQLyyeNGdqrM0wRHOaafu";

export const config = {
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  session: {
    strategy: "jwt" as const,
    maxAge: 60 * 60 * 24 * 14,
  },
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      credentials: {
        email: { type: "email" },
        password: { type: "password" },
      },
      async authorize(credentials) {
        const parsed = signInFormSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase();
        const ip = getClientIp(await headers());

        if (await isLoginBlocked(ip, email)) return null;

        const user = await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
        });

        const ok = await compare(
          parsed.data.password,
          user?.password ?? DUMMY_HASH,
        );
        if (!user || !user.password || !ok) {
          await recordLoginFailure(ip, email);
          return null;
        }

        await clearLoginFailures(email);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }: any) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        if (user.name === "NO_NAME") {
          token.name = user.email!.split("@")[0];

          await prisma.user.update({
            where: { id: user.id },
            data: { name: token.name },
          });
        }

        if (trigger === "signIn" || trigger === "signUp") {
          const cookiesObject = await cookies();
        }
      }

      if (session?.user.name && trigger === "update") {
        token.name = session.user.name;
      }

      return token;
    },
  },
  logger: {
    error(error: Error) {
      if (
        error instanceof CredentialsSignin ||
        (error as { type?: string }).type === "CredentialsSignin"
      ) {
        console.warn("[auth] failed sign-in");
        return;
      }
      console.error(error);
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(config);
