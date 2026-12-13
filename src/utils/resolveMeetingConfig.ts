import { ICongregation, ICongregationMeetingScheduleHistory } from "@/types/types"
import dayjs from "dayjs"

export interface ResolvedMeetingConfig {
    dayMeetingLifeAndMinistary?: string
    hourMeetingLifeAndMinistary?: string
    dayMeetingPublic?: string
    hourMeetingPublic?: string
}

/**
 * Resolves the active meeting days and hours for a congregation on a specific date.
 * Uses the latest history entry whose effectiveFrom <= targetDate; otherwise falls
 * back to the congregation's base configuration.
 */
export function resolveMeetingConfigForDate(
    congregation: Partial<ICongregation> | null | undefined,
    targetDate: string | Date | dayjs.Dayjs
): ResolvedMeetingConfig {
    if (!congregation) {
        return {}
    }

    const targetDateStr = dayjs(targetDate).format("YYYY-MM-DD")
    const history = congregation.meetingScheduleHistory

    if (!history || history.length === 0) {
        return {
            dayMeetingLifeAndMinistary: congregation.dayMeetingLifeAndMinistary,
            hourMeetingLifeAndMinistary: congregation.hourMeetingLifeAndMinistary,
            dayMeetingPublic: congregation.dayMeetingPublic,
            hourMeetingPublic: congregation.hourMeetingPublic,
        }
    }

    const sorted = [...history].sort((a, b) =>
        String(a.effectiveFrom).localeCompare(String(b.effectiveFrom))
    )

    let activeEntry: ICongregationMeetingScheduleHistory | null = null
    for (const entry of sorted) {
        const entryDate = String(entry.effectiveFrom).slice(0, 10)
        if (entryDate <= targetDateStr) {
            activeEntry = entry
        } else {
            break
        }
    }

    if (!activeEntry) {
        return {
            dayMeetingLifeAndMinistary: congregation.dayMeetingLifeAndMinistary,
            hourMeetingLifeAndMinistary: congregation.hourMeetingLifeAndMinistary,
            dayMeetingPublic: congregation.dayMeetingPublic,
            hourMeetingPublic: congregation.hourMeetingPublic,
        }
    }

    return {
        dayMeetingLifeAndMinistary:
            activeEntry.dayMeetingLifeAndMinistary ?? congregation.dayMeetingLifeAndMinistary,
        hourMeetingLifeAndMinistary:
            activeEntry.hourMeetingLifeAndMinistary ?? congregation.hourMeetingLifeAndMinistary,
        dayMeetingPublic:
            activeEntry.dayMeetingPublic ?? congregation.dayMeetingPublic,
        hourMeetingPublic:
            activeEntry.hourMeetingPublic ?? congregation.hourMeetingPublic,
    }
}
