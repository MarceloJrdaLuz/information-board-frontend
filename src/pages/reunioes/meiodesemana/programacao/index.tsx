import BreadCrumbs from "@/Components/BreadCrumbs";
import ContentDashboard from "@/Components/ContentDashboard";
import { MidweekAutoAssignModal } from "@/Components/Midweek/MidweekAutoAssignModal";
import { MidweekCustomPartModal } from "@/Components/Midweek/MidweekCustomPartModal";
import { MidweekMonthSchedulePdfModal } from "@/Components/Midweek/MidweekMonthSchedulePdf";
import { MidweekPublisherSelect } from "@/Components/Midweek/MidweekPublisherSelect";
import { MidweekS89PdfModal } from "@/Components/Midweek/MidweekS89Pdf";
import { MidweekSectionLiving } from "@/Components/Midweek/MidweekSectionLiving";
import { MidweekSectionMinistry } from "@/Components/Midweek/MidweekSectionMinistry";
import { MidweekSectionTreasures } from "@/Components/Midweek/MidweekSectionTreasures";
import { MidweekSongSelect } from "@/Components/Midweek/MidweekSongSelect";
import { MidweekUploadXmlModal } from "@/Components/Midweek/MidweekUploadXmlModal";
import { MidweekWeekHeader } from "@/Components/Midweek/MidweekWeekHeader";
import ScrollToTopButton from "@/Components/ScrollToTopButton";
import { Button } from "@/Components/ui/button";
import { crumbsAtom, pageActiveAtom } from "@/atoms/atom";
import { useAuthContext } from "@/context/AuthContext";
import { api } from "@/services/api";
import {
    IMidweekMeetingPart,
    IMidweekSchedule,
    MidweekPartType,
    MidweekRoom,
    MidweekSection,
    MidweekSpecialType
} from "@/types/midweek";
import { withProtectedLayout } from "@/utils/withProtectedLayout";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
import { useAtom } from "jotai";
import {
    AlertTriangle,
    Calendar as CalendarIcon,
    CalendarOff,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    FileText,
    Loader2,
    Music,
    Printer,
    UploadCloud,
    Users,
    Wand2
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

dayjs.extend(isoWeek);

const MONTH_NAMES = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

function MidweekScheduleAssistantPage() {
    const router = useRouter();
    const { user } = useAuthContext();
    const congregationId = user?.congregation?.id;

    const [crumbs, setCrumbs] = useAtom(crumbsAtom);
    const [, setPageActive] = useAtom(pageActiveAtom);

    const now = new Date();
    const [year, setYear] = useState<number>(now.getFullYear());
    const [month, setMonth] = useState<number>(now.getMonth() + 1);

    const [schedules, setSchedules] = useState<IMidweekSchedule[]>([]);
    const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [autoAssigning, setAutoAssigning] = useState(false);

    // Modais
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isAutoAssignModalOpen, setIsAutoAssignModalOpen] = useState(false);
    const [isCustomPartModalOpen, setIsCustomPartModalOpen] = useState(false);
    const [isS89ModalOpen, setIsS89ModalOpen] = useState(false);
    const [isPrintMonthModalOpen, setIsPrintMonthModalOpen] = useState(false);
    const [customPartSection, setCustomPartSection] = useState<MidweekSection>(MidweekSection.LIVING);
    const openCustomPartForSection = (section: MidweekSection) => {
        setCustomPartSection(section);
        setIsCustomPartModalOpen(true);
    };

    const currentSchedule = schedules.find(s => s.id === selectedScheduleId);

    // Verifica se a reunião normal foi cancelada por evento (Assembleia, Congresso, Celebração)
    const isCancelledMeeting = currentSchedule?.isSpecial && (
        currentSchedule.specialType === MidweekSpecialType.CIRCUIT_ASSEMBLY ||
        currentSchedule.specialType === MidweekSpecialType.REGIONAL_CONVENTION ||
        currentSchedule.specialType === MidweekSpecialType.MEMORIAL
    );

    const currentTreasuresParts = currentSchedule?.parts?.filter(p => p.section === MidweekSection.TREASURES && p.isActive) || [];
    const currentMinistryParts = currentSchedule?.parts?.filter(p => p.section === MidweekSection.MINISTRY && p.isActive) || [];
    const currentLivingParts = currentSchedule?.parts?.filter(p => p.section === MidweekSection.LIVING && p.isActive) || [];

    // Cálculo dinâmico dos números de ordem — garante que ao adicionar/remover partes a numeração seja contínua
    const treasuresMainCount = currentTreasuresParts.filter(p => p.room === MidweekRoom.MAIN).length;
    const ministryMainCount = currentMinistryParts.filter(p => p.room === MidweekRoom.MAIN).length;
    const startMinistryPartNumber = treasuresMainCount + 1;
    const startLivingPartNumber = treasuresMainCount + ministryMainCount + 1;

    useEffect(() => {
        setPageActive("Programação do Meio de Semana");
        setCrumbs([
            { label: "Início", link: "/dashboard" }
        ]);
    }, [setPageActive, setCrumbs]);

    const fetchSchedules = async () => {
        if (!congregationId) return;
        setLoading(true);
        try {
            const res = await api.get(
                `/midweek/schedules/congregation/${congregationId}?year=${year}&month=${month}`
            );
            setSchedules(res.data);
            if (res.data && res.data.length > 0) {
                if (!selectedScheduleId || !res.data.some((s: IMidweekSchedule) => s.id === selectedScheduleId)) {
                    const currentWeek = res.data.find((s: IMidweekSchedule) => {
                        const mDate = dayjs(s.meetingDate || s.weekDate);
                        const wDate = dayjs(s.weekDate);
                        return (
                            mDate.isSame(dayjs(), "isoWeek") ||
                            wDate.isSame(dayjs(), "isoWeek") ||
                            mDate.isSame(dayjs(), "week") ||
                            wDate.isSame(dayjs(), "week")
                        );
                    });
                    setSelectedScheduleId(currentWeek ? currentWeek.id : res.data[0].id);
                }
            } else {
                setSelectedScheduleId(null);
            }
        } catch (error) {
            console.error("Erro ao carregar programação:", error);
            toast.error("Erro ao carregar programação de meio de semana.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSchedules();
    }, [congregationId, year, month]);

    const handlePrevMonth = () => {
        if (month === 1) {
            setMonth(12);
            setYear(year - 1);
        } else {
            setMonth(month - 1);
        }
    };

    const handleNextMonth = () => {
        if (month === 12) {
            setMonth(1);
            setYear(year + 1);
        } else {
            setMonth(month + 1);
        }
    };

    const handleUpdateSchedule = async (data: Partial<IMidweekSchedule>) => {
        if (!currentSchedule || !congregationId) return;
        try {
            const res = await api.patch(
                `/midweek/schedules/${currentSchedule.id}/congregation/${congregationId}`,
                data
            );
            setSchedules(prev => prev.map(s => s.id === currentSchedule.id ? res.data : s));
        } catch (error) {
            toast.error("Erro ao atualizar programação.");
        }
    };

    const handleUpdatePart = async (partId: string, data: Partial<IMidweekMeetingPart>) => {
        if (!currentSchedule || !congregationId) return;
        try {
            const res = await api.patch(
                `/midweek/parts/${partId}/congregation/${congregationId}`,
                data
            );
            setSchedules(prev => prev.map(s => {
                if (s.id === currentSchedule.id) {
                    return {
                        ...s,
                        parts: s.parts.map(p => {
                            if (p.id === partId) return res.data;
                            if (data.title && p.section === res.data.section && p.orderIndex === res.data.orderIndex) {
                                return { ...p, title: res.data.title };
                            }
                            return p;
                        })
                    };
                }
                return s;
            }));
            if (data.title) {
                toast.success("Tema da parte atualizado com sucesso!");
            }
        } catch (error) {
            toast.error("Erro ao atualizar designação.");
        }
    };

    const handleDuplicateRoom = async (targetRoom: MidweekRoom) => {
        if (!currentSchedule || !congregationId) return;
        try {
            await api.post(
                `/midweek/schedules/${currentSchedule.id}/rooms/${targetRoom}/duplicate/congregation/${congregationId}`
            );
            await fetchSchedules();
            toast.success("Sala auxiliar duplicada com sucesso!");
        } catch (error) {
            toast.error("Erro ao duplicar sala auxiliar.");
        }
    };

    const handleAddCustomPart = async (data: {
        title: string;
        timeMinutes: number;
        method?: string;
        assigned_publisher_id?: string;
        section?: MidweekSection;
        partType?: MidweekPartType;
    }) => {
        if (!currentSchedule || !congregationId) return;
        try {
            const payload = {
                ...data,
                section: data.section ?? customPartSection,
                partType: data.partType ?? MidweekPartType.CUSTOM,
            };
            const res = await api.post(
                `/midweek/schedules/${currentSchedule.id}/custom-part/congregation/${congregationId}`,
                payload
            );
            setSchedules(prev => prev.map(s => {
                if (s.id === currentSchedule.id) {
                    return { ...s, parts: [...s.parts, res.data] };
                }
                return s;
            }));
            setIsCustomPartModalOpen(false);
            await fetchSchedules();
        } catch (error) {
            toast.error("Erro ao adicionar parte.");
            throw error;
        }
    };


    const handleDeletePart = async (partId: string) => {
        if (!currentSchedule || !congregationId) return;
        if (!window.confirm("Tem certeza que deseja excluir esta parte?")) return;
        try {
            await api.delete(`/midweek/parts/${partId}/congregation/${congregationId}`);
            setSchedules(prev => prev.map(s => {
                if (s.id === currentSchedule.id) {
                    return {
                        ...s,
                        parts: s.parts.filter(p => p.id !== partId)
                    };
                }
                return s;
            }));
            toast.success("Parte removida.");
        } catch (error) {
            toast.error("Erro ao remover parte.");
        }
    };

    const handleConfirmAutoAssign = async (scope: "WEEK" | "MONTH", options: { chairmanPrays: boolean }) => {
        if (scope === "WEEK") {
            if (!currentSchedule || !congregationId) return;
            setAutoAssigning(true);
            try {
                const res = await api.post(
                    `/midweek/schedules/${currentSchedule.id}/auto-assign/congregation/${congregationId}`,
                    { chairmanPrays: options.chairmanPrays }
                );
                setSchedules(prev => prev.map(s => s.id === currentSchedule.id ? res.data : s));
                toast.success("Designações da semana preenchidas com sucesso!");
            } catch (error) {
                toast.error("Erro no preenchimento automático da semana.");
            } finally {
                setAutoAssigning(false);
            }
        } else {
            if (!congregationId) return;
            setAutoAssigning(true);
            try {
                const res = await api.post(
                    `/midweek/schedules/month-auto-assign/congregation/${congregationId}`,
                    { year, month, chairmanPrays: options.chairmanPrays }
                );
                setSchedules(res.data);
                toast.success("Mês inteiro preenchido com sucesso!");
            } catch (error) {
                toast.error("Erro no preenchimento automático do mês.");
            } finally {
                setAutoAssigning(false);
            }
        }
    };


    return (
        <ContentDashboard>
            <BreadCrumbs crumbs={crumbs} pageActive={"Programação do Meio de Semana"} />

            <div className="flex flex-col gap-5 w-full max-w-7xl mx-auto p-4 sm:p-6 min-w-0">
                {/* Barra Superior de Controles e Ações */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-100 p-4 rounded-xl border border-surface-300 shadow-sm">
                    {/* Seletor de Mês e Ano */}
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="icon" onClick={handlePrevMonth} className="h-9 w-9 border-surface-300 hover:bg-surface-200">
                            <ChevronLeft className="h-4 w-4" />
                        </Button>

                        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-200 rounded-lg">
                            <CalendarIcon className="h-4 w-4 text-primary-200" />
                            <span className="font-bold text-sm text-typography-900">
                                {MONTH_NAMES[month - 1]} de {year}
                            </span>
                        </div>

                        <Button variant="outline" size="icon" onClick={handleNextMonth} className="h-9 w-9 border-surface-300 hover:bg-surface-200">
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Botões de Ação */}
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setIsUploadModalOpen(true)}
                            className="text-xs flex items-center gap-1.5 border-surface-300 hover:bg-surface-200 text-typography-800"
                        >
                            <UploadCloud className="h-4 w-4 text-primary-200" />
                            <span>Importar Apostila (ZIP/XML)</span>
                        </Button>

                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setIsAutoAssignModalOpen(true)}
                            disabled={autoAssigning || (!currentSchedule && schedules.length === 0)}
                            className="text-xs flex items-center gap-1.5 border-surface-300 hover:bg-surface-200 text-typography-800 disabled:opacity-50"
                        >
                            {autoAssigning ? (
                                <Loader2 className="h-4 w-4 animate-spin text-primary-200" />
                            ) : (
                                <Wand2 className="h-4 w-4 text-primary-200" />
                            )}
                            <span>Auto-Preencher...</span>
                        </Button>

                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setIsS89ModalOpen(true)}
                            disabled={!currentSchedule || isCancelledMeeting}
                            className="text-xs flex items-center gap-1.5 border-surface-300 hover:bg-surface-200 text-typography-800 disabled:opacity-50"
                        >
                            <FileText className="h-4 w-4 text-blue-500" />
                            <span>Folhas S-89</span>
                        </Button>

                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setIsPrintMonthModalOpen(true)}
                            disabled={schedules.length === 0}
                            className="text-xs flex items-center gap-1.5 border-surface-300 hover:bg-surface-200 text-typography-800"
                        >
                            <Printer className="h-4 w-4 text-emerald-500" />
                            <span>Imprimir Quadro</span>
                        </Button>

                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => router.push("/reunioes/meiodesemana/qualificacoes")}
                            className="text-xs flex items-center gap-1.5 text-typography-700 hover:bg-surface-200"
                        >
                            <Users className="h-4 w-4" />
                            <span>Qualificações</span>
                        </Button>

                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => router.push("/reunioes/meiodesemana/indisponibilidades")}
                            className="text-xs flex items-center gap-1.5 text-typography-700 hover:bg-surface-200"
                            title="Cadastrar e gerenciar indisponibilidades e ausências de publicadores"
                        >
                            <CalendarOff className="h-4 w-4 text-amber-500" />
                            <span>Indisponibilidades</span>
                        </Button>
                    </div>
                </div>

                {/* Abas das Semanas do Mês */}
                {schedules.length > 0 && (
                    <div className="sticky top-0 z-20 bg-surface-100/95 backdrop-blur-md py-2 -mx-2 sm:-mx-4 px-2 sm:px-4 w-[calc(100%+1rem)] sm:w-[calc(100%+2rem)] min-w-0 overflow-x-auto scroll-smooth overscroll-x-contain flex items-center gap-2 border-b border-surface-300/60 shadow-xs">
                        {schedules.map((s) => {
                            const isSelected = s.id === selectedScheduleId;
                            const weekDay = dayjs(s.meetingDate || s.weekDate).format("DD/MM");
                            const mDate = dayjs(s.meetingDate || s.weekDate);
                            const wDate = dayjs(s.weekDate);
                            const isCurrent = (
                                mDate.isSame(dayjs(), "isoWeek") ||
                                wDate.isSame(dayjs(), "isoWeek") ||
                                mDate.isSame(dayjs(), "week") ||
                                wDate.isSame(dayjs(), "week")
                            );
                            const isWeekCancelled = s.isSpecial && (
                                s.specialType === MidweekSpecialType.CIRCUIT_ASSEMBLY ||
                                s.specialType === MidweekSpecialType.REGIONAL_CONVENTION ||
                                s.specialType === MidweekSpecialType.MEMORIAL
                            );
                            const isCompleted = isWeekCancelled || (
                                Boolean(s.parts && s.parts.length > 0) &&
                                s.parts.every(p => !p.isActive || Boolean(p.assigned_publisher_id || p.custom_speaker_name)) &&
                                Boolean(s.chairman_id || s.custom_chairman_name)
                            );

                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setSelectedScheduleId(s.id)}
                                    className={`flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-xs whitespace-nowrap transition-all cursor-pointer ${
                                        isSelected
                                            ? "bg-primary-200 text-white shadow-md font-bold"
                                            : "bg-surface-100 text-typography-700 border border-surface-300 hover:bg-surface-200"
                                    }`}
                                >
                                    {isCurrent && (
                                        <span
                                            className={`w-2 h-2 rounded-full ${isSelected ? "bg-white" : "bg-emerald-500 animate-pulse"}`}
                                            title="Semana Atual"
                                        />
                                    )}
                                    <span>Semana de {weekDay}</span>
                                    {isCompleted && (
                                        <CheckCircle2 className={`h-3.5 w-3.5 ${isSelected ? "text-white" : "text-emerald-500"}`} />
                                    )}
                                    {s.isSpecial && (
                                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                                            isSelected ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                        }`}>
                                            {isWeekCancelled ? "Evento" : "Especial"}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Conteúdo Principal da Semana */}
                {loading ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3 text-typography-500">
                        <Loader2 className="h-8 w-8 animate-spin text-primary-200" />
                        <span className="text-xs">Carregando programação da apostila...</span>
                    </div>
                ) : schedules.length === 0 ? (
                    <div className="py-16 text-center bg-surface-100 rounded-xl border border-surface-300 p-8 flex flex-col items-center gap-3">
                        <UploadCloud className="h-12 w-12 text-primary-200" />
                        <h3 className="font-bold text-base text-typography-900">
                            Nenhuma semana encontrada para este mês
                        </h3>
                        <p className="text-xs text-typography-500 max-w-md">
                            Importe o arquivo ZIP ou XML da apostila para que as semanas e partes sejam cadastradas automaticamente para a congregação.
                        </p>
                        <Button
                            size="sm"
                            onClick={() => setIsUploadModalOpen(true)}
                            className="mt-2 bg-primary-200 hover:opacity-90 text-white text-xs font-semibold flex items-center gap-2"
                        >
                            <UploadCloud className="h-4 w-4" />
                            Importar Apostila (ZIP ou XML)
                        </Button>
                    </div>
                ) : currentSchedule && isCancelledMeeting ? (
                    /* Banner de Semana Especial sem Reunião Regular */
                    <div className="flex flex-col items-center justify-center p-12 bg-surface-100 rounded-xl border border-surface-300 text-center gap-4 shadow-sm">
                        <div className="p-4 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full">
                            <CalendarOff className="h-10 w-10" />
                        </div>
                        <div className="max-w-lg flex flex-col gap-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                Evento Especial da Semana
                            </span>
                            <h3 className="text-xl font-bold text-typography-900">
                                {currentSchedule.specialName || "Semana de Evento Especial"}
                            </h3>
                            <p className="text-xs text-typography-500 leading-relaxed mt-1">
                                Não haverá reunião de meio de semana normal na congregação nesta semana. Todas as designações regulares estão suspensas para que os irmãos possam participar do evento.
                            </p>
                            {currentSchedule.notes && (
                                <div className="text-xs text-typography-800 bg-surface-200/70 p-3.5 rounded-xl border border-surface-300 mt-2 text-left whitespace-pre-line leading-relaxed">
                                    <strong className="block font-bold text-typography-900 mb-1">Informações / Observações do Evento:</strong>
                                    {currentSchedule.notes}
                                </div>
                            )}
                        </div>
                        <Link
                            href="/congregacao/eventos-especiais"
                            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-300 bg-surface-100 text-xs font-semibold text-typography-700 hover:bg-surface-200 transition-colors shadow-sm"
                        >
                            <CalendarIcon className="h-4 w-4 text-primary-500" />
                            Gerenciar na Central de Eventos Especiais
                        </Link>
                    </div>
                ) : currentSchedule ? (
                    <div className="flex flex-col gap-6 pb-20 sm:pb-28">
                        {/* Aviso de conferência com a apostila */}
                        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <div>
                                <strong className="font-bold block mb-0.5">
                                    Confira sempre a programação com a apostila oficial
                                </strong>
                                <span>
                                    Os dados importados do arquivo XML/ZIP podem ocasionalmente conter divergências (como ordem das partes, duração ou tipo de designação). Compare cada parte com a apostila e, se necessário, ajuste manualmente usando os controles de ordem, tipo, tema, tempo ou exclusão/adição de partes.
                                </span>
                            </div>
                        </div>

                        {/* Cabeçalho da Semana (Presidente, Orações, Conselheiros, Cânticos) */}
                        <MidweekWeekHeader
                            schedule={currentSchedule}
                            onUpdateSchedule={handleUpdateSchedule}
                        />

                        {/* Seção 1: Tesouros da Palavra de Deus */}
                        <MidweekSectionTreasures
                            parts={currentTreasuresParts}
                            onUpdatePart={handleUpdatePart}
                            onDeletePart={handleDeletePart}
                            onOpenCustomPartModal={() => openCustomPartForSection(MidweekSection.TREASURES)}
                        />

                        {/* Seção 2: Faça Seu Melhor no Ministério */}
                        <MidweekSectionMinistry
                            schedule={currentSchedule}
                            parts={currentMinistryParts}
                            onUpdateSchedule={handleUpdateSchedule}
                            onUpdatePart={handleUpdatePart}
                            onDuplicateRoom={handleDuplicateRoom}
                            onDeletePart={handleDeletePart}
                            startPartNumber={startMinistryPartNumber}
                            onOpenCustomPartModal={() => openCustomPartForSection(MidweekSection.MINISTRY)}
                        />

                        {/* Cântico do Meio (entre Faça Seu Melhor e Nossa Vida Cristã) */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-surface-300 bg-surface-100 shadow-sm">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-500">
                                    <Music className="h-4 w-4" />
                                </div>
                                <div>
                                    <span className="text-sm font-bold text-typography-900 block">
                                        Cântico do Meio
                                    </span>
                                    <span className="text-[11px] text-typography-500">
                                        Intervalo entre Faça Seu Melhor no Ministério e Nossa Vida Cristã
                                    </span>
                                </div>
                            </div>
                            <div className="w-full sm:w-44">
                                <MidweekSongSelect
                                    value={currentSchedule.songMiddle}
                                    onChange={(num) => handleUpdateSchedule({ songMiddle: num })}
                                />
                            </div>
                        </div>

                        {/* Seção 3: Nossa Vida Cristã */}
                        <MidweekSectionLiving
                            schedule={currentSchedule}
                            parts={currentLivingParts}
                            onUpdateSchedule={handleUpdateSchedule}
                            onUpdatePart={handleUpdatePart}
                            onAddCustomPart={handleAddCustomPart}
                            onDeletePart={handleDeletePart}
                            onOpenCustomPartModal={() => openCustomPartForSection(MidweekSection.LIVING)}
                            startPartNumber={startLivingPartNumber}
                        />

                        {/* Encerramento da Reunião: Cântico Final e Oração Final */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border border-surface-300 bg-surface-100 shadow-sm">
                            <div className="flex flex-col gap-1.5 p-3 bg-surface-200 rounded-lg border border-surface-300">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-typography-800">
                                        <Music className="h-4 w-4 text-indigo-500" />
                                        <span>Cântico Final</span>
                                    </div>
                                    <span className="text-[10px] text-typography-500 italic">
                                        (Clique p/ trocar)
                                    </span>
                                </div>
                                <MidweekSongSelect
                                    value={currentSchedule.songEnd}
                                    onChange={(num) => handleUpdateSchedule({ songEnd: num })}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5 p-3 bg-surface-200 rounded-lg border border-surface-300">
                                <span className="text-xs font-bold text-typography-800">
                                    Oração Final
                                </span>
                                <MidweekPublisherSelect
                                    scheduleId={currentSchedule.id}
                                    role="CLOSING_PRAYER"
                                    value={currentSchedule.closing_prayer_id}
                                    customName={currentSchedule.custom_closing_prayer_name}
                                    publisher={currentSchedule.closingPrayer}
                                    onChange={(pubId, customName) => handleUpdateSchedule({
                                        closing_prayer_id: pubId,
                                        custom_closing_prayer_name: customName ?? null
                                    })}
                                    placeholder="Selecione o irmão..."
                                />
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Modais */}
            <MidweekUploadXmlModal
                open={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onSuccess={fetchSchedules}
            />

            <MidweekCustomPartModal
                open={isCustomPartModalOpen}
                onClose={() => setIsCustomPartModalOpen(false)}
                onCreate={handleAddCustomPart}
            />

            {currentSchedule && (
                <>
                    <MidweekS89PdfModal
                        open={isS89ModalOpen}
                        onClose={() => setIsS89ModalOpen(false)}
                        schedule={currentSchedule}
                        schedules={schedules}
                        selectedScheduleId={selectedScheduleId}
                        year={year}
                        month={month}
                        congregationId={congregationId}
                        dayMeetingLifeAndMinistary={user?.congregation?.dayMeetingLifeAndMinistary}
                    />
                </>
            )}

            {schedules.length > 0 && (
                <MidweekMonthSchedulePdfModal
                    open={isPrintMonthModalOpen}
                    onClose={() => setIsPrintMonthModalOpen(false)}
                    schedules={schedules}
                    year={year}
                    month={month}
                    congregationName={user?.congregation?.name}
                    congregationId={congregationId}
                />
            )}
            <MidweekAutoAssignModal
                open={isAutoAssignModalOpen}
                onClose={() => setIsAutoAssignModalOpen(false)}
                onConfirm={handleConfirmAutoAssign}
                loading={autoAssigning}
                weekDateFormatted={currentSchedule ? dayjs(currentSchedule.weekDate).format("DD/MM/YYYY") : undefined}
                monthFormatted={`${MONTH_NAMES[month - 1]} de ${year}`}
            />

            {/* Botão Flutuante Voltar ao Topo */}
            <ScrollToTopButton />
        </ContentDashboard>
    );
}

MidweekScheduleAssistantPage.getLayout = withProtectedLayout([
    "ADMIN_CONGREGATION",
    "MIDWEEK_MANAGER"
]);

export default MidweekScheduleAssistantPage;
