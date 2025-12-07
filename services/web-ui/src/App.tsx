import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { IssuesPage } from './pages/IssuesPage';
import { IssueDetailPage } from './pages/IssueDetailPage';
import { NewIssuePage } from './pages/NewIssuePage';
import { CharactersPage } from './pages/CharactersPage';
import { NewCharacterPage } from './pages/NewCharacterPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="issues" element={<IssuesPage />} />
        <Route path="issues/new" element={<NewIssuePage />} />
        <Route path="issues/:id" element={<IssueDetailPage />} />
        <Route path="characters" element={<CharactersPage />} />
        <Route path="characters/new" element={<NewCharacterPage />} />
      </Route>
    </Routes>
  );
}

export default App;
