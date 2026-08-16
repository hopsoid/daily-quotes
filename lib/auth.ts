import { getIronSession, type IronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type SessionData = {
  isLoggedIn?: boolean;
};

const sessionOptions: SessionOptions = {
  // Iron-Session requires ≥32 characters; validated at startup so a bad
  // .env fails loudly instead of producing unencryptable cookies.
  password: process.env.SESSION_SECRET ?? "",
  cookieName: "dq_admin_session",
  ttl: 60 * 60 * 24 * 7, // 7 days
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  },
};

function assertValidSecret(): void {
  if ((process.env.SESSION_SECRET ?? "").length < 32) {
    throw new Error(
      "SESSION_SECRET is missing or shorter than 32 characters — set it in .env (see .env.example)",
    );
  }
}

export async function getSession(): Promise<IronSession<SessionData>> {
  assertValidSecret();
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

export async function isAdmin(): Promise<boolean> {
  return (await getSession()).isLoggedIn === true;
}

/** Guard for admin pages/layouts (redirects unauthenticated visitors). */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/login");
}

/**
 * Guard for server actions — layout guards only protect rendering, not
 * direct action POSTs. Throws so the action never executes.
 */
export async function assertAdminAction(): Promise<void> {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}
