import { and, eq } from "drizzle-orm"
import { getMe, type KmuttUser } from "kmutt-msft-graphapi-mapping"

import { db } from "@/db"
import { ensurePersonalGroup } from "@/db/groups"
import { user } from "@/db/schema"
import { ROLES } from "@/lib/const"

// Thai on current accounts, English on older ones
const CPE_DEPARTMENTS = ["ภาควิชาวิศวกรรมคอมพิวเตอร์", "Computer Engineering"]

export function kmuttIdentity(me: KmuttUser) {
	const type: typeof user.$inferSelect.kmuttType =
		me.type === "student" ? "student" : me.type === "teacher" || me.type === "staff" ? "staff" : null
	return { id: me.id, type, cpe: type !== null && CPE_DEPARTMENTS.includes(me.department?.trim() ?? "") }
}

/** records the KMUTT id and type, and lets a no-access CPE member in; never demotes anyone */
export async function syncKmuttUser(userId: string, accessToken: string) {
	const { id, type, cpe } = kmuttIdentity(await getMe(accessToken))
	await db.update(user).set({ kmuttId: id, kmuttType: type }).where(eq(user.id, userId))
	if (!cpe) return
	const promoted = await db
		.update(user)
		.set({ role: ROLES.USER })
		.where(and(eq(user.id, userId), eq(user.role, ROLES.UNAUTHORIZED)))
		.returning({ id: user.id })
	if (promoted.length) await ensurePersonalGroup(userId)
}
