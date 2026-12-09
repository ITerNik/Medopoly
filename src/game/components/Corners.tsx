import { CandyOff, CircleArrowRight, Scale, Sofa } from 'lucide-react'

export function Corners() {
  return (
    <>
      <div className="corner go" data-node-id="444:38">
        <CircleArrowRight className="go-arrow" strokeWidth={2.4} aria-hidden="true" />
        <span className="corner-label">Вперед!</span>
      </div>
      <div className="corner diet" data-node-id="444:86">
        <Scale className="diet-icon" aria-hidden="true" />
        <span className="corner-label">Диета</span>
      </div>
      <div className="corner relax" data-node-id="444:92">
        <Sofa className="relax-icon" aria-hidden="true" />
        <span className="corner-label">Релакс</span>
      </div>
      <div className="corner workout" data-node-id="444:82">
        <CandyOff className="workout-icon" aria-hidden="true" />
        <span className="corner-label">Пора худеть!</span>
      </div>
    </>
  )
}
