import { Loader2 } from 'lucide-react';
import { getTheme } from '../lib/themes';

interface Link {
    id: string;
    title: string;
    url: string;
    position: number;
    is_active: boolean;
    clicks_count?: number;
}

interface Profile {
    full_name: string | null;
    bio: string | null;
    avatar_url: string | null;
    theme: string;
}

interface LivePreviewProps {
    profile: Profile | null;
    links: Link[];
    isLoading: boolean;
}

export function LivePreview({ profile, links, isLoading }: LivePreviewProps) {
    // Apenas links ativos pro preview
    const activeLinks = links.filter((link) => link.is_active);

    // Fallback theme to 'clean' string since profile can be null initially during load
    const theme = getTheme(profile?.theme || 'clean');

    return (
        <div className="w-full flex justify-center items-center py-8 sticky top-6">
            <div className="relative w-[320px] h-[640px] bg-black rounded-[40px] p-2 shadow-2xl border-4 border-gray-900 overflow-hidden">
                {/* Notch */}
                <div className="absolute top-0 inset-x-0 h-6 flex justify-center z-20">
                    <div className="w-32 h-6 bg-black rounded-b-3xl"></div>
                </div>

                {/* Screen */}
                <div className={`w-full h-full rounded-[32px] overflow-y-auto overflow-x-hidden no-scrollbar relative z-10 ${theme.wrapper} transition-colors duration-500`}>
                    {isLoading ? (
                        <div className="h-full flex items-center justify-center">
                            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                        </div>
                    ) : (
                        <div className="px-4 py-12 flex flex-col items-center min-h-full">
                            {/* Avatar */}
                            <div className={`w-24 h-24 rounded-full overflow-hidden mb-4 shadow-sm border-2 flex-shrink-0 ${theme.avatar} transition-colors duration-500`}>
                                {profile?.avatar_url ? (
                                    <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex justify-center items-center text-white text-3xl font-bold">
                                        {(profile?.full_name || 'B').charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </div>

                            {/* Profile Info */}
                            <h2 className={`text-xl font-bold mb-1 text-center px-2 transition-colors duration-500 ${theme.textName}`}>
                                {profile?.full_name || '@username'}
                            </h2>
                            <p className={`text-sm mb-8 text-center px-4 max-w-full break-words transition-colors duration-500 ${theme.textBio}`}>
                                {profile?.bio || 'Sua bio aparecerá aqui'}
                            </p>

                            {/* Links */}
                            <div className="w-full flex flex-col gap-3 pb-8">
                                {activeLinks.length > 0 ? (
                                    activeLinks.map((link) => (
                                        <div
                                            key={link.id}
                                            className={`w-full p-4 flex items-center justify-center rounded-xl border transition-all duration-300 group ${theme.linkContainer}`}
                                        >
                                            <span className={`font-medium text-center break-words max-w-full transition-colors duration-300 ${theme.linkText}`}>
                                                {link.title}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className={`text-center text-sm py-4 mt-8 rounded-lg border border-dashed border-current opacity-50 ${theme.textBio}`}>
                                        Nenhum link ativo ainda
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
