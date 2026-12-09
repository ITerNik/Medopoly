import '../../styles/menu.css'

export function GameMenu({ onRestart }: { onRestart: () => void }) {
  return (
    <header className="game-toolbar">
      <button type="button" className="menu-trigger" popoverTarget="game-menu">Меню</button>
      <div id="game-menu" className="game-menu" popover="auto">
        <button type="button" popoverTarget="game-menu" popoverTargetAction="hide" onClick={onRestart}>
          Начать заново
        </button>
      </div>
    </header>
  )
}
