import { IPublisher } from "@/types/types"

export interface MissingReportGroup {
    key: string
    label: string | null
    sortNumber: string
    publishers: IPublisher[]
}

function getGroupLabel(pub: IPublisher): string {
    const name = pub.group?.name?.trim()
    const number = pub.group?.number?.trim()

    if (name && number) {
        return name.toLowerCase().includes(number.toLowerCase())
            ? name
            : `Grupo ${number} - ${name}`
    }
    if (name) return name
    if (number) return `Grupo ${number}`
    return "Sem grupo"
}

export function groupMissingPublishers(publishers: IPublisher[]): {
    hasGroups: boolean
    groups: MissingReportGroup[]
} {
    if (!publishers || publishers.length === 0) {
        return { hasGroups: false, groups: [] }
    }

    const hasGroups = publishers.some((p) => Boolean(p.group?.id || p.group?.name || p.group?.number))

    if (!hasGroups) {
        const sorted = [...publishers].sort((a, b) =>
            a.fullName.localeCompare(b.fullName, "pt-BR")
        )
        return {
            hasGroups: false,
            groups: [
                {
                    key: "all",
                    label: null,
                    sortNumber: "",
                    publishers: sorted,
                },
            ],
        }
    }

    const map = new Map<string, MissingReportGroup>()

    for (const pub of publishers) {
        const hasPubGroup = Boolean(pub.group?.id || pub.group?.name || pub.group?.number)
        const key = hasPubGroup
            ? pub.group?.id || `${pub.group?.number || ""}-${pub.group?.name || ""}`
            : "__NO_GROUP__"
        const label = hasPubGroup ? getGroupLabel(pub) : "Sem grupo"
        const sortNumber = hasPubGroup ? pub.group?.number || label : "zzzzzz"

        if (!map.has(key)) {
            map.set(key, {
                key,
                label,
                sortNumber,
                publishers: [],
            })
        }
        map.get(key)!.publishers.push(pub)
    }

    const groups = Array.from(map.values())
        .map((g) => ({
            ...g,
            publishers: [...g.publishers].sort((a, b) =>
                a.fullName.localeCompare(b.fullName, "pt-BR")
            ),
        }))
        .sort((a, b) => {
            if (a.key === "__NO_GROUP__") return 1
            if (b.key === "__NO_GROUP__") return -1
            return a.sortNumber.localeCompare(b.sortNumber, "pt-BR", { numeric: true })
        })

    return { hasGroups: true, groups }
}

export function formatMissingReportsText(
    publishers: IPublisher[],
    monthLabel?: string,
    forWhatsApp: boolean = false
): string {
    const { hasGroups, groups } = groupMissingPublishers(publishers)
    if (groups.length === 0) return ""

    const header = forWhatsApp
        ? monthLabel
            ? `📋 *Relatórios em falta (${monthLabel})*\n\n`
            : `📋 *Relatórios em falta*\n\n`
        : ""

    if (!hasGroups) {
        const lines = groups[0].publishers.map((p) =>
            forWhatsApp ? `• ${p.fullName}` : p.fullName
        )
        return `${header}${lines.join("\n")}`
    }

    const sections = groups.map((g) => {
        const title = forWhatsApp ? `*${g.label}*` : `${g.label}:`
        const lines = g.publishers.map((p) => `• ${p.fullName}`).join("\n")
        return `${title}\n${lines}`
    })

    return `${header}${sections.join("\n\n")}`
}

export function openWhatsAppMissingReports(
    publishers: IPublisher[],
    monthLabel?: string
): void {
    const text = formatMissingReportsText(publishers, monthLabel, true)
    if (!text) return
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`
    window.open(url, "_blank", "noopener,noreferrer")
}
