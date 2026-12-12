import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { runMigrations } from './lib/migrations'
import { ensureSeed } from './lib/seed'

/** Carga cada pantalla solo cuando se abre (archivos más pequeños, inicio más rápido). */
function page<K extends string, P extends object>(load: () => Promise<Record<K, ComponentType<P>>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] }))
}

const Dictation = page(() => import('./pages/Dictation'), 'Dictation')
const Grammar = page(() => import('./pages/Grammar'), 'Grammar')
const GrammarLesson = page(() => import('./pages/GrammarLesson'), 'GrammarLesson')
const GrammarSession = page(() => import('./pages/GrammarSession'), 'GrammarSession')
const PracticeHub = page(() => import('./pages/PracticeHub'), 'PracticeHub')
const LevelTest = page(() => import('./pages/LevelTest'), 'LevelTest')
const LevelTestSession = page(() => import('./pages/LevelTestSession'), 'LevelTestSession')
const Conversation = page(() => import('./pages/Conversation'), 'Conversation')
const ConversationSession = page(() => import('./pages/ConversationSession'), 'ConversationSession')
const ConversationReview = page(() => import('./pages/ConversationReview'), 'ConversationReview')
const Journal = page(() => import('./pages/Journal'), 'Journal')
const Reading = page(() => import('./pages/Reading'), 'Reading')
const ReadingText = page(() => import('./pages/ReadingText'), 'ReadingText')
const Shadowing = page(() => import('./pages/Shadowing'), 'Shadowing')
const ShadowingSession = page(() => import('./pages/ShadowingSession'), 'ShadowingSession')
const DictationSession = page(() => import('./pages/DictationSession'), 'DictationSession')
const Library = page(() => import('./pages/Library'), 'Library')
const Practice = page(() => import('./pages/Practice'), 'Practice')
const PracticeSession = page(() => import('./pages/PracticeSession'), 'PracticeSession')
const Progress = page(() => import('./pages/Progress'), 'Progress')
const Review = page(() => import('./pages/Review'), 'Review')
const ReviewSession = page(() => import('./pages/ReviewSession'), 'ReviewSession')
const Settings = page(() => import('./pages/Settings'), 'Settings')
const Today = page(() => import('./pages/Today'), 'Today')

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    void ensureSeed()
      .then(() => runMigrations())
      .then(() => setReady(true))
  }, [])

  if (!ready) return null

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense fallback={null}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Today />} />
          <Route path="repaso" element={<Review />} />
          <Route path="repaso/sesion" element={<ReviewSession />} />
          <Route path="escritura" element={<Practice />} />
          <Route path="escritura/sesion" element={<PracticeSession />} />
          <Route path="dictado" element={<Dictation />} />
          <Route path="dictado/sesion" element={<DictationSession />} />
          <Route path="gramatica" element={<Grammar />} />
          <Route path="gramatica/repaso" element={<GrammarSession review />} />
          <Route path="gramatica/:id" element={<GrammarLesson />} />
          <Route path="gramatica/:id/practica" element={<GrammarSession />} />
          <Route path="practicar" element={<PracticeHub />} />
          <Route path="hablar" element={<Shadowing />} />
          <Route path="lectura" element={<Reading />} />
          <Route path="conversar" element={<Conversation />} />
          <Route path="conversar/sesion" element={<ConversationSession />} />
          <Route path="conversar/:id" element={<ConversationReview />} />
          <Route path="diario" element={<Journal />} />
          <Route path="nivel" element={<LevelTest />} />
          <Route path="nivel/sesion" element={<LevelTestSession />} />
          <Route path="lectura/:id" element={<ReadingText />} />
          <Route path="hablar/sesion" element={<ShadowingSession />} />
          <Route path="biblioteca" element={<Library />} />
          <Route path="progreso" element={<Progress />} />
          <Route path="ajustes" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
