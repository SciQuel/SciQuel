import prisma from "@/lib/prisma";
import { AuthVerificationType, type User } from "@prisma/client";
import bcrypt, { hashSync } from "bcrypt";
import jwt from "jsonwebtoken";
import { type NextAuthConfig } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import env from "./env";
import mailer from "./mailer";

export const authOptions: NextAuthConfig = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: {
          label: "Email Address",
          type: "text",
          placeholder: "user@example.com",
        },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, _req) {
        const user = await prisma.user.findUnique({
          where: { email: credentials?.email as string },
        });

        if (user === null) {
          return null;
        }

        const passwordMatch = await bcrypt.compare(
          (credentials?.password as unknown as string) ?? "",
          user.passwordHash,
        );

        if (passwordMatch) {
          return {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            image: user.avatarUrl,
          };
        }
        return null;
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/login",
  },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) {
        return false;
      }
      const userRecord = await prisma.user.findUnique({
        where: { email: user.email },
      });
      if (userRecord) {
        return userRecord.verified
          ? true
          : `/auth/verify?user=${userRecord.email}`;
      }
      return "/auth/login?error=CredentialsSignin";
    },
    session({ session, token }) {
      return {
        ...session,
        user: {
          ...session.user,
          firstName: token.firstName,
          lastName: token.lastName,
          roles: token.roles ?? [],
        },
      };
    },
    async jwt({ token, user, account, trigger }) {
      if (trigger === "update") {
        const user = await prisma.user.findUnique({ where: { id: token.sub } });
        if (user) {
          token.firstName = user.firstName;
          token.lastName = user.lastName;
          token.email = user.email;
          token.picture = user.avatarUrl;
          token.roles = user.roles;
        }
      } else if (trigger === "signIn" && account) {
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! },
        });
        token.roles = dbUser?.roles ?? [];
      } else if (!token.roles) {
        // Backfill roles for existing JWTs created before this field was added
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
        });
        token.roles = dbUser?.roles ?? [];
      }
      return token;
    },
  },
};

export function hashPassword(password: string) {
  return hashSync(password, 10);
}

export async function sendAccountVerification(user: User) {
  const authVerification = await prisma.authVerification.create({
    data: {
      user: { connect: { id: user.id } },
      type: AuthVerificationType.EMAIL_VERIFICATION,
    },
  });

  const token = jwt.sign(
    { email: user.email, id: authVerification.id },
    process.env.NEXTAUTH_SECRET ?? "",
  );
  const verifyLink = `${env.NEXT_PUBLIC_SITE_URL}/auth/verify/${token}`;
  await mailer.sendMail({
    from: '"SciQuel" <no-reply@sciquel.org>',
    replyTo: '"SciQuel Team" <team@sciquel.org>',
    to: user.email,
    subject: "Complete your account registration",
    text: `Please complete your account registration by verifying your email with the following link: ${verifyLink}`,
  });
}
