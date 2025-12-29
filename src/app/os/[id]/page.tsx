'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation'; // Correct import for App Router
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { ArrowLeft, DownloadSimple, FloppyDisk, WhatsappLogo } from '@phosphor-icons/react';
import Script from 'next/script';
import { useRef } from 'react';

// Declare html2pdf on window
declare global {
    interface Window {
        html2pdf: any;
    }
}

// Using a slightly more robust type here or reusing
type ServiceOrderDetails = {
    id: string;
    client: { full_name: string; phone: string; cpf?: string } | null;
    device_brand: string;
    device_model: string;
    device_imei: string;
    status: 'orcamento' | 'aguardando_peca' | 'em_manutencao' | 'pronto' | 'entregue';
    problem_description: string;
    technical_report: string;
    solution_applied: string;
    labor_cost: number;
    parts_cost: number;
    total_price: number;
    checklist: any;
    created_at: string;
    warranty_days: number;
};

export default function OSDetailsPage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const [os, setOs] = useState<ServiceOrderDetails | null>(null);
    const [loading, setLoading] = useState(true);

    // Edited fields
    const [report, setReport] = useState('');
    const [solution, setSolution] = useState('');
    const [laborPrice, setLaborPrice] = useState(0);
    const [warrantyDays, setWarrantyDays] = useState(90);

    useEffect(() => {
        fetchOS();
    }, [params.id]);

    async function fetchOS() {
        setLoading(true);
        const { data, error } = await supabase
            .from('service_orders')
            .select('*, client:clients(*)')
            .eq('id', params.id)
            .single();

        if (error) {
            console.error('Error fetching OS:', error);
            alert('OS não encontrada');
            router.push('/os');
        } else {
            setOs(data);
            setReport(data.technical_report || '');
            setSolution(data.solution_applied || '');
            setLaborPrice(data.labor_cost || 0);
            setWarrantyDays(data.warranty_days || 90);
        }
        setLoading(false);
    }

    const handleUpdate = async (updates: Partial<ServiceOrderDetails>) => {
        // Optimistic update
        setOs(prev => prev ? ({ ...prev, ...updates }) : null);

        const { error } = await supabase
            .from('service_orders')
            .update(updates)
            .eq('id', params.id);

        if (error) alert('Erro ao atualizar status');
    };

    const handleSaveTechnical = async () => {
        const total = (Number(laborPrice) || 0) + (os?.parts_cost || 0); // Recalc total
        await handleUpdate({
            technical_report: report,
            solution_applied: solution,
            labor_cost: Number(laborPrice),
            total_price: total,
            warranty_days: Number(warrantyDays)
        });
        alert('Salvo com sucesso!');
    };

    const advanceStatus = () => {
        if (!os) return;
        const flow = ['orcamento', 'aguardando_peca', 'em_manutencao', 'pronto', 'entregue'];
        const currentIdx = flow.indexOf(os.status);
        if (currentIdx < flow.length - 1) {
            handleUpdate({ status: flow[currentIdx + 1] as any });
        }
    };

    if (loading || !os) return <div className="p-8">Carregando detalhes...</div>;

    const handleDownloadPDF = () => {
        const element = document.getElementById('warranty-content');
        if (!element || !window.html2pdf) return alert('Aguarde o carregamento do gerador de PDF...');

        const opt = {
            margin: 0,
            filename: `garantia-os-${os.id.slice(0, 6)}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        window.html2pdf().set(opt).from(element).save();
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <Script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" strategy="lazyOnload" />

            {/* Hidden Warranty Template for PDF Generation */}
            <div style={{ position: 'fixed', left: '-9999px', top: 0 }}>
                <div id="warranty-content" style={{ width: '210mm', minHeight: '297mm', padding: '20mm', backgroundColor: 'white', color: 'black', fontFamily: 'Arial, sans-serif' }}>
                    {/* PDF Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid black', paddingBottom: '1rem', marginBottom: '2rem' }}>
                        <div>
                            <h1 style={{ fontSize: '24pt', fontWeight: 'bold', margin: 0 }}>EDCELL</h1>
                            <p style={{ margin: 0, fontSize: '10pt' }}>Assistência Técnica Especializada</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <h2 style={{ fontSize: '14pt', fontWeight: 'bold', margin: 0 }}>Garantia de Serviço</h2>
                            <p style={{ margin: 0, fontSize: '10pt' }}>OS #{os.id.slice(0, 6)}</p>
                            <p style={{ margin: 0, fontSize: '10pt' }}>Data: {new Date().toLocaleDateString('pt-BR')}</p>
                        </div>
                    </div>

                    {/* Client & Device */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
                        <div>
                            <h3 style={{ borderBottom: '1px solid #ccc', paddingBottom: '0.25rem', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '12pt' }}>Dados do Cliente</h3>
                            <p style={{ margin: '2px 0', fontSize: '10pt' }}><strong>Nome:</strong> {os.client?.full_name}</p>
                            <p style={{ margin: '2px 0', fontSize: '10pt' }}><strong>Telefone:</strong> {os.client?.phone}</p>
                            <p style={{ margin: '2px 0', fontSize: '10pt' }}><strong>CPF:</strong> {os.client?.cpf || '-'}</p>
                        </div>
                        <div>
                            <h3 style={{ borderBottom: '1px solid #ccc', paddingBottom: '0.25rem', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '12pt' }}>Dados do Aparelho</h3>
                            <p style={{ margin: '2px 0', fontSize: '10pt' }}><strong>Marca/Modelo:</strong> {os.device_brand} {os.device_model}</p>
                            <p style={{ margin: '2px 0', fontSize: '10pt' }}><strong>IMEI:</strong> {os.device_imei || '-'}</p>
                            <p style={{ margin: '2px 0', fontSize: '10pt' }}><strong>Defeito:</strong> {os.problem_description}</p>
                        </div>
                    </div>

                    {/* Service Details */}
                    <div style={{ marginBottom: '2rem' }}>
                        <h3 style={{ borderBottom: '1px solid #ccc', paddingBottom: '0.25rem', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '12pt' }}>Serviço Realizado</h3>
                        <div style={{ border: '1px solid #eee', padding: '10px', borderRadius: '4px', marginBottom: '1rem' }}>
                            <p style={{ marginBottom: '5px', fontSize: '10pt' }}><strong>Laudo Técnico:</strong> {os.technical_report || 'Não informado.'}</p>
                            <p style={{ fontSize: '10pt' }}><strong>Solução:</strong> {os.solution_applied || 'Não informado.'}</p>
                        </div>

                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10pt' }}>
                            <tbody>
                                <tr style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '5px 0' }}>Mão de Obra</td>
                                    <td style={{ textAlign: 'right', padding: '5px 0' }}>
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(os.labor_cost || 0)}
                                    </td>
                                </tr>
                                <tr style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '5px 0' }}>Peças</td>
                                    <td style={{ textAlign: 'right', padding: '5px 0' }}>
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(os.parts_cost || 0)}
                                    </td>
                                </tr>
                                <tr style={{ fontWeight: 'bold', fontSize: '14pt' }}>
                                    <td style={{ padding: '10px 0' }}>TOTAL</td>
                                    <td style={{ textAlign: 'right', padding: '10px 0' }}>
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((os.labor_cost || 0) + (os.parts_cost || 0))}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* Terms */}
                    <div style={{ fontSize: '9pt', color: '#666', marginBottom: '4rem', textAlign: 'justify' }}>
                        <p style={{ marginBottom: '5px' }}><strong>Termos de Garantia:</strong></p>
                        <p style={{ margin: '2px 0' }}>1. A garantia cobre apenas os serviços realizados e peças substituídas descritos nesta Ordem de Serviço pelo prazo de {os.warranty_days || 90} dias, conforme lei vigente.</p>
                        <p style={{ margin: '2px 0' }}>2. A garantia perde a validade em casos de mau uso, quedas, contato com líquidos, violação do selo de garantia ou intervenção de terceiros.</p>
                        <p style={{ margin: '2px 0' }}>3. Aparelhos não retirados no prazo de 90 dias após a notificação de conclusão serão considerados abandonados.</p>
                    </div>

                    {/* Signatures */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', marginTop: '60px' }}>
                        <div style={{ borderTop: '1px solid black', paddingTop: '5px', textAlign: 'center' }}>
                            <p style={{ margin: 0, fontSize: '10pt' }}>Assinatura do Técnico</p>
                        </div>
                        <div style={{ borderTop: '1px solid black', paddingTop: '5px', textAlign: 'center' }}>
                            <p style={{ margin: 0, fontSize: '10pt' }}>Assinatura do Cliente</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Button variant="outline" onClick={() => router.push('/os')}>
                        <ArrowLeft size={20} />
                    </Button>
                    <div>
                        <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>OS #{os.id.slice(0, 6)}</h1>
                        <Badge variant={os.status}>{os.status.replace('_', ' ').toUpperCase()}</Badge>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Button variant="outline" onClick={() => {
                        if (!os?.client?.phone) return alert('Cliente sem telefone');
                        const msg = `Olá ${os.client.full_name}, sua O.S. #${os.id.slice(0, 6)} está com status: ${os.status.replace('_', ' ').toUpperCase()}.`;
                        window.open(`https://wa.me/55${os.client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank');
                    }} style={{ color: 'green', borderColor: 'green' }}>
                        <WhatsappLogo size={20} />
                        WhatsApp
                    </Button>
                    {(os.status === 'pronto' || os.status === 'entregue') && (
                        <Button variant="outline" onClick={handleDownloadPDF}>
                            <DownloadSimple size={20} />
                            Baixar PDF
                        </Button>
                    )}
                    <Button onClick={advanceStatus} disabled={os.status === 'entregue'}>
                        Avançar Status
                    </Button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>

                {/* Main Content */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {/* Info Cards */}
                    <Card>
                        <CardHeader title="Informações" />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div>
                                <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>CLIENTE</span>
                                <p style={{ fontWeight: 500 }}>{os.client?.full_name}</p>
                                <p>{os.client?.phone}</p>
                            </div>
                            <div>
                                <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>APARELHO</span>
                                <p style={{ fontWeight: 500 }}>{os.device_brand} {os.device_model}</p>
                                <p>IMEI: {os.device_imei || '-'}</p>
                            </div>
                            <div style={{ gridColumn: 'span 2' }}>
                                <span style={{ fontSize: '0.8rem', color: 'var(--muted-foreground)' }}>DEFEITO RELATADO</span>
                                <p>{os.problem_description}</p>
                            </div>
                        </div>
                    </Card>

                    {/* Technical Area */}
                    <Card>
                        <CardHeader title="Área Técnica" description="Laudo e Solução" />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <Textarea
                                label="Laudo Técnico"
                                value={report}
                                onChange={e => setReport(e.target.value)}
                                placeholder="Descreva o problema técnico encontrado..."
                                rows={4}
                            />
                            <Textarea
                                label="Solução Aplicada"
                                value={solution}
                                onChange={e => setSolution(e.target.value)}
                                placeholder="O que foi feito..."
                                rows={3}
                            />
                        </div>
                    </Card>
                </div>

                {/* Sidebar / Costs */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <Card>
                        <CardHeader title="Valores" />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <Input
                                label="Mão de Obra (R$)"
                                type="number"
                                value={laborPrice}
                                onChange={e => setLaborPrice(Number(e.target.value))}
                            />
                            <Input
                                label="Garantia (dias)"
                                type="number"
                                value={warrantyDays}
                                onChange={e => setWarrantyDays(Number(e.target.value))}
                            />
                            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderTop: '1px solid var(--border)' }}>
                                <span>Peças</span>
                                <span>R$ {os.parts_cost?.toFixed(2) || '0.00'}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.1rem' }}>
                                <span>Total</span>
                                <span>R$ {((Number(laborPrice) || 0) + (os.parts_cost || 0)).toFixed(2)}</span>
                            </div>
                            <Button onClick={handleSaveTechnical}>
                                <FloppyDisk size={20} />
                                Salvar Valores
                            </Button>
                        </div>
                    </Card>

                    <Card>
                        <CardHeader title="Checklist Entrada" />
                        <ul style={{ listStyle: 'none', fontSize: '0.875rem' }}>
                            {os.checklist && Object.entries(os.checklist).map(([k, v]) => {
                                const labels: Record<string, string> = {
                                    turns_on: 'Liga / Desliga',
                                    screen_broken: 'Tela Quebrada',
                                    camera_ok: 'Câmeras OK',
                                    sound_ok: 'Som / Áudio OK',
                                    wifi_ok: 'Wi-Fi / Rede OK',
                                    charging: 'Carrega OK',
                                    scratches: 'Arranhões / Marcas'
                                };
                                return (
                                    <li key={k} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                        <span style={{ color: v ? 'green' : 'red', fontWeight: 'bold' }}>{v ? '✓' : '✕'}</span>
                                        {labels[k] || k}
                                    </li>
                                );
                            })}
                        </ul>
                    </Card>
                </div>

            </div>
        </div>
    );
}
