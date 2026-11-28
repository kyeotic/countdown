import { For, JSX } from 'solid-js'

const MAX = 5

export default function Rating(props: {
  value: number
  onChange?: (value: number) => void
}): JSX.Element {
  return (
    <div class="flex gap-1">
      <For each={Array.from({ length: MAX }, (_, i) => i + 1)}>
        {(star) => (
          <button
            type="button"
            class={`text-xl ${star <= props.value ? 'text-yellow-400' : 'text-gray-300'}`}
            onclick={() => props.onChange?.(star)}
          >
            ★
          </button>
        )}
      </For>
    </div>
  )
}
