import { IMechanicalConfig, IMechanicalWeek, MechanicalMeetingType, MechanicalRole } from "@/types/mechanical";
import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";

dayjs.locale("pt-br");

// Registra as fontes Crimson Pro
try {
    Font.register({
        family: "Crimson Pro",
        fonts: [
            {
                src: "/fonts/CrimsonPro-Light.ttf",
                fontWeight: "normal",
            },
            {
                src: "/fonts/CrimsonPro-Bold.ttf",
                fontWeight: "bold",
            },
        ],
    });
} catch (e) {
    // Ignora se já estiver registrada
}

const createStyles = (scale: number) => StyleSheet.create({
    page: {
        paddingTop: 22 * scale,
        paddingBottom: 22 * scale,
        paddingHorizontal: 20 * scale,
        fontSize: 10 * scale,
        color: "#2a2b2b",
        fontFamily: "Crimson Pro",
    },
    header: {
        fontSize: 18 * scale,
        textAlign: "center",
        marginBottom: 3 * scale,
        fontWeight: "bold",
        color: "#28456C",
        textTransform: "uppercase",
        letterSpacing: 0.8 * scale,
    },
    congregationName: {
        fontSize: 11 * scale,
        textAlign: "center",
        marginBottom: 10 * scale,
        color: "#3F4C59",
    },
    tableContainer: {
        borderWidth: 1 * scale,
        borderColor: "#9CC2E5",
        borderRadius: 2 * scale,
        overflow: "hidden",
    },
    tableHeader: {
        flexDirection: "row",
        backgroundColor: "#28456C",
        color: "#FFFFFF",
        paddingVertical: 6 * scale,
        alignItems: "center",
    },
    headerCell: {
        color: "#FFFFFF",
        fontWeight: "bold",
        fontSize: 10.5 * scale,
        textAlign: "center",
        textTransform: "uppercase",
        letterSpacing: 0.3 * scale,
        borderRightWidth: 1 * scale,
        borderRightColor: "#FFFFFF",
        paddingHorizontal: 3 * scale,
    },
    headerCellLast: {
        color: "#FFFFFF",
        fontWeight: "bold",
        fontSize: 10.5 * scale,
        textAlign: "center",
        textTransform: "uppercase",
        letterSpacing: 0.3 * scale,
        paddingHorizontal: 3 * scale,
    },
    weekHeaderRow: {
        backgroundColor: "#DEEAF6",
        paddingVertical: 4 * scale,
        paddingHorizontal: 6 * scale,
        borderBottomWidth: 1 * scale,
        borderBottomColor: "#9CC2E5",
    },
    weekHeaderText: {
        fontSize: 10.5 * scale,
        fontWeight: "bold",
        color: "#28456C",
        textTransform: "uppercase",
    },
    row: {
        flexDirection: "row",
        borderBottomWidth: 1 * scale,
        borderColor: "#9CC2E5",
        minHeight: 32 * scale,
        alignItems: "stretch",
    },
    rowEven: {
        backgroundColor: "#F7FAFC",
    },
    cell: {
        justifyContent: "center",
        paddingVertical: 5.5 * scale,
        paddingHorizontal: 5 * scale,
        borderRightWidth: 1 * scale,
        borderRightColor: "#9CC2E5",
    },
    cellLast: {
        justifyContent: "center",
        paddingVertical: 5.5 * scale,
        paddingHorizontal: 5 * scale,
    },
    dateCell: {
        justifyContent: "center",
        alignItems: "center",
        paddingVertical: 5.5 * scale,
        paddingHorizontal: 4 * scale,
        borderRightWidth: 1 * scale,
        borderRightColor: "#9CC2E5",
        backgroundColor: "#F0F5FA",
    },
    weekLabel: {
        fontSize: 12 * scale,
        fontWeight: "bold",
        color: "#28456C",
        textAlign: "center",
        marginBottom: 1 * scale,
    },
    weekDates: {
        fontSize: 9.5 * scale,
        color: "#475569",
        textAlign: "center",
    },
    meetingTypeTitle: {
        fontSize: 11 * scale,
        fontWeight: "bold",
        color: "#28456C",
        textAlign: "center",
    },
    meetingDateSubtitle: {
        fontSize: 9.5 * scale,
        color: "#64748B",
        textAlign: "center",
        marginTop: 1 * scale,
    },
    itemText: {
        fontSize: 10.5 * scale,
        color: "#1e293b",
        marginBottom: 2 * scale,
    },
    itemLabel: {
        fontWeight: "bold",
        color: "#334155",
    },
    emptySlotText: {
        fontSize: 9.5 * scale,
        color: "#94a3b8",
        fontStyle: "italic",
    },
    footer: {
        marginTop: 10 * scale,
        textAlign: "center",
        fontSize: 8.5 * scale,
        color: "#64748B",
    },
});


