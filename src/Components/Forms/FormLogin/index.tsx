import * as yup from 'yup'

import { buttonDisabled, errorFormSend, successFormSend } from '@/atoms/atom'
import Button from '@/Components/Button'
import Input from '@/Components/Input'
import InputError from '@/Components/InputError'
import Spiner from '@/Components/Spiner'
import { useAuthContext } from '@/context/AuthContext'
import { yupResolver } from '@hookform/resolvers/yup'
import { browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { useAtomValue } from 'jotai'
import { EyeIcon, EyeOffIcon, Fingerprint, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import BiometricSetupStep from '../BiometricSetupStep'
import FormStyle from '../FormStyle'
import { FormValues } from './type'


export default function FormLogin() {

    const { login, loginWithPasskey, loading } = useAuthContext()
    const router = useRouter()

    const dataSuccess = useAtomValue(successFormSend)
    const dataError = useAtomValue(errorFormSend)
    const disabled = useAtomValue(buttonDisabled)

    const [passwordVisible, setPasswordVisible] = useState(false)
    const [isPasskeyLoading, setIsPasskeyLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [step, setStep] = useState<"form" | "biometric-setup">("form")
    const [supportsPasskey, setSupportsPasskey] = useState(true)

    useEffect(() => {
        if (typeof window !== "undefined") {
            setSupportsPasskey(browserSupportsWebAuthn())
        }
    }, [])

    const esquemaValidacao = yup.object({
        email: yup.string().email().required(),
        password: yup.string().required()//.matches(validacaoSenha)
    })

    const { register, handleSubmit, getValues, formState: { errors } } = useForm({
        defaultValues: {
            email: '',
            password: ''
        }, resolver: yupResolver(esquemaValidacao)
    })

    function redirectToApp() {
        if (router.query.callbackUrl) {
            router.push(router.query.callbackUrl as string)
        } else {
            router.push("/dashboard")
        }
    }

    async function onSubmit(data: FormValues) {
        if (isSubmitting) return
        try {
            setIsSubmitting(true)
            const response = await toast.promise(login(data.email, data.password), {
                pending: "Autenticando..."
            })

            const supportsWebAuthn = typeof window !== "undefined" && "PublicKeyCredential" in window
            const deviceRegistered = typeof window !== "undefined" && localStorage.getItem("device_passkey_registered") === "1"

            if (supportsWebAuthn && (!response?.hasPasskey || !deviceRegistered)) {
                setStep("biometric-setup")
                return
            }

            redirectToApp()
        } catch {
            toast.error("Erro ao autenticar")
        } finally {
            setIsSubmitting(false)
        }
    }

    async function handlePasskeyLogin() {
        if (isPasskeyLoading) return
        try {
            setIsPasskeyLoading(true)
            const currentEmail = getValues("email")?.trim()
            await loginWithPasskey(currentEmail || undefined)
            toast.success("Autenticado com sucesso!")

            redirectToApp()
        } catch (error: any) {
            console.error("Erro no login com chave de acesso:", error)
            if (error?.name === "NotAllowedError") {
                // Usuário fechou ou cancelou o prompt biométrico
                return
            }
            toast.error(error?.response?.data?.message || "Não foi possível autenticar com a chave de acesso.")
        } finally {
            setIsPasskeyLoading(false)
        }
    }

    function onError(error: any) {
        toast.error('Aconteceu algum erro! Confira todos os campos.')
    }

    return (
        <>
            {step === "biometric-setup" ? (
                <FormStyle onSubmit={() => {}}>
                    <BiometricSetupStep
                        title="Ative o acesso com digital / chave de acesso"
                        onComplete={redirectToApp}
                    />
                </FormStyle>
            ) : !loading ? (
                <FormStyle onSubmit={handleSubmit(onSubmit, onError)}>
                    <div className="w-full flex flex-col">
                        <div className="form-title-modern">Login</div>
                        <Input type="text" placeholder="Email" registro={{
                            ...register('email',
                                { required: "Campo obrigatório" })
                        }}
                            invalid={errors?.email?.message ? 'invalido' : ''} />
                        {errors?.email?.type && <InputError type={errors.email.type} field='email' />}

                        <Input type={passwordVisible ? "text" : "password"} placeholder="Senha" registro={{ ...register('password', { required: "Campo obrigatório" }) }} invalid={errors?.password?.message ? 'invalido' : ''} >
                            {passwordVisible ? (
                                <EyeOffIcon onClick={() => setPasswordVisible(false)} className='text-typography-400 hover:text-primary-200 transition-colors mr-2 cursor-pointer w-5 h-5' />
                            ) : (
                                <EyeIcon onClick={() => setPasswordVisible(true)} className='text-typography-400 hover:text-primary-200 transition-colors mr-2 cursor-pointer w-5 h-5' />
                            )}
                        </Input>
                        {errors?.password?.type && <InputError type={errors.password.type} field='password' />}

                        <div className="flex justify-center items-center w-full mt-6">
                            <Button className="w-full text-typography-200" error={dataError} success={dataSuccess} disabled={disabled || isSubmitting || isPasskeyLoading} type='submit'>Entrar</Button>
                        </div>

                        {supportsPasskey && (
                            <>
                                <div className="relative my-4 flex items-center justify-center">
                                    <div className="border-t border-surface-300 w-full" />
                                    <span className="bg-surface-200 md:bg-surface-100 px-3 text-[11px] font-semibold text-typography-400 uppercase tracking-wider absolute">
                                        ou
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handlePasskeyLogin}
                                    disabled={isPasskeyLoading || disabled}
                                    className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-surface-100 hover:bg-surface-300 border border-surface-300 text-typography-800 font-semibold text-xs sm:text-sm transition-all shadow-xs active:scale-98 cursor-pointer disabled:opacity-50"
                                >
                                    {isPasskeyLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin text-primary-200" />
                                            <span>Validando biometria...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Fingerprint className="w-5 h-5 text-primary-200 shrink-0" />
                                            <span>Entrar com Chave de Acesso / Biometria</span>
                                        </>
                                    )}
                                </button>
                            </>
                        )}

                        <div className="flex flex-col gap-2 mt-6 pt-4 border-t border-surface-300/60 text-center">
                            <Link href={'/forgot-password'} className='text-primary-200 hover:underline text-sm font-medium'>
                                Esqueci minha senha
                            </Link>
                            <Link href={'/cadastro'} className='text-typography-600 hover:text-primary-200 text-sm font-medium'>
                                Não tem uma conta? <span className="text-primary-200 font-semibold underline">Criar nova conta</span>
                            </Link>
                        </div>
                    </div>
                </FormStyle>
            ) : (
                <Spiner />
            )}
        </>
    )
}