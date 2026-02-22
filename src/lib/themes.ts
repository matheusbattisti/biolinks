export interface ThemeConfig {
    id: string;
    name: string;
    wrapper: string;
    avatar: string;
    textName: string;
    textBio: string;
    linkContainer: string;
    linkText: string;
    footerText: string;
}

export const themes: Record<string, ThemeConfig> = {
    clean: {
        id: 'clean',
        name: 'Clean (Padrão)',
        wrapper: 'bg-gray-50',
        avatar: 'border-white bg-gray-200',
        textName: 'text-gray-900',
        textBio: 'text-gray-600',
        linkContainer: 'bg-white border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-300 hover:-translate-y-0.5',
        linkText: 'text-gray-800 group-hover:text-indigo-600',
        footerText: 'text-gray-400 hover:text-indigo-600',
    },
    dark: {
        id: 'dark',
        name: 'Escuro',
        wrapper: 'bg-gray-950',
        avatar: 'border-gray-800 bg-gray-800',
        textName: 'text-gray-50',
        textBio: 'text-gray-400',
        linkContainer: 'bg-gray-900 border-gray-800 shadow-xl hover:bg-gray-800 hover:border-gray-700 hover:-translate-y-0.5',
        linkText: 'text-gray-200 group-hover:text-white',
        footerText: 'text-gray-600 hover:text-gray-300',
    },
    gradient: {
        id: 'gradient',
        name: 'Festa',
        wrapper: 'bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-700',
        avatar: 'border-white/20 bg-white/10 backdrop-blur-sm',
        textName: 'text-white',
        textBio: 'text-purple-100',
        linkContainer: 'bg-white/10 backdrop-blur-md border-white/20 hover:bg-white/20 hover:scale-[1.02]',
        linkText: 'text-white font-medium',
        footerText: 'text-white/50 hover:text-white',
    },
    neon: {
        id: 'neon',
        name: 'Cyberpunk',
        wrapper: 'bg-black',
        avatar: 'border-cyan-500 bg-gray-900 shadow-[0_0_15px_rgba(6,182,212,0.5)]',
        textName: 'text-cyan-400',
        textBio: 'text-blue-400/80',
        linkContainer: 'bg-black border-cyan-900 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.4)]',
        linkText: 'text-cyan-500 group-hover:text-cyan-300 uppercase tracking-wider',
        footerText: 'text-cyan-900 hover:text-cyan-500',
    },
    minimalist: {
        id: 'minimalist',
        name: 'Minimal',
        wrapper: 'bg-stone-100',
        avatar: 'border-transparent bg-stone-200 rounded-2xl',
        textName: 'text-stone-800 font-light tracking-wide',
        textBio: 'text-stone-500 font-light',
        linkContainer: 'bg-transparent border-transparent hover:bg-stone-200/50',
        linkText: 'text-stone-700 group-hover:text-stone-900 font-medium',
        footerText: 'text-stone-400 hover:text-stone-600',
    }
};

export const getTheme = (themeId?: string | null): ThemeConfig => {
    if (!themeId || !themes[themeId]) return themes.clean;
    return themes[themeId];
};
