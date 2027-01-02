import { Route, Routes } from 'react-router'
import LandingPage from './features/landing/LandingPage.jsx'
import LoginPage from './features/login/LoginPage.jsx'
import RegistrationPage from './features/registration/RegistrationPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegistrationPage />} />
    </Routes>
  )
}
