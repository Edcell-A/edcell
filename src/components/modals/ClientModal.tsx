import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { X } from '@phosphor-icons/react';

interface ClientModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (client: any) => void;
    clientToEdit?: any;
}

export function ClientModal({ isOpen, onClose, onSuccess, clientToEdit }: ClientModalProps) {
    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        email: '',
        cpf: '',
        address: '',
        notes: '',
        birth_date: ''
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (clientToEdit) {
            setFormData({
                full_name: clientToEdit.full_name,
                phone: clientToEdit.phone || '',
                email: clientToEdit.email || '',
                cpf: clientToEdit.cpf || '',
                address: clientToEdit.address || '',
                notes: clientToEdit.notes || '',
                birth_date: clientToEdit.birth_date || ''
            });
        } else {
            setFormData({ full_name: '', phone: '', email: '', cpf: '', address: '', notes: '', birth_date: '' });
        }
    }, [clientToEdit, isOpen]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            let result;
            if (clientToEdit) {
                const { data, error } = await supabase
                    .from('clients')
                    .update(formData)
                    .eq('id', clientToEdit.id)
                    .select()
                    .single();
                if (error) throw error;
                result = data;
            } else {
                const { data, error } = await supabase
                    .from('clients')
                    .insert([formData])
                    .select()
                    .single();
                if (error) throw error;
                result = data;
            }
            onSuccess(result);
            onClose();
        } catch (error) {
            console.error(error);
            alert('Erro ao salvar cliente');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-background/80 backdrop-blur-sm transition-all"
                onClick={onClose}
            />

            {/* Modal Content */}
            <div className="relative w-full max-w-lg rounded-xl border border-border bg-card shadow-2xl flex flex-col max-h-[90vh] sm:max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="flex items-center justify-between p-6 pb-4 border-b border-border">
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                            {clientToEdit ? 'Editar Cliente' : 'Novo Cliente'}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1">
                            {clientToEdit ? 'Atualize as informações abaixo.' : 'Preencha os dados do novo cliente.'}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors -mr-2"
                        type="button"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body (Scrollable) */}
                <div className="flex-1 overflow-y-auto p-6 pt-4">
                    <form id="client-form" onSubmit={handleSave} className="space-y-4">
                        <Input
                            label="Nome Completo *"
                            required
                            placeholder="Ex: João Silva"
                            value={formData.full_name}
                            onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                            className="bg-background"
                        />
                        <Input
                            label="Telefone *"
                            required
                            placeholder="(00) 00000-0000"
                            value={formData.phone}
                            onChange={e => setFormData({ ...formData, phone: e.target.value })}
                            className="bg-background"
                        />
                        <Input
                            label="Email"
                            type="email"
                            placeholder="email@exemplo.com"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                            className="bg-background"
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <Input
                                label="CPF"
                                placeholder="000.000.000-00"
                                value={formData.cpf}
                                onChange={e => setFormData({ ...formData, cpf: e.target.value })}
                                className="bg-background"
                            />
                            <Input
                                label="Nascimento"
                                type="date"
                                value={formData.birth_date}
                                onChange={e => setFormData({ ...formData, birth_date: e.target.value })}
                                className="bg-background"
                            />
                        </div>
                        <Input
                            label="Endereço"
                            placeholder="Rua, Número, Bairro..."
                            value={formData.address}
                            onChange={e => setFormData({ ...formData, address: e.target.value })}
                            className="bg-background"
                        />

                        <div className="space-y-2">
                            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Observações
                            </label>
                            <textarea
                                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-foreground border-border"
                                placeholder="Adicione notas importantes sobre o cliente..."
                                rows={3}
                                value={formData.notes}
                                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                            />
                        </div>
                    </form>
                </div>

                {/* Footer (Fixed Actions) */}
                <div className="flex items-center justify-end gap-3 p-6 pt-4 border-t border-border bg-card rounded-b-xl">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        type="button"
                        className="h-10 px-4"
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        form="client-form"
                        disabled={loading}
                        className="h-10 px-4 min-w-[120px]"
                    >
                        {loading ? 'Salvando...' : (clientToEdit ? 'Salvar' : 'Criar Cliente')}
                    </Button>
                </div>
            </div>
        </div>
    );
}
