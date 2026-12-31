import { useAuthContext } from "@/context/AuthContext";
import { Fingerprint, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

interface BiometricSetupStepProps {
    title: string;
    onComplete: () => void;
}

function getDefaultDeviceName(): string {
    if (typeof window === "undefined") return "Meu Dispositivo";
    const ua = navigator.userAgent;
    if (/iPad|Macintosh/i.test(ua) && "ontouchend" in document) return "iPad";
    if (/iPhone/i.test(ua)) return "iPhone";
    if (/Android/i.test(ua)) return "Android";
    if (/Windows/i.test(ua)) return "Windows";
    if (/Macintosh/i.test(ua)) return "Mac";
    if (/Linux/i.test(ua)) return "Linux";
    return "Meu Dispositivo";
}

export default function BiometricSetupStep({ title, onComplete }: BiometricSetupStepProps) {
    const { registerPasskey } = useAuthContext();
    const [isRegistering, setIsRegistering] = useState(false);

    async function handleRegisterPasskey() {
        if (isRegistering) return;
        try {
            setIsRegistering(true);
            await registerPasskey(getDefaultDeviceName());
            if (typeof window !== "undefined") {
                localStorage.setItem("device_passkey_registered", "1");
            }
            toast.success("Chave de acesso cadastrada com sucesso!");
            onComplete();
        } catch (error: any) {
            console.error("Erro ao cadastrar chave de acesso:", error);
            if (error?.name === "NotAllowedError") {
                toast.info("Cadastro cancelado. Você pode tentar novamente ou pular esta etapa.");
                return;
            }
            if (error?.name === "InvalidStateError") {
                if (typeof window !== "undefined") {
                    localStorage.setItem("device_passkey_registered", "1");
                }
                toast.info("Este dispositivo já possui uma chave de acesso cadastrada!");
                onComplete();
                return;
            }
            toast.error(error?.response?.data?.message || error?.message || "Não foi possível cadastrar a chave de acesso.");
        } finally {
            setIsRegistering(false);
        }
    }

    return (
        <div className="w-full flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary-200/15 text-primary-200 flex items-center justify-center">
                <Fingerprint className="w-8 h-8" />
            </div>

            <div className="form-title-modern !mb-0">{title}</div>

            <p className="text-sm text-typography-500 leading-relaxed">
                Entre mais rápido e com mais segurança nas próximas vezes usando sua digital, reconhecimento facial, PIN do dispositivo ou chave de acesso.
            </p>

            <div className="w-full flex flex-col gap-3 mt-2">
                <button
                    type="button"
                    disabled={isRegistering}
                    onClick={handleRegisterPasskey}
                    className="w-full min-h-12 py-3 px-4 rounded-xl bg-primary-200 text-surface-100 font-semibold text-sm leading-snug flex items-center justify-center gap-2.5 hover:bg-primary-200/90 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {isRegistering ? (
                        <Loader2 className="w-5 h-5 shrink-0 animate-spin" />
                    ) : (
                        <Fingerprint className="w-5 h-5 shrink-0" />
                    )}
                    <span>{isRegistering ? "Cadastrando..." : "Cadastrar Digital / Chave de Acesso"}</span>
                </button>

                <button
                    type="button"
                    disabled={isRegistering}
                    onClick={onComplete}
                    className="w-full min-h-11 py-2.5 px-4 rounded-xl border border-surface-300 text-typography-600 font-medium text-sm leading-snug hover:bg-surface-200/60 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    Pular e acessar o sistema
                </button>
            </div>
        </div>
    );
}
