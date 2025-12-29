'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ArrowLeft, CheckSquare } from '@phosphor-icons/react';

export default function NewServiceOrderPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    // Form State
    const [client, setClient] = useState({ name: '', phone: '', cpf: '', email: '' });
    const [device, setDevice] = useState({ brand: '', model: '', imei: '', password: '', accessories: '' });
    const [condition, setCondition] = useState({ physical_state: '', complaint: '' });



    // Budget State
    const [costs, setCosts] = useState({ parts: 0, labor: 0 });

    // Checklist (Simple boolean map)
    const [checklist, setChecklist] = useState({
        turns_on: true,
        screen_broken: false,
        camera_ok: true,
        sound_ok: true,
        wifi_ok: true,
        charging: true,
        scratches: false,
    });

    const handleChecklistChange = (key: keyof typeof checklist) => {
        setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
    };



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // 1. Create or Find Client (Simplification: Always create new or just match exact? 
            // ideally we search. For MVP, we insert a new client record if data provided)

            let clientId = null;
            if (client.name) {
                const { data: newClient, error: clientError } = await supabase
                    .from('clients')
                    .insert([{
                        full_name: client.name,
                        phone: client.phone,
                        cpf: client.cpf,
                        email: client.email
                    }])
                    .select()
                    .single();

                if (clientError) throw clientError;
                clientId = newClient.id;
            }

            // 2. Create OS
            const { error: osError } = await supabase
                .from('service_orders')
                .insert([{
                    client_id: clientId,
                    device_brand: device.brand,
                    device_model: device.model,
                    device_imei: device.imei,
                    device_password: device.password,
                    problem_description: condition.complaint,
                    checklist: checklist,
                    parts_cost: costs.parts,
                    labor_cost: costs.labor,
                    total_price: costs.parts + costs.labor,
                    status: 'orcamento'
                }]);

            if (osError) throw osError;

            alert('Ordem de Serviço criada com sucesso!');
            router.push('/os');
        } catch (error) {
            console.error('Error creating OS:', error);
            alert('Erro ao criar O.S. Verifique os dados.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft size={20} />
                </Button>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>Nova Ordem de Serviço</h1>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                {/* Client Info */}
                <Card>
                    <CardHeader title="Dados do Cliente" description="Informações de contato do proprietário" />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <Input
                            label="Nome Completo *"
                            required
                            value={client.name}
                            onChange={e => setClient({ ...client, name: e.target.value })}
                        />
                        <Input
                            label="Telefone / WhatsApp *"
                            required
                            value={client.phone}
                            onChange={e => setClient({ ...client, phone: e.target.value })}
                        />
                        <Input
                            label="CPF"
                            value={client.cpf}
                            onChange={e => setClient({ ...client, cpf: e.target.value })}
                        />
                        <Input
                            label="Email"
                            type="email"
                            value={client.email}
                            onChange={e => setClient({ ...client, email: e.target.value })}
                        />
                    </div>
                </Card>

                {/* Device Info */}
                <Card>
                    <CardHeader title="Dados do Aparelho" description="Identificação e acessórios" />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <Input
                            label="Marca *"
                            required
                            value={device.brand}
                            onChange={e => setDevice({ ...device, brand: e.target.value })}
                        />
                        <Input
                            label="Modelo *"
                            required
                            value={device.model}
                            onChange={e => setDevice({ ...device, model: e.target.value })}
                        />
                        <Input
                            label="IMEI / Serial"
                            value={device.imei}
                            onChange={e => setDevice({ ...device, imei: e.target.value })}
                        />
                        <Input
                            label="Senha de Bloqueio"
                            value={device.password}
                            onChange={e => setDevice({ ...device, password: e.target.value })}
                        />
                        <Input
                            label="Acessórios (Capa, Carregador...)"
                            className="col-span-full"
                            value={device.accessories}
                            onChange={e => setDevice({ ...device, accessories: e.target.value })}
                        />
                    </div>
                </Card>

                {/* Condition & Checklist */}
                <Card>
                    <CardHeader title="Estado e Defeito" description="Checklist inicial e reclamação" />

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
                        {/* Map checklist items to checkboxes */}
                        {Object.entries(checklist).map(([key, value]) => (
                            <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
                                <input
                                    type="checkbox"
                                    checked={value}
                                    onChange={() => handleChecklistChange(key as keyof typeof checklist)}
                                    style={{ width: '1rem', height: '1rem' }}
                                />
                                <span style={{ fontSize: '0.875rem' }}>
                                    {key === 'turns_on' && 'Liga / Desliga'}
                                    {key === 'screen_broken' && 'Tela Quebrada'}
                                    {key === 'camera_ok' && 'Câmeras OK'}
                                    {key === 'sound_ok' && 'Som / Áudio OK'}
                                    {key === 'wifi_ok' && 'Wi-Fi / Rede OK'}
                                    {key === 'charging' && 'Carrega OK'}
                                    {key === 'scratches' && 'Arranhões / Marcas'}
                                </span>
                            </label>
                        ))}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>


                        <Input
                            label="Defeito Reclamado (Cliente) *"
                            required
                            value={condition.complaint}
                            onChange={e => setCondition({ ...condition, complaint: e.target.value })}
                        />
                    </div>
                </Card>



                {/* Budget */}
                < Card >
                    <CardHeader title="Orçamento Inicial (Opcional)" description="Defina valores se já houver um pré-orçamento" />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <Input
                            label="Custo de Peças (R$)"
                            type="number"
                            step="0.01"
                            value={costs.parts}
                            onChange={e => setCosts({ ...costs, parts: Number(e.target.value) })}
                        />
                        <Input
                            label="Mão de Obra (R$)"
                            type="number"
                            step="0.01"
                            value={costs.labor}
                            onChange={e => setCosts({ ...costs, labor: Number(e.target.value) })}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                            <div style={{ padding: '0.5rem', backgroundColor: 'var(--muted)', borderRadius: 'var(--radius)', textAlign: 'right' }}>
                                <span style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)' }}>Total Estimado</span>
                                <p style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
                                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(costs.parts + costs.labor)}
                                </p>
                            </div>
                        </div>
                    </div>
                </Card >

                <Button type="submit" disabled={loading} style={{ height: '3rem', fontSize: '1rem' }}>
                    {loading ? 'Criando O.S...' : 'Registrar Ordem de Serviço'}
                </Button>

            </form >
        </div >
    );
}
