import { useAuth } from './hooks/useAuth'
import { LoginPage } from './pages/LoginPage'
import { TasksPage } from './pages/TasksPage'

// Sin usuario autenticado solo se muestra el login.
export default function App() {
  const { user, status } = useAuth()
  return status === 'authenticated' && user ? <TasksPage key={user.id} user={user} /> : <LoginPage />
}
