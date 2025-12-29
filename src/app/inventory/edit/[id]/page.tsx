'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ArrowLeft, Plus, Trash, X, Barcode } from '@phosphor-icons/react';

type Category = {
    id: string;
    name: string;
};

export default function EditProductPage() {
    const router = useRouter();
    const params = useParams();
    const productId = params.id as string;

    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const barcodeInputRef = useRef<HTMLInputElement>(null);

    // Category Management State
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [categoryLoading, setCategoryLoading] = useState(false);

    const [isDevice, setIsDevice] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        category: '',
        brand: '',
        model: '',
        color: '',
        imei: '',
        condition: '', // Novo, Seminovo, etc
        battery_health: '',
        capacity: '',
        stock_quantity: 0,
        min_stock_alert: 5,
        cost_price: 0,
        sell_price: 0,
        barcode: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        // Fetch Categories
        const { data: catData } = await supabase
            .from('categories')
            .select('*')
            .order('name');

        if (catData) setCategories(catData);

        // Fetch Product
        if (productId) {
            const { data: productData, error } = await supabase
                .from('products')
                .select('*')
                .eq('id', productId)
                .single();

            if (error || !productData) {
                alert('Produto não encontrado');
                router.push('/inventory');
                return;
            }

            setFormData({
                name: productData.name || '',
                category: productData.category || '',
                brand: productData.brand || '',
                model: productData.model || '',
                color: productData.color || '',
                imei: productData.imei || '',
                condition: productData.condition || '',
                battery_health: productData.battery_health || '',
                capacity: productData.capacity || '',
                stock_quantity: productData.stock_quantity || 0,
                min_stock_alert: productData.min_stock_alert || 0,
                cost_price: productData.cost_price || 0,
                sell_price: productData.sell_price || 0,
                barcode: productData.barcode || ''
            });
            setIsDevice(productData.is_device);
        }
        setLoading(false);
    };

    const handleAddCategory = async () => {
        if (!newCategoryName.trim()) return;
        setCategoryLoading(true);

        const { data, error } = await supabase
            .from('categories')
            .insert([{ name: newCategoryName }])
            .select()
            .single();

        if (error) {
            alert('Erro ao adicionar categoria. Verifique se já existe.');
        } else if (data) {
            setCategories(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
            setNewCategoryName('');
            setFormData(prev => ({ ...prev, category: data.name })); // Auto-select new category
        }
        setCategoryLoading(false);
    };

    const handleDeleteCategory = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir esta categoria?')) return;

        const { error } = await supabase
            .from('categories')
            .delete()
            .eq('id', id);

        if (error) {
            alert('Erro ao excluir categoria.');
        } else {
            setCategories(prev => prev.filter(c => c.id !== id));
            // Reset selection if deleted category was selected
            if (categories.find(c => c.id === id)?.name === formData.category) {
                setFormData(prev => ({ ...prev, category: '' }));
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const { error } = await supabase
            .from('products')
            .update({ ...formData, is_device: isDevice })
            .eq('id', productId);

        if (error) {
            console.error(error);
            alert('Erro ao atualizar produto');
        } else {
            alert('Produto atualizado!');
            router.push('/inventory');
        }
        setLoading(false);
    };

    const handleChange = (e: any) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: (name.includes('price') || name.includes('quantity') || name.includes('alert')) ? Number(value) : value
        }));
    };

    if (loading && !formData.name) {
        return <div style={{ padding: '2rem' }}>Carregando...</div>;
    }

    return (
        <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Button variant="outline" onClick={() => router.back()}><ArrowLeft size={20} /></Button>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold' }}>Editar Produto</h1>
            </div>

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardHeader title="Dados do Produto" />

                    {/* Device Type Toggle (Disabled in Edit usually, but lets optional allow change or just show info) 
                        Ideally type shouldn't change drastically, but let's keep editable for flexibility
                    */}
                    <div style={{ padding: '0 1.5rem', marginBottom: '1.5rem' }}>
                        <label style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', display: 'block' }}>Tipo do Item</label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button
                                type="button"
                                onClick={() => setIsDevice(false)}
                                style={{
                                    flex: 1, padding: '0.75rem', borderRadius: '0.5rem',
                                    border: !isDevice ? '2px solid var(--primary)' : '1px solid var(--border)',
                                    backgroundColor: !isDevice ? 'rgba(var(--primary-rgb), 0.1)' : 'transparent',
                                    color: !isDevice ? 'var(--primary)' : 'var(--foreground-muted)',
                                    fontWeight: !isDevice ? 700 : 400,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                Produto Comum
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsDevice(true);
                                    if (!formData.category) setFormData(prev => ({ ...prev, category: 'Eletrônico' }));
                                }}
                                style={{
                                    flex: 1, padding: '0.75rem', borderRadius: '0.5rem',
                                    border: isDevice ? '2px solid var(--primary)' : '1px solid var(--border)',
                                    backgroundColor: isDevice ? 'rgba(var(--primary-rgb), 0.1)' : 'transparent',
                                    color: isDevice ? 'var(--primary)' : 'var(--foreground-muted)',
                                    fontWeight: isDevice ? 700 : 400,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                Aparelho (Celular/Tablet)
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <div className="col-span-full">
                            <Input label="Nome do Produto/Aparelho *" name="name" required value={formData.name} onChange={handleChange} />
                        </div>

                        {!isDevice && (
                            <div>
                                <label style={{ fontSize: '0.875rem', fontWeight: 500, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    Categoria
                                    <button
                                        type="button"
                                        onClick={() => setShowCategoryModal(true)}
                                        style={{ color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer' }}
                                    >
                                        Gerenciar +
                                    </button>
                                </label>
                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    required={!isDevice}
                                    style={{ width: '100%', height: '2.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', padding: '0 0.75rem' }}
                                >
                                    <option value="">Selecione...</option>
                                    {categories.map(c => (
                                        <option key={c.id} value={c.name}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <Input label="Marca" name="brand" value={formData.brand} onChange={handleChange} />
                        <Input label={isDevice ? "Modelo (Ex: iPhone 11)" : "Modelo Compatível"} name="model" value={formData.model} onChange={handleChange} />
                        <Input label="Cor" name="color" value={formData.color} onChange={handleChange} />

                        {isDevice && (
                            <>
                                <Input label="IMEI / Nº Série" name="imei" value={formData.imei} onChange={handleChange} placeholder="Opcional se for novo" />
                                <Input label="Capacidade (ex: 128GB)" name="capacity" value={formData.capacity} onChange={handleChange} />

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Condição</label>
                                    <select
                                        name="condition"
                                        value={formData.condition}
                                        onChange={handleChange}
                                        style={{ height: '2.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', padding: '0 0.75rem' }}
                                    >
                                        <option value="">Selecione...</option>
                                        <option value="Novo">Novo</option>
                                        <option value="Seminovo">Seminovo (Usado)</option>
                                        <option value="Vitrine">Vitrine/Open Box</option>
                                        <option value="Defeito">Com Defeito</option>
                                    </select>
                                </div>

                                <Input label="Saúde da Bateria (%)" name="battery_health" value={formData.battery_health} onChange={handleChange} placeholder="Ex: 100%" />
                            </>
                        )}

                        <div>
                            <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Código de Barras</label>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <div style={{ flex: 1 }}>
                                    <Input
                                        name="barcode"
                                        value={formData.barcode}
                                        onChange={handleChange}
                                        ref={barcodeInputRef}
                                        placeholder="Escaneie ou digite..."
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                            }
                                        }}
                                    />
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => barcodeInputRef.current?.focus()}
                                    title="Clique para escanear"
                                >
                                    <Barcode size={24} />
                                </Button>
                            </div>
                        </div>

                        <Input label="Preço Custo (R$)" name="cost_price" type="number" step="0.01" value={formData.cost_price} onChange={handleChange} />
                        <Input label="Preço Venda (R$)" name="sell_price" type="number" step="0.01" value={formData.sell_price} onChange={handleChange} />

                        <Input label="Quantidade em Estoque" name="stock_quantity" type="number" value={formData.stock_quantity} onChange={handleChange} />
                        <Input label="Alerta de Estoque Mínimo" name="min_stock_alert" type="number" value={formData.min_stock_alert} onChange={handleChange} />
                    </div>

                    <div style={{ marginTop: '1.5rem' }}>
                        <Button type="submit" disabled={loading}>Salvar Alterações</Button>
                    </div>
                </Card>
            </form>

            {/* Category Management Modal */}
            {showCategoryModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <div style={{ backgroundColor: 'var(--card)', padding: '2rem', borderRadius: '1rem', width: '90%', maxWidth: '400px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Gerenciar Categorias</h3>
                            <button onClick={() => setShowCategoryModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={24} /></button>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                            <Input
                                placeholder="Nova Categoria"
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                            />
                            <Button onClick={handleAddCategory} disabled={categoryLoading}>
                                <Plus size={20} />
                            </Button>
                        </div>

                        <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {categories.map(c => (
                                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', border: '1px solid var(--border)', borderRadius: '0.5rem' }}>
                                    <span>{c.name}</span>
                                    <button
                                        onClick={() => handleDeleteCategory(c.id)}
                                        style={{ color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer' }}
                                    >
                                        <Trash size={20} />
                                    </button>
                                </div>
                            ))}
                            {categories.length === 0 && <p style={{ textAlign: 'center', color: 'var(--muted-foreground)' }}>Nenhuma categoria cadastrada.</p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
