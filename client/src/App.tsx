import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { QuoteDetailPage } from '@/pages/QuoteDetailPage'
import { QuoteFormPage } from '@/pages/QuoteFormPage'
import { QuoteListPage } from '@/pages/QuoteListPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<QuoteListPage />} />
        <Route path="quotes/new" element={<QuoteFormPage />} />
        <Route path="quotes/:id" element={<QuoteDetailPage />} />
        <Route path="quotes/:id/edit" element={<QuoteFormPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
