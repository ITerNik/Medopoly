const beat = .32
const sampleRate = 22_050
const chords = [
  [48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62],
  [48, 60, 64, 67], [40, 55, 59, 64], [41, 57, 60, 65], [43, 55, 59, 62],
]
const melody = [
  [76, 79, 84, 79, 76, 0, 74, 76],
  [72, 76, 81, 76, 79, 76, 72, 0],
  [77, 81, 84, 81, 77, 0, 76, 74],
  [74, 79, 83, 79, 86, 83, 79, 0],
  [84, 79, 76, 79, 88, 84, 79, 76],
  [83, 79, 76, 71, 76, 79, 0, 76],
  [81, 84, 89, 84, 81, 77, 76, 74],
  [79, 83, 86, 83, 79, 74, 71, 0],
]

export function renderWinnerMusic(): Promise<AudioBuffer> {
  const duration = chords.length * 4 * beat
  const audio = new OfflineAudioContext(1, Math.round(duration * sampleRate), sampleRate)

  function note(pitch: number, time: number, length: number, level: number, wave: OscillatorType) {
    const oscillator = audio.createOscillator()
    const envelope = audio.createGain()
    oscillator.type = wave
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12)
    envelope.gain.setValueAtTime(.001, time)
    envelope.gain.exponentialRampToValueAtTime(level, time + .009)
    envelope.gain.exponentialRampToValueAtTime(.001, time + length)
    oscillator.connect(envelope).connect(audio.destination)
    oscillator.start(time)
    oscillator.stop(time + length)
  }

  chords.forEach(([bass, ...harmony], bar) => {
    const start = bar * 4 * beat
    melody[bar].forEach((pitch, eighth) => {
      if (pitch) note(pitch, start + eighth * beat / 2, beat * .43, .23, 'triangle')
    })
    for (let quarter = 0; quarter < 4; quarter++) {
      const time = start + quarter * beat
      note(bass + (quarter % 2) * 12, time, beat * .74, .18, 'sine')
      harmony.forEach(pitch => note(pitch, time + beat * .48, beat * .42, .075, 'triangle'))
    }
  })

  return audio.startRendering()
}
