import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Theme, presetGpnDefault } from '@consta/uikit/Theme'
import { MapPage } from './pages/MapPage'
import { MechanismsPage } from './pages/MechanismsPage'
import 'katex/dist/katex.min.css'
import './styles/app.css'

function App() {
  return (
    <Theme preset={presetGpnDefault} className="app-root">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/mechanisms" element={<MechanismsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </Theme>
  )
}

export default App
