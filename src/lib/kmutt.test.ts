import { expect, test } from "bun:test"
import type { KmuttUser } from "kmutt-msft-graphapi-mapping"
import { kmuttIdentity } from "@/lib/kmutt"

const me = (type: KmuttUser["type"], department: string | null) =>
	({ type, id: "66070501001", department }) as KmuttUser

test("CPE students, lecturers and staff get in, in Thai or English", () => {
	expect(kmuttIdentity(me("student", "ภาควิชาวิศวกรรมคอมพิวเตอร์"))).toEqual({
		id: "66070501001",
		type: "student",
		cpe: true,
	})
	expect(kmuttIdentity(me("teacher", "Computer Engineering")).type).toBe("staff")
	expect(kmuttIdentity(me("teacher", "Computer Engineering")).cpe).toBe(true)
	expect(kmuttIdentity(me("staff", " Computer Engineering ")).cpe).toBe(true)
})

test("other departments, alumni and unknown accounts stay out", () => {
	expect(kmuttIdentity(me("student", "ภาควิชาวิศวกรรมไฟฟ้า")).cpe).toBe(false)
	expect(kmuttIdentity(me("student", null)).cpe).toBe(false)
	expect(kmuttIdentity(me("alumni", "Computer Engineering"))).toEqual({ id: "66070501001", type: null, cpe: false })
	expect(kmuttIdentity(me("unknown", "Computer Engineering")).cpe).toBe(false)
})
