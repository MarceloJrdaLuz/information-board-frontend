import * as yup from 'yup'

import { buttonDisabled, errorFormSend, successFormSend } from '@/atoms/atom'
import Button from '@/Components/Button'
import Calendar from '@/Components/Calendar'
import Dropdown from '@/Components/Dropdown'
import Input from '@/Components/Input'
import InputError from '@/Components/InputError'
import { useCongregationContext } from '@/context/CongregationContext'
import { api } from '@/services/api'
import { EndweekDays, ICongregation, MidweekDays } from '@/types/types'
import { yupResolver } from '@hookform/resolvers/yup'
import dayjs from 'dayjs'
import { useAtomValue } from 'jotai'
import { CalendarClock, Trash2 } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import FormStyle from '../FormStyle'
import { FormValues } from './types'

export default function FormUpdateCongregation() {
    const { congregation: congregationUser, updateCongregation, setUploadedFile, uploadedFile, refreshCongregation } = useCongregationContext()
    const [dayMeetingLifeAndMinistary, setDayMeetingLifeAndMinistary] = useState(congregationUser?.dayMeetingLifeAndMinistary)
    const [dayMeetingPublic, setDayMeetingPublic] = useState(congregationUser?.dayMeetingPublic)
    const [scheduleMode, setScheduleMode] = useState<"immediate" | "scheduled">("immediate")
    const [effectiveFrom, setEffectiveFrom] = useState<string>("")

    const dataSuccess = useAtomValue(successFormSend)
    const dataError = useAtomValue(errorFormSend)
    const disabled = useAtomValue(buttonDisabled)

    const esquemaValidacao = yup.object({
        name: yup.string(),
        circuit: yup.string(),
        city: yup.string(),
        address: yup.string().transform((value) => value === "" ? undefined : value),
        latitude: yup
            .string()
            .transform((value) => {
                const trimmed = value?.trim() ?? ""
                return trimmed === "" ? undefined : trimmed
            })
            .nullable()
            .notRequired(),

        longitude: yup
            .string()
            .transform((value) => {
                const trimmed = value?.trim() ?? ""
                return trimmed === "" ? undefined : trimmed
            })
            .nullable()
            .notRequired(),
        hourMeetingLifeAndMinistary: yup.string(),
        hourMeetingPublic: yup.string(),
    })

    const { register, handleSubmit, formState: { errors }, reset } = useForm({
        defaultValues: {
            name: congregationUser?.name ?? "",
            circuit: congregationUser?.circuit ?? "",
            city: congregationUser?.city ?? "",
            latitude: congregationUser?.latitude ?? undefined,
            longitude: congregationUser?.longitude ?? undefined,
            address: congregationUser?.address ?? undefined,
            hourMeetingLifeAndMinistary: congregationUser?.hourMeetingLifeAndMinistary?.slice(0, 5),
            hourMeetingPublic: congregationUser?.hourMeetingPublic?.slice(0, 5),
        }, resolver: yupResolver(esquemaValidacao)
    })

    function onSubmit(data: FormValues) {
        const {
            dayMeetingLifeAndMinistary: dayMeetingLifeAndMinistaryUpdated, hourMeetingLifeAndMinistary, dayMeetingPublic: dayMeetingPublicUpdated,
            hourMeetingPublic, name, city, circuit, address, latitude, longitude
        } = data

        if (scheduleMode === "scheduled") {
            if (!effectiveFrom) {
                toast.error("Informe a data de início da vigência para agendar a mudança.")
                return
            }

            const schedulePromise = (async () => {
                await api.post(`/congregation/${congregationUser?.id}/meeting-schedule-history`, {
                    effectiveFrom,
                    dayMeetingLifeAndMinistary: dayMeetingLifeAndMinistaryUpdated ?? dayMeetingLifeAndMinistary,
                    hourMeetingLifeAndMinistary,
                    dayMeetingPublic: dayMeetingPublicUpdated ?? dayMeetingPublic,
                    hourMeetingPublic,
                })
                // Atualiza também dados gerais da congregação sem sobrescrever dias/horários atuais
                await updateCongregation(congregationUser?.id ?? "", {
                    name,
                    city,
                    circuit,
                    address,
                    latitude,
                    longitude,
                })
                await refreshCongregation()
            })()

            toast.promise(schedulePromise, {
                pending: "Agendando mudança de reunião...",
                success: "Mudança agendada com sucesso!",
                error: "Erro ao agendar mudança de reunião."
            }).then(() => {
                setEffectiveFrom("")
                setScheduleMode("immediate")
            }).catch(err => {
                console.log(err)
            })
            return
        }

        const updateCongregationBody: Partial<ICongregation> = {
            name,
            city,
            circuit,
            address,
            latitude,
            longitude,
            hourMeetingLifeAndMinistary,
            hourMeetingPublic,
            dayMeetingLifeAndMinistary: dayMeetingLifeAndMinistaryUpdated ?? dayMeetingLifeAndMinistary,
            dayMeetingPublic: dayMeetingPublicUpdated ?? dayMeetingPublic,
        }

        toast.promise(updateCongregation(congregationUser?.id ?? "", updateCongregationBody), {
            pending: "Atualizando congregação"
        }).then(() => {
            reset()
        }).catch(err => {
            console.log(err)
        })
    }

    async function handleDeleteHistory(historyId: string) {
        if (!congregationUser?.id) return
        try {
            await api.delete(`/congregation/${congregationUser.id}/meeting-schedule-history/${historyId}`)
            await refreshCongregation()
            toast.success("Vigência removida com sucesso.")
        } catch (err) {
            console.log(err)
            toast.error("Erro ao remover vigência.")
        }
    }

    function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
        setUploadedFile(event.target.files?.[0] ?? null)
    }

    function handleClickLifeAndMinistaryDropdown(option: string) {
        setDayMeetingLifeAndMinistary(option)
    }

    function handleClickPublicDropdown(option: string) {
        setDayMeetingPublic(option)
    }

    function onError(error: any) {
        toast.error('Aconteceu algum erro! Confira todos os campos.')
    }

    return (
        <FormStyle onSubmit={handleSubmit(onSubmit, onError)}>
            <div className="w-full flex flex-col">
                <div className="form-title-modern">{`Atualizar congregação ${congregationUser?.name} (${congregationUser?.number})`}</div>

                    <Input type="text" placeholder="Nome da Congregação" registro={{
                        ...register('name',
                            { required: "Campo obrigatório" })
                    }}
                        invalid={errors?.name?.message ? 'invalido' : ''} />
                    {errors?.name?.type && <InputError type={errors.name.type} field='name' />}

                    <Input type="text" placeholder="Cidade" registro={{
                        ...register('city', { required: "Campo obrigatório" })
                    }}
                        invalid={errors?.city?.message ? 'invalido' : ''} />
                    {errors?.city?.type && <InputError type={errors.city.type} field='city' />}

                    <Input type="text" placeholder="Circuito" registro={{
                        ...register('circuit', { required: "Campo obrigatório" })
                    }}
                        invalid={errors?.circuit?.message ? 'invalido' : ''} />
                    {errors?.circuit?.type && <InputError type={errors.circuit.type} field='circuit' />}

                    <Input type="text" placeholder="Endereço" registro={{
                        ...register('address')
                    }}
                        invalid={errors?.address?.message ? 'invalido' : ''} />
                    {errors?.address?.type && <InputError type={errors.address.type} field='address' />}

                    <Input type="text" placeholder="Latitude" registro={{
                        ...register('latitude')
                    }}
                        invalid={errors?.latitude?.message ? 'invalido' : ''} />
                    {errors?.latitude?.type && <InputError type={errors.latitude.type} field='latitude' />}

                    <Input type="text" placeholder="Longitude" registro={{
                        ...register('longitude')
                    }}
                        invalid={errors?.longitude?.message ? 'invalido' : ''} />
                    {errors?.longitude?.type && <InputError type={errors.longitude.type} field='longitude' />}

                    <div className="my-2">
                        <Dropdown selectedItem={dayMeetingLifeAndMinistary} handleClick={(option) => handleClickLifeAndMinistaryDropdown(option)} options={Object.values(MidweekDays)} title='Dia da reunião do meio de semana' border full textVisible />
                    </div>

                    <Input type="time" placeholder="Horário meio de semana" registro={{
                        ...register('hourMeetingLifeAndMinistary')
                    }}
                        invalid={errors?.hourMeetingLifeAndMinistary?.message ? 'invalido' : ''} />
                    {errors?.hourMeetingLifeAndMinistary?.type && <InputError type={errors.hourMeetingLifeAndMinistary.type} field='hourMeetingLifeAndMinistary' />}

                    <div className="my-2">
                        <Dropdown selectedItem={dayMeetingPublic} handleClick={(option) => handleClickPublicDropdown(option)} options={Object.values(EndweekDays)} title='Dia da reunião do fim de semana' border full textVisible />
                    </div>

                    <Input type="time" placeholder="Horário fim de semana" registro={{
                        ...register('hourMeetingPublic')
                    }}
                        invalid={errors?.hourMeetingPublic?.message ? 'invalido' : ''} />
                    {errors?.hourMeetingPublic?.type && <InputError type={errors.hourMeetingPublic.type} field='hourMeetingPublic' />}

                    {/* Modo de aplicação da mudança de dia/horário */}
                    <div className="my-4 p-4 rounded-2xl border border-surface-300 bg-surface-200/20 flex flex-col gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-typography-600">
                            <CalendarClock className="w-4 h-4 text-primary-200" />
                            <span>Vigência dos dias e horários de reunião</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => setScheduleMode("immediate")}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                    scheduleMode === "immediate"
                                        ? "border-primary-200 bg-primary-200/10 text-primary-200"
                                        : "border-surface-300 bg-surface-100 text-typography-700 hover:bg-surface-200/50"
                                }`}
                            >
                                <p className="text-xs font-bold">Aplicar imediatamente</p>
                                <p className="text-[11px] opacity-80 mt-0.5">
                                    Corrige a configuração atual da congregação.
                                </p>
                            </button>

                            <button
                                type="button"
                                onClick={() => setScheduleMode("scheduled")}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                    scheduleMode === "scheduled"
                                        ? "border-primary-200 bg-primary-200/10 text-primary-200"
                                        : "border-surface-300 bg-surface-100 text-typography-700 hover:bg-surface-200/50"
                                }`}
                            >
                                <p className="text-xs font-bold">Agendar a partir de uma data</p>
                                <p className="text-[11px] opacity-80 mt-0.5">
                                    Mantém o mês atual intacto e aplica na data escolhida.
                                </p>
                            </button>
                        </div>

                        {scheduleMode === "scheduled" && (
                            <div className="mt-1">
                                <Calendar
                                    label="A partir de"
                                    selectedDate={effectiveFrom || null}
                                    handleDateChange={(date) => setEffectiveFrom(date || "")}
                                    placeholder="Selecione a data de início"
                                    isClearable
                                    full
                                />
                            </div>
                        )}

                        {congregationUser?.meetingScheduleHistory && congregationUser.meetingScheduleHistory.length > 0 && (
                            <div className="mt-2 pt-3 border-t border-surface-300/80 flex flex-col gap-2">
                                <span className="text-xs font-semibold text-typography-600">
                                    Mudanças programadas / histórico
                                </span>
                                {congregationUser.meetingScheduleHistory.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-100 border border-surface-300 text-xs"
                                    >
                                        <div className="flex flex-col">
                                            <span className="font-bold text-primary-200">
                                                A partir de {dayjs(item.effectiveFrom).format("DD/MM/YYYY")}
                                            </span>
                                            <span className="text-typography-600">
                                                Meio de semana: {item.dayMeetingLifeAndMinistary || "-"} {item.hourMeetingLifeAndMinistary ? `(${item.hourMeetingLifeAndMinistary.slice(0, 5)})` : ""} • Fim de semana: {item.dayMeetingPublic || "-"} {item.hourMeetingPublic ? `(${item.hourMeetingPublic.slice(0, 5)})` : ""}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteHistory(item.id)}
                                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                                            title="Remover vigência"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {congregationUser?.image_url && (
                        <div className='w-full mb-4 flex flex-col gap-2'>
                            <span className='text-sm font-medium text-typography-700'>Foto Atual</span>
                            <div className="rounded-xl overflow-hidden border border-surface-300 shadow-xs max-w-sm">
                                <Image src={`${congregationUser?.image_url}`} alt="Foto atual da congregação" width={400} height={400} className="w-full h-auto object-cover" />
                            </div>
                        </div>
                    )}

                    {uploadedFile && (
                        <div className="mt-2 mb-4 flex flex-col gap-2">
                            <span className='text-sm font-medium text-typography-700'>Nova foto</span>
                            <div className="rounded-xl overflow-hidden border border-surface-300 shadow-xs max-w-sm">
                                {/* eslint-disable-next-line */}
                                <img src={URL.createObjectURL(uploadedFile)} alt="Uploaded" className="w-full h-auto object-cover" />
                            </div>
                        </div>
                    )}

                    <div className="my-3">
                        <input
                            className="text-sm text-typography-700
                file:mr-4 file:py-2.5 file:px-5
                file:rounded-xl file:border-0
                file:text-sm file:font-semibold file:text-typography-100
                file:bg-primary-200 hover:file:bg-primary-150
                hover:file:cursor-pointer transition-all"
                            type="file"
                            name="image"
                            id="image-congregation"
                            onChange={handleUpload}
                        />
                    </div>

                    <div className="w-full mt-6">
                        <Button className='w-full text-typography-200' error={dataError} success={dataSuccess} disabled={disabled} type='submit'>Atualizar Congregação</Button>
                    </div>
                </div>
            </FormStyle>
    )
}