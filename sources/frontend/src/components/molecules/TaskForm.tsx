import { faPlus } from '@fortawesome/free-solid-svg-icons'
import { useState, type FormEvent } from 'react'
import { DESCRIPCION_MAX, TITULO_MAX, type CreateTaskInput } from '../../types'
import { Button } from '../atoms/Button'
import { Icon } from '../atoms/Icon'
import { Input } from '../atoms/Input'
import { TextArea } from '../atoms/TextArea'

// null = creada; string = error de validación a mostrar junto al formulario.
type Props = { onCreate: (input: CreateTaskInput) => Promise<string | null | undefined> }

export function TaskForm({ onCreate }: Props) {
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [touched, setTouched] = useState(false)
  const [sending, setSending] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const tituloLength = titulo.trim().length
  const tituloError =
    tituloLength === 0 ? 'El título es obligatorio.' : tituloLength > TITULO_MAX ? `Máximo ${TITULO_MAX} caracteres.` : null
  const descripcionError = descripcion.length > DESCRIPCION_MAX ? `Máximo ${DESCRIPCION_MAX} caracteres.` : null
  const valid = !tituloError && !descripcionError

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!valid || sending) return
    setSending(true)
    setServerError(null)
    const result = await onCreate({ titulo, descripcion })
    setSending(false)
    if (result === null) {
      // Solo se limpia si se creó; ante error se conserva lo escrito.
      setTitulo('')
      setDescripcion('')
      setTouched(false)
    } else if (result) {
      setServerError(result)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition-shadow duration-300 focus-within:shadow-md focus-within:ring-indigo-200 sm:p-5">
      <div>
        <label htmlFor="titulo" className="mb-1.5 block text-sm font-semibold text-slate-800">
          Nueva tarea
        </label>
        <Input
          id="titulo"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          onBlur={() => titulo && setTouched(true)}
          placeholder="¿Qué necesitas hacer?"
          invalid={touched && !!tituloError}
          autoComplete="off"
        />
        <FieldHint error={touched ? tituloError : null} count={tituloLength} max={TITULO_MAX} />
      </div>
      <div>
        <TextArea
          id="descripcion"
          aria-label="Descripción (opcional)"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Descripción (opcional)"
          rows={2}
          invalid={!!descripcionError}
        />
        <FieldHint error={descripcionError} count={descripcion.length} max={DESCRIPCION_MAX} />
      </div>
      {serverError && (
        <p role="alert" className="animate-slide-down text-sm text-rose-600">
          {serverError}
        </p>
      )}
      <Button type="submit" disabled={sending || (touched && !valid)} className="w-full sm:w-auto sm:self-end">
        <Icon icon={faPlus} />
        {sending ? 'Creando…' : 'Crear tarea'}
      </Button>
    </form>
  )
}

function FieldHint({ error, count, max }: { error: string | null; count: number; max: number }) {
  return (
    <div className="mt-1 flex justify-between text-xs">
      <span className="text-rose-600">{error}</span>
      <span className={count > max ? 'text-rose-600' : 'text-slate-500'}>
        {count}/{max}
      </span>
    </div>
  )
}
