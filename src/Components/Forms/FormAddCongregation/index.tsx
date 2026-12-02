import * as yup from 'yup'

import { buttonDisabled, errorFormSend, successFormSend } from '@/atoms/atom'
import Button from '@/Components/Button'
import CardCongregation from '@/Components/CardCongregation'
import CheckboxUnique from '@/Components/CheckBoxUnique'
import Input from '@/Components/Input'
import InputError from '@/Components/InputError'
import { useCongregationContext } from '@/context/CongregationContext'
import { CongregationTypeEnum } from '@/types/types'
import { yupResolver } from '@hookform/resolvers/yup'
import { useAtomValue } from 'jotai'
import {
    Building2,
    CheckCircle2,
    Compass,
    Hash,
    ImagePlus,
    MapPin,
    PlusCircle,
    Trash2,
} from 'lucide-react'
import Router from 'next/router'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import FormStyle from '../FormStyle'
import { FormValues } from './types'

export default function FormAddCongregation() {
    const {
        createCongregation,
        uploadedFile,
        setUploadedFile,
        showCongregationCreated,
        setShowCongregationCreated,
        congregationCreated,
    } = useCongregationContext()

    const dataSuccess = useAtomValue(successFormSend)
    const dataError = useAtomValue(errorFormSend)
    const disabled = useAtomValue(buttonDisabled)

    const [congregationTypeCheckboxSelected, setCongregationTypeCheckboxSelected] =
        useState<CongregationTypeEnum>(CongregationTypeEnum.SYSTEM)
    const optionsCheckboxCongregationType = useState<string[]>(
        Object.values(CongregationTypeEnum)
    )
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    useEffect(() => {
        setShowCongregationCreated(false)
        setUploadedFile(null)
    }, [setShowCongregationCreated, setUploadedFile])

    useEffect(() => {
        if (!uploadedFile) {
            setPreviewUrl(null)
            return
        }
        const objectUrl = URL.createObjectURL(uploadedFile)
        setPreviewUrl(objectUrl)
        return () => URL.revokeObjectURL(objectUrl)
    }, [uploadedFile])

    const esquemaValidacao = yup.object({
        name: yup.string().required(),
        number: yup.string().required(),
        circuit: yup.string().required(),
        city: yup.string().required(),
    })

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm({
        defaultValues: {
            name: '',
            number: '',
            circuit: '',
            city: '',
        },
        resolver: yupResolver(esquemaValidacao),
    })

    function onSubmit(data: FormValues) {
        const payload = {
            name: data.name ?? '',
            number: data.number ?? '',
            circuit: data.circuit ?? '',
            city: data.city ?? '',
        }
        toast
            .promise(createCongregation(payload), {
                pending: 'Criando nova congregação...',
            })
            .catch((err) => {
                console.log(err)
            })
    }

    function handleSelectedFile(file: File | null) {
        if (!file) {
            setUploadedFile(null)
            return
        }
        if (!file.type.startsWith('image/')) {
            toast.error('Selecione um arquivo de imagem válido.')
            return
        }
        setUploadedFile(file)
    }

    function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
        handleSelectedFile(event.target.files?.[0] ?? null)
    }

    function handleDrop(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault()
        setIsDragging(false)
        const file = event.dataTransfer.files?.[0] ?? null
        handleSelectedFile(file)
    }

    function clearSelectedFile() {
        setUploadedFile(null)
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    function onError() {
        toast.error('Aconteceu algum erro! Confira todos os campos.')
    }

    const handleCheckboxCongregationType = (selectedItems: string) => {
        switch (selectedItems) {
            case 'auxiliary':
                setCongregationTypeCheckboxSelected(CongregationTypeEnum.AUXILIARY)
                break
            default:
                setCongregationTypeCheckboxSelected(CongregationTypeEnum.SYSTEM)
                break
        }
    }

    function handleCreateAnother() {
        reset()
        clearSelectedFile()
        setShowCongregationCreated(false)
    }

    return !showCongregationCreated ? (
        <section className="flex w-full justify-center items-center">
            <FormStyle onSubmit={handleSubmit(onSubmit, onError)}>
                <div className="w-full flex flex-col gap-5">
                    {/* Cabeçalho do Formulário */}
                    <div className="flex items-center gap-3 pb-4 border-b border-surface-300/80">
                        <div className="w-10 h-10 rounded-xl bg-primary-200/15 text-primary-200 flex items-center justify-center shrink-0">
                            <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-typography-900 dark:text-typography-100">
                                Dados da Congregação
                            </h2>
                            <p className="text-xs text-typography-500">
                                Preencha os campos obrigatórios para registrar a congregação.
                            </p>
                        </div>
                    </div>

                    {/* Grid de Campos */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                        <div>
                            <label className="flex items-center gap-1.5 text-xs font-semibold text-typography-600 uppercase tracking-wider">
                                <Building2 className="w-3.5 h-3.5 text-primary-200" />
                                Nome da Congregação
                            </label>
                            <Input
                                type="text"
                                placeholder="Ex: Parque das Flores"
                                registro={{
                                    ...register('name', { required: 'Campo obrigatório' }),
                                }}
                                invalid={errors?.name?.message ? 'invalido' : ''}
                            />
                            {errors?.name?.type && (
                                <InputError type={errors.name.type} field="name" />
                            )}
                        </div>

                        <div>
                            <label className="flex items-center gap-1.5 text-xs font-semibold text-typography-600 uppercase tracking-wider">
                                <Hash className="w-3.5 h-3.5 text-primary-200" />
                                Número da Congregação
                            </label>
                            <Input
                                type="text"
                                placeholder="Ex: 123456"
                                registro={{
                                    ...register('number', { required: 'Campo obrigatório' }),
                                }}
                                invalid={errors?.number?.message ? 'invalido' : ''}
                            />
                            {errors?.number?.type && (
                                <InputError type={errors.number.type} field="number" />
                            )}
                        </div>

                        <div>
                            <label className="flex items-center gap-1.5 text-xs font-semibold text-typography-600 uppercase tracking-wider">
                                <MapPin className="w-3.5 h-3.5 text-primary-200" />
                                Cidade
                            </label>
                            <Input
                                type="text"
                                placeholder="Ex: São Paulo - SP"
                                registro={{
                                    ...register('city', { required: 'Campo obrigatório' }),
                                }}
                                invalid={errors?.city?.message ? 'invalido' : ''}
                            />
                            {errors?.city?.type && (
                                <InputError type={errors.city.type} field="city" />
                            )}
                        </div>

                        <div>
                            <label className="flex items-center gap-1.5 text-xs font-semibold text-typography-600 uppercase tracking-wider">
                                <Compass className="w-3.5 h-3.5 text-primary-200" />
                                Circuito
                            </label>
                            <Input
                                type="text"
                                placeholder="Ex: SP-01"
                                registro={{
                                    ...register('circuit', { required: 'Campo obrigatório' }),
                                }}
                                invalid={errors?.circuit?.message ? 'invalido' : ''}
                            />
                            {errors?.circuit?.type && (
                                <InputError type={errors.circuit.type} field="circuit" />
                            )}
                        </div>
                    </div>

                    {/* Tipo */}
                    <div className="border border-surface-300/80 rounded-2xl bg-surface-200/20 p-4">
                        <CheckboxUnique
                            visibleLabel
                            checked={congregationTypeCheckboxSelected}
                            label="Tipo"
                            options={optionsCheckboxCongregationType[0]}
                            handleCheckboxChange={(selectedItems) =>
                                handleCheckboxCongregationType(selectedItems)
                            }
                        />
                    </div>

                    {/* Upload de Imagem com Preview */}
                    <div>
                        <label className="text-xs font-semibold text-typography-600 uppercase tracking-wider mb-2 block">
                            Imagem da Congregação (opcional)
                        </label>

                        {!previewUrl ? (
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => {
                                    e.preventDefault()
                                    setIsDragging(true)
                                }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={handleDrop}
                                className={`flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
                                    isDragging
                                        ? 'border-primary-200 bg-primary-200/10'
                                        : 'border-surface-300 bg-surface-200/20 hover:border-primary-200/60 hover:bg-surface-200/40'
                                }`}
                            >
                                <div className="w-11 h-11 rounded-xl bg-primary-200/10 text-primary-200 flex items-center justify-center">
                                    <ImagePlus className="w-5 h-5" />
                                </div>
                                <div className="text-center">
                                    <p className="text-sm font-semibold text-typography-800 dark:text-typography-200">
                                        Clique para enviar ou arraste a imagem
                                    </p>
                                    <p className="text-xs text-typography-500 mt-0.5">
                                        PNG, JPG ou WEBP para identificar o Salão do Reino
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col sm:flex-row items-center gap-4 p-3 rounded-2xl border border-surface-300 bg-surface-200/20">
                                <img
                                    src={previewUrl}
                                    alt="Pré-visualização da congregação"
                                    className="w-full sm:w-32 h-24 object-cover rounded-xl border border-surface-300/70"
                                />
                                <div className="flex-1 min-w-0 w-full">
                                    <p className="text-sm font-semibold text-typography-800 dark:text-typography-200 truncate">
                                        {uploadedFile?.name}
                                    </p>
                                    <p className="text-xs text-typography-500 mt-0.5">
                                        {uploadedFile
                                            ? `${(uploadedFile.size / 1024).toFixed(1)} KB`
                                            : ''}
                                    </p>
                                    <div className="flex items-center gap-3 mt-3">
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="text-xs font-semibold text-primary-200 hover:underline cursor-pointer"
                                        >
                                            Trocar imagem
                                        </button>
                                        <button
                                            type="button"
                                            onClick={clearSelectedFile}
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:underline cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            Remover
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            name="image"
                            id="image-congregation"
                            className="hidden"
                            onChange={handleUpload}
                        />
                    </div>

                    {/* Ações */}
                    <div className="flex flex-col-reverse sm:flex-row justify-end items-center gap-3 pt-2 border-t border-surface-300/80">
                        <Button
                            type="button"
                            outline
                            className="w-full sm:w-auto"
                            onClick={() => Router.push('/congregacoes')}
                        >
                            Cancelar
                        </Button>
                        <Button
                            className="w-full sm:w-auto text-white"
                            disabled={disabled}
                            success={dataSuccess}
                            error={dataError}
                            type="submit"
                        >
                            <PlusCircle className="w-4 h-4" />
                            <span>Criar Congregação</span>
                        </Button>
                    </div>
                </div>
            </FormStyle>
        </section>
    ) : (
        <section className="flex flex-col justify-center items-center w-full max-w-md mx-auto bg-surface-100 border border-surface-300 rounded-2xl p-6 sm:p-8 shadow-sm gap-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
                <h2 className="text-lg font-bold text-typography-900 dark:text-typography-100">
                    Congregação criada com sucesso!
                </h2>
                <p className="text-xs sm:text-sm text-typography-500 mt-1">
                    A nova congregação já está disponível no sistema.
                </p>
            </div>

            {congregationCreated && (
                <ul className="w-full flex justify-center">
                    <CardCongregation
                        id={congregationCreated.id}
                        name={congregationCreated.name}
                        number={congregationCreated.number}
                        circuit={congregationCreated.circuit}
                        city={congregationCreated.city}
                        image_url={congregationCreated.image_url ?? ''}
                        type={congregationCreated.type}
                    />
                </ul>
            )}

            <div className="flex flex-col sm:flex-row w-full gap-3 pt-2">
                <Button
                    type="button"
                    outline
                    className="w-full"
                    onClick={handleCreateAnother}
                >
                    Adicionar outra
                </Button>
                <Button
                    type="button"
                    className="w-full text-white"
                    onClick={() => Router.push('/congregacoes')}
                >
                    Ver congregações
                </Button>
            </div>
        </section>
    )
}
