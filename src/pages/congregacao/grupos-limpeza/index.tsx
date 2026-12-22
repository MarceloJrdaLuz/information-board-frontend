import { crumbsAtom, pageActiveAtom } from "@/atoms/atom";
import { deleteCleaningGroupAtom } from "@/atoms/cleaningGroupsAtoms";
import BreadCrumbs from "@/Components/BreadCrumbs";
import ContentDashboard from "@/Components/ContentDashboard";
import GroupIcon from "@/Components/Icons/GroupIcon";
import { Button } from "@/Components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/Components/ui/dialog";
import { API_ROUTES } from "@/constants/apiRoutes";
import { api } from "@/services/api";
import ModalReorderGroups, { IReorderGroupItem } from "@/Components/ModalReorderGroups";
import { useCongregationContext } from "@/context/CongregationContext";
import { sortArrayByProperty } from "@/functions/sortObjects";
import { getCleaningGroupDisplayName } from "@/functions/cleaningGroupHelper";
import { useAuthorizedFetch } from "@/hooks/useFetch";
import { ICleaningGroup } from "@/types/cleaning";
import { PrivilegeCode } from "@/types/types";
import { hasPrivilege } from "@/functions/publisherPrivilegeHelper";
import { withProtectedLayout } from "@/utils/withProtectedLayout";
import { useAtom, useSetAtom } from "jotai";
import {
    ArrowUpDown,
    ExternalLink,
    Layers,
    Link2,
    Loader2,
    Pencil,
    Plus,
    Search,
    Trash2,
    Unlink,
    User,
    Users,
} from "lucide-react";
import Link from "next/link";
import Router from "next/router";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

