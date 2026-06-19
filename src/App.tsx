import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import SessionForm from './pages/SessionForm';
import Waitlist from './pages/Waitlist';
import Roster from './pages/Roster';
import PaymentFollowup from './pages/PaymentFollowup';
import SignupPage from './pages/SignupPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/signup/:token" element={<SignupPage />} />
          <Route
            path="/*"
            element={
              <Layout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/sessions/new" element={<SessionForm />} />
                  <Route path="/sessions/:id" element={<SessionForm />} />
                  <Route path="/waitlist" element={<Waitlist />} />
                  <Route path="/roster" element={<Roster />} />
                  <Route path="/payment" element={<PaymentFollowup />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
