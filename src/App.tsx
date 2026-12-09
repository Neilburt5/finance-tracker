import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { TabBar } from './components/TabBar';
import { UpdatePrompt } from './components/UpdatePrompt';
import { AccountForm } from './pages/AccountForm';
import { ApplePayImport } from './pages/ApplePayImport';
import { Home } from './pages/Home';
import { InvestmentForm } from './pages/InvestmentForm';
import { Movements } from './pages/Movements';
import { Settings } from './pages/Settings';
import { SubscriptionForm } from './pages/SubscriptionForm';
import { Subscriptions } from './pages/Subscriptions';
import { TransactionForm } from './pages/TransactionForm';
import { Wealth } from './pages/Wealth';

const TAB_ROUTES = ['/', '/movimientos', '/suscripciones', '/patrimonio'];

function Shell() {
  const { pathname } = useLocation();
  const showTabs = TAB_ROUTES.includes(pathname);
  return (
    <>
      <main className={`app ${showTabs ? 'with-tabs' : ''}`}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movimientos" element={<Movements />} />
          <Route path="/nuevo" element={<TransactionForm />} />
          <Route path="/movimiento/:id" element={<TransactionForm />} />
          <Route path="/suscripciones" element={<Subscriptions />} />
          <Route path="/suscripcion/nueva" element={<SubscriptionForm />} />
          <Route path="/suscripcion/:id" element={<SubscriptionForm />} />
          <Route path="/patrimonio" element={<Wealth />} />
          <Route path="/cuenta/nueva" element={<AccountForm />} />
          <Route path="/cuenta/:id" element={<AccountForm />} />
          <Route path="/inversion/nueva" element={<InvestmentForm />} />
          <Route path="/inversion/:id" element={<InvestmentForm />} />
          <Route path="/ajustes" element={<Settings />} />
          <Route path="/apple-pay" element={<ApplePayImport />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {showTabs && <TabBar />}
      <UpdatePrompt />
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
