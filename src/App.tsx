import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { EffortCategoryProvider } from './contexts/EffortCategoryContext'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import SeasonPlanPage from './features/season-plan/SeasonPlanPage'
import WorkoutBuilderPage from './features/workout-builder/WorkoutBuilderPage'
import QuadViewPage from './features/quad-view/QuadViewPage'
import SettingsPage from './features/settings/SettingsPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00263E]" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00263E]" />
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/season" replace /> : <LoginPage />}
      />
      <Route
        element={
          <ProtectedRoute>
            <EffortCategoryProvider>
              <Layout />
            </EffortCategoryProvider>
          </ProtectedRoute>
        }
      >
        <Route path="/season" element={<SeasonPlanPage />} />
        <Route path="/workout" element={<WorkoutBuilderPage />} />
        <Route path="/quad" element={<QuadViewPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/season" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
