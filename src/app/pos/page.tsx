'use client';

import { useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ClientModal } from '@/components/modals/ClientModal';
import { ShoppingCart, Trash, CheckCircle, User, Plus, X, MagnifyingGlass, Barcode, CreditCard, Money } from '@phosphor-icons/react';
import { useCashRegister } from '@/hooks/useCashRegister';

type CartItem = {
    product: any;
    quantity: number;
};

export default function POSPage() {
    const [barcode, setBarcode] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('dinheiro');
    const [installments, setInstallments] = useState(1);
    const [entryAmount, setEntryAmount] = useState(0);

    const { currentRegister, loading: registerLoading } = useCashRegister();

    // Client State
    const [selectedClient, setSelectedClient] = useState<any>(null);
    const [clientSearch, setClientSearch] = useState('');
    const [clientSuggestions, setClientSuggestions] = useState<any[]>([]);
    const [showClientModal, setShowClientModal] = useState(false);

    // Coupon State
    const [couponCode, setCouponCode] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

    // Product Search State
    const [productSuggestions, setProductSuggestions] = useState<any[]>([]);
    const [searchMode, setSearchMode] = useState<'product' | 'os'>('product');

    // Cart Actions
    const addToCart = (product: any) => {
        setCart(prev => {
            const existing = prev.find(item => item.product.id === product.id);
            if (existing) {
                return prev.map(item =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...prev, { product, quantity: 1 }];
        });
    };

    const removeFromCart = (productId: string) => {
        setCart(prev => prev.filter(item => item.product.id !== productId));
    };

    const handleApplyCoupon = async () => {
        if (!couponCode) return;
        setLoading(true);
        const { data, error } = await supabase
            .from('coupons')
            .select('*')
            .eq('code', couponCode)
            .eq('active', true)
            .single();

        if (error || !data) {
            alert('Cupom inválido ou expirado');
            setAppliedCoupon(null);
        } else {
            setAppliedCoupon(data);
            alert('Cupom aplicado!');
        }
        setLoading(false);
    };

    const subtotal = cart.reduce((acc, item) => acc + (item.product.sell_price * item.quantity), 0);
    const totalCost = cart.reduce((acc, item) => acc + ((item.product.cost_price || 0) * item.quantity), 0);
    const discount = appliedCoupon
        ? (appliedCoupon.discount_type === 'percentage'
            ? (subtotal * (appliedCoupon.discount_value / 100))
            : appliedCoupon.discount_value)
        : 0;
    const total = Math.max(0, subtotal - discount);

    const barcodeInputRef = useRef<HTMLInputElement>(null);

    // Focus input on load
    useEffect(() => {
        barcodeInputRef.current?.focus();
    }, []);

    // Product Autocomplete
    useEffect(() => {
        const searchProducts = async () => {
            if (searchMode !== 'product') return;
            if (barcode.length < 3) {
                setProductSuggestions([]);
                return;
            }

            const { data } = await supabase
                .from('products')
                .select('*')
                .ilike('name', `%${barcode}%`)
                .limit(5);

            if (data) setProductSuggestions(data);
        };

        const timeout = setTimeout(searchProducts, 300);
        return () => clearTimeout(timeout);
    }, [barcode, searchMode]);

    // Client Autocomplete (Existing)
    useEffect(() => {
        const searchClients = async () => {
            if (clientSearch.length < 3) {
                setClientSuggestions([]);
                return;
            }
            const { data } = await supabase
                .from('clients')
                .select('*')
                .or(`full_name.ilike.%${clientSearch}%,cpf.ilike.%${clientSearch}%`)
                .limit(5);
            if (data) setClientSuggestions(data);
        };

        const timeout = setTimeout(searchClients, 300);
        return () => clearTimeout(timeout);
    }, [clientSearch]);

    const handleScan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!barcode) return;

        setLoading(true);

        if (searchMode === 'os') {
            const { data: osList } = await supabase
                .from('service_orders')
                .select('*, client:clients(full_name)')
                .or(`id.eq.${barcode},client.full_name.ilike.%${barcode}%`)
                .neq('status', 'entregue')
                .limit(5);

            if (osList && osList.length > 0) {
                if (osList.length === 1) {
                    addOsToCart(osList[0]);
                    setBarcode('');
                } else {
                    alert(`Encontradas ${osList.length} O.S. com esse critério. Por favor seja mais específico (ID).`);
                }
            } else {
                alert('Ordem de Serviço não encontrada ou já finalizada.');
            }

        } else {
            const { data } = await supabase
                .from('products')
                .select('*')
                .or(`barcode.eq.${barcode},name.ilike.%${barcode}%`)
                .limit(1);

            if (data && data.length > 0) {
                const product = data[0];
                addToCart(product);
                setBarcode('');
            } else {
                alert('Produto não encontrado');
            }
        }
        setLoading(false);
    };

    const addOsToCart = (os: any) => {
        const osProduct = {
            id: os.id,
            name: `O.S. #${os.id.slice(0, 6)} - ${os.device_model}`,
            sell_price: os.total_price || 0,
            cost_price: os.parts_cost || 0, // Track cost of parts
            stock_quantity: 1,
            is_os: true,
            original_os: os
        };

        setCart(prev => {
            if (prev.find(item => item.product.id === osProduct.id)) {
                alert('Esta O.S. já está no carrinho.');
                return prev;
            }
            return [...prev, { product: osProduct, quantity: 1 }];
        });

        if (os.client && !selectedClient) {
            if (os.client_id) {
                supabase.from('clients').select('*').eq('id', os.client_id).single()
                    .then(({ data }) => { if (data) setSelectedClient(data); });
            }
        }
    };

    const handleFinishSale = async () => {
        if (cart.length === 0) return;

        if (!currentRegister) {
            alert('Erro: O Caixa está fechado! Abra o caixa no menu "Caixa" antes de realizar vendas.');
            return;
        }

        if (!confirm('Finalizar venda?')) return;

        setLoading(true);

        try {
            const hasEntry = entryAmount > 0;
            const osItems = cart.filter(i => i.product.is_os);
            const linkedOsId = osItems.length === 1 ? osItems[0].product.id : null;

            if (hasEntry) {
                // 1. Paid Entry Transaction
                const { error: entryError } = await supabase.from('transactions').insert([{
                    type: 'income',
                    category: 'venda_balcao',
                    description: `Entrada PDV - ${selectedClient?.full_name || 'Consumidor'}`,
                    amount: entryAmount,
                    payment_method: paymentMethod,
                    installments: 1,
                    client_id: selectedClient?.id || null,
                    status: 'paid',
                    cash_register_id: currentRegister.id,
                    os_id: linkedOsId
                }]);
                if (entryError) throw entryError;

                // 2. Remaining Installments
                const remainingAmount = total - entryAmount;
                if (remainingAmount > 0.01) {
                    const { error: installError } = await supabase.from('transactions').insert([{
                        type: 'income',
                        category: 'venda_balcao_parcelado',
                        description: `Parcelamento PDV (${installments}x) - ${selectedClient?.full_name || 'Consumidor'}`,
                        amount: remainingAmount,
                        payment_method: paymentMethod,
                        installments: installments,
                        client_id: selectedClient?.id || null,
                        discount_amount: discount,
                        coupon_code: appliedCoupon ? appliedCoupon.code : null,
                        status: 'pending',
                        os_id: linkedOsId,
                        cost_amount: ((total - entryAmount) / total) * totalCost
                    }]);
                    if (installError) throw installError;
                }

            } else {
                // Standard Single Transaction
                const { error: transError } = await supabase.from('transactions').insert([{
                    type: 'income',
                    category: 'venda_balcao',
                    description: osItems.length > 0 ? 'Venda PDV + O.S.' : 'Venda PDV',
                    amount: total,
                    payment_method: paymentMethod,
                    installments: Number(installments),
                    client_id: selectedClient?.id || null,
                    discount_amount: discount,
                    coupon_code: appliedCoupon ? appliedCoupon.code : null,
                    status: paymentMethod === 'cartao_credito' ? 'paid' : (installments > 1 ? 'pending' : 'paid'),
                    cash_register_id: currentRegister.id,
                    os_id: linkedOsId, // Link if applicable
                    cost_amount: totalCost
                }]);

                if (transError) throw transError;
            }

            // 2. Deduct Stock for PRODUCTS
            for (const item of cart) {
                if (!item.product.is_os) {
                    const { error: stockError } = await supabase.rpc('decrement_stock', {
                        p_id: item.product.id,
                        q: item.quantity
                    });

                    if (stockError) {
                        console.error('Error updating stock, falling back to direct update', stockError);
                        await supabase.from('products').update({
                            stock_quantity: item.product.stock_quantity - item.quantity
                        }).eq('id', item.product.id);
                    }
                } else {
                    await supabase.from('service_orders').update({
                        status: 'entregue',
                        exit_date: new Date().toISOString()
                    }).eq('id', item.product.id);
                }
            }

            alert('Venda Finalizada!');
            setCart([]);
            setAppliedCoupon(null);
            setCouponCode('');
            setSelectedClient(null);
        } catch (e) {
            console.error(e);
            alert('Erro ao finalizar venda.');
        } finally {
            setLoading(false);
            barcodeInputRef.current?.focus();
        }
    };

    if (registerLoading) {
        return <div className="h-full flex items-center justify-center text-muted-foreground animate-pulse">Carregando PDV...</div>;
    }

    if (!currentRegister) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-lg mx-auto w-full p-4">
                <Card className="w-full p-8 text-center flex flex-col gap-6 animate-in fade-in zoom-in-95">
                    <div className="mx-auto bg-muted p-4 rounded-full text-primary">
                        <ShoppingCart size={48} weight="fill" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Caixa Fechado</h1>
                        <p className="text-muted-foreground mt-2">Para vender, abra o caixa primeiro.</p>
                    </div>
                    <Button onClick={() => window.location.href = '/caixa'} fullWidth size="lg">
                        Ir para o Caixa
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex flex-col lg:grid lg:grid-cols-[1.5fr_1fr] gap-4 h-[calc(100vh-2rem)] lg:h-[calc(100vh-4rem)] max-h-screen">
            {/* Left Column: Title and Cart List */}
            <div className="flex flex-col gap-4 h-full min-h-0">
                <h1 className="text-2xl font-bold tracking-tight hidden lg:block">Frente de Caixa (PDV)</h1>

                <Card className="flex-1 flex flex-col min-h-0 overflow-hidden shadow-md">
                    <div className="flex-1 overflow-y-auto min-h-0">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border sticky top-0 backdrop-blur-sm z-10">
                                <tr>
                                    <th className="px-4 py-3">Produto</th>
                                    <th className="px-4 py-3 text-center">Qtd</th>
                                    <th className="px-4 py-3 text-right">Unit.</th>
                                    <th className="px-4 py-3 text-right">Total</th>
                                    <th className="px-4 py-3 w-10"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {cart.map(item => (
                                    <tr key={item.product.id} className="bg-card hover:bg-muted/50 transition-colors">
                                        <td className="px-4 py-3 font-medium">{item.product.name}</td>
                                        <td className="px-4 py-3 text-center">{item.product.is_os ? 1 : item.quantity}</td>
                                        <td className="px-4 py-3 text-right">R$ {item.product.sell_price.toFixed(2)}</td>
                                        <td className="px-4 py-3 text-right font-bold text-primary">R$ {(item.product.sell_price * item.quantity).toFixed(2)}</td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                onClick={() => removeFromCart(item.product.id)}
                                                className="text-red-500 hover:text-red-700 hover:bg-red-100 p-2 rounded-full transition-colors"
                                            >
                                                <Trash size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {cart.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="py-20 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
                                            <ShoppingCart size={48} className="opacity-20" />
                                            <p>Carrinho vazio</p>
                                            <p className="text-xs">Escaneie um produto para começar</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>

            {/* Right Column: Controls */}
            <div className="flex flex-col gap-4 h-full min-h-0 overflow-y-auto">
                {/* Search Bar */}
                <Card className="p-4 shadow-sm shrink-0">
                    <form onSubmit={handleScan} className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-semibold flex items-center gap-2">
                                {searchMode === 'product' ? <Barcode size={18} /> : <MagnifyingGlass size={18} />}
                                {searchMode === 'product' ? 'Produto' : 'Ordem de Serviço'}
                            </label>
                            <div className="flex bg-muted p-1 rounded-md">
                                <button
                                    type="button"
                                    onClick={() => { setSearchMode('product'); barcodeInputRef.current?.focus(); }}
                                    className={`px-3 py-1 text-xs font-medium rounded-sm transition-all ${searchMode === 'product' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    Produto
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setSearchMode('os'); barcodeInputRef.current?.focus(); }}
                                    className={`px-3 py-1 text-xs font-medium rounded-sm transition-all ${searchMode === 'os' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    O.S.
                                </button>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Input
                                    ref={barcodeInputRef}
                                    value={barcode}
                                    onChange={e => setBarcode(e.target.value)}
                                    placeholder={searchMode === 'product' ? "Nome ou Código..." : "Nº da O.S. ou Cliente..."}
                                    className="pr-10 h-11 text-lg"
                                    autoComplete="off"
                                />
                                {searchMode === 'product' && productSuggestions.length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-border rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                                        {productSuggestions.map(product => (
                                            <button
                                                key={product.id}
                                                type="button"
                                                onClick={() => {
                                                    addToCart(product);
                                                    setBarcode('');
                                                    setProductSuggestions([]);
                                                    barcodeInputRef.current?.focus();
                                                }}
                                                className="w-full text-left px-4 py-3 hover:bg-muted flex justify-between items-center border-b border-border last:border-0"
                                            >
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-sm">{product.name}</span>
                                                    <span className="text-xs text-muted-foreground">Estoque: {product.stock_quantity}</span>
                                                </div>
                                                <span className="font-bold text-primary">R$ {product.sell_price.toFixed(2)}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <Button type="submit" disabled={loading} size="lg" className="px-6">
                                <Plus size={24} />
                            </Button>
                        </div>
                    </form>
                </Card>

                {/* Totals & Payment */}
                <Card className="flex-1 flex flex-col gap-4 p-4 lg:p-6 shadow-md overflow-y-auto min-h-0">

                    {/* Summary */}
                    <div className="space-y-2">
                        <div className="flex justify-between items-center pb-2 border-b border-border">
                            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Resumo</span>
                            <span className="text-sm font-medium bg-muted px-2 py-1 rounded-full">{cart.reduce((a, b) => a + b.quantity, 0)} itens</span>
                        </div>

                        <div className="flex justify-between items-end py-2">
                            <span className="text-lg font-medium">Total</span>
                            <div className="text-right">
                                {discount > 0 && (
                                    <div className="text-xs text-emerald-500 font-medium mb-1">
                                        Desconto: - R$ {discount.toFixed(2)}
                                    </div>
                                )}
                                <span className="text-4xl font-black text-primary tracking-tight">
                                    R$ {(total - discount).toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="space-y-4 pt-2">
                        {/* Coupon */}
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 block">Cupom</label>
                            <div className="flex gap-2">
                                <Input
                                    placeholder="CÓDIGO"
                                    value={couponCode}
                                    onChange={e => setCouponCode(e.target.value.toUpperCase())}
                                    disabled={!!appliedCoupon}
                                    className="uppercase font-medium"
                                />
                                {appliedCoupon ? (
                                    <Button onClick={() => { setAppliedCoupon(null); setCouponCode(''); }} variant="outline" className="text-red-500 border-red-500 hover:bg-red-50">
                                        <X size={20} />
                                    </Button>
                                ) : (
                                    <Button onClick={handleApplyCoupon} disabled={!couponCode || loading} variant="secondary">
                                        Aplicar
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Payment Method */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2">
                                <label className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 block">Pagamento</label>
                                <select
                                    value={paymentMethod}
                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                    className="w-full h-11 px-3 rounded-md border border-border bg-background text-sm focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                                >
                                    <option value="dinheiro">💵 Dinheiro</option>
                                    <option value="cartao_credito">💳 Crédito</option>
                                    <option value="cartao_debito">💳 Débito</option>
                                    <option value="pix">💠 PIX</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 block">Parcelas</label>
                                <select
                                    value={installments}
                                    onChange={(e) => setInstallments(Number(e.target.value))}
                                    className="w-full h-11 px-3 rounded-md border border-border bg-background text-sm"
                                >
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => (
                                        <option key={num} value={num}>{num}x</option>
                                    ))}
                                </select>
                            </div>

                            {/* Entry Input */}
                            {installments > 1 && total > 0 && (
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 block">Entrada</label>
                                    <Input
                                        type="number"
                                        min="0"
                                        max={total}
                                        step="0.01"
                                        value={entryAmount}
                                        onChange={e => setEntryAmount(Number(e.target.value))}
                                        placeholder="0,00"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Client Selection */}
                        <div>
                            <label className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 block">Cliente</label>
                            {!selectedClient ? (
                                <div className="flex gap-2 relative">
                                    <div className="relative flex-1">
                                        <Input
                                            placeholder="Buscar (Nome/CPF)..."
                                            value={clientSearch}
                                            onChange={e => setClientSearch(e.target.value)}
                                        />
                                        {clientSuggestions.length > 0 && (
                                            <div className="absolute bottom-full left-0 right-0 mb-1 bg-popover border border-border rounded-md shadow-lg z-50 max-h-40 overflow-y-auto">
                                                {clientSuggestions.map(client => (
                                                    <button
                                                        key={client.id}
                                                        type="button"
                                                        onClick={() => { setSelectedClient(client); setClientSearch(''); setClientSuggestions([]); }}
                                                        className="w-full text-left px-3 py-2 hover:bg-muted font-medium text-sm"
                                                    >
                                                        {client.full_name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <Button onClick={() => setShowClientModal(true)} title="Novo Cliente" className="px-3">
                                        <Plus size={20} />
                                    </Button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border">
                                    <div className="flex items-center gap-2 overflow-hidden">
                                        <div className="bg-primary/10 p-1.5 rounded-full text-primary shrink-0">
                                            <User size={16} weight="fill" />
                                        </div>
                                        <div className="truncate">
                                            <div className="text-sm font-semibold truncate">{selectedClient.full_name}</div>
                                            <div className="text-xs text-muted-foreground">{selectedClient.cpf || selectedClient.phone || 'Sem documento'}</div>
                                        </div>
                                    </div>
                                    <button onClick={() => setSelectedClient(null)} className="text-muted-foreground hover:text-red-500 p-1">
                                        <X size={16} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Finalize Button */}
                    <div className="mt-auto pt-4 border-t border-border">
                        <Button
                            fullWidth
                            onClick={handleFinishSale}
                            disabled={loading || cart.length === 0}
                            size="lg"
                            className="w-full h-14 text-lg font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
                        >
                            <CheckCircle size={28} weight="fill" className="mr-2" />
                            Finalizar Venda
                        </Button>
                    </div>
                </Card>
            </div>

            <ClientModal
                isOpen={showClientModal}
                onClose={() => setShowClientModal(false)}
                onSuccess={(newClient) => {
                    setSelectedClient(newClient);
                }}
            />
        </div>
    );
}
