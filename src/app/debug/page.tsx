'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function DebugPage() {
    const [transactions, setTransactions] = useState<any[]>([]);

    useEffect(() => {
        async function fetch() {
            const { data } = await supabase
                .from('transactions')
                .select('*, cash_registers(*)')
                .order('created_at', { ascending: false })
                .limit(10);
            setTransactions(data || []);
        }
        fetch();
    }, []);

    return (
        <div style={{ padding: '2rem' }}>
            <h1>Debug Recent Transactions</h1>
            <table border={1} cellPadding={10} style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Desc</th>
                        <th>Amount</th>
                        <th>Cash Reg ID</th>
                        <th>Reg Status</th>
                        <th>Dashboard Visible?</th>
                    </tr>
                </thead>
                <tbody>
                    {transactions.map(t => {
                        // Dashboard Logic Copy:
                        const isConfirmed = !t.cash_register_id || (t.cash_registers && t.cash_registers.status === 'closed');

                        return (
                            <tr key={t.id}>
                                <td>{new Date(t.created_at).toLocaleString()}</td>
                                <td>{t.description}</td>
                                <td>{t.amount}</td>
                                <td>{t.cash_register_id || 'NULL'}</td>
                                <td>{t.cash_registers ? t.cash_registers.status : 'N/A'}</td>
                                <td style={{ color: isConfirmed ? 'green' : 'red', fontWeight: 'bold' }}>
                                    {isConfirmed ? 'YES' : 'NO'}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
