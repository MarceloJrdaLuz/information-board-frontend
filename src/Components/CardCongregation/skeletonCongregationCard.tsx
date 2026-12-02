import { Building2 } from "lucide-react"

export default function SkeletonCongregationCard() {
    return (
        <div className="flex flex-col w-full bg-surface-100 rounded-2xl animate-pulse border border-surface-300/80 overflow-hidden shadow-xs">
            <div className="h-36 bg-surface-200 flex justify-center items-center text-typography-400">
                <Building2 className="w-7 h-7 opacity-40" />
            </div>
            <div className="flex flex-col gap-3 p-4">
                <div className="h-4 w-3/4 bg-surface-200 rounded-lg" />
                <div className="flex flex-col gap-2">
                    <div className="h-3 w-2/3 bg-surface-200 rounded-lg" />
                    <div className="h-3 w-1/2 bg-surface-200 rounded-lg" />
                </div>
            </div>
        </div>
    )
}
