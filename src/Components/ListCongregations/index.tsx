import { useCongregationContext } from "@/context/CongregationContext"
import { ICongregation } from "@/types/types"
import { Building2, Plus } from "lucide-react"
import Router from "next/router"
import CardCongregation from "../CardCongregation"
import SkeletonCongregationCard from "../CardCongregation/skeletonCongregationCard"

interface ListCongregationsProps {
    congregations: ICongregation[]
    isLoading: boolean
    hasSearchFilter?: boolean
}

export default function ListCongregations({
    congregations,
    isLoading,
    hasSearchFilter = false,
}: ListCongregationsProps) {
    const { setShowCongregationCreated } = useCongregationContext()

    const skeletonCongregations = Array(8).fill(0)

    function handleAddClick() {
        setShowCongregationCreated(false)
        Router.push("/congregacoes/add")
    }

    if (isLoading) {
        return (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 w-full">
                {skeletonCongregations.map((_, i) => (
                    <li key={`${i}-skeleton`}>
                        <SkeletonCongregationCard />
                    </li>
                ))}
            </ul>
        )
    }

    if (congregations.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center w-full py-14 px-6 rounded-2xl border border-dashed border-surface-300 bg-surface-100/60 text-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-primary-200/10 text-primary-200 flex items-center justify-center">
                    <Building2 className="w-6 h-6" />
                </div>
                <div>
                    <h3 className="text-base font-bold text-typography-900 dark:text-typography-100">
                        {hasSearchFilter
                            ? "Nenhuma congregação encontrada"
                            : "Nenhuma congregação cadastrada"}
                    </h3>
                    <p className="text-xs sm:text-sm text-typography-500 mt-1">
                        {hasSearchFilter
                            ? "Tente buscar por outro nome, número, cidade ou circuito."
                            : "Comece adicionando a primeira congregação do sistema."}
                    </p>
                </div>
                {!hasSearchFilter && (
                    <button
                        type="button"
                        onClick={handleAddClick}
                        className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-200 hover:bg-primary-150 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Adicionar Congregação</span>
                    </button>
                )}
            </div>
        )
    }

    return (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 w-full">
            {congregations.map((congregation) => (
                <CardCongregation
                    id={congregation.id}
                    key={congregation.id ?? congregation.number}
                    name={congregation.name}
                    number={congregation.number}
                    circuit={congregation.circuit}
                    city={congregation.city}
                    image_url={congregation.image_url}
                />
            ))}

            {!hasSearchFilter && (
                <li>
                    <button
                        type="button"
                        onClick={handleAddClick}
                        className="group flex flex-col justify-center items-center w-full h-full min-h-[240px] rounded-2xl border-2 border-dashed border-surface-300 hover:border-primary-200 bg-surface-100/50 hover:bg-primary-200/5 transition-all duration-200 gap-3 p-6 cursor-pointer"
                    >
                        <span className="w-12 h-12 rounded-full bg-primary-200/10 group-hover:bg-primary-200/20 text-primary-200 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Plus className="w-6 h-6" />
                        </span>
                        <div className="text-center">
                            <p className="text-sm font-semibold text-typography-800 dark:text-typography-200 group-hover:text-primary-200 transition-colors">
                                Nova Congregação
                            </p>
                            <p className="text-xs text-typography-500 mt-0.5">
                                Clique para cadastrar
                            </p>
                        </div>
                    </button>
                </li>
            )}
        </ul>
    )
}
