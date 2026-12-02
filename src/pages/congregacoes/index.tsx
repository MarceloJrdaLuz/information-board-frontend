import BreadCrumbs from "@/Components/BreadCrumbs"
import Button from "@/Components/Button"
import ContentDashboard from "@/Components/ContentDashboard"
import ListCongregations from "@/Components/ListCongregations"
import { crumbsAtom, pageActiveAtom } from "@/atoms/atom"
import { useCongregationContext } from "@/context/CongregationContext"
import { useAuthorizedFetch } from "@/hooks/useFetch"
import { ICongregation } from "@/types/types"
import { withProtectedLayout } from "@/utils/withProtectedLayout"
import { useAtom } from "jotai"
import { Building2, Plus, Search, X } from "lucide-react"
import Router from "next/router"
import { useEffect, useMemo, useState } from "react"

function SystemCongregationsPage() {
    const [congregations, setCongregations] = useState<ICongregation[]>([])
    const [search, setSearch] = useState("")
    const [crumbs, setCrumbs] = useAtom(crumbsAtom)
    const [, setPageActive] = useAtom(pageActiveAtom)
    const { setShowCongregationCreated } = useCongregationContext()

    useEffect(() => {
        setPageActive("Congregações")
        setCrumbs([{ label: "Início", link: "/dashboard" }])
    }, [setPageActive, setCrumbs])

    const { data: congregationsData, isLoading } = useAuthorizedFetch<ICongregation[]>(
        "/congregations",
        {
            allowedRoles: ["ADMIN"],
        }
    )

    useEffect(() => {
        if (congregationsData) setCongregations(congregationsData)
    }, [congregationsData])

    const filteredCongregations = useMemo(() => {
        const query = search.trim().toLowerCase()
        if (!query) return congregations
        return congregations.filter(
            (c) =>
                c.name?.toLowerCase().includes(query) ||
                c.number?.toLowerCase().includes(query) ||
                c.city?.toLowerCase().includes(query) ||
                c.circuit?.toLowerCase().includes(query)
        )
    }, [congregations, search])

    function handleAddCongregation() {
        setShowCongregationCreated(false)
        Router.push("/congregacoes/add")
    }

    return (
        <ContentDashboard>
            <BreadCrumbs crumbs={crumbs} pageActive={"Congregações do Sistema"} />

            <div className="flex flex-col w-full max-w-7xl mx-auto p-4 sm:p-8 gap-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl font-bold text-primary-200">
                                Congregações do Sistema
                            </h1>
                            {!isLoading && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-200/10 text-primary-200 border border-primary-200/20">
                                    <Building2 className="w-3.5 h-3.5" />
                                    {congregations.length}
                                </span>
                            )}
                        </div>
                        <p className="text-xs sm:text-sm text-typography-500 mt-1">
                            Gerencie e cadastre as congregações principais registradas na plataforma.
                        </p>
                    </div>

                    <Button
                        type="button"
                        className="w-full sm:w-auto text-white shrink-0"
                        onClick={handleAddCongregation}
                    >
                        <Plus className="w-4 h-4" />
                        <span>Nova Congregação</span>
                    </Button>
                </div>

                {/* Busca */}
                <div className="relative w-full sm:max-w-md">
                    <Search className="w-4 h-4 text-typography-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar por nome, número, cidade ou circuito..."
                        className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl bg-surface-100 border border-surface-300 text-typography-800 placeholder:text-typography-400 focus:outline-none focus:border-primary-200 focus:ring-2 focus:ring-primary-200/20 transition-all shadow-xs"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                            aria-label="Limpar busca"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-typography-400 hover:text-typography-700 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {/* Lista */}
                <ListCongregations
                    isLoading={isLoading}
                    congregations={filteredCongregations}
                    hasSearchFilter={search.trim().length > 0}
                />
            </div>
        </ContentDashboard>
    )
}

SystemCongregationsPage.getLayout = withProtectedLayout(["ADMIN"])

export default SystemCongregationsPage
