import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ensureSeed } from './lib/seed'
import { Dictation } from './pages/Dictation'
import { DictationSession } from './pages/DictationSession'
import { Library } from './pages/Library'
import { Practice } from './pages/Practice'
import { PracticeSession } from './pages/PracticeSession'
import { Progress } from './pages/Progress'
import { Review } from './pages/Review'
import { ReviewSession } from './pages/ReviewSession'
import { Settings } from './pages/Settings'
import { Today } from './pages/Today'

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    void ensureSeed().then(() => setReady(true))
  }, [])

  if (!ready) return null

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Today />} />
          <Route path="repaso" element={<Review />} />
          <Route path="repaso/sesion" element={<ReviewSession />} />
          <Route path="escritura" element={<Practice />} />
          <Route path="escritura/sesion" element={<PracticeSession />} />
          <Route path="dictado" element={<Dictation />} />
          <Route path="dictado/sesion" element={<DictationSession />} />
          <Route path="biblioteca" element={<Library />} />
          <Route path="progreso" element={<Progress />} />
          <Route path="ajustes" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
