'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Printer, DownloadSimple } from '@phosphor-icons/react';

export default function OSPrintPage({ params }: { params: { id: string } }) {
    const [os, setOs] = useState<any>(null);

    useEffect(() => {
        const fetchOS = async () => {
            const { data } = await supabase
                .from('service_orders')
                .select('*, client:clients(*)')
                .eq('id', params.id)
                .single();
            setOs(data);
        };
        fetchOS();
    }, [params.id]);

    if (!os) return <div className="p-8">Carregando documento...</div>;

    const handlePrint = () => {
        window.print();
    };

    return (
        <div style={{ backgroundColor: 'white', color: 'black', minHeight: '100vh', padding: '2rem' }}>
            {/* Toolbar - Hidden in Print */}
            <div className="print-hidden" style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                padding: '1rem',
                background: '#f4f4f5',
                borderBottom: '1px solid #e4e4e7',
                display: 'flex',
                justifyContent: 'center',
                gap: '1rem',
                zIndex: 50
            }}>
                <button
                    onClick={handlePrint}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 1rem',
                        background: '#2563eb',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.375rem',
                        cursor: 'pointer',
                        fontWeight: 500
                    }}
                >
                    <Printer size={20} />
                    Imprimir
                </button>
                <button
                    onClick={handlePrint} // Browsers handle PDF via print dialog
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.5rem 1rem',
                        background: 'white',
                        color: 'black',
                        border: '1px solid #e4e4e7',
                        borderRadius: '0.375rem',
                        cursor: 'pointer',
                        fontWeight: 500
                    }}
                >
                    <DownloadSimple size={20} />
                    Baixar PDF
                </button>
            </div>

            {/* Print Content */}
            <div style={{ maxWidth: '210mm', margin: '4rem auto 0', padding: '0 2rem' }}>

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid black', paddingBottom: '1rem', marginBottom: '2rem' }}>
                    <div>
                        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: 0 }}>EDCELL</h1>
                        <p style={{ margin: 0, fontSize: '0.875rem' }}>Assistência Técnica Especializada</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: 0 }}>Garantia de Serviço</h2>
                        <p style={{ margin: 0 }}>OS #{os.id.slice(0, 6)}</p>
                        <p style={{ margin: 0, fontSize: '0.875rem' }}>Data: {new Date().toLocaleDateString('pt-BR')}</p>
                    </div>
                </div>

                {/* Client & Device */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
                    <div>
                        <h3 style={{ borderBottom: '1px solid #ccc', paddingBottom: '0.25rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Dados do Cliente</h3>
                        <p style={{ margin: '0.25rem 0' }}><strong>Nome:</strong> {os.client?.full_name}</p>
                        <p style={{ margin: '0.25rem 0' }}><strong>Telefone:</strong> {os.client?.phone}</p>
                        <p style={{ margin: '0.25rem 0' }}><strong>CPF:</strong> {os.client?.cpf || '-'}</p>
                    </div>
                    <div>
                        <h3 style={{ borderBottom: '1px solid #ccc', paddingBottom: '0.25rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Dados do Aparelho</h3>
                        <p style={{ margin: '0.25rem 0' }}><strong>Marca/Modelo:</strong> {os.device_brand} {os.device_model}</p>
                        <p style={{ margin: '0.25rem 0' }}><strong>IMEI:</strong> {os.device_imei || '-'}</p>
                        <p style={{ margin: '0.25rem 0' }}><strong>Defeito:</strong> {os.problem_description}</p>
                    </div>
                </div>

                {/* Service Details */}
                <div style={{ marginBottom: '2rem' }}>
                    <h3 style={{ borderBottom: '1px solid #ccc', paddingBottom: '0.25rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>Serviço Realizado</h3>
                    <div style={{ border: '1px solid #eee', padding: '1rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
                        <p style={{ marginBottom: '0.5rem' }}><strong>Laudo Técnico:</strong> {os.technical_report || 'Não informado.'}</p>
                        <p><strong>Solução:</strong> {os.solution_applied || 'Não informado.'}</p>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <tbody>
                            <tr style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '0.5rem 0' }}>Mão de Obra</td>
                                <td style={{ textAlign: 'right', padding: '0.5rem 0' }}>
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(os.labor_cost || 0)}
                                </td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '0.5rem 0' }}>Peças</td>
                                <td style={{ textAlign: 'right', padding: '0.5rem 0' }}>
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(os.parts_cost || 0)}
                                </td>
                            </tr>
                            <tr style={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
                                <td style={{ padding: '1rem 0' }}>TOTAL</td>
                                <td style={{ textAlign: 'right', padding: '1rem 0' }}>
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((os.labor_cost || 0) + (os.parts_cost || 0))}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Terms */}
                <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: '4rem', textAlign: 'justify' }}>
                    <p><strong>Termos de Garantia:</strong></p>
                    <p>1. A garantia cobre apenas os serviços realizados e peças substituídas descritos nesta Ordem de Serviço pelo prazo de 90 dias, conforme lei vigente.</p>
                    <p>2. A garantia perde a validade em casos de mau uso, quedas, contato com líquidos, violação do selo de garantia ou intervenção de terceiros.</p>
                    <p>3. Aparelhos não retirados no prazo de 90 dias após a notificação de conclusão serão considerados abandonados.</p>
                </div>

                {/* Signatures */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', marginTop: '4rem' }}>
                    <div style={{ borderTop: '1px solid black', paddingTop: '0.5rem', textAlign: 'center' }}>
                        <p style={{ margin: 0 }}>Assinatura do Técnico</p>
                    </div>
                    <div style={{ borderTop: '1px solid black', paddingTop: '0.5rem', textAlign: 'center' }}>
                        <p style={{ margin: 0 }}>Assinatura do Cliente</p>
                    </div>
                </div>

            </div>

            <style jsx global>{`
                @media print {
                    @page { margin: 0; }
                    body { background: white; }
                    .print-hidden { display: none !important; }
                }
            `}</style>
        </div>
    );
}
