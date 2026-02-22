import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loader2 } from 'lucide-react';
import { getTheme } from '../lib/themes';

interface LinkType {
    id: string;
    title: string;
    url: string;
    position: number;
    is_active: boolean;
}

interface ProfileType {
    id: string;
    full_name: string | null;
    bio: string | null;
    avatar_url: string | null;
    theme: string;
    username: string;
}

export default function Profile() {
    const { username } = useParams<{ username: string }>();
    const [profile, setProfile] = useState<ProfileType | null>(null);
    const [links, setLinks] = useState<LinkType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isNotFound, setIsNotFound] = useState(false);

    useEffect(() => {
        if (username) {
            fetchProfileData();
        }
    }, [username]);

    const fetchProfileData = async () => {
        setIsLoading(true);
        setIsNotFound(false);

        try {
            // 1. Fetch profile id using username
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('username', username)
                .single();

            if (profileError || !profileData) {
                if (profileError?.code === 'PGRST116') {
                    // Profile not found
                    setIsNotFound(true);
                    return;
                }
                throw profileError;
            }

            setProfile(profileData);

            // 2. Fetch active links for this profile
            const { data: linksData, error: linksError } = await supabase
                .from('links')
                .select('*')
                .eq('profile_id', profileData.id)
                .eq('is_active', true)
                .order('position', { ascending: true });

            if (linksError) throw linksError;

            setLinks(linksData || []);

        } catch (err) {
            console.error('Error fetching profile:', err);
            setIsNotFound(true); // Fallback to 404 on error for safety
        } finally {
            setIsLoading(false);
        }
    };

    const handleLinkClick = async (linkId: string, url: string) => {
        // Increment link click asynchronously without blocking navigation
        supabase.rpc('increment_click_count', { row_id: linkId }).then(({ error }) => {
            if (error) console.error("Could not register click", error)
        });

        // Insert click record for analytics
        supabase.from('clicks').insert({
            link_id: linkId,
            referrer: document.referrer || null
        }).then(({ error }) => {
            if (error) console.error("Could not insert click log", error)
        });

        // Redirect user
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
            </div>
        );
    }

    if (isNotFound) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
                <div className="text-center max-w-md">
                    <h1 className="text-6xl font-extrabold text-gray-900 mb-4">404</h1>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Página não encontrada</h2>
                    <p className="text-gray-600 mb-8">
                        O usuário <strong>@{username}</strong> não existe ou não completou o cadastro ainda.
                    </p>
                    <Link
                        to="/"
                        className="inline-flex justify-center py-3 px-6 border border-transparent shadow-sm text-base font-medium rounded-full text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                        Criar meu BioLinks
                    </Link>
                </div>
            </div>
        );
    }

    const theme = getTheme(profile?.theme);

    return (
        <div className={`min-h-screen flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-500 ${theme.wrapper}`}>
            <div className="w-full max-w-md flex flex-col items-center">

                {/* Avatar */}
                <div className={`w-28 h-28 rounded-full overflow-hidden mb-6 shadow-md border-4 flex-shrink-0 transition-colors duration-500 ${theme.avatar}`}>
                    {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt={profile.full_name || username} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex justify-center items-center text-white text-4xl font-bold">
                            {(profile?.full_name || username || 'U').charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                {/* Info */}
                <h1 className={`text-2xl font-bold mb-2 text-center break-words w-full transition-colors duration-500 ${theme.textName}`}>
                    {profile?.full_name || `@${username}`}
                </h1>
                {profile?.bio && (
                    <p className={`text-base mb-10 text-center break-words w-full px-4 transition-colors duration-500 ${theme.textBio}`}>
                        {profile.bio}
                    </p>
                )}

                {/* Links Container */}
                <div className="w-full flex flex-col gap-4">
                    {links.length > 0 ? (
                        links.map((link) => (
                            <button
                                key={link.id}
                                onClick={() => handleLinkClick(link.id, link.url)}
                                className={`w-full py-4 px-6 border transition-all rounded-2xl flex items-center justify-center group duration-300 ${theme.linkContainer}`}
                            >
                                <span className={`font-semibold text-center break-words max-w-full transition-colors duration-300 ${theme.linkText}`}>
                                    {link.title}
                                </span>
                            </button>
                        ))
                    ) : (
                        <div className={`text-center p-8 rounded-2xl border border-dashed border-current opacity-50 ${theme.textBio}`}>
                            <p>Este perfil ainda não tem links ativos.</p>
                        </div>
                    )}
                </div>

                {/* Footer Branding */}
                <div className="mt-16 text-center">
                    <Link to="/" className={`text-sm font-medium transition-colors ${theme.footerText}`}>
                        Feito com <strong>BioLinks</strong>
                    </Link>
                </div>
            </div>
        </div>
    );
}
