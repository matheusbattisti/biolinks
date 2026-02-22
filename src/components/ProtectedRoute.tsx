import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute() {
    const { user, profile, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Verifica se o usuário tem um username (que não comece com 'user_') 
    // Ou melhor, nossa lógica no trigger cria o username como 'user_XXXX'. 
    // Vamos forçar o usuário a preencher o Onboarding caso isso ocorra.
    const needsSetup = profile && profile.username.startsWith('user_');

    if (needsSetup) {
        return <Navigate to="/setup" replace />;
    }

    return <Outlet />;
}
