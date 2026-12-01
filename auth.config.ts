import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  providers: [],
  pages: {
    signIn: "/sign-in",
  },
  callbacks: {
    async session({ session, token }: any) {
      session.user.id = token.sub;
      session.user.role = token.role;
      session.user.name = token.name;

      return session;
    },
    async authorized({ request, auth }: any) {
      const { pathname } = request.nextUrl;
      const isAdminPath = pathname.startsWith("/admin");
      const isUserPath = pathname.startsWith("/user");

      if (!auth && (isAdminPath || isUserPath)) return false;

      if (isAdminPath && auth?.user?.role !== "admin") {
        return Response.redirect(new URL("/unauthorized", request.nextUrl));
      }

      return true;
    },
  },
} satisfies NextAuthConfig;
