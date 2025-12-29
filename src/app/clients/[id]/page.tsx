'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Wallet, Calendar, CheckCircle, Warning, Eye } from '@phosphor-icons/react';
import { useCashRegister } from '@/hooks/useCashRegister';
import { Input } from '@/components/ui/Input';

export default function ClientHistoryPage({ params }: { params: { id: string } }) {
    const [client, setClient] = useState<any>(null);
    const [history, setHistory] = useState<any[]>([]);
    const [transactions, setTransactions] = useState<any[]>([]);
    const router = useRouter();
    const { currentRegister } = useCashRegister();

    // Payment Modal State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedDebt, setSelectedDebt] = useState<any>(null);
    const [paymentAmount, setPaymentAmount] = useState(0);

    const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    const calculateDebtInfo = (t: any) => {
        const total = Number(t.amount);
        const paid = Number(t.paid_amount || 0);
        const remaining = total - paid;
        const installmentValue = total / (t.installments || 1);
        const installmentsPaid = Math.floor(paid / installmentValue);
        const nextInstallmentNum = installmentsPaid + 1;

        // Next Due Date: Created At + X Months
        const nextDueDate = new Date(t.created_at);
        nextDueDate.setMonth(nextDueDate.getMonth() + nextInstallmentNum);

        return { total, paid, remaining, nextDueDate, nextInstallmentNum };
    };

    const handleOpenPayment = (t: any) => {
        const { remaining } = calculateDebtInfo(t);
        setSelectedDebt(t);
        setPaymentAmount(remaining); // Suggest full payment
        setShowPaymentModal(true);
    };

    const handleConfirmPayment = async () => {
        if (!selectedDebt || !currentRegister || paymentAmount <= 0) return;

        try {
            // 1. Register Income in Cash Register
            const { error: incomeError } = await supabase.from('transactions').insert([{
                type: 'income',
                category: 'recebimento_divida',
                description: `Recebimento Dívida (Parcial) - ${client.full_name}`,
                amount: paymentAmount,
                payment_method: 'dinheiro', // Defaulting to money for now or add selector
                status: 'paid',
                cash_register_id: currentRegister.id,
                client_id: client.id
            }]);

            if (incomeError) throw incomeError;

            // 2. Update Debt
            const newPaidAmount = (selectedDebt.paid_amount || 0) + paymentAmount;
            const isFullyPaid = newPaidAmount >= (selectedDebt.amount - 0.01); // Tolerance

            const { error: updateError } = await supabase
                .from('transactions')
                .update({
                    paid_amount: newPaidAmount,
                    status: isFullyPaid ? 'paid' : 'pending'
                })
                .eq('id', selectedDebt.id);

            if (updateError) throw updateError;

            alert('Pagamento registrado com sucesso!');
            setShowPaymentModal(false);

            // Refresh
            const { data: trans } = await supabase.from('transactions').select('*').eq('client_id', params.id).order('created_at', { ascending: false });
            setTransactions(trans || []);

        } catch (e) {
            console.error(e);
            alert('Erro ao processar pagamento.');
        }
    };

    useEffect(() => {
        async function fetch() {
            const { data: c } = await supabase.from('clients').select('*').eq('id', params.id).single();
            const { data: os } = await supabase.from('service_orders').select('*').eq('client_id', params.id).order('entry_date', { ascending: false });
            const { data: trans } = await supabase.from('transactions').select('*').eq('client_id', params.id).order('created_at', { ascending: false });

            setClient(c);
            setHistory(os || []);
            setTransactions(trans || []);
        }
        fetch();
    }, [params.id]);

    if (!client) return <div>Carregando...</div>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Button variant="outline" onClick={() => router.back()}><ArrowLeft /></Button>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>{client.full_name}</h1>
            </div>

            <Card>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                    <div>
                        <label className="text-sm text-gray-500">Telefone</label>
                        <p>{client.phone}</p>
                    </div>
                    <div>
                        <label className="text-sm text-gray-500">Email</label>
                        <p>{client.email || '-'}</p>
                    </div>
                    <div>
                        <label className="text-sm text-gray-500">CPF</label>
                        <p>{client.cpf || '-'}</p>
                    </div>
                </div>
            </Card>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Serviços (O.S.)</h2>
                    <Card>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                                    <th style={{ padding: '0.75rem' }}>Data</th>
                                    <th style={{ padding: '0.75rem' }}>Aparelho</th>
                                    <th style={{ padding: '0.75rem' }}>Valor</th>
                                    <th style={{ padding: '0.75rem' }}>Status</th>
                                    <th style={{ padding: '0.75rem', width: '50px' }}></th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map(os => (
                                    <tr key={os.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ padding: '0.75rem' }}>{new Date(os.entry_date).toLocaleDateString()}</td>
                                        <td style={{ padding: '0.75rem' }}>{os.device_model}</td>
                                        <td style={{ padding: '0.75rem' }}>R$ {os.total_price?.toFixed(2)}</td>
                                        <td style={{ padding: '0.75rem' }}><Badge variant={os.status}>{os.status}</Badge></td>
                                        <td style={{ padding: '0.75rem' }}>
                                            <Button variant="outline" onClick={() => router.push(`/os/${os.id}`)} title="Ver Detalhes" style={{ padding: '0.5rem' }}>
                                                <Eye size={20} />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {history.length === 0 && <p style={{ padding: '1rem', color: 'gray' }}>Nenhum serviço encontrado.</p>}
                    </Card>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Compras / Transações</h2>
                    <Card>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                                    <th style={{ padding: '0.75rem' }}>Data</th>
                                    <th style={{ padding: '0.75rem' }}>Desc.</th>
                                    <th style={{ padding: '0.75rem' }}>Valor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map(t => (
                                    <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ padding: '0.75rem' }}>{new Date(t.created_at).toLocaleDateString()}</td>
                                        <td style={{ padding: '0.75rem' }}>{t.description || 'Venda'}</td>
                                        <td style={{ padding: '0.75rem', color: t.type === 'income' ? 'green' : 'red' }}>
                                            {t.type === 'income' ? '+' : '-'} R$ {Number(t.amount).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {transactions.length === 0 && <p style={{ padding: '1rem', color: 'gray' }}>Nenhuma transação encontrada.</p>}
                    </Card>
                    {/* Pending Debts Section */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: '#ef4444' }}>Pendências Financeiras</h2>
                        <Card style={{ borderColor: '#ef4444' }}>
                            {transactions.filter(t => t.status === 'pending').length === 0 ? (
                                <p style={{ padding: '1rem', color: 'green', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <CheckCircle size={24} /> Nada pendente! Cliente em dia.
                                </p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem' }}>
                                    {transactions.filter(t => t.status === 'pending').map(t => {
                                        const { total, paid, remaining, nextDueDate, nextInstallmentNum } = calculateDebtInfo(t);
                                        return (
                                            <div key={t.id} style={{ border: '1px solid var(--border)', borderRadius: '0.5rem', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                                                <div>
                                                    <div style={{ fontWeight: 'bold' }}>{t.description}</div>
                                                    <div style={{ fontSize: '0.875rem', color: 'gray' }}>
                                                        {new Date(t.created_at).toLocaleDateString()}
                                                    </div>
                                                </div>

                                                <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem' }}>
                                                    <div>
                                                        <span style={{ display: 'block', color: 'gray', fontSize: '0.75rem' }}>Total</span>
                                                        <b>{formatCurrency(total)}</b>
                                                    </div>
                                                    <div>
                                                        <span style={{ display: 'block', color: 'green', fontSize: '0.75rem' }}>Pago</span>
                                                        <b>{formatCurrency(paid)}</b>
                                                    </div>
                                                    <div>
                                                        <span style={{ display: 'block', color: 'red', fontSize: '0.75rem' }}>Restante</span>
                                                        <b style={{ color: 'red' }}>{formatCurrency(remaining)}</b>
                                                    </div>
                                                </div>

                                                <div style={{ textAlign: 'right' }}>
                                                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#eab308', fontSize: '0.875rem', fontWeight: 500 }}>
                                                        <Calendar /> Vencimento ({nextInstallmentNum}/{t.installments})
                                                    </span>
                                                    <div>{nextDueDate.toLocaleDateString()}</div>
                                                </div>

                                                <Button onClick={() => handleOpenPayment(t)} disabled={!currentRegister} title={!currentRegister ? "Abra o caixa para receber" : "Abater Valor"}>
                                                    <Wallet size={20} style={{ marginRight: '0.5rem' }} />
                                                    Abater / Pagar
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </Card>
                    </div>

                    {/* Transaction History (All) */}
                    {/* Payment Modal Overlay */}
                    {showPaymentModal && (
                        <div style={{
                            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                            backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50
                        }}>
                            <Card style={{ width: '400px', padding: '2rem' }}>
                                <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1.5rem' }}>Abater Dívida</h3>

                                <div style={{ marginBottom: '1.5rem' }}>
                                    <p style={{ fontSize: '0.9rem', color: 'gray' }}>Dívida Selecionada</p>
                                    <p style={{ fontWeight: 'bold' }}>{selectedDebt?.description}</p>
                                    <p>Restante: <span style={{ color: 'red' }}>{formatCurrency(selectedDebt ? (selectedDebt.amount - (selectedDebt.paid_amount || 0)) : 0)}</span></p>
                                </div>

                                <Input
                                    label="Valor a Pagar (R$)"
                                    type="number"
                                    value={paymentAmount}
                                    onChange={e => setPaymentAmount(Number(e.target.value))}
                                    step="0.01"
                                    max={selectedDebt ? (selectedDebt.amount - (selectedDebt.paid_amount || 0)) : 0}
                                />

                                <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                                    <Button variant="outline" onClick={() => setShowPaymentModal(false)} fullWidth>Cancelar</Button>
                                    <Button onClick={handleConfirmPayment} fullWidth>Confirmar</Button>
                                </div>
                            </Card>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}
