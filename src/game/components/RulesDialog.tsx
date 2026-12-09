import { useRef, useState } from 'react'
import type { Ref } from 'react'
import {
  ArrowLeft, ArrowRight, Building2, Cherry, ClipboardCheck,
  Dices, Flag, Repeat2, Scale, Trophy, X,
} from 'lucide-react'
import { auctionStepFor } from '../economy'
import { playGameSound } from '../game-sound'
import { dietFeeFor, maxDietAttempts, startBonusFor } from '../party-data'
import type { CardSet } from '../party-data'
import { balanceMultiplier, monopolyMultiplier } from '../scoring'
import { casinoWinChance } from '../turn'
import { ArcadeBurst } from './ArcadeBurst'
import '../../styles/rules.css'

const format = new Intl.NumberFormat('ru')

function ruleSlides(set: CardSet) {
  return [
    {
      title: 'Цель игры',
      icon: Flag,
      color: 'berry',
      stat: 'Города + кислинки',
      points: [
        'Выполняйте задания, зарабатывайте кислинки и покупайте города. Побеждает команда с наибольшим итоговым счётом.',
        'До старта ведущий выбирает набор игр и КТД с наградами и задаёт команды, имена и фишки.',
      ],
    },
    {
      title: 'Ход команды',
      icon: Dices,
      color: 'violet',
      stat: `+${format.format(startBonusFor(set))} кислинок за «Вперёд!»`,
      points: [
        'Команды ходят по очереди. Ведущий выставляет выпавшие грани двух кубиков, а фишка идёт на их сумму.',
        'За попадание на «Вперёд!» или проход через него начисляется бонус. При обычном дубле разыграйте клетку, затем ходит та же команда.',
      ],
    },
    {
      title: 'Покупка и аукцион',
      icon: Building2,
      color: 'mint',
      stat: `Шаг аукциона · ${format.format(auctionStepFor(set))} кислинок`,
      points: [
        'На свободной клетке можно купить город за указанную цену. Цены зависят от набора карточек и растут по ходу движения.',
        'При отказе другие команды могут торговаться. Торги начинаются с цены города. Ставку можно повысить на один или несколько шагов.',
      ],
    },
    {
      title: 'Выкуп города',
      icon: Repeat2,
      color: 'peach',
      stat: '×2 от последней цены',
      points: [
        'Попав на чужой город, команда может выкупить его за двойную сумму последней сделки. Кислинки получает прежний владелец.',
        'После каждой сделки цена следующего выкупа снова удваивается. Выкуп можно пропустить.',
      ],
    },
    {
      title: 'Игры, КТД и случайности',
      icon: ClipboardCheck,
      color: 'berry',
      stat: 'Карточки без повторов до конца пула',
      points: [
        'Игру или КТД передают одному участнику команды по ссылке или QR-коду. Ведущий может заменить КТД на игру и обратно.',
        'Ведущий отмечает результат. За полное выполнение начисляется награда карточки, за частичное — сумма от ведущего. При невыполнении награда равна нулю.',
        'Карточка уходит из пула после фиксации результата. Пустой пул пополняется целиком. «(Не)приятности» могут менять баланс или отправлять фишку на другую клетку.',
      ],
    },
    {
      title: 'На диете',
      icon: Scale,
      color: 'violet',
      stat: `Выход · ${format.format(dietFeeFor(set))} кислинок`,
      points: [
        '«Пора худеть!» отправляет фишку на «Диету» и завершает ход. Обычное попадание на «Диету» безопасно.',
        `Есть ${maxDietAttempts} попытки выбросить дубль для бесплатного выхода. После неудачи ход переходит дальше, а на последней попытке плата списывается автоматически и фишка идёт на сумму броска.`,
        'Заплатить и пойти можно в любую свою очередь на «Диете». Баланс может уйти в минус. После выхода и розыгрыша клетки ходит следующая команда.',
      ],
    },
    {
      title: 'Казино «Лудка»',
      icon: Cherry,
      color: 'peach',
      stat: `${format.format(casinoWinChance * 100)}% шанс выигрыша`,
      points: [
        'Команда может поставить кислинки в пределах своего баланса или пропустить казино.',
        'Три одинаковых символа прибавляют к балансу сумму ставки. При проигрыше ставка списывается.',
      ],
    },
    {
      title: 'Итоги партии',
      icon: Trophy,
      color: 'mint',
      stat: `Цены городов + ${format.format(balanceMultiplier)} × баланс`,
      points: [
        `Считаются базовые цены купленных городов. Если собран полный цвет, очки за каждый город этого цвета умножаются на ${format.format(monopolyMultiplier)}.`,
        'Откройте «Очки команд» в меню, чтобы показать победителя. При равном максимальном счёте победу делят все лидеры.',
        'Из меню можно отменить последний ход. Партия сохраняется после перезагрузки.',
      ],
    },
  ]
}

