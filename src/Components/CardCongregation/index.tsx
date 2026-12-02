import { ICongregation } from "@/types/types"
import { Building2, Compass, Hash, MapPin } from "lucide-react"
import Image from "next/image"

export default function CardCongregation(props: ICongregation) {
    const hasImage = Boolean(props.image_url && props.image_url.trim() !== "")

    return (
        <li
            key={props.number}
            className="group flex flex-col w-full bg-surface-100 border border-surface-300/80 rounded-2xl shadow-sm hover:shadow-md hover:border-primary-200/60 hover:-translate-y-0.5 transition-all duration-200 overflow-hidden"
        >
            <div className="relative h-36 w-full bg-surface-200 overflow-hidden">
                {hasImage ? (
                    <Image
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        src={props.image_url ?? ""}
                        alt={`Foto da congregação ${props.name}`}
                        width={500}
                        height={500}
                    />
                ) : (
                    <div className="w-full h-full flex flex-col justify-center items-center gap-1.5 bg-gradient-to-br from-surface-200 to-surface-300/50 text-typography-500">
                        <Building2 className="w-7 h-7 opacity-60" />
                        <span className="text-xs font-medium">Sem foto</span>
                    </div>
                )}

                {props.number && (
                    <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-100/90 dark:bg-surface-100/85 text-typography-800 dark:text-typography-100 border border-surface-300/80 backdrop-blur-sm shadow-xs">
                        <Hash className="w-3 h-3 text-primary-200" />
                        {props.number}
                    </span>
                )}
            </div>

            <div className="p-4 flex flex-col gap-2.5 text-left">
                <h3
                    className="text-base font-bold text-typography-900 dark:text-typography-100 truncate"
                    title={props.name}
                >
                    {props.name}
                </h3>

                <div className="flex flex-col gap-1.5 text-xs text-typography-600 dark:text-typography-400">
                    <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-primary-200 shrink-0" />
                        <span className="truncate">{props.city}</span>
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                        <Compass className="w-3.5 h-3.5 text-primary-200 shrink-0" />
                        <span className="truncate">Circuito {props.circuit}</span>
                    </div>
                </div>
            </div>
        </li>
    )
}
