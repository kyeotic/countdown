import { createStore } from 'solid-js/store'

export function useForm<T extends { [K in keyof T]: string | boolean }>(
  initialValue: T,
) {
  const [form, setForm] = createStore<T>(initialValue)

  function resetForm() {
    setForm(initialValue)
  }

  function clearField(field: keyof T) {
    // @ts-expect-error setForm path type is too narrow for generic key
    setForm(field, '')
  }

  const updateField = (field: keyof T) => (event: Event) => {
    const inputElement = event.currentTarget as HTMLInputElement
    if (inputElement.type === 'checkbox') {
      // @ts-expect-error setForm path type is too narrow for generic key
      setForm(field, !!inputElement.checked)
    } else {
      // @ts-expect-error setForm path type is too narrow for generic key
      setForm(field, inputElement.value)
    }
  }

  return { form, updateField, clearField, resetForm }
}