export function RulesDialog({ cardSet, dialogRef, onClose }: {
  cardSet: CardSet
  dialogRef: Ref<HTMLDialogElement>
  onClose: () => void
}) {
  const [page, setPage] = useState({ index: 0, direction: 'forward' })
  const stage = useRef<HTMLDivElement>(null)
  const slides = ruleSlides(cardSet)
  const slide = slides[page.index]
  const { icon: Icon } = slide
  const last = slides.length - 1

  function goTo(index: number) {
    if (index < 0 || index > last || index === page.index) return
    playGameSound('dice')
    if (stage.current) stage.current.scrollTop = 0
    setPage({ index, direction: index > page.index ? 'forward' : 'back' })
  }

  return (
    <dialog ref={dialogRef} className="turn-panel rules-dialog" aria-labelledby="rules-title"
      onClose={() => {
        setPage({ index: 0, direction: 'forward' })
        onClose()
      }}
      onKeyDown={event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        const index = event.key === 'ArrowRight' ? page.index + 1
          : event.key === 'ArrowLeft' ? page.index - 1
          : event.key === 'Home' ? 0
          : event.key === 'End' ? last : null
        if (index === null) return
        event.preventDefault()
        goTo(index)
      }}>
      <header className="turn-heading">
        <h2 id="rules-title">Правила игры</h2>
        <button type="button" className="session-button secondary turn-dismiss" aria-label="Закрыть правила"
          onClick={event => event.currentTarget.closest('dialog')?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div ref={stage} className="rules-stage" aria-live="polite">
        <section key={page.index} className="rules-slide" data-color={slide.color} data-direction={page.direction}
          aria-labelledby="rule-slide-title">
          <div className="rules-hero">
            <span className="rules-burst"><ArcadeBurst count={24} /></span>
            <span className="rules-emblem"><Icon aria-hidden="true" /></span>
            <span className="rules-stat">{slide.stat}</span>
          </div>
          <div className="rules-copy">
            <h3 id="rule-slide-title">{slide.title}</h3>
            <ul>{slide.points.map(point => <li key={point}>{point}</li>)}</ul>
          </div>
        </section>
      </div>
      <nav className="rules-nav" aria-label="Навигация по правилам">
        <div className="rules-pager">
          {slides.map(({ title }, index) => (
            <button type="button" key={title} aria-label={title} aria-current={page.index === index ? 'step' : undefined}
              onClick={() => goTo(index)} />
          ))}
        </div>
        <div className="rules-actions">
          <button type="button" className="session-button secondary" disabled={page.index === 0} onClick={() => goTo(page.index - 1)}>
            <ArrowLeft size={17} aria-hidden="true" />Назад
          </button>
          <span className="rules-counter" aria-label={`Слайд ${page.index + 1} из ${slides.length}`}>{page.index + 1} / {slides.length}</span>
          <button type="button" className="session-button primary" onClick={event => {
            if (page.index === last) event.currentTarget.closest('dialog')?.close()
            else goTo(page.index + 1)
          }}>
            {page.index === last ? 'К игре' : 'Дальше'}<ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </nav>
    </dialog>
  )
}
