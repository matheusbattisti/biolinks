import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthRoute } from './components/AuthRoute';
import { AuthRouteForSetup } from './components/AuthRouteForSetup';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Setup from './pages/Setup';
import Profile from './pages/Profile';

function Home() {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="text-center">
                <h1 className="text-5xl font-extrabold text-gray-900 mb-6">BioLinks</h1>
                <p className="text-xl text-gray-600 mb-8 max-w-lg mx-auto">
                    Sua única página para agrupar todos os seus links e projetos.
                </p>
                <div className="flex justify-center gap-4">
                    <Link
                        to="/login"
                        className="px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 md:text-lg"
                    >
                        Entrar
                    </Link>
                    <Link
                        to="/register"
                        className="px-6 py-3 border border-transparent text-base font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 md:text-lg"
                    >
                        Cadastre-se
                    </Link>
                </div>
            </div>
        </div>
    );
}



function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<Home />} />

                    {/* Rotas Públicas de Auth (redirecionam pro dashboard se logado) */}
                    <Route element={<AuthRoute />}>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                    </Route>

                    {/* Rotas Protegidas (precisam de login) */}
                    <Route element={<ProtectedRoute />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                    </Route>

                    {/* Setup Profile Route - Requires login but handles its own auth checking */}
                    <Route path="/setup" element={
                        <AuthRouteForSetup>
                            <Setup />
                        </AuthRouteForSetup>
                    } />

                    {/* Perfil Público */}
                    <Route path="/:username" element={<Profile />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
