import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function Setup() {
    const { user, profile, refreshProfile } = useAuth();
    const navigate = useNavigate();

    const [username, setUsername] = useState('');
    const [fullName, setFullName] = useState('');
    const [bio, setBio] = useState('');

    const [isChecking, setIsChecking] = useState(false);
    const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Se já tiver perfil arrumado, manda pro dashboard
    useEffect(() => {
        if (profile && !profile.username.startsWith('user_')) {
            navigate('/dashboard', { replace: true });
        }
    }, [profile, navigate]);

    // Debounce para validar o username
    useEffect(() => {
        if (!username) {
            setIsAvailable(null);
            return;
        }

        // Apenas alfanuméricos e underscores permitidos
        const validFormat = /^[a-zA-Z0-9_]+$/.test(username);
        if (!validFormat) {
            setIsAvailable(false);
            return;
        }

        const checkAvailability = async () => {
            setIsChecking(true);

            const { data, error } = await supabase
                .from('profiles')
                .select('username')
                .eq('username', username)
                .neq('id', user?.id) // Ignora o próprio usuário
                .single();

            setIsChecking(false);

            if (error && error.code === 'PGRST116') {
                // Nenhuma linha retornada = usuário disponível
                setIsAvailable(true);
            } else if (data) {
                setIsAvailable(false);
            } else {
                setIsAvailable(null);
            }
        };

        const timerId = setTimeout(() => {
            checkAvailability();
        }, 500);

        return () => clearTimeout(timerId);
    }, [username, user?.id]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAvailable || !user) return;

        setIsSubmitting(true);
        setError(null);

        try {
            const { error: updateError } = await supabase
                .from('profiles')
                .update({
                    username: username.toLowerCase(),
                    full_name: fullName,
                    bio,
                })
                .eq('id', user.id);

            if (updateError) throw updateError;

            await refreshProfile();
            navigate('/dashboard');
        } catch (err: any) {
            setError(err.message || 'Erro ao salvar perfil.');
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                    Bem-vindo! Vamos configurar seu perfil
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Escolha como as pessoas vão te encontrar
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    {error && (
                        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
                            <p className="text-sm text-red-700">{error}</p>
                        </div>
                    )}

                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div>
                            <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                                Ligue seu link
                            </label>
                            <div className="mt-1 flex rounded-md shadow-sm">
                                <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                                    biolinks.com/
                                </span>
                                <input
                                    type="text"
                                    name="username"
                                    id="username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border-gray-300 border"
                                    placeholder="seu_nome"
                                    required
                                />
                            </div>

                            {/* Username validation feedback */}
                            <div className="mt-2 text-sm h-5">
                                {isChecking && (
                                    <span className="text-gray-500 flex items-center">
                                        <Loader2 className="w-4 h-4 mr-1 animate-spin" /> Verificando...
                                    </span>
                                )}
                                {!isChecking && username && isAvailable === true && (
                                    <span className="text-green-600 flex items-center">
                                        <CheckCircle2 className="w-4 h-4 mr-1" /> Username disponível!
                                    </span>
                                )}
                                {!isChecking && username && isAvailable === false && (
                                    <span className="text-red-600 flex items-center">
                                        <AlertCircle className="w-4 h-4 mr-1" /> Esse username já está em uso ou é inválido.
                                    </span>
                                )}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                                Nome de exibição (Opcional)
                            </label>
                            <div className="mt-1">
                                <input
                                    type="text"
                                    name="fullName"
                                    id="fullName"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                                    placeholder="Como você quer ser chamado"
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="bio" className="block text-sm font-medium text-gray-700">
                                Bio (Opcional)
                            </label>
                            <div className="mt-1">
                                <textarea
                                    id="bio"
                                    name="bio"
                                    rows={3}
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border border-gray-300 rounded-md p-2"
                                    placeholder="Conte um pouco sobre você..."
                                />
                            </div>
                            <p className="mt-2 text-sm text-gray-500">
                                Breve descrição sobre o que você faz.
                            </p>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={!isAvailable || isSubmitting || !username}
                                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    'Salvar perfil'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
