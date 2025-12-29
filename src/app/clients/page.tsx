'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { MagnifyingGlass, Plus, Funnel, Phone, User, CaretRight, WhatsappLogo, PencilSimple, X } from '@phosphor-icons/react';
import { ClientModal } from '@/components/modals/ClientModal';

// Helper para iniciais
const getInitials = (name: string) => {
    return name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
};

// Helper para cor de avatar (Tons suaves para Dark Mode)
const getAvatarColor = (name: string) => {
    const colors = [
        'bg-red-500/20 text-red-500 border-red-500/20',
        'bg-orange-500/20 text-orange-500 border-orange-500/20',
        'bg-amber-500/20 text-amber-500 border-amber-500/20',
        'bg-emerald-500/20 text-emerald-500 border-emerald-500/20',
        'bg-cyan-500/20 text-cyan-500 border-cyan-500/20',
        'bg-blue-500/20 text-blue-500 border-blue-500/20',
        'bg-indigo-500/20 text-indigo-500 border-indigo-500/20',
        'bg-violet-500/20 text-violet-500 border-violet-500/20',
        'bg-pink-500/20 text-pink-500 border-pink-500/20',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
};

export default function ClientsPage() {
    const [clients, setClients] = useState<any[]>([]);
    const [search, setSearch] = useState('');
    const [filterDebtors, setFilterDebtors] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<any>(null);

    const fetchClients = useCallback(async () => {
        let query = supabase.from('clients').select('*, transactions(status)');

        if (filterDebtors) {
            query = supabase.from('clients')
                .select('*, transactions!inner(status)')
                .eq('transactions.status', 'pending');
        }

        const { data } = await query.order('created_at', { ascending: false });
        if (data) setClients(data);
    }, [filterDebtors]);

    useEffect(() => {
        fetchClients();
    }, [fetchClients]);

    const handleOpenModal = (client: any = null) => {
        setEditingClient(client);
        setModalOpen(true);
    };

    const sortedClients = clients.filter(c => c.full_name?.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="flex flex-col h-full bg-background min-h-screen md:min-h-0 pb-24 md:pb-0">
            {/* Top Toolbar */}
            <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border px-4 py-4 md:px-6 md:py-6 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">Clientes</h1>
                        <p className="text-sm text-muted-foreground hidden md:block">Gerencie sua base de clientes</p>
                    </div>

                    <Button
                        onClick={() => handleOpenModal()}
                        className="rounded-full h-10 px-4 md:px-6 shadow-sm md:rounded-md bg-primary hover:bg-primary/90 text-primary-foreground font-medium flex items-center gap-2"
                    >
                        <Plus size={18} weight="bold" />
                        <span className="hidden md:inline">Novo Cliente</span>
                        <span className="md:hidden">Novo</span>
                    </Button>
                </div>

                <div className="flex flex-col md:flex-row gap-3">
                    {/* Search Bar */}
                    <div className="relative flex-1">
                        <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar cliente por nome..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full h-11 pl-10 pr-10 rounded-xl bg-muted/50 border border-transparent focus:bg-background focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all outline-none text-base md:text-sm placeholder:text-muted-foreground text-foreground"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                            >
                                <X size={16} weight="bold" />
                            </button>
                        )}
                    </div>

                    {/* Filters */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                        <button
                            onClick={() => setFilterDebtors(false)}
                            className={`h-11 px-5 rounded-xl text-sm font-medium transition-all whitespace-nowrap border ${!filterDebtors
                                ? 'bg-foreground text-background border-foreground shadow-sm'
                                : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted'
                                }`}
                        >
                            Todos
                        </button>
                        <button
                            onClick={() => setFilterDebtors(true)}
                            className={`h-11 px-5 rounded-xl text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2 border ${filterDebtors
                                ? 'bg-red-500/10 text-red-500 border-red-500/20 shadow-sm'
                                : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted group'
                                }`}
                        >
                            <Funnel size={16} weight={filterDebtors ? "fill" : "regular"} className={filterDebtors ? '' : 'group-hover:text-foreground'} />
                            Devedores
                        </button>
                    </div>
                </div>
            </div>

            {/* Client List */}
            <div className="flex-1 px-4 md:px-0 mt-2">
                {sortedClients.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="w-20 h-20 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                            <User size={40} className="text-muted-foreground/40" />
                        </div>
                        <h3 className="text-lg font-semibold text-foreground">Nenhum cliente encontrado</h3>
                        <p className="text-muted-foreground mt-1 max-w-[250px]">
                            {search ? `Não encontramos ninguém com o nome "${search}"` : 'Comece adicionando seu primeiro cliente.'}
                        </p>
                        {search && (
                            <Button variant="link" onClick={() => setSearch('')} className="mt-4">
                                Limpar busca
                            </Button>
                        )}
                        {!search && (
                            <Button variant="outline" onClick={() => handleOpenModal()} className="mt-6 border-dashed">
                                Adicionar Cliente
                            </Button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-2 md:space-y-0 md:bg-card md:rounded-xl md:border md:border-border md:divide-y md:divide-border md:shadow-sm overflow-hidden pb-4">
                        {sortedClients.map((c, index) => (
                            <Link
                                href={`/clients/${c.id}`}
                                key={c.id}
                                className="block group bg-card md:bg-transparent border border-border md:border-none rounded-xl md:rounded-none p-4 hover:bg-muted/40 transition-colors cursor-pointer relative shadow-sm md:shadow-none"
                            >
                                <div className="flex items-center gap-4">
                                    {/* Avatar */}
                                    <div className={`w-12 h-12 rounded-full border flex items-center justify-center text-sm font-bold shadow-sm shrink-0 ${getAvatarColor(c.full_name)}`}>
                                        {getInitials(c.full_name)}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-semibold text-base text-foreground truncate">{c.full_name}</h3>
                                            <div className="text-muted-foreground/30 md:hidden">
                                                <CaretRight size={18} />
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5">
                                            {c.phone ? (
                                                <span className="truncate flex items-center gap-1">
                                                    <Phone size={14} className="opacity-70" />
                                                    {c.phone}
                                                </span>
                                            ) : (
                                                <span className="italic opacity-50">Sem telefone</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Desktop Quick Actions */}
                                    <div className="hidden md:flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {c.phone && (
                                            <button
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    window.open(`https://wa.me/55${c.phone.replace(/\D/g, '')}`, '_blank');
                                                }}
                                                className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-green-100 hover:text-green-700 dark:hover:bg-green-900/30 dark:hover:text-green-400 transition-colors"
                                                title="WhatsApp"
                                            >
                                                <WhatsappLogo size={20} />
                                            </button>
                                        )}
                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                handleOpenModal(c);
                                            }}
                                            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-muted hover:text-foreground transition-colors"
                                            title="Editar"
                                        >
                                            <PencilSimple size={20} />
                                        </button>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            <ClientModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={() => {
                    fetchClients();
                    setModalOpen(false);
                }}
                clientToEdit={editingClient}
            />
        </div>
    );
}
