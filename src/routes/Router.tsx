import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedLayout from '@/components/Layout/ProtectedLayout'
import Login from '@/pages/Authentication/Login'
import Dashboard from '@/pages/Protected/Dashboard'
import Employees from '@/pages/Protected/Employees'
import Users from '@/pages/Protected/Users'
import { useAuth } from '@/context/AuthContext'
import { Flex, Spinner } from '@chakra-ui/react'

function AdminRoute() {
    const { isAdmin, loading } = useAuth()
    if (loading) return <Flex minH='40vh' align='center' justify='center'><Spinner /></Flex>
    return isAdmin ? <Users /> : <Navigate to='/dashboard' replace />
}
function LoginRoute() {
    const { session, loading } = useAuth()
    if (loading) return <Flex minH='100vh' align='center' justify='center'><Spinner /></Flex>
    return session ? <Navigate to='/dashboard' replace /> : <Login />
}
export default function Router() {
    return <BrowserRouter><Routes>
        <Route path='/' element={<Navigate to='/dashboard' replace />} />
        <Route path='/login' element={<LoginRoute />} />
        <Route element={<ProtectedLayout />}>
            <Route path='/dashboard' element={<Dashboard />} />
            <Route path='/employees' element={<Employees />} />
            <Route path='/users' element={<AdminRoute />} />
        </Route>
        <Route path='*' element={<Navigate to='/dashboard' replace />} />
    </Routes></BrowserRouter>
}
