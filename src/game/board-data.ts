type Edge = 'bottom' | 'left' | 'top' | 'right'
type Stripe = 'berry-peach' | 'orange' | 'berry' | 'peach' | 'mint-peach' | 'peach-violet' | 'violet-mint' | 'berry-violet'

interface TilePosition {
  id: number
  edge: Edge
  slot: number
}

export interface CityTile extends TilePosition {
  kind: 'city'
  label: string
  price: number
  stripe: Stripe
}

export interface ChanceTile extends TilePosition {
  kind: 'chance'
}

export type Tile = CityTile | ChanceTile

type RowCell = [id: number] | [id: number, label: string, price: number, stripe: Stripe]

// Cell order follows the board clockwise from «Вперед!».
const rows: [Edge, RowCell[]][] = [
  ['bottom', [
    [62], [61, 'Кислорецк', 550, 'berry-peach'],
    [60, 'Сладкоград', 550, 'berry-peach'], [59, 'Маршмеллоу-\nСити', 600, 'berry-peach'],
    [58, 'Сирополь', 650, 'orange'], [57],
    [56, 'Зефиропль', 650, 'orange'], [55, 'Пастилово', 700, 'orange'],
  ]],
  ['left', [
    [71], [70, 'Нугаполис', 750, 'berry'],
    [69], [68, 'Бисквитск', 750, 'berry'],
    [67, 'Карамельск', 800, 'peach'], [66],
    [65, 'Тянучкаград', 850, 'peach'], [64, 'Шокотаун', 900, 'peach'],
  ]],
  ['top', [
    [80, 'верхний\nДжемгород', 900, 'mint-peach'], [79, 'Мармеландия', 200, 'mint-peach'],
    [78, 'нижний\nДжемгород', 200, 'mint-peach'], [77],
    [76, 'Ванильск', 250, 'peach-violet'], [75],
    [74, 'Суфлейск', 300, 'peach-violet'], [73, 'Желейный', 350, 'peach-violet'],
  ]],
  ['right', [
    [53], [52, 'Цукатово', 400, 'violet-mint'],
    [51], [50, 'Крендельлэнд', 400, 'violet-mint'],
    [49, 'Пудингград', 450, 'berry-violet'], [48],
    [47], [46, 'Трюфельград', 500, 'berry-violet'],
  ]],
]

export const tiles = rows.flatMap(([edge, cells]) =>
  cells.map((cell, index): Tile => {
    const reverse = edge === 'bottom' || edge === 'left'
    const slot = reverse ? 7 - index : index

    if (cell.length === 1) return { id: cell[0], edge, slot, kind: 'chance' }

    const [id, label, price, stripe] = cell
    return { id, edge, slot, kind: 'city', label, price, stripe }
  }),
)

export const chanceCategories = ['pleasures', 'games', 'tasks'] as const
export type ChanceFace = 'secret' | (typeof chanceCategories)[number]

export const chanceLabels: Record<ChanceFace, string> = {
  secret: 'Случайности',
  pleasures: '(Не)Приятности',
  games: 'Игры',
  tasks: 'КТД',
}

export const owners = [
  { className: 'free', label: 'Свободный город' },
  { className: 'pink', label: 'Розовая команда' },
  { className: 'orange', label: 'Оранжевая команда' },
] as const

export type OwnerIndex = 0 | 1 | 2
export type Owner = (typeof owners)[OwnerIndex]
