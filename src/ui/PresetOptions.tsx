import type { Kind } from '../engine/model'
import { presets } from '../engine/presets'

export function PresetOptions({ kind }: { kind: Kind }) {
  return (
    <optgroup label="Presets">
      {presets[kind].map((preset, index) => (
        <option key={preset.name} value={'p-' + index}>
          {index + 1}. {preset.name} · {preset.difficulty}
        </option>
      ))}
    </optgroup>
  )
}
