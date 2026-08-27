import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "./supabase";
import { can, type Permission, type Role, type SessionUser } from "./types";

const COOKIE = "nwa_session";
const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET || "njora-waweru-dev-secret-change-me-please-1234567890"
);

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

/** Staff-area guard. Clients get bounced to their own portal. */
export async function requireStaff(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role === "client") redirect("/portal");
  return s;
}

export async function requireClient(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "client") redirect("/app");
  return s;
}

export async function requirePermission(perm: Permission): Promise<SessionUser> {
  const s = await requireStaff();
  if (!can(s.role, perm)) redirect("/app?denied=" + encodeURIComponent(perm));
  return s;
}

export async function authenticate(email: string, password: string) {
  const { data, error } = await db
    .from("lf_users")
    .select("id,email,password_hash,full_name,role,title,initials,colour,client_id,is_active")
    .ilike("email", email.trim())
    .maybeSingle();

  if (error) return { error: "Sign-in is temporarily unavailable. Please try again." };
  if (!data) return { error: "No account found for that email address." };
  if (!data.is_active) return { error: "This account has been deactivated." };

  const ok = await bcrypt.compare(password, data.password_hash);
  if (!ok) return { error: "Incorrect password." };

  const user: SessionUser = {
    id: data.id,
    email: data.email,
    full_name: data.full_name,
    role: data.role as Role,
    title: data.title,
    initials: data.initials,
    colour: data.colour,
    client_id: data.client_id,
  };

  await createSession(user);
  await db.from("lf_users").update({ last_login_at: new Date().toISOString() }).eq("id", user.id);
  await db.from("lf_activity").insert({
    user_id: user.id,
    actor_name: user.full_name,
    action: "signed in",
    entity_type: "session",
    entity_label: user.email,
  });

  return { user };
}

export async function logActivity(
  user: SessionUser,
  action: string,
  entity_type: string,
  entity_label: string,
  entity_id?: string
) {
  await db.from("lf_activity").insert({
    user_id: user.id,
    actor_name: user.full_name,
    action,
    entity_type,
    entity_id: entity_id ?? null,
    entity_label,
  });
}
