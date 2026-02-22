import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AuthRouteForSetup({ children }: { children: React.ReactNode }) {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    // Se não estiver logado, nem acessa setup, manda pra login
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // A lógica de já ter bio arrumada e mandar pro dashboard já está no useEffect do própio Setup.tsx
    return <>{children}</>;
}
