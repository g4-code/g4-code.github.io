import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CoachPage } from '@/pages/CoachPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { LigaPage } from '@/pages/LigaPage.tsx'
import { RegistroPage } from '@/pages/RegistroPage.tsx'

const basename =
  import.meta.env.BASE_URL === '/' ? undefined : import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/ligabb" element={<LigaPage />} />
        <Route path="/registroligabb" element={<RegistroPage />} />
        <Route path="/coach" element={<CoachPage />} />
        <Route path="*" element={<Navigate to="/ligabb" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
