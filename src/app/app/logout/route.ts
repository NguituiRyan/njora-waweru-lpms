import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

async function signOut(request: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const GET = signOut;
export const POST = signOut;
