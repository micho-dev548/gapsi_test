import { faListCheck } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

// Esqueleto inicial: confirma que Tailwind y Font Awesome están cargados.
export default function App() {
  return (
    <main className="min-h-screen grid place-items-center bg-slate-100">
      <h1 className="text-3xl font-bold text-slate-800">
        <FontAwesomeIcon icon={faListCheck} className="mr-3 text-indigo-600" />
        Task Manager
      </h1>
    </main>
  )
}
