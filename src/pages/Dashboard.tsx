import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { LogOut, Link2, Plus, GripVertical, Trash2, Edit2, Eye, ExternalLink, Loader2, Palette, LayoutList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { LivePreview } from '../components/LivePreview';
import { themes } from '../lib/themes';

interface Link {
    id: string;
    title: string;
    url: string;
    position: number;
    is_active: boolean;
    clicks_count: number;
}

export default function Dashboard() {
    const { profile, refreshProfile, signOut } = useAuth();
    const navigate = useNavigate();

    const [links, setLinks] = useState<Link[]>([]);
    const [isLoadingLinks, setIsLoadingLinks] = useState(true);
    const [isAddingLink, setIsAddingLink] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'links' | 'appearance'>('links');
    const [isUpdatingTheme, setIsUpdatingTheme] = useState(false);

    // States pra edição
    const [editTitle, setEditTitle] = useState('');
    const [editUrl, setEditUrl] = useState('');

    useEffect(() => {
        if (profile?.id) {
            fetchLinks();
        }
    }, [profile?.id]);

    const fetchLinks = async () => {
        setIsLoadingLinks(true);
        try {
            const { data, error } = await supabase
                .from('links')
                .select('*')
                .eq('profile_id', profile?.id)
                .order('position', { ascending: true });

            if (error) throw error;
            setLinks(data || []);
        } catch (err: any) {
            toast.error('Erro ao carregar links: ' + err.message);
        } finally {
            setIsLoadingLinks(false);
        }
    };

    const handleSignOut = async () => {
        await signOut();
        navigate('/login');
    };

    const handleThemeChange = async (themeId: string) => {
        if (!profile?.id || isUpdatingTheme) return;
        setIsUpdatingTheme(true);

        try {
            const { error } = await supabase
                .from('profiles')
                .update({ theme: themeId })
                .eq('id', profile.id);

            if (error) throw error;

            // This triggers AuthContext to fetch the profile again, updating the whole app state
            // including the LivePreview component automatically
            await refreshProfile();

        } catch (err: any) {
            toast.error('Erro ao atualizar tema: ' + err.message);
        } finally {
            setIsUpdatingTheme(false);
        }
    };

    const handleAddLink = async () => {
        if (!profile?.id) return;
        setIsAddingLink(true);

        // Novo link vai pro topo da lista
        const newPosition = links.length > 0 ? links[0].position - 1 : 0;

        try {
            const { data, error } = await supabase
                .from('links')
                .insert({
                    profile_id: profile.id,
                    title: 'Novo Link',
                    url: 'https://',
                    position: newPosition,
                    is_active: false // começa inativo pra não ir publico logo de cara
                })
                .select()
                .single();

            if (error) throw error;

            setLinks([data, ...links]);

            // Já abre pra edição
            startEditing(data);

            toast.success('Novo bloco adicionado');
        } catch (err: any) {
            toast.error('Erro ao adicionar link: ' + err.message);
        } finally {
            setIsAddingLink(false);
        }
    };

    const startEditing = (link: Link) => {
        setEditingId(link.id);
        setEditTitle(link.title);
        setEditUrl(link.url);
    };

    const cancelEditing = () => {
        setEditingId(null);
    };

    const saveEdit = async (id: string, e?: React.MouseEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        try {
            // Basic URL validation
            let formattedUrl = (editUrl || '').trim();
            if (formattedUrl && !formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
                formattedUrl = `https://${formattedUrl}`;
            }

            const { data, error } = await supabase
                .from('links')
                .update({
                    title: (editTitle || '').trim() || 'Link sem título',
                    url: formattedUrl,
                })
                .eq('id', id)
                .select()
                .single();

            if (error) {
                console.error("Supabase error on save:", error);
                throw error;
            }

            setLinks(links.map((link) => (link.id === id && data ? data : link)));
            setEditingId(null);
            toast.success('Link atualizado!');
        } catch (err: any) {
            console.error("Save edit error:", err);
            toast.error('Erro ao salvar: ' + (err?.message || err?.details || 'Tente novamente'));
        }
    };

    const toggleLinkStatus = async (id: string, currentStatus: boolean) => {
        try {
            // Optimistic update for UI feel
            setLinks(links.map(link => link.id === id ? { ...link, is_active: !currentStatus } : link));

            const { error } = await supabase
                .from('links')
                .update({ is_active: !currentStatus })
                .eq('id', id);

            if (error) {
                // Revert 
                setLinks(links.map(link => link.id === id ? { ...link, is_active: currentStatus } : link));
                throw error;
            }

            toast.success(currentStatus ? 'Link pausado' : 'Link ativado');
        } catch (err: any) {
            toast.error('Erro ao atualizar status: ' + err.message);
        }
    };

    const deleteLink = async (id: string) => {
        if (!window.confirm('Tem certeza que deseja apagar este link?')) return;

        try {
            setLinks(links.filter((link) => link.id !== id));

            const { error } = await supabase
                .from('links')
                .delete()
                .eq('id', id);

            if (error) throw error;
            toast.success('Link apagado');
        } catch (err: any) {
            fetchLinks(); // Revert
            toast.error('Erro ao apagar link: ' + err.message);
        }
    };

    const onDragEnd = async (result: DropResult) => {
        if (!result.destination) return;

        const sourceIndex = result.source.index;
        const destIndex = result.destination.index;

        if (sourceIndex === destIndex) return;

        // Reorder local state reactively
        const newLinks = Array.from(links);
        const [reorderedItem] = newLinks.splice(sourceIndex, 1);
        newLinks.splice(destIndex, 0, reorderedItem);

        // Update positions
        const updatedLinks = newLinks.map((link, index) => ({
            ...link,
            position: index,
        }));

        setLinks(updatedLinks);

        // Background DB sync
        try {
            const updates = updatedLinks.map((link) => ({
                id: link.id,
                profile_id: profile!.id,
                title: link.title,
                url: link.url,
                position: link.position,
                is_active: link.is_active
            }));

            const { error } = await supabase.from('links').upsert(updates);
            if (error) throw error;

        } catch (err: any) {
            toast.error('Erro ao salvar nova ordem');
            fetchLinks(); // Reverte state
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Toaster position="bottom-center" />

            {/* Navbar Minimalista */}
            <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex">
                            <div className="flex-shrink-0 flex items-center">
                                <Link2 className="h-8 w-8 text-indigo-600" />
                                <span className="ml-2 text-xl font-bold text-gray-900 hidden sm:block">BioLinks</span>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <a
                                href={`/${profile?.username}`}
                                target="_blank"
                                rel="noreferrer"
                                className="hidden sm:inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                            >
                                biolinks.com/{profile?.username}
                                <ExternalLink className="ml-2 w-4 h-4 text-gray-400" />
                            </a>
                            <button
                                onClick={handleSignOut}
                                className="inline-flex items-center p-2 border border-transparent rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none"
                            >
                                <LogOut className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row gap-8">
                {/* Lado Esquerdo */}
                <div className="flex-1 flex flex-col max-w-3xl">

                    {/* Tabs */}
                    <div className="flex space-x-4 border-b border-gray-200 mb-6">
                        <button
                            onClick={() => setActiveTab('links')}
                            className={`flex items-center pb-4 px-2 border-b-2 font-medium text-base transition-colors ${activeTab === 'links'
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            <LayoutList className="w-5 h-5 mr-2" />
                            Meus Links
                        </button>
                        <button
                            onClick={() => setActiveTab('appearance')}
                            className={`flex items-center pb-4 px-2 border-b-2 font-medium text-base transition-colors ${activeTab === 'appearance'
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }`}
                        >
                            <Palette className="w-5 h-5 mr-2" />
                            Aparência
                        </button>
                    </div>

                    {activeTab === 'links' && (
                        <>
                            <div className="mb-6">
                                <button
                                    onClick={handleAddLink}
                                    disabled={isAddingLink || isLoadingLinks}
                                    className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-full text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm disabled:opacity-75 disabled:cursor-not-allowed transition-all"
                                >
                                    {isAddingLink ? (
                                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                    ) : (
                                        <Plus className="w-5 h-5 mr-2" />
                                    )}
                                    Adicionar Novo Link
                                </button>
                            </div>

                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex-1 max-h-[calc(100vh-12rem)] overflow-y-auto">
                                <div className="p-4 sm:p-6">
                                    {isLoadingLinks ? (
                                        <div className="space-y-4">
                                            {[1, 2, 3].map((i) => (
                                                <div key={i} className="animate-pulse bg-gray-100 h-24 rounded-xl w-full"></div>
                                            ))}
                                        </div>
                                    ) : links.length === 0 ? (
                                        <div className="text-center py-16 flex flex-col items-center justify-center text-gray-500">
                                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                                <Link2 className="w-8 h-8 text-gray-400" />
                                            </div>
                                            <h3 className="text-lg font-medium text-gray-900">Você não tem nenhum link ainda</h3>
                                            <p className="mt-1">Clique no botão acima para adicionar seu primeiro link.</p>
                                        </div>
                                    ) : (
                                        <DragDropContext onDragEnd={onDragEnd}>
                                            <Droppable droppableId="links-list">
                                                {(provided) => (
                                                    <div
                                                        {...provided.droppableProps}
                                                        ref={provided.innerRef}
                                                        className="space-y-4"
                                                    >
                                                        {links.map((link, index) => (
                                                            <Draggable key={link.id} draggableId={link.id} index={index}>
                                                                {(provided, snapshot) => (
                                                                    <div
                                                                        ref={provided.innerRef}
                                                                        {...provided.draggableProps}
                                                                        className={`bg-white border rounded-xl p-4 transition-all ${snapshot.isDragging ? 'shadow-lg border-indigo-400 opacity-90' : 'border-gray-200 shadow-sm hover:border-gray-300'
                                                                            }`}
                                                                    >
                                                                        {editingId === link.id ? (
                                                                            // Edit Mode
                                                                            <div className="flex flex-col gap-3">
                                                                                <input
                                                                                    type="text"
                                                                                    value={editTitle}
                                                                                    onChange={(e) => setEditTitle(e.target.value)}
                                                                                    className="font-semibold text-gray-900 border-b border-gray-300 px-1 py-1 focus:outline-none focus:border-indigo-500 bg-transparent"
                                                                                    placeholder="Título (Ex: Meu Instagram)"
                                                                                    autoFocus
                                                                                />
                                                                                <input
                                                                                    type="text"
                                                                                    value={editUrl}
                                                                                    onChange={(e) => setEditUrl(e.target.value)}
                                                                                    className="text-sm text-gray-600 border-b border-gray-300 px-1 py-1 focus:outline-none focus:border-indigo-500 bg-transparent"
                                                                                    placeholder="URL (Ex: instagram.com/user)"
                                                                                />
                                                                                <div className="flex justify-end gap-2 mt-2">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={(e) => { e.stopPropagation(); cancelEditing(); }}
                                                                                        className="text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                                                                                    >
                                                                                        Cancelar
                                                                                    </button>
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={(e) => saveEdit(link.id, e)}
                                                                                        className="text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-md text-sm font-medium transition-colors"
                                                                                    >
                                                                                        Salvar
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            // View Mode
                                                                            <div className="flex items-center gap-3 sm:gap-4">
                                                                                <div
                                                                                    {...provided.dragHandleProps}
                                                                                    className="cursor-grab text-gray-400 hover:text-gray-600 p-1"
                                                                                >
                                                                                    <GripVertical className="w-5 h-5 focus:outline-none" />
                                                                                </div>

                                                                                <div className="flex-1 min-w-0" onClick={() => startEditing(link)}>
                                                                                    <h4 className="font-semibold text-gray-900 group cursor-text flex items-center gap-2">
                                                                                        <span className="truncate">{link.title}</span>
                                                                                        <Edit2 className="w-3 h-3 text-transparent group-hover:text-gray-400 transition-colors" />
                                                                                    </h4>
                                                                                    <p className="text-sm text-gray-500 truncate mt-0.5">
                                                                                        {link.url}
                                                                                    </p>
                                                                                </div>

                                                                                <div className="flex items-center gap-4 sm:gap-6 ml-2">
                                                                                    {/* Clicks Info - Hidden on very small screens */}
                                                                                    <div className="hidden sm:flex flex-col items-center justify-center text-gray-500" title={`${link.clicks_count} cliques`}>
                                                                                        <Eye className="w-4 h-4 mb-0.5" />
                                                                                        <span className="text-xs font-medium">{link.clicks_count}</span>
                                                                                    </div>

                                                                                    {/* Toggle ativado/desativado */}
                                                                                    <button
                                                                                        onClick={() => toggleLinkStatus(link.id, link.is_active)}
                                                                                        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 ${link.is_active ? 'bg-indigo-600' : 'bg-gray-200'}`}
                                                                                    >
                                                                                        <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${link.is_active ? 'translate-x-5' : 'translate-x-0'}`} />
                                                                                    </button>

                                                                                    {/* Deletar */}
                                                                                    <button
                                                                                        onClick={() => deleteLink(link.id)}
                                                                                        className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                                                                        title="Apagar link"
                                                                                    >
                                                                                        <Trash2 className="w-5 h-5" />
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </Draggable>
                                                        ))}
                                                        {provided.placeholder}
                                                    </div>
                                                )}
                                            </Droppable>
                                        </DragDropContext>
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {activeTab === 'appearance' && (
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                            <h3 className="text-lg font-medium text-gray-900 mb-4">Temas Disponíveis</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {Object.values(themes).map((theme) => {
                                    const isSelected = profile?.theme === theme.id || (!profile?.theme && theme.id === 'clean');

                                    return (
                                        <button
                                            key={theme.id}
                                            onClick={() => handleThemeChange(theme.id)}
                                            disabled={isUpdatingTheme}
                                            className={`relative flex flex-col items-center p-4 border-2 rounded-xl transition-all ${isSelected
                                                ? 'border-indigo-600 ring-1 ring-indigo-600 bg-indigo-50/30'
                                                : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            <div className={`w-full h-24 rounded-lg mb-3 ${theme.wrapper} border border-gray-100 overflow-hidden flex flex-col items-center justify-center p-2`}>
                                                <div className={`w-8 h-8 rounded-full mb-2 ${theme.avatar} border border-white/20`} />
                                                <div className={`w-3/4 h-2 rounded-full mb-1 ${theme.textName} opacity-20 bg-current`} />
                                                <div className={`w-full h-6 rounded-md ${theme.linkContainer} border border-white/10`} />
                                            </div>
                                            <span className="font-medium text-gray-900">{theme.name}</span>

                                            {isSelected && (
                                                <div className="absolute top-2 right-2 flex h-3 w-3">
                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-600"></span>
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Lado Direito - Live Preview */}
                <div className="hidden lg:flex w-[400px] flex-col items-center">
                    <LivePreview profile={profile} links={links} isLoading={isLoadingLinks} />
                </div>
            </main>
        </div>
    );
}
