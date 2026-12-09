import { renderWinnerMusic } from './winner-music'

const preferenceKey = 'medopoliya:sound'
let enabled = true
try {
  enabled = localStorage.getItem(preferenceKey) !== 'off'
} catch {
  // Sound can still be controlled for this session.
}

interface Cue {
  pitches: number[]
  spacing: number
  length: number
  wave: OscillatorType
  bend?: number
}

const cues = {
  dice: { pitches: [420, 660], spacing: .034, length: .063, wave: 'triangle', bend: .67 },
  jump: { pitches: [370], spacing: 0, length: .14, wave: 'sine', bend: 2.45 },
  landing: { pitches: [195, 520], spacing: .048, length: .115, wave: 'triangle', bend: .62 },
  purchase: { pitches: [587, 784, 988], spacing: .057, length: .17, wave: 'triangle' },
  reward: { pitches: [523, 784], spacing: .072, length: .17, wave: 'sine' },
  spin: { pitches: [220, 277, 330, 440], spacing: .058, length: .11, wave: 'triangle', bend: 1.18 },
  reel: { pitches: [740], spacing: 0, length: .073, wave: 'triangle', bend: .51 },
  miss: { pitches: [349, 233], spacing: .075, length: .13, wave: 'triangle', bend: .86 },
  win: { pitches: [523, 659, 784, 1047, 1319], spacing: .071, length: .18, wave: 'triangle' },
  victory: { pitches: [392, 523, 659, 784, 1047], spacing: .104, length: .24, wave: 'triangle' },
} satisfies Record<string, Cue>

export type GameSound = keyof typeof cues

let context: AudioContext | undefined
let volume: GainNode | undefined
let winnerMusic: Promise<AudioBuffer> | undefined
const audibleGain = .14

export function isSoundEnabled(): boolean {
  return enabled
}

export function setSoundEnabled(value: boolean) {
  enabled = value
  if (volume && context) volume.gain.setValueAtTime(value ? audibleGain : 0, context.currentTime)
  try {
    localStorage.setItem(preferenceKey, value ? 'on' : 'off')
  } catch {
    // The in-memory preference takes effect immediately.
  }
  if (value) playGameSound('dice')
}

function playCue(audio: AudioContext, output: GainNode, cue: Cue) {
  if (!enabled || document.hidden || audio.state !== 'running') return

  const start = audio.currentTime + .006
  cue.pitches.forEach((pitch, index) => {
    const time = start + index * cue.spacing
    const oscillator = audio.createOscillator()
    const envelope = audio.createGain()
    oscillator.type = cue.wave
    oscillator.frequency.setValueAtTime(pitch, time)
    if (cue.bend !== undefined) oscillator.frequency.exponentialRampToValueAtTime(pitch * cue.bend, time + cue.length)
    envelope.gain.setValueAtTime(.001, time)
    envelope.gain.exponentialRampToValueAtTime(.46, time + .009)
    envelope.gain.exponentialRampToValueAtTime(.001, time + cue.length)
    oscillator.connect(envelope).connect(output)
    oscillator.start(time)
    oscillator.stop(time + cue.length + .01)
  })
}

function withGameAudio(play: (audio: AudioContext, output: GainNode) => void) {
  if (!enabled || document.hidden || typeof AudioContext !== 'function') return
  try {
    const audio = context ??= new AudioContext()
    if (!volume) {
      volume = audio.createGain()
      volume.gain.value = audibleGain
      volume.connect(audio.destination)
    }

    const output = volume
    if (audio.state === 'running') play(audio, output)
    else void audio.resume().then(() => {
      if (enabled && !document.hidden) play(audio, output)
    }).catch(() => undefined)
  } catch {
    // Audio availability does not affect the game.
  }
}

export function playGameSound(name: GameSound) {
  withGameAudio((audio, output) => playCue(audio, output, cues[name]))
}

export function startCelebrationMusic(onStart: () => void): () => void {
  let active = true
  let loop: AudioBufferSourceNode | undefined
  const start = (audio: AudioContext, output: GainNode) => {
    winnerMusic ??= renderWinnerMusic()
    void winnerMusic.then(buffer => {
      if (!active || !enabled) return
      loop = audio.createBufferSource()
      loop.buffer = buffer
      loop.loop = true
      loop.connect(output)
      loop.start()
      onStart()
    }).catch(() => undefined)
  }
  withGameAudio(start)
  return () => {
    active = false
    if (loop) {
      loop.stop()
      loop.disconnect()
      loop = undefined
    }
  }
}
