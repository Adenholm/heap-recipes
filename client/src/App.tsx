import '@/App.css'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import Mainpage from '@/pages/mainpage/Mainpage'
import Recipepage from '@/pages/recipepage/Recipepage'

import Header from '@/layout/header/Header'
import Footer from '@/layout/footer/Footer'
import Modal from '@/components/modal/modal'
import AddRecipePage from '@/pages/addRecipepage/AddRecipepage'
import EditRecipePage from '@/pages/editRecipepage/EditRecipePage'
import { ProtectedRoute } from '@/context/auth'
import EditTagsPage from '@/pages/editTagspage/EditTagspage'

function App() {

    return (
        <BrowserRouter>
            <Header />
            <Modal />
            <Routes>
                <Route path='/recipe/:id' element={<Recipepage />} />
                <Route path='/' element={<Mainpage />} />
                <Route
                    path='/add-recipe'
                    element={
                        <ProtectedRoute adminOnly>
                            <AddRecipePage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path='/edit-recipe/:id'
                    element={
                        <ProtectedRoute adminOnly>
                            <EditRecipePage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path='/edit-tags/'
                    element={
                        <ProtectedRoute adminOnly>
                            <EditTagsPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path='*'
                    element={<Navigate to='/' />}
                />
            </Routes>
            <Footer />
        </BrowserRouter>
    )
}

export default App
