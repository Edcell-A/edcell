'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Ticket, Trash, Plus, PencilSimple, X } from '@phosphor-icons/react';

type Coupon = {
    id: string;
    code: string;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    active: boolean;
    usage_count: number;
};

export default function CouponsPage() {
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        code: '',
        discount_type: 'percentage',
        discount_value: '',
        active: true
    });

    useEffect(() => {
        fetchCoupons();
    }, []);

    async function fetchCoupons() {
        setLoading(true);
        const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
        if (data) setCoupons(data);
        setLoading(false);
    }

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        const { error } = await supabase.from('coupons').insert([{
            code: formData.code.toUpperCase(),
            discount_type: formData.discount_type,
            discount_value: Number(formData.discount_value),
            active: formData.active
        }]);

        if (error) {
            alert('Erro ao criar cupom. Verifique se o código já existe.');
        } else {
            alert('Cupom criado com sucesso!');
            setShowForm(false);
            setFormData({ code: '', discount_type: 'percentage', discount_value: '', active: true });
            fetchCoupons();
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Excluir este cupom?')) return;
        const { error } = await supabase.from('coupons').delete().eq('id', id);
        if (error) alert('Erro ao excluir');
        else fetchCoupons();
    }

    async function toggleActive(coupon: Coupon) {
        await supabase.from('coupons').update({ active: !coupon.active }).eq('id', coupon.id);
        fetchCoupons();
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>Gerenciar Cupons</h1>
                <Button onClick={() => setShowForm(!showForm)}>
                    {showForm ? <X size={20} /> : <Plus size={20} />}
                    {showForm ? 'Cancelar' : 'Novo Cupom'}
                </Button>
            </div>

            {showForm && (
                <Card style={{ maxWidth: '500px' }}>
                    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Novo Cupom</h3>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Código do Cupom</label>
                            <Input
                                value={formData.code}
                                onChange={e => setFormData({ ...formData, code: e.target.value })}
                                placeholder="EX: PROMO10"
                                required
                                style={{ textTransform: 'uppercase' }}
                            />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Tipo</label>
                                <select
                                    value={formData.discount_type}
                                    onChange={e => setFormData({ ...formData, discount_type: e.target.value })}
                                    style={{
                                        width: '100%', padding: '0.75rem', borderRadius: '0.5rem',
                                        border: '1px solid var(--border)', backgroundColor: 'var(--background)', color: 'var(--foreground)'
                                    }}
                                >
                                    <option value="percentage">Porcentagem (%)</option>
                                    <option value="fixed">Valor Fixo (R$)</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Valor</label>
                                <Input
                                    type="number"
                                    value={formData.discount_value}
                                    onChange={e => setFormData({ ...formData, discount_value: e.target.value })}
                                    placeholder={formData.discount_type === 'percentage' ? '10' : '50.00'}
                                    required
                                />
                            </div>
                        </div>
                        <Button type="submit" style={{ marginTop: '1rem' }}>Salvar Cupom</Button>
                    </form>
                </Card>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                {coupons.map(coupon => (
                    <Card key={coupon.id} style={{ opacity: coupon.active ? 1 : 0.6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{
                                    padding: '0.5rem', background: 'var(--primary)', borderRadius: '8px',
                                    color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}>
                                    <Ticket size={24} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{coupon.code}</h3>
                                    <span style={{
                                        display: 'inline-block', padding: '0.1rem 0.5rem', borderRadius: '99px',
                                        fontSize: '0.75rem', background: coupon.active ? '#dcfce7' : '#fee2e2',
                                        color: coupon.active ? '#166534' : '#991b1b', fontWeight: 600
                                    }}>
                                        {coupon.active ? 'ATIVO' : 'INATIVO'}
                                    </span>
                                </div>
                            </div>
                            <button onClick={() => handleDelete(coupon.id)} style={{ color: 'red', background: 'none', border: 'none', cursor: 'pointer' }}>
                                <Trash size={20} />
                            </button>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                            <div>
                                <span style={{ display: 'block', fontSize: '0.875rem', color: 'var(--muted-foreground)' }}>Desconto</span>
                                <span style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                                    {coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `R$ ${coupon.discount_value.toFixed(2)}`}
                                </span>
                            </div>
                            <Button variant="outline" onClick={() => toggleActive(coupon)} style={{ fontSize: '0.8rem', padding: '0.25rem 0.75rem' }}>
                                {coupon.active ? 'Desativar' : 'Ativar'}
                            </Button>
                        </div>
                    </Card>
                ))}
            </div>
            {coupons.length === 0 && !loading && (
                <p style={{ textAlign: 'center', color: 'var(--muted-foreground)', marginTop: '2rem' }}>Nenhum cupom cadastrado.</p>
            )}
        </div>
    );
}
