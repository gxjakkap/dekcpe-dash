import { count, eq } from "drizzle-orm"
import { InfoIcon, SendIcon } from "lucide-react"
import { DashboardPage, SectionCard } from "@/components/dashboard-page"
import { db } from "@/db"
import { invite, inviteUsage, user } from "@/db/schema"
import { requireUser } from "@/lib/session"
import { AdminInviteTable } from "./invites-table"

export default async function InvitesPage() {
	await requireUser(["admin"])

	const invites = await db
		.select({
			id: invite.id,
			code: invite.code,
			maxUses: invite.maxUses,
			createdBy: user.name,
			creationDate: invite.creationDate,
			expirationDate: invite.expirationDate,
			currentUses: count(inviteUsage.id),
		})
		.from(invite)
		.innerJoin(user, eq(invite.createdBy, user.id))
		.leftJoin(inviteUsage, eq(inviteUsage.inviteId, invite.id))
		.groupBy(invite.id, user.name)
		.orderBy(invite.id)

	return (
		<DashboardPage title="Invites">
			<div role="note" className="mb-6 flex gap-3 rounded-lg border bg-accent p-4 text-accent-foreground">
				<InfoIcon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
				<div>
					<p className="font-medium">Invite codes are being deprecated</p>
					<p className="text-sm">
						CPE students, lecturers and staff get access automatically when they sign in with their KMUTT account. Only
						create invites for people outside CPE.
					</p>
				</div>
			</div>
			<SectionCard icon={SendIcon} title="All Invites">
				<AdminInviteTable data={invites} />
			</SectionCard>
		</DashboardPage>
	)
}