interface MechanicalSchedulePdfProps {
    weeks: IMechanicalWeek[];
    congregationName?: string;
    monthFormatted: string;
    combineSoundAndMedia?: boolean;
    config?: IMechanicalConfig | null;
    scale?: number;
}

export const MechanicalSchedulePdf: React.FC<MechanicalSchedulePdfProps> = ({
    weeks,
    congregationName,
    monthFormatted,
    combineSoundAndMedia,
    config,
    scale = 1
}) => {
    const styles = createStyles(scale);
    // Determina quais funções são ativas na congregação
    const hasAttendants = config
        ? (config.midweekAttendantsCount > 0 || config.weekendAttendantsCount > 0)
        : weeks.some(w => w.schedules.some(s => s.assignments.some(a => a.role === MechanicalRole.ATTENDANT)));

    const isCombined = combineSoundAndMedia ?? config?.combineSoundAndMedia ?? false;

    const hasSound = config
        ? (isCombined || config.midweekSoundCount > 0 || config.weekendSoundCount > 0)
        : weeks.some(w => w.schedules.some(s => s.assignments.some(a => a.role === MechanicalRole.SOUND || a.role === MechanicalRole.SOUND_AND_MEDIA)));

    const hasMedia = config
        ? (!isCombined && (config.midweekMediaCount > 0 || config.weekendMediaCount > 0))
        : weeks.some(w => w.schedules.some(s => s.assignments.some(a => a.role === MechanicalRole.MEDIA)));

    const hasSoundMediaCol = hasSound || hasMedia || isCombined;

    const hasRovingMics = config
        ? (config.midweekRovingMicsCount > 0 || config.weekendRovingMicsCount > 0)
        : weeks.some(w => w.schedules.some(s => s.assignments.some(a => a.role === MechanicalRole.ROVING_MIC)));

    const hasStageMics = config
        ? (config.midweekStageMicsCount > 0 || config.weekendStageMicsCount > 0)
        : weeks.some(w => w.schedules.some(s => s.assignments.some(a => a.role === MechanicalRole.STAGE_MIC)));
    const hasOpenCloseHall = config
        ? ((config.midweekOpenHallCount ?? 0) > 0 || (config.weekendOpenHallCount ?? 0) > 0 || (config.midweekCloseHallCount ?? 0) > 0 || (config.weekendCloseHallCount ?? 0) > 0)
        : weeks.some(w => w.schedules.some(s => s.assignments.some(a => a.role === MechanicalRole.OPEN_HALL || a.role === MechanicalRole.CLOSE_HALL || a.role === MechanicalRole.OPEN_AND_CLOSE_HALL)));

    const isSameTeamWholeWeek =
        Boolean(config?.sameTeamWholeWeek) ||
        (weeks.length > 0 &&
            weeks.every(w => {
                const mid = w.schedules.find(s => s.meetingType === MechanicalMeetingType.MIDWEEK);
                const end = w.schedules.find(s => s.meetingType === MechanicalMeetingType.WEEKEND);
                if (!mid || !end) return true;
                if (!mid.assignments || !end.assignments) return false;
                if (mid.assignments.length === 0 && end.assignments.length === 0) return true;
                return (
                    mid.assignments.length > 0 &&
                    mid.assignments.every(ma => {
                        const ea = end.assignments.find(a => a.role === ma.role && a.order === ma.order);
                        return ea && ea.publisher_id === ma.publisher_id;
                    })
                );
            }));

    // Cálculo dinâmico das larguras em Portrait (Vertical)
    const dateColWidth = isSameTeamWholeWeek ? 23 : 21;
    const remainingWidth = 100 - dateColWidth;

    const weightAttendants = hasAttendants ? 28 : 0;
    const weightSoundMedia = hasSoundMediaCol ? 24 : 0;
    const weightRovingMics = hasRovingMics ? 24 : 0;
    const weightStageMics = hasStageMics ? 14 : 0;
    const weightOpenCloseHall = hasOpenCloseHall ? 18 : 0;

    const totalWeight = weightAttendants + weightSoundMedia + weightRovingMics + weightStageMics + weightOpenCloseHall || 1;

    const widthDate = `${dateColWidth}%`;
    const widthAttendants = `${Math.round((weightAttendants / totalWeight) * remainingWidth)}%`;
    const widthSoundMedia = `${Math.round((weightSoundMedia / totalWeight) * remainingWidth)}%`;
    const widthRovingMics = `${Math.round((weightRovingMics / totalWeight) * remainingWidth)}%`;
    const widthStageMics = `${Math.round((weightStageMics / totalWeight) * remainingWidth)}%`;
    const widthOpenCloseHall = `${Math.round((weightOpenCloseHall / totalWeight) * remainingWidth)}%`;

    const isVeryLong = weeks.length > 16;
    const dynamicRowPadding = (isVeryLong ? 3.5 : 5.5) * scale;
    const dynamicItemFontSize = (isVeryLong ? 9 : 10.5) * scale;
    const dynamicWeekLabelFontSize = (isVeryLong ? 10 : 12) * scale;
    const dynamicWeekDatesFontSize = (isVeryLong ? 8 : 9.5) * scale;
    const dynamicHeaderFontSize = (isVeryLong ? 15 : 18) * scale;
    const dynamicSubheaderFontSize = (isVeryLong ? 9.5 : 11) * scale;
    const dynamicTableHeaderFontSize = (isVeryLong ? 9 : 10.5) * scale;

    return (
        <Document>
            <Page size="A4" orientation="portrait" style={[styles.page, isVeryLong ? { padding: 16 * scale } : {}]}>
                {/* Cabeçalho do Documento */}
                <View fixed>
                    <Text style={[styles.header, { fontSize: dynamicHeaderFontSize, marginBottom: (isVeryLong ? 2 : 3) * scale }]}>
                        Programação de Partes Mecânicas
                    </Text>
                    <Text style={[styles.congregationName, { fontSize: dynamicSubheaderFontSize, marginBottom: (isVeryLong ? 6 : 9) * scale }]}>
                        {congregationName ? `${congregationName} • ` : ""}
                        {monthFormatted}
                    </Text>
                </View>

                {/* Tabela Vertical */}
                <View style={styles.tableContainer}>
                    {/* Linha de Cabeçalho da Tabela */}
                    <View style={[styles.tableHeader, { paddingVertical: (isVeryLong ? 4 : 6) * scale }]}>
                        <Text style={[styles.headerCell, { width: widthDate, fontSize: dynamicTableHeaderFontSize }]}>
                            {isSameTeamWholeWeek ? "Semana / Reuniões" : "Reunião"}
                        </Text>
                        {hasAttendants && (
                            <Text style={[
                                hasSoundMediaCol || hasRovingMics || hasStageMics || hasOpenCloseHall ? styles.headerCell : styles.headerCellLast,
                                { width: widthAttendants, fontSize: dynamicTableHeaderFontSize }
                            ]}>
                                Indicadores
                            </Text>
                        )}
                        {hasSoundMediaCol && (
                            <Text
                                style={[
                                    hasRovingMics || hasStageMics || hasOpenCloseHall ? styles.headerCell : styles.headerCellLast,
                                    { width: widthSoundMedia, fontSize: dynamicTableHeaderFontSize }
                                ]}
                            >
                                {isCombined ? "Som & Mídias" : "Som / Mídias"}
                            </Text>
                        )}
                        {hasRovingMics && (
                            <Text
                                style={[
                                    hasStageMics || hasOpenCloseHall ? styles.headerCell : styles.headerCellLast,
                                    { width: widthRovingMics, fontSize: dynamicTableHeaderFontSize }
                                ]}
                            >
                                Microfones Volantes
                            </Text>
                        )}
                        {hasStageMics && (
                            <Text style={[
                                hasOpenCloseHall ? styles.headerCell : styles.headerCellLast,
                                { width: widthStageMics, fontSize: dynamicTableHeaderFontSize }
                            ]}>
                                Pedestal
                            </Text>
                        )}
                        {hasOpenCloseHall && (
                            <Text style={[styles.headerCellLast, { width: widthOpenCloseHall, fontSize: dynamicTableHeaderFontSize }]}>
                                Abrir / Fechar
                            </Text>
                        )}
                    </View>

                    {/* Semanas */}
                    {weeks.map((week, weekIdx) => {
                        const isEven = weekIdx % 2 === 1;

                        // Se a semana não tiver reuniões no Salão (Evento Especial, Assembleia, Congresso, etc.)
                        if (week.hasNoMeeting) {
                            const midweekSched = week.schedules.find(s => s.meetingType === MechanicalMeetingType.MIDWEEK);
                            const weekendSched = week.schedules.find(s => s.meetingType === MechanicalMeetingType.WEEKEND);
                            const midweekText = midweekSched ? dayjs(midweekSched.date).format("ddd, DD/MM") : "";
                            const weekendText = weekendSched ? dayjs(weekendSched.date).format("ddd, DD/MM") : "";
                            const datesSummary = `${midweekText}${midweekText && weekendText ? " • " : ""}${weekendText}` || week.formattedWeek;
                            const eventName = week.eventTitle || "Evento Especial — Não haverá reunião no Salão do Reino";

                            return (
                                <View key={week.weekStartDate} style={[styles.row, isEven ? styles.rowEven : {}, { backgroundColor: isEven ? "#F1F5F9" : "#F8FAFC" }]}>
                                    <View style={[styles.dateCell, { width: widthDate, paddingVertical: dynamicRowPadding }]}>
                                        <Text style={[styles.weekLabel, { fontSize: dynamicWeekLabelFontSize }]}>Semana {weekIdx + 1}</Text>
                                        <Text style={[styles.weekDates, { fontSize: dynamicWeekDatesFontSize }]}>{datesSummary}</Text>
                                    </View>
                                    <View style={[styles.cellLast, { width: `${remainingWidth}%`, justifyContent: "center", alignItems: "center", paddingVertical: dynamicRowPadding + 2 * scale, backgroundColor: "#F1F5F9" }]}>
                                        <Text style={{ fontSize: (isVeryLong ? 8.5 : 10.5) * scale, fontWeight: "bold", color: "#28456C", textAlign: "center" }}>
                                            🏛️ {eventName}
                                        </Text>
                                        <Text style={{ fontSize: (isVeryLong ? 7.5 : 9) * scale, color: "#64748B", textAlign: "center", marginTop: 2 * scale }}>
                                            (Não haverá designações de partes mecânicas nesta semana)
                                        </Text>
                                    </View>
                                </View>
                            );
                        }

                        // Modo 1: Equipe Única para a Semana Toda (1 Linha Consolidada por Semana)
                        if (isSameTeamWholeWeek) {
                            const midweekSched = week.schedules.find(s => s.meetingType === MechanicalMeetingType.MIDWEEK);
                            const weekendSched = week.schedules.find(s => s.meetingType === MechanicalMeetingType.WEEKEND);
                            const activeSched = midweekSched || weekendSched;
                            if (!activeSched) return null;

                            const attendants = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.ATTENDANT
                            );
                            const soundAndMedia = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.SOUND_AND_MEDIA
                            );
                            const sound = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.SOUND
                            );
                            const media = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.MEDIA
                            );
                            const rovingMics = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.ROVING_MIC
                            );
                            const stageMics = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.STAGE_MIC
                            );
                            const openHall = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.OPEN_HALL
                            );
                            const closeHall = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.CLOSE_HALL
                            );
                            const openAndCloseHall = activeSched.assignments.filter(
                                a => a.role === MechanicalRole.OPEN_AND_CLOSE_HALL
                            );

                            const midweekText = midweekSched ? dayjs(midweekSched.date).format("ddd, DD/MM") : "";
                            const weekendText = weekendSched ? dayjs(weekendSched.date).format("ddd, DD/MM") : "";
                            const datesSummary = `${midweekText}${midweekText && weekendText ? " • " : ""}${weekendText}`;

                            return (
                                <View key={week.weekStartDate} style={[styles.row, isEven ? styles.rowEven : {}]}>
                                    {/* Data da Semana */}
                                    <View style={[styles.dateCell, { width: widthDate, paddingVertical: dynamicRowPadding }]}>
                                        <Text style={[styles.weekLabel, { fontSize: dynamicWeekLabelFontSize }]}>Semana {weekIdx + 1}</Text>
                                        <Text style={[styles.weekDates, { fontSize: dynamicWeekDatesFontSize }]}>{datesSummary}</Text>
                                    </View>

                                    {/* Indicadores */}
                                    {hasAttendants && (
                                        <View style={[styles.cell, { width: widthAttendants }]}>
                                            {attendants.length > 0 ? (
                                                attendants.map((a, idx) => (
                                                    <Text key={a.id} style={styles.itemText}>
                                                        <Text style={styles.itemLabel}>
                                                            {attendants.length > 1 ? `• Ind. ${idx + 1}: ` : "• "}
                                                        </Text>
                                                        {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                    </Text>
                                                ))
                                            ) : (
                                                <Text style={styles.emptySlotText}>-</Text>
                                            )}
                                        </View>
                                    )}

                                    {/* Som & Mídias */}
                                    {hasSoundMediaCol && (
                                        <View
                                            style={[
                                                hasRovingMics || hasStageMics || hasOpenCloseHall ? styles.cell : styles.cellLast,
                                                { width: widthSoundMedia }
                                            ]}
                                        >
                                            {soundAndMedia.length > 0 ? (
                                                soundAndMedia.map((a) => (
                                                    <Text key={a.id} style={styles.itemText}>
                                                        <Text style={styles.itemLabel}>• </Text>
                                                        {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                    </Text>
                                                ))
                                            ) : (
                                                <>
                                                    {sound.map((a) => (
                                                        <Text key={a.id} style={styles.itemText}>
                                                            <Text style={styles.itemLabel}>• Som: </Text>
                                                            {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                        </Text>
                                                    ))}
                                                    {media.map((a) => (
                                                        <Text key={a.id} style={styles.itemText}>
                                                            <Text style={styles.itemLabel}>• Mídia: </Text>
                                                            {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                        </Text>
                                                    ))}
                                                    {sound.length === 0 && media.length === 0 && (
                                                        <Text style={styles.emptySlotText}>-</Text>
                                                    )}
                                                </>
                                            )}
                                        </View>
                                    )}

                                    {/* Microfones Volantes */}
                                    {hasRovingMics && (
                                        <View
                                            style={[
                                                hasStageMics || hasOpenCloseHall ? styles.cell : styles.cellLast,
                                                { width: widthRovingMics }
                                            ]}
                                        >
                                            {rovingMics.length > 0 ? (
                                                rovingMics.map((a, idx) => (
                                                    <Text key={a.id} style={styles.itemText}>
                                                        <Text style={styles.itemLabel}>
                                                            {rovingMics.length > 1 ? `• Vol. ${idx + 1}: ` : "• "}
                                                        </Text>
                                                        {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                    </Text>
                                                ))
                                            ) : (
                                                <Text style={styles.emptySlotText}>-</Text>
                                            )}
                                        </View>
                                    )}

                                    {/* Pedestal */}
                                    {hasStageMics && (
                                        <View style={[hasOpenCloseHall ? styles.cell : styles.cellLast, { width: widthStageMics }]}>
                                            {stageMics.length > 0 ? (
                                                stageMics.map((a) => (
                                                    <Text key={a.id} style={styles.itemText}>
                                                        <Text style={styles.itemLabel}>• </Text>
                                                        {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                    </Text>
                                                ))
                                            ) : (
                                                <Text style={styles.emptySlotText}>-</Text>
                                            )}
                                        </View>
                                    )}

                                    {/* Abrir / Fechar Salão */}
                                    {hasOpenCloseHall && (
                                        <View style={[styles.cellLast, { width: widthOpenCloseHall }]}>
                                            {openAndCloseHall.map((a) => (
                                                <Text key={a.id} style={styles.itemText}>
                                                    <Text style={styles.itemLabel}>• Abrir/Fechar: </Text>
                                                    {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                </Text>
                                            ))}
                                            {openHall.map((a) => (
                                                <Text key={a.id} style={styles.itemText}>
                                                    <Text style={styles.itemLabel}>• Abrir: </Text>
                                                    {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                </Text>
                                            ))}
                                            {closeHall.map((a) => (
                                                <Text key={a.id} style={styles.itemText}>
                                                    <Text style={styles.itemLabel}>• Fechar: </Text>
                                                    {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                </Text>
                                            ))}
                                            {openAndCloseHall.length === 0 && openHall.length === 0 && closeHall.length === 0 && (
                                                <Text style={styles.emptySlotText}>-</Text>
                                            )}
                                        </View>
                                    )}
                                </View>
                            );
                        }

                        // Modo 2: Reuniões Independentes (Meio de Semana e Fim de Semana separados)
                        return (
                            <View key={week.weekStartDate}>
                                {/* Cabeçalho da Semana */}
                                <View style={styles.weekHeaderRow}>
                                    <Text style={styles.weekHeaderText}>{week.formattedWeek}</Text>
                                </View>

                                {/* Linhas das Reuniões */}
                                {week.schedules.map((sched, sIdx) => {
                                    const attendants = sched.assignments.filter(
                                        a => a.role === MechanicalRole.ATTENDANT
                                    );
                                    const soundAndMedia = sched.assignments.filter(
                                        a => a.role === MechanicalRole.SOUND_AND_MEDIA
                                    );
                                    const sound = sched.assignments.filter(
                                        a => a.role === MechanicalRole.SOUND
                                    );
                                    const media = sched.assignments.filter(
                                        a => a.role === MechanicalRole.MEDIA
                                    );
                                    const rovingMics = sched.assignments.filter(
                                        a => a.role === MechanicalRole.ROVING_MIC
                                    );
                                    const stageMics = sched.assignments.filter(
                                        a => a.role === MechanicalRole.STAGE_MIC
                                    );
                                    const openHall = sched.assignments.filter(
                                        a => a.role === MechanicalRole.OPEN_HALL
                                    );
                                    const closeHall = sched.assignments.filter(
                                        a => a.role === MechanicalRole.CLOSE_HALL
                                    );
                                    const openAndCloseHall = sched.assignments.filter(
                                        a => a.role === MechanicalRole.OPEN_AND_CLOSE_HALL
                                    );

                                    const isMidweek = sched.meetingType === MechanicalMeetingType.MIDWEEK;
                                    const dateFormatted = dayjs(sched.date).format("dddd, DD/MM");

                                    return (
                                        <View
                                            key={sched.id}
                                            style={[styles.row, sIdx % 2 === 1 ? styles.rowEven : {}]}
                                        >
                                            {/* Reunião / Data */}
                                            <View style={[styles.dateCell, { width: widthDate }]}>
                                                <Text style={styles.meetingTypeTitle}>
                                                    {isMidweek ? "Meio de Semana" : "Fim de Semana"}
                                                </Text>
                                                <Text style={styles.meetingDateSubtitle}>
                                                    {dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1)}
                                                </Text>
                                            </View>

                                            {/* Indicadores */}
                                            {hasAttendants && (
                                                <View style={[styles.cell, { width: widthAttendants }]}>
                                                    {attendants.length > 0 ? (
                                                        attendants.map((a, idx) => (
                                                            <Text key={a.id} style={styles.itemText}>
                                                                <Text style={styles.itemLabel}>
                                                                    {attendants.length > 1 ? `• Ind. ${idx + 1}: ` : "• "}
                                                                </Text>
                                                                {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                            </Text>
                                                        ))
                                                    ) : (
                                                        <Text style={styles.emptySlotText}>-</Text>
                                                    )}
                                                </View>
                                            )}

                                            {/* Som & Mídias */}
                                            {hasSoundMediaCol && (
                                                <View
                                                    style={[
                                                        hasRovingMics || hasStageMics || hasOpenCloseHall ? styles.cell : styles.cellLast,
                                                        { width: widthSoundMedia }
                                                    ]}
                                                >
                                                    {soundAndMedia.length > 0 ? (
                                                        soundAndMedia.map((a) => (
                                                            <Text key={a.id} style={styles.itemText}>
                                                                <Text style={styles.itemLabel}>• </Text>
                                                                {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                            </Text>
                                                        ))
                                                    ) : (
                                                        <>
                                                            {sound.map((a) => (
                                                                <Text key={a.id} style={styles.itemText}>
                                                                    <Text style={styles.itemLabel}>• Som: </Text>
                                                                    {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                                </Text>
                                                            ))}
                                                            {media.map((a) => (
                                                                <Text key={a.id} style={styles.itemText}>
                                                                    <Text style={styles.itemLabel}>• Mídia: </Text>
                                                                    {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                                </Text>
                                                            ))}
                                                            {sound.length === 0 && media.length === 0 && (
                                                                <Text style={styles.emptySlotText}>-</Text>
                                                            )}
                                                        </>
                                                    )}
                                                </View>
                                            )}

                                            {/* Microfones Volantes */}
                                            {hasRovingMics && (
                                                <View
                                                    style={[
                                                        hasStageMics || hasOpenCloseHall ? styles.cell : styles.cellLast,
                                                        { width: widthRovingMics }
                                                    ]}
                                                >
                                                    {rovingMics.length > 0 ? (
                                                        rovingMics.map((a, idx) => (
                                                            <Text key={a.id} style={styles.itemText}>
                                                                <Text style={styles.itemLabel}>
                                                                    {rovingMics.length > 1 ? `• Vol. ${idx + 1}: ` : "• "}
                                                                </Text>
                                                                {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                            </Text>
                                                        ))
                                                    ) : (
                                                        <Text style={styles.emptySlotText}>-</Text>
                                                    )}
                                                </View>
                                            )}

                                            {/* Pedestal */}
                                            {hasStageMics && (
                                                <View style={[hasOpenCloseHall ? styles.cell : styles.cellLast, { width: widthStageMics }]}>
                                                    {stageMics.length > 0 ? (
                                                        stageMics.map((a) => (
                                                            <Text key={a.id} style={styles.itemText}>
                                                                <Text style={styles.itemLabel}>• </Text>
                                                                {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                            </Text>
                                                        ))
                                                    ) : (
                                                        <Text style={styles.emptySlotText}>-</Text>
                                                    )}
                                                </View>
                                            )}

                                            {/* Abrir / Fechar Salão */}
                                            {hasOpenCloseHall && (
                                                <View style={[styles.cellLast, { width: widthOpenCloseHall }]}>
                                                    {openAndCloseHall.map((a) => (
                                                        <Text key={a.id} style={styles.itemText}>
                                                            <Text style={styles.itemLabel}>• Abrir/Fechar: </Text>
                                                            {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                        </Text>
                                                    ))}
                                                    {openHall.map((a) => (
                                                        <Text key={a.id} style={styles.itemText}>
                                                            <Text style={styles.itemLabel}>• Abrir: </Text>
                                                            {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                        </Text>
                                                    ))}
                                                    {closeHall.map((a) => (
                                                        <Text key={a.id} style={styles.itemText}>
                                                            <Text style={styles.itemLabel}>• Fechar: </Text>
                                                            {a.publisher?.nickname || a.publisher?.fullName || "-"}
                                                        </Text>
                                                    ))}
                                                    {openAndCloseHall.length === 0 && openHall.length === 0 && closeHall.length === 0 && (
                                                        <Text style={styles.emptySlotText}>-</Text>
                                                    )}
                                                </View>
                                            )}
                                        </View>
                                    );
                                })}
                            </View>
                        );
                    })}
                </View>

                {/* Rodapé */}
                <Text style={styles.footer}>
                    Quadro de Anúncios • Gerado em {dayjs().format("DD/MM/YYYY [às] HH:mm")}
                </Text>
            </Page>
        </Document>
    );
};
