import { useSpeak } from '../hooks/useSpeak'
import { IconSpeaker, IconTurtle } from './icons'
import { IconButton } from './ui'

export function SpeakButton({ text, withSlow = false }: { text: string; withSlow?: boolean }) {
  const { say, speaking, supported } = useSpeak()
  if (!supported) return null
  return (
    <div className="flex gap-2">
      <IconButton label="Escuchar" active={speaking} onClick={() => say(text)}>
        <IconSpeaker />
      </IconButton>
      {withSlow && (
        <IconButton label="Escuchar lento" onClick={() => say(text, { slow: true })}>
          <IconTurtle />
        </IconButton>
      )}
    </div>
  )
}
