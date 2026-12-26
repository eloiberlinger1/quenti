import { type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { env } from "@quenti/env/server";
import { APP_URL } from "@quenti/lib/constants/url";
import { prisma } from "@quenti/prisma";

import pjson from "../../apps/next/package.json";
import { verifyPassword } from "./password";

const version = pjson.version;

export const authOptions: NextAuthOptions = {
  // Required by CredentialsProvider. The token only identifies the user.
  session: { strategy: "jwt" },
  callbacks: {
    async session({ session, token }) {
      // Always read the user from the database, so that changes to their
      // profile (or a ban) apply immediately instead of at the next login
      const user = await prisma.user.findUnique({
        where: { id: token.sub ?? "" },
      });
      // NextAuth then clears the cookie and treats the user as logged out
      if (!user) throw new Error("The user of this session no longer exists");

      session.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        username: user.username || "",
        displayName: user.displayName,
        type: user.type,
        banned: !!user.bannedAt,
        flags: user.flags,
        completedOnboarding: user.completedOnboarding,
        organizationId: user.organizationId,
        isOrgEligible: user.isOrgEligible,
      };
      session.version = version;

      return session;
    },
    redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      // Allows callback URLs on the same domain
      else if (new URL(url).hostname === new URL(APP_URL).hostname) return url;
      return baseUrl;
    },
    async signIn({ user }) {
      if (env.ENABLE_EMAIL_WHITELIST === "true") {
        if (
          !(await prisma.whitelistedEmail.findUnique({
            where: {
              email: user.email!,
            },
          }))
        )
          return "/unauthorized";
      }

      return true;
    },
  },
  pages: {
    signIn: "/auth/login",
    signOut: "/",
    error: "/auth/error",
  },
  providers: [
    CredentialsProvider({
      credentials: {
        username: { label: "Username or email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const login = credentials?.username?.trim();
        const password = credentials?.password;
        if (!login || !password) return null;

        const user = await prisma.user.findFirst({
          where: { OR: [{ username: login }, { email: login }] },
        });
        const stored = user
          ? await prisma.userPassword.findUnique({ where: { userId: user.id } })
          : null;

        return (await verifyPassword(password, stored?.hash)) ? user : null;
      },
    }),
  ],
};