function CleaningGroupsPage() {
    const { congregation, refreshCongregation } = useCongregationContext();
    const [crumbs, setCrumbs] = useAtom(crumbsAtom);
    const [, setPageActive] = useAtom(pageActiveAtom);
    const deleteCleaningGroup = useSetAtom(deleteCleaningGroupAtom);

    const [searchTerm, setSearchTerm] = useState("");
    const [deleteGroupId, setDeleteGroupId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isReorderOpen, setIsReorderOpen] = useState(false);
    const [isSyncConfirmOpen, setIsSyncConfirmOpen] = useState(false);
    const [isTogglingSync, setIsTogglingSync] = useState(false);
    const isUsingFieldGroups = Boolean(congregation?.cleaningUsesFieldGroups);

    const url = congregation
        ? `${API_ROUTES.CLEANING_GROUPS}/congregation/${congregation.id}`
        : "";
    const { data, mutate, isLoading } = useAuthorizedFetch<ICleaningGroup[]>(url, {
        allowedRoles: ["ADMIN_CONGREGATION", "CLEANING_MANAGER"],
    });

    useEffect(() => {
        setPageActive("Grupos de Limpeza");
        setCrumbs([
            { label: "Início", link: "/dashboard" },
            { label: "Congregação", link: "/congregacao" },
            { label: "Grupos de Limpeza", link: "/congregacao/grupos-limpeza" },
            { label: "Início", link: "/dashboard" }
        ]);
    }, [setPageActive, setCrumbs]);

    const sortedGroups = useMemo(() => {
        if (!data) return [];
        const cleanGroups = data.map((g) => ({
            ...g,
            publishers: (g.publishers || []).filter((p) => hasPrivilege(p, PrivilegeCode.PUBLISHER))
        }));
        return cleanGroups.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }, [data]);

    const filteredGroups = useMemo(() => {
        if (!searchTerm.trim()) return sortedGroups;
        const term = searchTerm.toLowerCase();
        return sortedGroups.filter((g) => {
            const displayName = getCleaningGroupDisplayName(g).toLowerCase();
            const groupNum = `grupo ${g.order}`;
            return (
                displayName.includes(term) ||
                groupNum.includes(term) ||
                g.name?.toLowerCase().includes(term) ||
                g.publishers?.some(
                    (p) =>
                        p.fullName?.toLowerCase().includes(term) ||
                        p.nickname?.toLowerCase().includes(term)
                )
            );
        });
    }, [sortedGroups, searchTerm]);

    const totalMembers = useMemo(() => {
        return sortedGroups.reduce(
            (acc, curr) => acc + (curr.publishers?.length || 0),
            0
        );
    }, [sortedGroups]);

    async function handleDelete(groupId: string) {
        setIsDeleting(true);
        try {
            await deleteCleaningGroup(groupId);
            setDeleteGroupId(null);
            await mutate();
        } catch (err) {
            console.error(err);
        } finally {
            setIsDeleting(false);
        }
    }

    const reorderItems: IReorderGroupItem[] = useMemo(() => {
        return sortedGroups.map((g) => {
            const isDefault = !g.name || new RegExp(`^grupo\\s*${g.order}$`, "i").test(g.name.trim());
            return {
                id: g.id,
                currentNumber: g.order,
                customName: isDefault ? null : g.name,
                membersCount: g.publishers?.length ?? 0,
                extraInfo: g.dayPreference === "MIDWEEK" ? "Meio de semana" : g.dayPreference === "WEEKEND" ? "Fim de semana" : null,
            };
        });
    }, [sortedGroups]);

    async function handleToggleUseFieldGroups(enabled: boolean) {
        if (!congregation) return;
        setIsTogglingSync(true);
        try {
            await api.post(`${API_ROUTES.CLEANING_GROUPS}/congregation/${congregation.id}/sync-field-groups`, {
                enabled,
            });
            await Promise.all([mutate(), refreshCongregation()]);
            toast.success(
                enabled
                    ? "Grupos de limpeza sincronizados com os Grupos de Campo!"
                    : "Grupos de limpeza desvinculados. Agora você pode gerenciá-los manualmente."
            );
            setIsSyncConfirmOpen(false);
        } catch (err) {
            toast.error("Erro ao atualizar vinculação com Grupos de Campo.");
        } finally {
            setIsTogglingSync(false);
        }
    }

    async function handleReorderSave(orderedIds: string[]) {
        if (!congregation) return;
        try {
            await api.patch(`${API_ROUTES.CLEANING_GROUPS}/congregation/${congregation.id}/reorder`, {
                orderedGroupIds: orderedIds,
            });
            toast.success("Ordem dos grupos atualizada com sucesso!");
            await mutate();
        } catch (err: any) {
            toast.error("Erro ao reordenar grupos de limpeza.");
            throw err;
        }
    }

    return (
        <ContentDashboard>
            <BreadCrumbs crumbs={crumbs} pageActive="Grupos de Limpeza" />

            <div className="flex flex-col gap-6 p-4 md:p-8 max-w-7xl mx-auto w-full">
                {/* Cabeçalho Principal com Métricas (Estilo Oradores) */}
                <div className="flex flex-col gap-4 p-5 sm:p-6 bg-surface-100 rounded-2xl border border-surface-300 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-primary-200/10 text-primary-200">
                                    <GroupIcon className="w-6 h-6" />
                                </div>
                                <div>
                                    <h1 className="text-xl sm:text-2xl font-bold text-typography-800">
                                        Grupos de Limpeza
                                    </h1>
                                    <p className="text-xs sm:text-sm text-typography-500">
                                        Organização dos grupos de publicadores responsáveis pela manutenção do Salão.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap">
                            {!isUsingFieldGroups && (
                                <>
                                    <Button
                                        variant="outline"
                                        onClick={() => setIsSyncConfirmOpen(true)}
                                        className="rounded-xl gap-2 font-semibold text-xs h-10 border-primary-200/40 text-primary-200 hover:bg-primary-200/10"
                                    >
                                        <Link2 className="w-4 h-4" />
                                        <span>Usar Grupos de Campo</span>
                                    </Button>
                                    {sortedGroups.length > 1 && (
                                        <Button
                                            variant="outline"
                                            onClick={() => setIsReorderOpen(true)}
                                            className="rounded-xl gap-2 font-semibold text-xs h-10 border-surface-300"
                                        >
                                            <ArrowUpDown className="w-4 h-4 text-primary-200" />
                                            <span>Reordenar</span>
                                        </Button>
                                    )}
                                    <Button
                                        onClick={() => Router.push("/congregacao/grupos-limpeza/add")}
                                        className="bg-primary-200 hover:bg-primary-300 text-white rounded-xl gap-2 font-semibold shadow-sm"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Novo Grupo</span>
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>

                    {isUsingFieldGroups && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-primary-200/10 border border-primary-200/25 text-xs">
                            <div className="flex items-start sm:items-center gap-2.5 text-typography-800">
                                <Link2 className="w-4 h-4 text-primary-200 shrink-0 mt-0.5 sm:mt-0" />
                                <span>
                                    <strong>Usando Grupos de Campo:</strong> os nomes, ordem e participantes são atualizados automaticamente a partir dos Grupos de Campo.
                                </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <Link
                                    href="/congregacao/grupos-campo"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-100 border border-surface-300 font-semibold text-typography-700 hover:text-primary-200 transition-colors"
                                >
                                    <span>Ir para Grupos de Campo</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </Link>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isTogglingSync}
                                    onClick={() => handleToggleUseFieldGroups(false)}
                                    className="rounded-lg gap-1 text-xs border-surface-300 text-typography-700 hover:text-rose-600"
                                >
                                    {isTogglingSync ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <Unlink className="w-3.5 h-3.5" />
                                    )}
                                    <span>Desvincular</span>
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* Metric Badges Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 border-t border-surface-300">
                        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-200/50 border border-surface-300/80">
                            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 shrink-0">
                                <Layers className="h-4 w-4" />
                            </div>
                            <div>
                                <div className="text-[11px] font-medium text-typography-500">Total de Grupos</div>
                                <div className="text-base font-bold text-typography-900">
                                    {isLoading || !data ? (
                                        <span className="inline-block h-4 w-7 rounded bg-surface-300/70 animate-pulse align-middle" />
                                    ) : (
                                        sortedGroups.length
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-200/50 border border-surface-300/80">
                            <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 shrink-0">
                                <Users className="h-4 w-4" />
                            </div>
                            <div>
                                <div className="text-[11px] font-medium text-typography-500">Publicadores Vinculados</div>
                                <div className="text-base font-bold text-typography-900">
                                    {isLoading || !data ? (
                                        <span className="inline-block h-4 w-7 rounded bg-surface-300/70 animate-pulse align-middle" />
                                    ) : (
                                        totalMembers
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Barra de busca */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <div className="relative w-full sm:max-w-md">
                        <Search className="w-4 h-4 absolute left-3 top-3 text-typography-400" />
                        <input
                            type="text"
                            placeholder="Buscar grupo ou membro..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-surface-100 border border-surface-300 rounded-xl text-xs text-typography-800 placeholder-typography-400 focus:outline-none focus:ring-2 focus:ring-primary-200 shadow-sm"
                        />
                    </div>
                </div>

                {/* Grid de Cards dos Grupos de Limpeza */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-16 bg-surface-100 rounded-2xl border border-surface-300">
                        <Loader2 className="w-8 h-8 text-primary-200 animate-spin mb-3" />
                        <p className="text-sm text-typography-500">
                            Carregando grupos de limpeza...
                        </p>
                    </div>
                ) : sortedGroups.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-16 bg-surface-100 rounded-2xl border border-dashed border-surface-300 text-center">
                        <GroupIcon className="w-12 h-12 text-typography-400 mb-3" />
                        <h3 className="text-base font-semibold text-typography-700">
                            Nenhum grupo de limpeza cadastrado
                        </h3>
                        <p className="text-sm text-typography-500 mt-1 max-w-md">
                            Crie os grupos para distribuir a escala e as semanas de limpeza.
                        </p>
                        <Button
                            onClick={() => Router.push("/congregacao/grupos-limpeza/add")}
                            className="mt-6 gap-2 bg-primary-200 hover:bg-primary-300 text-white rounded-xl"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Criar Primeiro Grupo</span>
                        </Button>
                    </div>
                ) : filteredGroups.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 bg-surface-100 rounded-2xl border border-surface-300 text-center">
                        <p className="text-sm text-typography-500">
                            Nenhum grupo encontrado com o termo "{searchTerm}".
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredGroups.map((group) => {
                            const memberCount = group.publishers?.length || 0;

                            return (
                                <div
                                    key={group.id}
                                    className="flex flex-col justify-between p-5 rounded-2xl bg-surface-100 border border-surface-300 shadow-sm hover:shadow-md transition-all duration-200"
                                >
                                    <div className="space-y-4">
                                        {/* Header do Card */}
                                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-surface-300">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-9 h-9 rounded-xl bg-primary-200/10 text-primary-200 flex items-center justify-center font-bold text-sm shrink-0">
                                                    {group.order}
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <h3 className="font-bold text-base text-typography-800 line-clamp-1">
                                                        Grupo {group.order}
                                                    </h3>
                                                    {group.name && !new RegExp(`^grupo\\s*${group.order}$`, "i").test(group.name.trim()) && (
                                                        <span className="text-xs text-typography-500 font-normal line-clamp-1">
                                                            {group.name}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                                {group.dayPreference === "MIDWEEK" && (
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                                        Meio de Semana
                                                    </span>
                                                )}
                                                {group.dayPreference === "WEEKEND" && (
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                                        Fim de Semana
                                                    </span>
                                                )}
                                                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-100 text-typography-600 border border-surface-300">
                                                    {memberCount} {memberCount === 1 ? "membro" : "membros"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Lista de Membros */}
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-1.5 text-xs font-semibold text-typography-500">
                                                <User className="w-3.5 h-3.5" />
                                                <span>Publicadores:</span>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5">
                                                {group.publishers && group.publishers.length > 0 ? (
                                                    group.publishers.map((pub) => (
                                                        <span
                                                            key={pub.id}
                                                            className="px-2.5 py-1 rounded-lg text-xs bg-surface-100 text-typography-700 border border-surface-300 font-medium"
                                                        >
                                                            {pub.nickname?.trim() || pub.fullName?.trim()}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="text-xs text-typography-400 italic">
                                                        Nenhum membro vinculado ao grupo
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Ações */}
                                    {!isUsingFieldGroups && (
                                        <div className="flex items-center justify-end gap-2 pt-4 mt-4 border-t border-surface-300">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    Router.push(
                                                        `/congregacao/grupos-limpeza/edit/${group.id}`
                                                    )
                                                }
                                                className="gap-1.5 text-xs font-medium rounded-xl h-8 px-3"
                                            >
                                                <Pencil className="w-3.5 h-3.5" />
                                                <span>Editar</span>
                                            </Button>

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setDeleteGroupId(group.id)}
                                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 rounded-xl h-8 px-2.5"
                                                title="Excluir grupo de limpeza"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal de Exclusão */}
            <Dialog
                open={!!deleteGroupId}
                onOpenChange={(open) => !open && setDeleteGroupId(null)}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader className="gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center shrink-0">
                                <Trash2 className="w-5 h-5" />
                            </div>
                            <DialogTitle className="text-base sm:text-lg font-bold text-typography-900 text-left">
                                Excluir Grupo de Limpeza?
                            </DialogTitle>
                        </div>
                        <DialogDescription className="text-xs sm:text-sm text-typography-600 leading-relaxed text-left">
                            Tem certeza de que deseja remover este grupo de limpeza? Os grupos seguintes serão reordenados automaticamente para não deixar lacunas na numeração.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="gap-2 sm:gap-0 mt-3">
                        <Button
                            variant="outline"
                            onClick={() => setDeleteGroupId(null)}
                            disabled={isDeleting}
                        >
                            Cancelar
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => deleteGroupId && handleDelete(deleteGroupId)}
                            disabled={isDeleting}
                            className="gap-2"
                        >
                            {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                            <span>Sim, Excluir</span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Modal de Reordenação */}
            <ModalReorderGroups
                open={isReorderOpen}
                onClose={() => setIsReorderOpen(false)}
                title="Reordenar Grupos de Limpeza"
                description="Arraste ou selecione a nova posição para redefinir a sequência dos grupos de limpeza."
                items={reorderItems}
                onSave={handleReorderSave}
            />

            {/* Modal: Usar Grupos de Campo */}
            <Dialog
                open={isSyncConfirmOpen}
                onOpenChange={(open) => !open && setIsSyncConfirmOpen(false)}
            >
                <DialogContent className="sm:max-w-[460px]">
                    <DialogHeader className="gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-primary-200/10 text-primary-200 flex items-center justify-center shrink-0">
                                <Link2 className="w-5 h-5" />
                            </div>
                            <DialogTitle className="text-base sm:text-lg font-bold text-typography-900 text-left">
                                Usar Grupos de Campo na Limpeza?
                            </DialogTitle>
                        </div>
                        <DialogDescription className="text-xs sm:text-sm text-typography-600 leading-relaxed text-left">
                            Os grupos de limpeza serão sincronizados com os <strong>Grupos de Campo</strong> (nomes, ordem e participantes). Sempre que você alterar um Grupo de Campo, a limpeza será atualizada automaticamente.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="gap-2 sm:gap-0 mt-3">
                        <Button
                            variant="outline"
                            onClick={() => setIsSyncConfirmOpen(false)}
                            disabled={isTogglingSync}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={() => handleToggleUseFieldGroups(true)}
                            disabled={isTogglingSync}
                            className="bg-primary-200 hover:bg-primary-300 text-white gap-2"
                        >
                            {isTogglingSync && <Loader2 className="w-4 h-4 animate-spin" />}
                            <span>Confirmar e Sincronizar</span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </ContentDashboard>
    );
}

CleaningGroupsPage.getLayout = withProtectedLayout([
    "ADMIN_CONGREGATION",
    "CLEANING_MANAGER",
]);

export default CleaningGroupsPage;
