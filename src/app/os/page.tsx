'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Plus, MagnifyingGlass } from '@phosphor-icons/react';
import { Input } from '@/components/ui/Input';

// Types (Ideally in a types file)
type ServiceOrder = {
    id: string;
    client: { full_name: string } | null; // Join result
    device_brand: string;
    device_model: string;
    status: 'orcamento' | 'aguardando_peca' | 'em_manutencao' | 'pronto' | 'entregue';
    entry_date: string;
    total_price: number;
};

export default function ServiceOrdersPage() {
    const [orders, setOrders] = useState<ServiceOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const months = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

    useEffect(() => {
        fetchOrders();
    }, [selectedMonth, selectedYear]);

    async function fetchOrders() {
        setLoading(true);

        // Calculate date range
        const start = new Date(selectedYear, selectedMonth, 1).toISOString();
        const end = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59, 999).toISOString();

        // Fetch with joined client data
        const { data, error } = await supabase
            .from('service_orders')
            .select('*, client:clients(full_name)')
            .gte('entry_date', start)
            .lte('entry_date', end)
            .order('entry_date', { ascending: false });

        if (error) {
            console.error('Error fetching OS:', error);
        } else {
            setOrders(data as any);
        }
        setLoading(false);
    }

    const filteredOrders = orders.filter(os =>
        os.client?.full_name.toLowerCase().includes(search.toLowerCase()) ||
        os.device_model.toLowerCase().includes(search.toLowerCase()) ||
        os.id.includes(search)
    );

    const statusMap: Record<string, string> = {
        orcamento: 'Orçamento',
        aguardando_peca: 'Aguardando Peça',
        em_manutencao: 'Em Manutenção',
        pronto: 'Pronto',
        entregue: 'Entregue'
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>Ordens de Serviço</h1>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                        style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                    >
                        {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                    </select>
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                    >
                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <Link href="/os/new">
                        <Button>
                            <Plus size={20} />
                            Nova O.S.
                        </Button>
                    </Link>
                </div>
            </div>

            <Card>
                <div style={{ marginBottom: '1rem', maxWidth: '400px' }}>
                    <div style={{ position: 'relative' }}>
                        <Input
                            placeholder="Buscar por cliente, modelo ou ID..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>

                <style jsx>{`
                    @media (max-width: 768px) {
                        .responsive-table thead {
                            display: none;
                        }
                        .responsive-table tr {
                            display: block;
                            margin-bottom: 1rem;
                            border: 1px solid var(--border);
                            border-radius: 0.5rem;
                            padding: 1rem;
                            background: var(--card);
                        }
                        .responsive-table td {
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                            padding: 0.5rem 0;
                            border: none;
                            text-align: right;
                        }
                        .responsive-table td::before {
                            content: attr(data-label);
                            font-weight: 600;
                            margin-right: 1rem;
                            text-align: left;
                            color: var(--text-secondary);
                        }
                        .responsive-table td:last-child {
                            padding-top: 1rem;
                            border-top: 1px solid var(--border);
                            margin-top: 0.5rem;
                            justify-content: center;
                        }
                        .responsive-table td:last-child::before {
                            display: none;
                        }
                    }
                `}</style>

                {loading ? (
                    <p>Carregando...</p>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="responsive-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                                    <th style={{ padding: '0.75rem' }}>ID</th>
                                    <th style={{ padding: '0.75rem' }}>Cliente</th>
                                    <th style={{ padding: '0.75rem' }}>Aparelho</th>
                                    <th style={{ padding: '0.75rem' }}>Status</th>
                                    <th style={{ padding: '0.75rem' }}>Entrada</th>
                                    <th style={{ padding: '0.75rem' }}>Total</th>
                                    <th style={{ padding: '0.75rem' }}>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map((os) => (
                                    <tr key={os.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                        <td data-label="ID" style={{ padding: '0.75rem' }}>#{os.id.slice(0, 6)}</td>
                                        <td data-label="Cliente" style={{ padding: '0.75rem', fontWeight: 500 }}>{os.client?.full_name || 'Sem Cliente'}</td>
                                        <td data-label="Aparelho" style={{ padding: '0.75rem' }}>{os.device_brand} {os.device_model}</td>
                                        <td data-label="Status" style={{ padding: '0.75rem' }}>
                                            <Badge variant={os.status}>{statusMap[os.status] || os.status}</Badge>
                                        </td>
                                        <td data-label="Entrada" style={{ padding: '0.75rem' }}>{new Date(os.entry_date).toLocaleDateString()}</td>
                                        <td data-label="Total" style={{ padding: '0.75rem' }}>
                                            {os.total_price ? `R$ ${os.total_price.toFixed(2)}` : '-'}
                                        </td>
                                        <td style={{ padding: '0.75rem' }}>
                                            <Link href={`/os/${os.id}`}>
                                                <Button variant="outline" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }} fullWidth>Ver Detalhes</Button>
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredOrders.length === 0 && (
                            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted-foreground)' }}>
                                Nenhuma O.S. encontrada.
                            </div>
                        )}
                    </div>
                )}
            </Card>
        </div>
    );
}
