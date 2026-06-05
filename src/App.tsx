import { Routes, Route } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import HomePage from '@/pages/HomePage';
import CaseNewPage from '@/pages/CaseNewPage';
import CaseDetailPage from '@/pages/CaseDetailPage';
import RecordEditPage from '@/pages/RecordEditPage';
import ProcessPage from '@/pages/ProcessPage';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/cases/new" element={<CaseNewPage />} />
        <Route path="/cases/:id" element={<CaseDetailPage />} />
        <Route path="/cases/:id/edit" element={<CaseDetailPage />} />
        <Route path="/record/:id" element={<RecordEditPage />} />
        <Route path="/process" element={<ProcessPage />} />
      </Routes>
    </Layout>
  );
}

export default App;
