import type { ChanceFace } from './board-data'

export type RewardCategory = 'tasks' | 'games'
export type CardCategory = Exclude<ChanceFace, 'secret'>

export interface Team {
  name: string
  image: string | null
}

export interface Card {
  title?: string
  text: string
  amount: number
}

export interface EventCard extends Card {
  travel?: 'rival-city' | 'free-city' | 'start' | 'diet'
}

export type Decks = Record<RewardCategory, Card[]>
export interface CardSet { id: string; name: string; decks: Decks; auctionStep?: number; startBonus?: number }
export interface GameConfig { cardSet: CardSet; teams: Team[] }

export const maxTeams = 32
export const maxReward = 1_000_000
export const maxTaskTextLength = 1_200
export const maxTaskTitleLength = 80
export const maxStartBonus = maxReward * 2
export const startCell = 38
export const dietCell = 86
export const goToDietCell = 82
export const maxDietAttempts = 3
export const casinoCell = 92
export const casinoSymbols = ['cherry', 'candy', 'gem', 'star'] as const
export type CasinoSymbol = (typeof casinoSymbols)[number]
export const corners = [
  { id: startCell, label: 'Вперед!' },
  { id: dietCell, label: 'Диета' },
  { id: casinoCell, label: 'Лудка' },
  { id: goToDietCell, label: 'Пора худеть!' },
] as const

const events: { text: string; rewardPercent: number; travel?: EventCard['travel'] }[] = [
  { text: 'Твоя лавка выиграла приз за самый нарядный прилавок на ярмарке.', rewardPercent: 150 },
  { text: 'Соседняя пекарня выкупила остатки твоей глазури для праздничного торта.', rewardPercent: 80 },
  { text: 'Фургон с десертами сломался по дороге на праздник. Оплати ремонт.', rewardPercent: -100 },
  { text: 'Ветер сорвал гирлянды с твоей лавки. Оплати новые украшения.', rewardPercent: -50 },
  { text: 'Гости заказали дополнительную партию пряников. Получи выручку.', rewardPercent: 120 },
  { text: 'На упаковке перепутали адрес. Оплати повторную доставку.', rewardPercent: -60 },
  { text: 'Курьер перепутал адрес. Перейди к ближайшему городу соперника по ходу движения. Если таких городов ещё нет, оплати объезд.',
    rewardPercent: -50, travel: 'rival-city' },
  { text: 'На ярмарке освободилось место. Перейди к ближайшему свободному городу по ходу движения. Если все города заняты, получи компенсацию.',
    rewardPercent: 50, travel: 'free-city' },
  { text: 'Организаторы выдали пропуск на «Вперёд!». Перейди туда и получи бонус за круг.',
    rewardPercent: 0, travel: 'start' },
  { text: 'Ты съел все пробники на дегустации. Отправляйся на «Диету».',
    rewardPercent: 0, travel: 'diet' },
]

function averageCardReward(decks: Decks): number {
  const cards = [...decks.tasks, ...decks.games]
  return cards.reduce((sum, card) => sum + card.amount, 0) / Math.max(1, cards.length)
}

export function startBonusFor(set: CardSet): number {
  return set.startBonus ?? Math.max(20, Math.round(2 * averageCardReward(set.decks)))
}

export function dietFeeFor(set: CardSet): number {
  return Math.max(1, Math.round(averageCardReward(set.decks) / 2))
}

export function isTaskTitle(title: unknown): title is string {
  return typeof title === 'string' && title.trim().length > 0 && title.length <= maxTaskTitleLength
}

export function deckFor(decks: Decks, category: CardCategory): readonly EventCard[] {
  if (category !== 'pleasures') return decks[category]

  const averageReward = averageCardReward(decks)
  return events.map(({ text, rewardPercent, travel }) => {
    const magnitude = Math.round(averageReward * Math.abs(rewardPercent) / 100)
    return { text, amount: magnitude === 0 ? 0 : magnitude * Math.sign(rewardPercent), travel }
  })
}

export function newTeam(index: number): Team {
  return { name: `Команда ${index + 1}`, image: null }
}

export const emptyDecks: Decks = {
  tasks: [{ text: '', amount: 100 }],
  games: [{ text: '', amount: 100 }],
}
