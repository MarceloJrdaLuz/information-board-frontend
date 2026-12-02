import BreadCrumbs from "@/Components/BreadCrumbs"
import ContentDashboard from "@/Components/ContentDashboard"
import FormAddCongregation from "@/Components/Forms/FormAddCongregation"
import { crumbsAtom, pageActiveAtom } from "@/atoms/atom"
import { withProtectedLayout } from "@/utils/withProtectedLayout"
import { useAtom } from "jotai"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useEffect } from "react"

function AddSystemCongregationsPage() {
    const [crumbs, setCrumbs] = useAtom(crumbsAtom)
    const [, setPageActive] = useAtom(pageActiveAtom)

    useEffect(() => {
        setPageActive("Congregações")
        setCrumbs([
            { label: "Início", link: "/dashboard" },
            { label: "Congregações do Sistema", link: "/congregacoes" },
        ])
    }, [setPageActive, setCrumbs])

    return (
        <ContentDashboard>
            <BreadCrumbs crumbs={crumbs} pageActive={"Adicionar Congregação"} />

            <div className="flex flex-col w-full max-w-4xl mx-auto p-4 sm:p-8 gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <Link
                            href="/congregacoes"
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-typography-500 hover:text-primary-200 transition-colors mb-2"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Voltar para congregações</span>
                        </Link>
                        <h1 className="text-xl sm:text-2xl font-bold text-primary-200">
                            Adicionar Congregação
                        </h1>
                        <p className="text-xs sm:text-sm text-typography-500 mt-1">
                            Cadastre uma nova congregação principal no sistema com os dados de identificação e foto do salão.
                        </p>
                    </div>
                </div>

                <section className="flex w-full justify-center items-start">
                    <FormAddCongregation />
                </section>
            </div>
        </ContentDashboard>
    )
}

AddSystemCongregationsPage.getLayout = withProtectedLayout(["ADMIN"])

export default AddSystemCongregationsPage
