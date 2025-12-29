'use client';

import { useState, useEffect } from 'react';
import { useCashRegister } from '@/hooks/useCashRegister';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { ArrowUp, ArrowDown, Lock, LockOpen, TrendUp } from '@phosphor-icons/react';

export default function CashRegisterPage() {
    const { currentRegister, loading, openRegister, closeRegister } = useCashRegister();
    const [transactions, setTransactions] = useState<any[]>([]);
    const [initialBalanceInput, setInitialBalanceInput] = useState(0);
    const [finalBalanceInput, setFinalBalanceInput] = useState(0);
    const [notes, setNotes] = useState('');
    const [confirmingClose, setConfirmingClose] = useState(false);

    // Fetch transactions for the current open register
    useEffect(() => {
        if (currentRegister?.id) {
            fetchTransactions(currentRegister.id);
        } else {
            setTransactions([]);
        }
    }, [currentRegister]);

    const fetchTransactions = async (registerId: string) => {
        const { data } = await supabase
            .from('transactions')
            .select('*')
            .eq('cash_register_id', registerId)
            .order('created_at', { ascending: false });

        if (data) setTransactions(data);
    };

    const handleOpen = async () => {
        try {
            await openRegister(Number(initialBalanceInput));
            alert('Caixa aberto com sucesso!');
        } catch (e) {
            console.error(e);
            alert('Erro ao abrir caixa.');
        }
    };

    const handleClose = async () => {
        if (!currentRegister) return;
        try {
            await closeRegister(currentRegister.id, Number(finalBalanceInput), notes);
            alert('Caixa fechado com sucesso!');
            setConfirmingClose(false);
            setTransactions([]);
        } catch (e) {
            console.error(e);
            alert('Erro ao fechar caixa.');
        }
    };

    const income = transactions.filter(t => t.type === 'income' && t.status === 'paid').reduce((acc, t) => acc + Number(t.amount), 0);
    const expense = transactions.filter(t => t.type === 'expense' && t.status === 'paid').reduce((acc, t) => acc + Number(t.amount), 0);
    const expectedBalance = (currentRegister?.initial_balance || 0) + income - expense;

    const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    if (loading) return <div className="p-8 flex items-center justify-center h-full text-muted-foreground">Carregando status do caixa...</div>;

    if (!currentRegister) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-lg mx-auto w-full p-4">
                <Card className="w-full p-8 text-center flex flex-col gap-6 animate-in fade-in zoom-in-95">
                    <div className="mx-auto bg-muted p-4 rounded-full text-primary">
                        <Lock size={48} weight="fill" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Caixa Fechado</h1>
                        <p className="text-muted-foreground mt-2">Defina o fundo de troco para iniciar as operações do dia.</p>
                    </div>

                    <div className="text-left w-full">
                        <Input
                            label="Fundo de Troco (Inicial)"
                            type="number"
                            value={initialBalanceInput}
                            onChange={e => setInitialBalanceInput(Number(e.target.value))}
                            step="0.01"
                            className="text-lg"
                        />
                    </div>

                    <Button onClick={handleOpen} fullWidth size="lg" className="mt-2">
                        <LockOpen size={24} className="mr-2" />
                        Abrir Caixa
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Controle de Caixa</h1>
                    <p className="text-muted-foreground">
                        Aberto em: {currentRegister?.opened_at ? new Date(currentRegister.opened_at).toLocaleString('pt-BR') : '-'}
                    </p>
                </div>
                <Badge variant="success" className="px-4 py-1 text-base">ABERTO</Badge>
            </div>

            {/* Métricas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-6 flex items-center gap-4">
                    <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-500">
                        <TrendUp size={32} />
                    </div>
                    <div>
                        <span className="text-sm font-medium text-muted-foreground">Saldo Inicial</span>
                        <h3 className="text-2xl font-bold">{formatCurrency(currentRegister.initial_balance)}</h3>
                    </div>
                </Card>
                <Card className="p-6">
                    <span className="text-sm font-medium text-muted-foreground">Entradas</span>
                    <h3 className="text-2xl font-bold text-emerald-500 mt-1">+ {formatCurrency(income)}</h3>
                </Card>
                <Card className="p-6">
                    <span className="text-sm font-medium text-muted-foreground">Saídas</span>
                    <h3 className="text-2xl font-bold text-red-500 mt-1">- {formatCurrency(expense)}</h3>
                </Card>
                <Card className="p-6 border-l-4 border-l-primary relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <LockOpen size={64} />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">Saldo em Caixa (Est.)</span>
                    <h3 className="text-2xl font-bold text-primary mt-1">{formatCurrency(expectedBalance)}</h3>
                </Card>
            </div>

            {/* Tabela de Transações */}
            <Card className="flex flex-col">
                <div className="p-6 border-b border-border">
                    <h2 className="text-xl font-semibold">Transações do Dia</h2>
                </div>

                {(!transactions || transactions.length === 0) ? (
                    <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
                        <p>Nenhuma transação registrada hoje.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border hidden md:table-header-group">
                                <tr>
                                    <th className="px-6 py-3">Hora</th>
                                    <th className="px-6 py-3">Descrição</th>
                                    <th className="px-6 py-3 text-right">Tipo</th>
                                    <th className="px-6 py-3 text-right">Valor</th>
                                    <th className="px-6 py-3 text-right">Pagamento</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {transactions.map((t) => (
                                    <tr key={t.id} className="bg-card hover:bg-muted/50 transition-colors flex flex-col md:table-row p-4 md:p-0 mb-4 md:mb-0 border md:border-0 rounded-lg md:rounded-none shadow-sm md:shadow-none">
                                        <td className="px-6 py-4 whitespace-nowrap md:table-cell flex justify-between">
                                            <span className="md:hidden font-medium text-muted-foreground">Hora</span>
                                            {new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </td>
                                        <td className="px-6 py-4 font-medium md:table-cell flex justify-between">
                                            <span className="md:hidden font-medium text-muted-foreground">Descrição</span>
                                            {t.description}
                                        </td>
                                        <td className="px-6 py-4 md:table-cell flex justify-between items-center">
                                            <span className="md:hidden font-medium text-muted-foreground">Tipo</span>
                                            <span className={`flex items-center gap-1 font-medium ml-auto md:ml-0 ${t.type === 'income' ? 'text-emerald-500' : 'text-red-500'}`}>
                                                {t.type === 'income' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                                                {t.type === 'income' ? 'Entrada' : 'Saída'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-bold md:text-right md:table-cell flex justify-between">
                                            <span className="md:hidden font-medium text-muted-foreground">Valor</span>
                                            <span className="ml-auto md:ml-0">R$ {t.amount.toFixed(2)}</span>
                                        </td>
                                        <td className="px-6 py-4 md:text-right md:table-cell flex justify-between">
                                            <span className="md:hidden font-medium text-muted-foreground">Pagamento</span>
                                            <span className="ml-auto md:ml-0 text-muted-foreground capitalize">
                                                {t.payment_method ? t.payment_method.replace('_', ' ') : '-'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {/* Actions */}
            <div className="mt-auto pt-6 border-t border-border">
                {!confirmingClose ? (
                    <div className="text-right">
                        <Button
                            onClick={() => {
                                setFinalBalanceInput(expectedBalance); // Suggest expected
                                setConfirmingClose(true);
                            }}
                            size="lg"
                            className="bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20"
                        >
                            <Lock size={20} className="mr-2" />
                            Realizar Fechamento
                        </Button>
                    </div>
                ) : (
                    <Card className="p-6 border-2 border-red-500/20 bg-red-500/5">
                        <h3 className="text-xl font-bold text-red-500 mb-4 flex items-center gap-2">
                            <Lock size={24} />
                            Confirmar Fechamento
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <p className="mb-4 text-foreground/80 leading-relaxed">
                                    Confira o valor físico em caixa. Se houver divergência, informe o saldo real.
                                    A diferença será registrada automaticamente como quebra ou sobra de caixa.
                                </p>
                                <div className="p-4 bg-background rounded-lg border border-border">
                                    <p className="text-sm text-muted-foreground">Saldo Esperado (Sistema)</p>
                                    <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(expectedBalance)}</p>
                                </div>
                            </div>
                            <div className="flex flex-col gap-4">
                                <Input
                                    label="Saldo Final (Real/Físico) *"
                                    type="number"
                                    value={finalBalanceInput}
                                    onChange={e => setFinalBalanceInput(Number(e.target.value))}
                                    step="0.01"
                                    className="bg-background"
                                />
                                <Input
                                    label="Observações / Divergências"
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder="Ex: Diferença de troco..."
                                    className="bg-background"
                                />
                                <div className="flex gap-4 mt-2">
                                    <Button variant="outline" onClick={() => setConfirmingClose(false)} className="flex-1 bg-background hover:bg-muted">
                                        Cancelar
                                    </Button>
                                    <Button onClick={handleClose} className="flex-1 bg-red-500 hover:bg-red-600 text-white">
                                        Confirmar Fechamento
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}
