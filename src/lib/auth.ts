/** biome-ignore-all lint/style/noNonNullAssertion: <> */
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { nextCookies } from "better-auth/next-js"
import { admin } from "better-auth/plugins"

import { db } from "@/db"
import { account, session, user, verification } from "@/db/schema"
import { ROLES } from "@/lib/const"
import { syncKmuttUser } from "@/lib/kmutt"

console.log("Using AUTH_URL:", process.env.AUTH_URL)

async function syncFromAccount(acc: { providerId: string; userId: string; accessToken?: string | null }) {
	if (acc.providerId !== "microsoft" || !acc.accessToken) return
	// a Graph failure must not block sign-in; the next sign-in retries
	await syncKmuttUser(acc.userId, acc.accessToken).catch((e) => console.error("KMUTT sync failed for", acc.userId, e))
}

export const auth = betterAuth({
	baseURL: process.env.AUTH_URL ?? "https://dash.dekcpe.link/",
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: {
			user,
			session,
			account,
			verification,
		},
	}),
	// better-auth 1.7 keys microsoft accounts by `oid` (1.2 used `sub`) and no longer assumes emailVerified,
	// so existing users need implicit linking by email. Safe only because tenantId pins a single Entra tenant.
	account: { accountLinking: { trustedProviders: ["microsoft"] } },
	socialProviders: {
		microsoft: {
			clientId: process.env.AUTH_MSFT_ID!,
			clientSecret: process.env.AUTH_MSFT_SECRET!,
			tenantId: process.env.AUTH_MSFT_TENANT_ID!,
		},
	},
	// both fire on sign-in with fresh tokens: create for a first login, update for a returning user
	databaseHooks: {
		account: {
			create: { after: syncFromAccount },
			update: { after: syncFromAccount },
		},
	},
	plugins: [
		admin({
			defaultRole: ROLES.UNAUTHORIZED,
			adminRoles: ROLES.ADMIN,
		}),
		nextCookies(),
	],
})
