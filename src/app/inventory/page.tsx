'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Plus, Warning, PencilSimple } from '@phosphor-icons/react';

type Product = {
    id: string;
    name: string;
    category: string;
    brand: string;
    model: string;
    stock_quantity: number;
    sell_price: number;
    cost_price: number;
    min_stock_alert: number;
};

export default function InventoryPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchProducts();
    }, []);

    async function fetchProducts() {
        setLoading(true);
        const { data } = await supabase.from('products').select('*').order('name');
        if (data) setProducts(data);
        setLoading(false);
    }

    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.model?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>Estoque</h1>
                <Link href="/inventory/new">
                    <Button><Plus size={20} /> Novo Produto</Button>
                </Link>
            </div>

            <Card>
                <div style={{ marginBottom: '1rem', maxWidth: '400px' }}>
                    <Input
                        placeholder="Buscar produto..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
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

                <div style={{ overflowX: 'auto' }}>
                    <table className="responsive-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                                <th style={{ padding: '0.75rem' }}>Produto</th>
                                <th style={{ padding: '0.75rem' }}>Categoria</th>
                                <th style={{ padding: '0.75rem' }}>Modelo</th>
                                <th style={{ padding: '0.75rem' }}>Estoque</th>
                                <th style={{ padding: '0.75rem' }}>Custo</th>
                                <th style={{ padding: '0.75rem' }}>Venda</th>
                                <th style={{ padding: '0.75rem' }}>Lucro Est.</th>
                                <th style={{ padding: '0.75rem' }}>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(p => (
                                <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td data-label="Produto" style={{ padding: '0.75rem', fontWeight: 500 }}>{p.name}</td>
                                    <td data-label="Categoria" style={{ padding: '0.75rem' }}>{p.category}</td>
                                    <td data-label="Modelo" style={{ padding: '0.75rem' }}>{p.brand} {p.model}</td>
                                    <td data-label="Estoque" style={{ padding: '0.75rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                            {p.stock_quantity <= p.min_stock_alert && <Warning color="orange" />}
                                            <span style={{ color: p.stock_quantity <= p.min_stock_alert ? 'orange' : 'inherit' }}>
                                                {p.stock_quantity}
                                            </span>
                                        </div>
                                    </td>
                                    <td data-label="Custo" style={{ padding: '0.75rem' }}>R$ {p.cost_price?.toFixed(2)}</td>
                                    <td data-label="Venda" style={{ padding: '0.75rem' }}>R$ {p.sell_price?.toFixed(2)}</td>
                                    <td data-label="Lucro Est." style={{ padding: '0.75rem', color: 'green' }}>
                                        R$ {(p.sell_price - p.cost_price).toFixed(2)}
                                    </td>
                                    <td style={{ padding: '0.75rem' }}>
                                        <Link href={`/inventory/edit/${p.id}`}>
                                            <Button variant="outline" title="Editar" fullWidth>
                                                <PencilSimple size={20} style={{ marginRight: '0.5rem' }} /> Editar
                                            </Button>
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}
