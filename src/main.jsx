import { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Si algo falla al dibujar la pantalla, en lugar de quedar en blanco
// se muestra un aviso con un botón para recargar. Los datos guardados no se pierden.
class SiFalla extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error(error, info) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl text-center">
          <div className="text-4xl mb-2">⚠️</div>
          <h2 className="font-extrabold text-slate-800 mb-2">Algo salió mal en esta pantalla</h2>
          <p className="text-sm text-slate-500 mb-5">Los cobros ya guardados no se perdieron. Pulsa «Recargar» para continuar. Si vuelve a pasar, avisa a Dirección.</p>
          <button onClick={() => location.reload()} className="w-full bg-brand-700 hover:bg-brand-800 text-white font-bold rounded-xl py-3">Recargar</button>
          <p className="text-[10px] text-slate-300 mt-4 break-words">{String(this.state.error?.message || this.state.error)}</p>
        </div>
      </div>
    )
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SiFalla><App /></SiFalla>
  </StrictMode>,
)
