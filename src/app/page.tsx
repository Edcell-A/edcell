'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { ArrowUp, ArrowDown, CurrencyDollar, Calendar } from '@phosphor-icons/react';

type FilterType = 'dia' | 'semana' | 'mes' | 'ano';

export default function Home() {
    const [filter, setFilter] = useState<FilterType>('mes');
    const [loading, setLoading] = useState(true);

    // New State for specific date selection
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth()); // 0-11
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // YYYY-MM-DD for week selection

    const [metrics, setMetrics] = useState({
        income: 0,
        expense: 0,
        balance: 0,
        transactionCount: 0,
        byMethod: {} as Record<string, number>,
        transactions: [] as any[],
        totalCost: 0,
        netProfit: 0
    });

    const getDateRange = () => {
        let start = new Date();
        let end = new Date();

        if (filter === 'semana') {
            // Calculate week range based on selectedDate
            const date = new Date(selectedDate);
            // Adjust to local time midnight to avoid timezone issues affecting day calculation
            const localDate = new Date(date.valueOf() + date.getTimezoneOffset() * 60000);

            const day = localDate.getDay(); // 0 (Sun) to 6 (Sat)
            const diff = localDate.getDate() - day; // Go back to Sunday

            start = new Date(localDate);
            start.setDate(diff); // Sunday
            start.setHours(0, 0, 0, 0);

            end = new Date(start);
            end.setDate(start.getDate() + 6); // Saturday
            end.setHours(23, 59, 59, 999);
        } else if (filter === 'mes') {
            start = new Date(selectedYear, selectedMonth, 1);
            end = new Date(selectedYear, selectedMonth + 1, 0); // Last day of month
            end.setHours(23, 59, 59, 999);
        } else if (filter === 'ano') {
            start = new Date(selectedYear, 0, 1);
            end = new Date(selectedYear, 11, 31);
            end.setHours(23, 59, 59, 999);
        } else if (filter === 'dia') {
            const date = new Date(selectedDate);
            // Adjust timezone offset locally
            const localDate = new Date(date.valueOf() + date.getTimezoneOffset() * 60000);
            start = new Date(localDate);
            start.setHours(0, 0, 0, 0);
            end = new Date(localDate);
            end.setHours(23, 59, 59, 999);
        }

        return { start: start.toISOString(), end: end.toISOString() };
    };

    useEffect(() => {
        const fetchMetrics = async () => {
            setLoading(true);
            const { start, end } = getDateRange();

            try {
                const { data, error } = await supabase
                    .from('transactions')
                    // Select nested cash_registers status
                    .select('*, cash_registers(status)')
                    .gte('created_at', start)
                    .lte('created_at', end);

                if (error) throw error;

                let income = 0;
                let expense = 0;
                const byMethod: Record<string, number> = {
                    dinheiro: 0,
                    pix: 0,
                    cartao_credito: 0,
                    cartao_debito: 0
                };
                const filteredTransactions: any[] = [];
                let totalCost = 0;

                data?.forEach((t: any) => {
                    const isPaid = t.status === 'paid';

                    if (isPaid) {
                        if (t.type === 'income') {
                            const val = Number(t.amount);
                            const safeVal = isNaN(val) ? 0 : val;
                            income += safeVal;

                            const cost = Number(t.cost_amount);
                            const safeCost = isNaN(cost) ? 0 : cost;
                            totalCost += safeCost;

                            const method = t.payment_method || 'outros';
                            byMethod[method] = (byMethod[method] || 0) + safeVal;
                        }
                        if (t.type === 'expense') {
                            const val = Number(t.amount);
                            const safeVal = isNaN(val) ? 0 : val;
                            expense += safeVal;
                        }
                        filteredTransactions.push(t);
                    }
                });

                const grossProfit = income - totalCost;
                const netProfit = grossProfit - expense;

                setMetrics({
                    income,
                    expense,
                    balance: income - expense,
                    transactionCount: filteredTransactions.length,
                    byMethod,
                    transactions: filteredTransactions,
                    totalCost,
                    netProfit
                });

            } catch (err) {
                console.error('Error fetching dashboard data:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchMetrics();
    }, [filter, selectedYear, selectedMonth, selectedDate]);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    };

    const months = [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];

    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 5 }, (_, i) => currentYear - i); // [2024, 2023, 2022...]

    return (
        <div className="flex flex-col gap-6 md:gap-8">
            {/* Header with Title and Filters */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                    <p className="text-muted-foreground mt-1">Visão geral do seu negócio</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto items-end">
                    {/* Filter Type Toggle */}
                    <div className="flex bg-muted p-1 rounded-lg border border-border w-full sm:w-auto">
                        {(['dia', 'semana', 'mes', 'ano'] as FilterType[]).map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`
                                    flex-1 px-4 py-2 text-sm font-medium rounded-md transition-all capitalize
                                    ${filter === f
                                        ? 'bg-background text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                                    }
                                `}
                            >
                                {f === 'mes' ? 'Mês' : f}
                            </button>
                        ))}
                    </div>

                    {/* Specific Date Selectors */}
                    <div className="flex gap-2 w-full sm:w-auto">
                        {filter === 'ano' && (
                            <select
                                value={selectedYear}
                                onChange={(e) => setSelectedYear(Number(e.target.value))}
                                className="h-10 px-3 rounded-md border border-border bg-background text-sm w-full"
                            >
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        )}

                        {filter === 'mes' && (
                            <>
                                <select
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                    className="h-10 px-3 rounded-md border border-border bg-background text-sm flex-1"
                                >
                                    {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                                </select>
                                <select
                                    value={selectedYear}
                                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                                    className="h-10 px-3 rounded-md border border-border bg-background text-sm w-24"
                                >
                                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </>
                        )}

                        {filter === 'dia' && (
                            <div className="flex items-center gap-2 w-full">
                                <span className="text-sm text-muted-foreground whitespace-nowrap hidden sm:inline">Data:</span>
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="h-10 px-3 rounded-md border border-border bg-background text-sm flex-1 font-sans"
                                />
                            </div>
                        )}

                        {filter === 'semana' && (
                            <div className="flex items-center gap-2 w-full">
                                <span className="text-sm text-muted-foreground whitespace-nowrap hidden sm:inline">Semana de:</span>
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="h-10 px-3 rounded-md border border-border bg-background text-sm flex-1"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

                {/* Gross Revenue Card */}
                <Card className="p-6">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Receita Bruta</p>
                            <h3 className="text-2xl font-bold mt-1 tracking-tight">
                                {loading ? '...' : formatCurrency(metrics.income)}
                            </h3>
                        </div>
                        <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-500">
                            <ArrowUp size={24} weight="bold" />
                        </div>
                    </div>
                </Card>

                {/* Costs & Expenses Card */}
                <Card className="p-6">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="text-sm font-medium text-muted-foreground">Custos + Despesas</p>
                                <span className="text-xs text-red-500 bg-red-500/10 px-1.5 py-0.5 rounded">Saídas</span>
                            </div>
                            <h3 className="text-2xl font-bold mt-1 tracking-tight text-red-500">
                                {loading ? '...' : formatCurrency(metrics.expense + metrics.totalCost)}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1">
                                Produtos: {formatCurrency(metrics.totalCost)}
                            </p>
                        </div>
                        <div className="p-3 rounded-full bg-red-500/10 text-red-500">
                            <ArrowDown size={24} weight="bold" />
                        </div>
                    </div>
                </Card>

                {/* Net Profit Card */}
                <Card className="p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -mr-4 -mt-4 transition-transform hover:scale-110"></div>
                    <div className="flex justify-between items-start mb-4 relative z-10">
                        <div>
                            <p className="text-sm font-medium text-muted-foreground">Lucro Líquido</p>
                            <h3 className={`text-2xl font-bold mt-1 tracking-tight ${metrics.netProfit >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                {loading ? '...' : formatCurrency(metrics.netProfit)}
                            </h3>
                        </div>
                        <div className="p-3 rounded-full bg-primary/10 text-primary">
                            <CurrencyDollar size={24} weight="bold" />
                        </div>
                    </div>
                </Card>
            </div>

            {/* Payment Method Breakdown (Daily/Weekly View) */}
            {(filter === 'dia' || filter === 'semana' || filter === 'mes') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(metrics.byMethod).map(([method, amount]) => amount > 0 && (
                        <Card key={method} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                            <div>
                                <p className="text-sm text-muted-foreground capitalize">
                                    {method.replace('_', ' ')}
                                </p>
                                <p className="text-lg font-bold">{formatCurrency(amount)}</p>
                            </div>
                            <div className="p-2 rounded-full bg-muted text-foreground">
                                <CurrencyDollar size={20} />
                            </div>
                        </Card>
                    ))}
                </div>
            )}


            {/* Empty State / Info if no data */}
            {!loading && metrics.transactionCount === 0 && (
                <div className="flex flex-col items-center justify-center p-12 bg-card rounded-xl border border-border border-dashed text-muted-foreground text-center animate-in fade-in zoom-in-95">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                        <Calendar size={32} className="opacity-50" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground">Sem dados para este período</h3>
                    <p>Nenhuma movimentação financeira encontrada.</p>
                </div>
            )}
        </div>
    );
}
