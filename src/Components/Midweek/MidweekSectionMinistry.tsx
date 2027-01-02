import { MidweekMinistryIcon } from "@/Components/Icons/MidweekIcons";
import { Button } from "@/Components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/Components/ui/select";
import { IMidweekMeetingPart, IMidweekSchedule, MidweekPartType, MidweekRoom } from "@/types/midweek";
import { getLessonDetails } from "@/utils/midweekLessons";
import { ArrowDown, ArrowUp, Check, Clock, Copy, Layers, Pencil, Plus, Trash2, UserCheck, X } from "lucide-react";
import React, { useState } from "react";
import { MidweekPublisherSelect } from "./MidweekPublisherSelect";

interface MidweekSectionMinistryProps {
    schedule?: IMidweekSchedule;
    parts: IMidweekMeetingPart[];
    onUpdateSchedule?: (data: Partial<IMidweekSchedule>) => Promise<void>;
    onUpdatePart: (partId: string, data: Partial<IMidweekMeetingPart>) => Promise<void>;
    onDuplicateRoom: (targetRoom: MidweekRoom) => Promise<void>;
    onDeletePart?: (partId: string) => Promise<void>;
    startPartNumber?: number;
    onOpenCustomPartModal?: () => void;
}

export const MidweekSectionMinistry: React.FC<MidweekSectionMinistryProps> = ({
    schedule,
    parts,
    onUpdateSchedule,
    onUpdatePart,
    onDuplicateRoom,
    onDeletePart,
    startPartNumber = 4,
    onOpenCustomPartModal,
}) => {
    const [activeRoom, setActiveRoom] = useState<MidweekRoom>(MidweekRoom.MAIN);
    const [editingTimePartId, setEditingTimePartId] = useState<string | null>(null);
    const [editingTimeValue, setEditingTimeValue] = useState<number>(0);

    const [editingTitlePartId, setEditingTitlePartId] = useState<string | null>(null);
    const [editingTitleValue, setEditingTitleValue] = useState<string>("");
    const [reordering, setReordering] = useState(false);

    const MINISTRY_TYPE_OPTIONS = [
        { key: "STUDENT_TALK", label: "Discurso", partType: MidweekPartType.STUDENT_TALK, requiresAssistant: false, method: "Discurso", title: "Discurso" },
        { key: "INITIAL_CALL", label: "Iniciando conversas", partType: MidweekPartType.INITIAL_CALL, requiresAssistant: true, method: "Demonstração", title: "Iniciando conversas" },
        { key: "RETURN_VISIT", label: "Cultivando o interesse", partType: MidweekPartType.RETURN_VISIT, requiresAssistant: true, method: "Demonstração", title: "Cultivando o interesse" },
        { key: "BIBLE_STUDY", label: "Fazendo discípulos", partType: MidweekPartType.BIBLE_STUDY, requiresAssistant: true, method: "Demonstração", title: "Fazendo discípulos" },
        { key: "EXPLAIN_BELIEFS_DEMO", label: "Explicando crenças (Dem.)", partType: MidweekPartType.EXPLAIN_BELIEFS, requiresAssistant: true, method: "Demonstração", title: "Explicando suas crenças" },
        { key: "EXPLAIN_BELIEFS_TALK", label: "Explicando crenças (Disc.)", partType: MidweekPartType.EXPLAIN_BELIEFS, requiresAssistant: false, method: "Discurso", title: "Explicando suas crenças" },
        { key: "WHAT_WOULD_YOU_SAY", label: "O que você diria?", partType: MidweekPartType.WHAT_WOULD_YOU_SAY, requiresAssistant: false, method: "Consideração com a assistência", title: "O que você diria?" },
        { key: "CUSTOM", label: "Personalizada", partType: MidweekPartType.CUSTOM, requiresAssistant: false, method: "Discurso", title: null },
    ];

    const getPartTypeOptionKey = (part: IMidweekMeetingPart) => {
        if (part.partType === MidweekPartType.EXPLAIN_BELIEFS) {
            return part.requiresAssistant ? "EXPLAIN_BELIEFS_DEMO" : "EXPLAIN_BELIEFS_TALK";
        }
        if (part.partType === MidweekPartType.TALK) return "STUDENT_TALK";
        return part.partType;
    };

    const handleChangePartType = async (part: IMidweekMeetingPart, optionKey: string) => {
        const opt = MINISTRY_TYPE_OPTIONS.find(o => o.key === optionKey);
        if (!opt) return;
        const payload: Partial<IMidweekMeetingPart> = {
            partType: opt.partType,
            requiresAssistant: opt.requiresAssistant,
            method: opt.method,
        };
        if (opt.title) {
            payload.title = opt.title;
        }
        if (!opt.requiresAssistant) {
            payload.assistant_publisher_id = null;
            payload.custom_assistant_name = null;
        }
        await onUpdatePart(part.id, payload);
    };

    const getRawTitle = (title: string) => {
        return title.replace(/^\d+\.\s*/, "").trim();
    };

    const startEditTitle = (part: IMidweekMeetingPart) => {
        setEditingTitlePartId(part.id);
        setEditingTitleValue(getRawTitle(part.title));
    };

    const saveEditTitle = async (partId: string) => {
        const trimmed = editingTitleValue.trim();
        if (trimmed) {
            await onUpdatePart(partId, { title: trimmed });
        }
        setEditingTitlePartId(null);
    };

    const filteredParts = parts
        .filter(p => p.room === activeRoom)
        .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));

    const handleMovePart = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= filteredParts.length || reordering) return;

        setReordering(true);
        try {
            const reordered = [...filteredParts];
            const [moved] = reordered.splice(index, 1);
            reordered.splice(targetIndex, 0, moved);

            const baseOrder = Math.min(...filteredParts.map((p, idx) => p.orderIndex ?? idx + 4));
            const updates: Promise<void>[] = [];
            reordered.forEach((p, idx) => {
                const nextOrder = baseOrder + idx;
                if (p.orderIndex !== nextOrder) {
                    updates.push(onUpdatePart(p.id, { orderIndex: nextOrder }));
                }
            });
            await Promise.all(updates);
        } finally {
            setReordering(false);
        }
    };

    const hasAuxRoom1 = parts.some(p => p.room === MidweekRoom.AUXILIARY_1);
    const hasAuxRoom2 = parts.some(p => p.room === MidweekRoom.AUXILIARY_2);

    const formatNumberedTitle = (num: number, title: string) => {
        if (/^\d+\./.test(title)) return title;
        return `${num}. ${title}`;
    };

    const startEditTime = (part: IMidweekMeetingPart) => {
        setEditingTimePartId(part.id);
        setEditingTimeValue(part.timeMinutes);
    };

    const saveEditTime = async (partId: string) => {
        if (editingTimeValue >= 1 && editingTimeValue <= 60) {
            await onUpdatePart(partId, { timeMinutes: editingTimeValue });
        }
        setEditingTimePartId(null);
    };

    return (
        <div className="flex flex-col rounded-xl border border-surface-300 bg-surface-100 overflow-hidden shadow-sm">
            {/* Header da Seção com cor e ícone oficiais */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 bg-[#D49000] text-white gap-2">
                <div className="flex items-center gap-3">
                    <MidweekMinistryIcon className="h-6 w-6" size={24} />
                    <h3 className="font-bold text-sm uppercase tracking-wider">
                        Faça Seu Melhor no Ministério
                    </h3>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {/* Seletor de Salas (Principal / Auxiliar 1 / Auxiliar 2) */}
                    <div className="flex items-center gap-1.5 bg-[#A87200] p-1 rounded-lg">
                        <button
                            type="button"
                            onClick={() => setActiveRoom(MidweekRoom.MAIN)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                                activeRoom === MidweekRoom.MAIN
                                    ? "bg-surface-100 text-typography-900 shadow-sm"
                                    : "text-amber-100 hover:bg-[#8F6100]"
                            }`}
                        >
                            Sala Principal
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveRoom(MidweekRoom.AUXILIARY_1)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors flex items-center gap-1 ${
                                activeRoom === MidweekRoom.AUXILIARY_1
                                    ? "bg-surface-100 text-typography-900 shadow-sm"
                                    : "text-amber-100 hover:bg-[#8F6100]"
                            }`}
                        >
                            <span>Sala B</span>
                            {hasAuxRoom1 && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>}
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveRoom(MidweekRoom.AUXILIARY_2)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors flex items-center gap-1 ${
                                activeRoom === MidweekRoom.AUXILIARY_2
                                    ? "bg-surface-100 text-typography-900 shadow-sm"
                                    : "text-amber-100 hover:bg-[#8F6100]"
                            }`}
                        >
                            <span>Sala C</span>
                            {hasAuxRoom2 && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>}
                        </button>
                    </div>

                    {onOpenCustomPartModal && (
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={onOpenCustomPartModal}
                            className="text-xs text-white hover:bg-[#B37A00] flex items-center gap-1 h-7 px-2 cursor-pointer"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Adicionar Parte</span>
                        </Button>
                    )}
                </div>
            </div>

            {/* Dirigente da Sala Adicional (Sala B / Sala C) */}
            {activeRoom !== MidweekRoom.MAIN && schedule && onUpdateSchedule && (
                <div className="mx-3 mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div>
                            <span className="text-xs font-bold text-typography-900 block">
                                {activeRoom === MidweekRoom.AUXILIARY_1
                                    ? "Dirigente da Sala B (Adicional 1)"
                                    : "Dirigente da Sala C (Adicional 2)"}
                            </span>
                            <span className="text-[11px] text-typography-500">
                                Conselheiro responsável por conduzir e aconselhar nesta sala
                            </span>
                        </div>
                    </div>
                    <div className="w-full sm:w-64">
                        {activeRoom === MidweekRoom.AUXILIARY_1 ? (
                            <MidweekPublisherSelect
                                scheduleId={schedule.id}
                                role="AUX_COUNSELOR"
                                value={schedule.aux_counselor_1_id}
                                customName={schedule.custom_aux_counselor_1_name}
                                publisher={schedule.auxCounselor1}
                                onChange={(pubId, customName) =>
                                    onUpdateSchedule({
                                        aux_counselor_1_id: pubId,
                                        custom_aux_counselor_1_name: customName ?? null,
                                    })
                                }
                                placeholder="Selecione o dirigente da Sala B..."
                            />
                        ) : (
                            <MidweekPublisherSelect
                                scheduleId={schedule.id}
                                role="AUX_COUNSELOR"
                                value={schedule.aux_counselor_2_id}
                                customName={schedule.custom_aux_counselor_2_name}
                                publisher={schedule.auxCounselor2}
                                onChange={(pubId, customName) =>
                                    onUpdateSchedule({
                                        aux_counselor_2_id: pubId,
                                        custom_aux_counselor_2_name: customName ?? null,
                                    })
                                }
                                placeholder="Selecione o dirigente da Sala C..."
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Ações de Sala Auxiliar */}
            {activeRoom !== MidweekRoom.MAIN && filteredParts.length === 0 && (
                <div className="p-8 text-center flex flex-col items-center justify-center gap-3">
                    <Layers className="h-10 w-10 text-amber-500" />
                    <div className="max-w-md">
                        <h4 className="text-sm font-bold text-typography-900">
                            Nenhuma parte cadastrada para {activeRoom === MidweekRoom.AUXILIARY_1 ? "a Sala Auxiliar 1" : "a Sala Auxiliar 2"}
                        </h4>
                        <p className="text-xs text-typography-500 mt-1">
                            Você pode duplicar automaticamente as partes da sala principal para preencher esta sala auxiliar.
                        </p>
                    </div>
                    <Button
                        size="sm"
                        onClick={() => onDuplicateRoom(activeRoom)}
                        className="flex items-center gap-1.5 bg-[#D49000] hover:bg-[#B37A00] text-white font-semibold text-xs"
                    >
                        <Copy className="h-3.5 w-3.5" />
                        Duplicar Partes da Sala Principal
                    </Button>
                </div>
            )}

            {/* Lista de Partes */}
            <div className="divide-y divide-surface-300 p-2">
                {filteredParts.map((part, index) => {
                    const partNum = startPartNumber + index;
                    const isMinistryTalk = part.partType === MidweekPartType.TALK;
                    const isTalk = part.partType === MidweekPartType.STUDENT_TALK || (part.partType === MidweekPartType.EXPLAIN_BELIEFS && !part.requiresAssistant) || isMinistryTalk;
                    const isWWYS = part.partType === MidweekPartType.WHAT_WOULD_YOU_SAY;
                    const isCustom = part.partType === MidweekPartType.CUSTOM;
                    const isEditingTime = editingTimePartId === part.id;

                    const lessonInfo = getLessonDetails(
                        part.lessonNumber ? "lmd-T" : (part.brochure || "LovePeople"),
                        part.lessonNumber,
                        part.studyPoint,
                        part.studyPointDescription
                    );

                    return (
                        <div
                            key={part.id}
                            className="flex flex-col lg:flex-row lg:items-start justify-between p-3.5 gap-4 hover:bg-surface-200/70 rounded-lg transition-colors"
                        >
                            {/* Detalhes da Parte */}
                            <div className="flex flex-col gap-1.5 lg:w-5/12">
                                <div className="flex items-center gap-2">
                                    {/* Badge de tempo — clicável para editar */}
                                    {isEditingTime ? (
                                        <div className="flex items-center gap-1">
                                            <Clock className="h-3 w-3 text-typography-500" />
                                            <input
                                                type="number"
                                                min={1}
                                                max={60}
                                                value={editingTimeValue}
                                                onChange={(e) => setEditingTimeValue(Number(e.target.value))}
                                                onBlur={() => saveEditTime(part.id)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") saveEditTime(part.id);
                                                    if (e.key === "Escape") setEditingTimePartId(null);
                                                }}
                                                autoFocus
                                                className="w-12 text-[11px] font-semibold text-typography-700 bg-white border border-amber-400 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-amber-400"
                                            />
                                            <span className="text-[11px] text-typography-500">min</span>
                                            <button
                                                type="button"
                                                onClick={() => saveEditTime(part.id)}
                                                className="text-emerald-600 hover:text-emerald-700"
                                                title="Confirmar"
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => startEditTime(part)}
                                            title="Clique para alterar o tempo"
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-typography-700 bg-surface-200 px-2 py-0.5 rounded hover:bg-amber-100 hover:text-amber-800 transition-colors cursor-pointer group"
                                        >
                                            <Clock className="h-3 w-3 text-typography-500 group-hover:text-amber-600" />
                                            {part.timeMinutes} min
                                            <Pencil className="h-2.5 w-2.5 text-typography-400 group-hover:text-amber-600 ml-0.5" />
                                        </button>
                                    )}

                                    {isCustom && (
                                        <span className="text-[11px] font-medium text-typography-700 bg-surface-200 px-1.5 py-0.5 rounded">
                                            Personalizada
                                        </span>
                                    )}

                                    <Select
                                        value={getPartTypeOptionKey(part)}
                                        onValueChange={(value) => handleChangePartType(part, value)}
                                    >
                                        <SelectTrigger
                                            title="Alterar tipo da parte (ex.: Discurso ou Demonstração)"
                                            className="h-6 w-auto min-w-[140px] max-w-[195px] text-[11px] font-medium text-typography-700 bg-surface-100 border-surface-300 rounded-md px-2 py-0 gap-1.5"
                                        >
                                            <SelectValue placeholder="Tipo da parte" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-lg">
                                            {MINISTRY_TYPE_OPTIONS.map(opt => (
                                                <SelectItem key={opt.key} value={opt.key} className="text-xs">
                                                    {opt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    {filteredParts.length > 1 && (
                                        <div className="inline-flex items-center gap-0.5 ml-auto sm:ml-1">
                                            <button
                                                type="button"
                                                disabled={index === 0 || reordering}
                                                onClick={() => handleMovePart(index, -1)}
                                                title="Mover parte para cima"
                                                className="p-1 rounded border border-surface-300 bg-surface-100 text-typography-600 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                            >
                                                <ArrowUp className="h-3 w-3" />
                                            </button>
                                            <button
                                                type="button"
                                                disabled={index === filteredParts.length - 1 || reordering}
                                                onClick={() => handleMovePart(index, 1)}
                                                title="Mover parte para baixo"
                                                className="p-1 rounded border border-surface-300 bg-surface-100 text-typography-600 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                            >
                                                <ArrowDown className="h-3 w-3" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Título em Amarelo com Numeração */}
                                {editingTitlePartId === part.id ? (
                                    <div className="flex items-center gap-1.5 w-full my-0.5">
                                        <span className="text-xs font-bold text-typography-500 whitespace-nowrap">
                                            {partNum}.
                                        </span>
                                        <input
                                            type="text"
                                            value={editingTitleValue}
                                            onChange={(e) => setEditingTitleValue(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") saveEditTitle(part.id);
                                                if (e.key === "Escape") setEditingTitlePartId(null);
                                            }}
                                            autoFocus
                                            placeholder="Tema da parte..."
                                            className="flex-1 text-xs font-semibold text-typography-900 bg-white dark:bg-surface-200 border border-[#D49000] rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-[#D49000]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => saveEditTitle(part.id)}
                                            className="text-emerald-600 hover:text-emerald-700 p-1 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                                            title="Confirmar alteração do tema"
                                        >
                                            <Check className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditingTitlePartId(null)}
                                            className="text-typography-400 hover:text-red-500 p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/30"
                                            title="Cancelar"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="group/title flex items-center gap-1.5 flex-wrap">
                                        <h4 className="font-bold text-sm text-[#A87200] dark:text-[#FBBF24] leading-snug">
                                            {formatNumberedTitle(partNum, part.title)}
                                        </h4>
                                        <button
                                            type="button"
                                            onClick={() => startEditTitle(part)}
                                            title="Editar tema da parte"
                                            className="opacity-40 group-hover/title:opacity-100 hover:!opacity-100 p-0.5 text-typography-400 hover:text-[#A87200] hover:bg-[#A87200]/10 rounded transition-all cursor-pointer"
                                        >
                                            <Pencil className="h-3 w-3" />
                                        </button>
                                    </div>
                                )}

                                {/* Fonte de Matéria / Cenário */}
                                {part.sourceMaterial && (
                                    <p className="text-xs text-typography-700 dark:text-typography-300 font-medium mt-0.5 leading-relaxed">
                                        {part.sourceMaterial}
                                    </p>
                                )}

                                {/* Informações da Lição e Ponto de Estudo */}
                                {lessonInfo?.fullDisplay && (
                                    <span className="text-[11px] text-typography-500 italic mt-0.5 leading-relaxed block">
                                        {lessonInfo.fullDisplay}
                                    </span>
                                )}
                            </div>

                            {/* Seleção do Titular e Ajudante */}
                            <div className="lg:w-7/12 flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5 justify-end pt-1">
                                {/* Titular */}
                                <div className="flex-1">
                                    <span className="text-[10px] text-typography-500 font-semibold block mb-1 uppercase tracking-wider">
                                        {isWWYS ? "Orador (Consideração)" : isMinistryTalk ? "Orador (Discurso)" : isTalk ? "Orador (Estudante)" : "Titular (Estudante)"}
                                    </span>
                                    <MidweekPublisherSelect
                                        partId={part.id}
                                        value={part.assigned_publisher_id}
                                        customName={part.custom_speaker_name}
                                        publisher={part.assignedPublisher}
                                        onChange={(pubId, customName) => onUpdatePart(part.id, {
                                            assigned_publisher_id: pubId,
                                            custom_speaker_name: customName ?? null
                                        })}
                                        placeholder="Selecione o estudante..."
                                    />
                                </div>

                                {/* Ajudante (se aplicável) */}
                                {part.requiresAssistant && (
                                    <div className="flex-1">
                                        <span className="text-[10px] text-typography-500 font-semibold block mb-1 uppercase tracking-wider">
                                            Ajudante
                                        </span>
                                        <MidweekPublisherSelect
                                            partId={part.id}
                                            isAssistant={true}
                                            value={part.assistant_publisher_id}
                                            customName={part.custom_assistant_name}
                                            publisher={part.assistantPublisher}
                                            onChange={(pubId, customName) => onUpdatePart(part.id, {
                                                assistant_publisher_id: pubId,
                                                custom_assistant_name: customName ?? null
                                            })}
                                            placeholder="Selecione o ajudante..."
                                            disabled={!part.assigned_publisher_id && !part.custom_speaker_name}
                                        />
                                    </div>
                                )}

                                {/* Botão de Excluir */}
                                {onDeletePart && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onDeletePart(part.id)}
                                        className="h-8 w-8 text-typography-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer flex-shrink-0 self-end"
                                        title="Excluir parte"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};