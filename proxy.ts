// proxy.ts

import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import authConfig from "./auth.config";
import {
  DEFAULT_LOGIN_REDIRECT,
  apiAuthPrefix,
  publicRoutes,
  authRoutes,
} from "@/routes";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;

  const isApiAuthRoute =
    nextUrl.pathname.startsWith(apiAuthPrefix);

  const isPublicRoute =
    publicRoutes.includes(nextUrl.pathname);

  const isAuthRoute =
    authRoutes.includes(nextUrl.pathname);

  // Allow Auth.js API routes
  if (isApiAuthRoute) {
    return NextResponse.next();
  }

  // Redirect logged-in users away from auth pages
  if (isAuthRoute) {
    if (isLoggedIn) {
      return NextResponse.redirect(
        new URL(DEFAULT_LOGIN_REDIRECT, nextUrl)
      );
    }

    return NextResponse.next();
  }

  // Protect private routes
  if (!isLoggedIn && !isPublicRoute) {
    return NextResponse.redirect(
      new URL("/auth/sign-in", nextUrl)
    );
  }

  return NextResponse.next();
});

export default proxy;

export const config = {
  matcher: [
    "/((?!api/auth|.+\\.[\\w]+$|_next).*)",
    "/",
  ],
};
