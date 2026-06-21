import { InputState } from '@/game/vehicle/VehiclePhysics'

export class InputManager {
  private keys: Set<string> = new Set()
  private gamepad: Gamepad | null = null
  private _onKey: (e: KeyboardEvent) => void
  private _onKeyUp: (e: KeyboardEvent) => void
  private _onGamepad: (e: GamepadEvent) => void
  private _onGamepadDisc: (e: GamepadEvent) => void

  // Callbacks
  onPause?: () => void
  onToggleHUD?: () => void
  onCameraSwitch?: () => void

  constructor() {
    this._onKey = (e) => {
      this.keys.add(e.code)
      if (e.code === 'Escape') { e.preventDefault(); this.onPause?.() }
      if (e.code === 'KeyH')   this.onToggleHUD?.()
      if (e.code === 'KeyC')   this.onCameraSwitch?.()
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault()
    }
    this._onKeyUp = (e) => { this.keys.delete(e.code) }
    this._onGamepad = (e) => { this.gamepad = e.gamepad }
    this._onGamepadDisc = () => { this.gamepad = null }

    window.addEventListener('keydown', this._onKey)
    window.addEventListener('keyup', this._onKeyUp)
    window.addEventListener('gamepadconnected', this._onGamepad)
    window.addEventListener('gamepaddisconnected', this._onGamepadDisc)
  }

  getState(): InputState {
    // Update gamepad
    if (this.gamepad) {
      const gp = navigator.getGamepads()[this.gamepad.index]
      if (gp) {
        const leftX = gp.axes[0]
        const rt = gp.buttons[7]?.value ?? 0    // Right trigger = gas
        const lt = gp.buttons[6]?.value ?? 0    // Left trigger = brake
        const a = gp.buttons[0]?.pressed         // A = gas (alt)
        const b = gp.buttons[1]?.pressed         // B = brake (alt)

        return {
          forward:  rt > 0.1 || (a ?? false),
          backward: lt > 0.1 || (b ?? false),
          brake:    lt > 0.5 || (b ?? false),
          left:     leftX < -0.2,
          right:    leftX > 0.2,
        }
      }
    }

    return {
      forward:  this.keys.has('ArrowUp')    || this.keys.has('KeyW'),
      backward: this.keys.has('ArrowDown')  || this.keys.has('KeyS'),
      left:     this.keys.has('ArrowLeft')  || this.keys.has('KeyA'),
      right:    this.keys.has('ArrowRight') || this.keys.has('KeyD'),
      brake:    this.keys.has('Space'),
    }
  }

  hasAnyInput(): boolean {
    const s = this.getState()
    return s.forward || s.backward || s.left || s.right || s.brake
  }

  dispose() {
    window.removeEventListener('keydown', this._onKey)
    window.removeEventListener('keyup', this._onKeyUp)
    window.removeEventListener('gamepadconnected', this._onGamepad)
    window.removeEventListener('gamepaddisconnected', this._onGamepadDisc)
  }
}
