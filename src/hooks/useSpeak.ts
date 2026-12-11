import { useCallback, useEffect, useState } from 'react'
import { englishVoices, speak, speechSupported, stopSpeaking } from '../lib/speech'
import { useSettings } from './useSettings'

/** Pronuncia texto en inglés con la voz y velocidad de los ajustes. */
export function useSpeak() {
  const { voiceURI, rate } = useSettings()
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    void englishVoices()
    return () => stopSpeaking()
  }, [])

  const say = useCallback(
    (text: string, opts: { slow?: boolean } = {}) => {
      setSpeaking(true)
      speak(text, {
        voiceURI,
        rate: opts.slow ? Math.max(0.5, rate * 0.65) : rate,
        onEnd: () => setSpeaking(false),
      })
    },
    [voiceURI, rate],
  )

  return { say, speaking, supported: speechSupported() }
}
