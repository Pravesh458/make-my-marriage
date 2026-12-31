import { Route, Routes } from 'react-router'
import LandingPage from './features/landing/LandingPage.jsx'
import AccountPlaceholder from './pages/AccountPlaceholder.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AccountPlaceholder title="Log in" />} />
      <Route path="/register" element={<AccountPlaceholder title="Create your account" />} />
    </Routes>
  )
}
