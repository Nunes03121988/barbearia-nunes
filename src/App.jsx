import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Wallet,
  Scissors,
  Plus,
  Minus,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Edit3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Menu,
  X,
  LogOut,
  Save,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { supabase } from './supabaseClient';
import LoginScreen from './components/LoginScreen';

const INITIAL_CATALOG = [
  { id: 'c1', name: 'Corte Degradê', category: 'servico', price: 35, stock_qty: 0, min_stock: 0, active: true },
  { id: 'c2', name: 'Corte Social', category: 'servico', price: 30, stock_qty: 0, min_stock: 0, active: true },
  { id: 'c3', name: 'Barba Completa', category: 'servico', price: 25, stock_qty: 0, min_stock: 0, active: true },
  { id: 'c4', name: 'Corte + Barba (Combo)', category: 'servico', price: 55, stock_qty: 0, min_stock: 0, active: true },
  { id: 'c5', name: 'Sobrancelha na Navalha', category: 'servico', price: 10, stock_qty: 0, min_stock: 0, active: true },
  { id: 'c6', name: 'Pomada Modeladora Matte', category: 'produto', price: 35, stock_qty: 10, min_stock: 3, active: true },
  { id: 'c7', name: 'Óleo para Barba', category: 'produto', price: 30, stock_qty: 8, min_stock: 2, active: true },
  { id: 'c8', name: 'Minoxidil 5%', category: 'produto', price: 65, stock_qty: 5, min_stock: 2, active: true },
];

const PAYMENT_METHODS = ['Pix', 'Dinheiro', 'Cartão de Débito', 'Cartão de Crédito'];

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);

const getTodayISO = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
};

const getCurrentTime = () => {
  const d = new Date();
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

export default function App() {
  // Autenticação e Perfil
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Navegação e UI
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Logo (salvo localmente no navegador)
  const [logoSrc, setLogoSrc] = useState(() => localStorage.getItem('bn_logo') || '');

  // Dados principais (sincronizados com Supabase)
  const [barbers, setBarbers] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [clients, setClients] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [cashMovements, setCashMovements] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Estado do PDV
  const [cart, setCart] = useState([]);
  const [selectedBarberId, setSelectedBarberId] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [discountType, setDiscountType] = useState('R$');
  const [discountValue, setDiscountValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Pix');
  const [saleStatus, setSaleStatus] = useState('Pago');
  const [pdvSearch, setPdvSearch] = useState('');
  const [pdvCategory, setPdvCategory] = useState('todos');

  // Estado de Clientes (CRM)
  const [clientSearch, setClientSearch] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientPref, setNewClientPref] = useState('');

  // Estado de Financeiro / Despesas / Caixa
  const [expenseCategory, setExpenseCategory] = useState('Aluguel / Contas');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseValue, setExpenseValue] = useState('');
  const [cashType, setCashType] = useState('suprimento');
  const [cashDesc, setCashDesc] = useState('');
  const [cashValue, setCashValue] = useState('');

  // Estado de Catálogo (Serviços & Equipe)
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('servico');
  const [itemPrice, setItemPrice] = useState('');

  // Estado de Filtro de Período (Visão Geral / Histórico)
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Estado de edição de comissão da equipe
  const [editingCommissions, setEditingCommissions] = useState({});
  const [editingProductCommissions, setEditingProductCommissions] = useState({});

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  // Verifica sessão existente no Supabase ao abrir o app
  useEffect(() => {
    let mounted = true;
    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const sessionUser = data?.session?.user;
        if (sessionUser && mounted) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', sessionUser.id)
            .single();

          const userObj = profile
            ? {
                id: sessionUser.id,
                email: sessionUser.email,
                name: profile.name,
                role: profile.role,
                commission_rate: Number(profile.commission_rate) || 50,
                product_commission_rate: Number(profile.product_commission_rate) ?? 15,
              }
            : {
                id: sessionUser.id,
                email: sessionUser.email,
                name: sessionUser.email.split('@')[0],
                role: 'barber',
                commission_rate: 50,
                product_commission_rate: 15,
              };

          setCurrentUser(userObj);
          setActiveTab(userObj.role === 'admin' ? 'dashboard' : 'pdv');
        }
      } catch (err) {
        console.error('Erro ao verificar sessão:', err);
      } finally {
        if (mounted) setAuthChecking(false);
      }
    };
    checkSession();
    return () => {
      mounted = false;
    };
  }, []);

  // Carrega todos os dados do Supabase quando o usuário faz login
  const fetchAllData = async () => {
    if (!currentUser) return;
    setLoadingData(true);
    try {
      const [pRes, catRes, cliRes, sRes, eRes, cmRes] = await Promise.all([
        supabase.from('profiles').select('*').order('name'),
        supabase.from('catalog').select('*').order('category').order('name'),
        supabase.from('clients').select('*').order('name'),
        supabase.from('sales').select('*').order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').order('created_at', { ascending: false }),
        supabase.from('cash_movements').select('*').order('created_at', { ascending: false }),
      ]);

      if (pRes.data && pRes.data.length > 0) {
        setBarbers(pRes.data);
        setSelectedBarberId((prev) => prev || currentUser.id || pRes.data[0].id);
      } else {
        setBarbers([currentUser]);
        setSelectedBarberId(currentUser.id);
      }

      if (catRes.data && catRes.data.length > 0) {
        setCatalog(catRes.data);
      } else {
        setCatalog(INITIAL_CATALOG);
      }

      setClients(cliRes.data || []);
      setSales(sRes.data || []);
      setExpenses(eRes.data || []);
      setCashMovements(cmRes.data || []);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
      showToast('Erro ao sincronizar com o banco de dados.', 'error');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchAllData();
    }
  }, [currentUser]);

  // Logout seguro
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Erro ao sair:', err);
    } finally {
      setCurrentUser(null);
      setIsMobileMenuOpen(false);
      setCart([]);
    }
  };

  // Upload de logo
  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setLogoSrc(result);
      localStorage.setItem('bn_logo', result);
      showToast('Logo atualizada com sucesso!');
    };
    reader.readAsDataURL(file);
  };

  // --- Cálculos do PDV ---
  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + Number(item.price) * item.qty, 0),
    [cart]
  );

  const numericDiscount = Number(discountValue) || 0;
  const discountAmount = useMemo(() => {
    if (discountType === '%') {
      return Math.min(subtotal, (subtotal * numericDiscount) / 100);
    }
    return Math.min(subtotal, numericDiscount);
  }, [subtotal, discountType, numericDiscount]);

  const totalSale = Math.max(0, subtotal - discountAmount);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  // Finalizar Venda no Supabase
  const handleFinishSale = async () => {
    if (cart.length === 0) {
      showToast('Adicione pelo menos um serviço ou produto.', 'error');
      return;
    }

    const barber = barbers.find((b) => b.id === selectedBarberId) || currentUser;
    const client = clients.find((c) => c.id === selectedClientId);

    const newSalePayload = {
      date: getTodayISO(),
      time: getCurrentTime(),
      barber_id: barber.id,
      barber_name: barber.name,
      client_id: client ? client.id : null,
      client_name: client ? client.name : 'Cliente Avulso',
      items: cart.map((i) => ({
        id: i.id,
        name: i.name,
        category: i.category,
        price: Number(i.price),
        qty: i.qty,
      })),
      subtotal,
      discount_type: discountType,
      discount_value: numericDiscount,
      total: totalSale,
      payment_method: paymentMethod,
      status: saleStatus,
      commission_paid: false,
    };

    try {
      const { data, error } = await supabase.from('sales').insert([newSalePayload]).select().single();
      if (error) throw error;
      setSales((prev) => [data, ...prev]);
      setCart([]);
      setDiscountValue('');
      setSelectedClientId('');
      showToast('Venda registrada e sincronizada!');
    } catch (err) {
      console.error('Erro ao salvar venda:', err);
      showToast('Erro ao salvar venda no Supabase.', 'error');
    }
  };

  // Dar baixa em venda pendente
  const handleMarkAsPaid = async (saleId) => {
    try {
      const { error } = await supabase.from('sales').update({ status: 'Pago' }).eq('id', saleId);
      if (error) throw error;
      setSales((prev) => prev.map((s) => (s.id === saleId ? { ...s, status: 'Pago' } : s)));
      showToast('Pagamento confirmado!');
    } catch (err) {
      showToast('Erro ao atualizar pagamento.', 'error');
    }
  };

  // Excluir venda
  const handleDeleteSale = async (saleId) => {
    try {
      const { error } = await supabase.from('sales').delete().eq('id', saleId);
      if (error) throw error;
      setSales((prev) => prev.filter((s) => s.id !== saleId));
      showToast('Lançamento excluído.');
    } catch (err) {
      showToast('Erro ao excluir venda.', 'error');
    }
  };

  // Pagar comissão de um barbeiro
  const handlePayBarberCommission = async (barberId) => {
    const unpaidIds = sales
      .filter((s) => s.barber_id === barberId && s.status === 'Pago' && !s.commission_paid)
      .map((s) => s.id);
    if (unpaidIds.length === 0) {
      showToast('Não há comissões pendentes para este barbeiro.', 'error');
      return;
    }
    try {
      const { error } = await supabase
        .from('sales')
        .update({ commission_paid: true })
        .in('id', unpaidIds);
      if (error) throw error;
      setSales((prev) =>
        prev.map((s) => (unpaidIds.includes(s.id) ? { ...s, commission_paid: true } : s))
      );
      showToast('Comissões marcadas como pagas!');
    } catch (err) {
      showToast('Erro ao baixar comissões.', 'error');
    }
  };

  // --- Clientes (CRM) ---
  const handleAddClient = async (e) => {
    e.preventDefault();
    if (!newClientName.trim()) return;
    try {
      const { data, error } = await supabase
        .from('clients')
        .insert([
          {
            name: newClientName.trim(),
            phone: newClientPhone.trim(),
            preferences: newClientPref.trim(),
          },
        ])
        .select()
        .single();
      if (error) throw error;
      setClients((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewClientName('');
      setNewClientPhone('');
      setNewClientPref('');
      showToast('Cliente cadastrado!');
    } catch (err) {
      showToast('Erro ao cadastrar cliente.', 'error');
    }
  };

  const handleDeleteClient = async (id) => {
    try {
      const { error } = await supabase.from('clients').delete().eq('id', id);
      if (error) throw error;
      setClients((prev) => prev.filter((c) => c.id !== id));
      showToast('Cliente removido.');
    } catch (err) {
      showToast('Erro ao remover cliente.', 'error');
    }
  };

  // --- Despesas e Caixa ---
  const handleAddExpense = async (e) => {
    e.preventDefault();
    const val = Number(expenseValue);
    if (!expenseDesc.trim() || !val) return;
    try {
      const { data, error } = await supabase
        .from('expenses')
        .insert([
          {
            date: getTodayISO(),
            category: expenseCategory,
            description: expenseDesc.trim(),
            value: val,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      setExpenses((prev) => [data, ...prev]);
      setExpenseDesc('');
      setExpenseValue('');
      showToast('Despesa lançada!');
    } catch (err) {
      showToast('Erro ao lançar despesa.', 'error');
    }
  };

  const handleAddCashMovement = async (e) => {
    e.preventDefault();
    const val = Number(cashValue);
    if (!val) return;
    try {
      const { data, error } = await supabase
        .from('cash_movements')
        .insert([
          {
            date: getTodayISO(),
            time: getCurrentTime(),
            type: cashType,
            description: cashDesc.trim() || cashType,
            value: val,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      setCashMovements((prev) => [data, ...prev]);
      setCashDesc('');
      setCashValue('');
      showToast('Movimentação registrada!');
    } catch (err) {
      showToast('Erro ao registrar caixa.', 'error');
    }
  };

  // --- Catálogo (Serviços e Produtos) ---
  const handleSaveCatalogItem = async (e) => {
    e.preventDefault();
    const price = Number(itemPrice);
    if (!itemName.trim() || !price) return;
    try {
      if (editingItemId) {
        const { error } = await supabase
          .from('catalog')
          .update({ name: itemName.trim(), category: itemCategory, price })
          .eq('id', editingItemId);
        if (error) throw error;
        setCatalog((prev) =>
          prev.map((i) =>
            i.id === editingItemId ? { ...i, name: itemName.trim(), category: itemCategory, price } : i
          )
        );
        showToast('Item atualizado!');
      } else {
        const { data, error } = await supabase
          .from('catalog')
          .insert([{ name: itemName.trim(), category: itemCategory, price, active: true }])
          .select()
          .single();
        if (error) throw error;
        setCatalog((prev) => [...prev, data]);
        showToast('Novo item adicionado ao catálogo!');
      }
      setEditingItemId(null);
      setItemName('');
      setItemPrice('');
    } catch (err) {
      showToast('Erro ao salvar no catálogo.', 'error');
    }
  };

  const handleEditCatalogItem = (item) => {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemPrice(String(item.price));
  };

  const handleDeleteCatalogItem = async (id) => {
    try {
      const { error } = await supabase.from('catalog').delete().eq('id', id);
      if (error) throw error;
      setCatalog((prev) => prev.filter((i) => i.id !== id));
      showToast('Item excluído do catálogo.');
    } catch (err) {
      showToast('Erro ao excluir item.', 'error');
    }
  };

  // --- Equipe: atualizar comissão (%) no Supabase ---
  const handleUpdateBarberCommission = async (barberId) => {
    const barber = barbers.find((b) => b.id === barberId);
    const serviceRate = Number(
      editingCommissions[barberId] !== undefined
        ? editingCommissions[barberId]
        : (barber?.commission_rate ?? 50)
    );
    const productRate = Number(
      editingProductCommissions[barberId] !== undefined
        ? editingProductCommissions[barberId]
        : (barber?.product_commission_rate ?? 15)
    );

    if (
      isNaN(serviceRate) ||
      serviceRate < 0 ||
      serviceRate > 100 ||
      isNaN(productRate) ||
      productRate < 0 ||
      productRate > 100
    ) {
      showToast('Informe comissões válidas entre 0% e 100%.', 'error');
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          commission_rate: serviceRate,
          product_commission_rate: productRate,
        })
        .eq('id', barberId);
      if (error) throw error;
      setBarbers((prev) =>
        prev.map((b) =>
          b.id === barberId
            ? { ...b, commission_rate: serviceRate, product_commission_rate: productRate }
            : b
        )
      );
      showToast('Comissões de serviço e produto atualizadas!');
    } catch (err) {
      console.error('Erro ao atualizar comissão:', err);
      showToast('Erro ao atualizar comissão no Supabase.', 'error');
    }
  };

  // --- Atalhos de Período ---
  const applyDatePreset = (preset) => {
    const today = new Date();
    const toISO = (d) => {
      const offset = d.getTimezoneOffset();
      return new Date(d.getTime() - offset * 60000).toISOString().split('T')[0];
    };
    const todayStr = toISO(today);

    if (preset === 'hoje') {
      setFilterStartDate(todayStr);
      setFilterEndDate(todayStr);
    } else if (preset === '7dias') {
      const past = new Date(today);
      past.setDate(today.getDate() - 6);
      setFilterStartDate(toISO(past));
      setFilterEndDate(todayStr);
    } else if (preset === 'mes') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      setFilterStartDate(toISO(firstDay));
      setFilterEndDate(todayStr);
    } else {
      setFilterStartDate('');
      setFilterEndDate('');
    }
  };

  // --- Métricas do Dashboard e Financeiro ---
  const todayISO = getTodayISO();
  const isAdmin = currentUser?.role === 'admin';

  // Vendas filtradas por período
  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      if (filterStartDate && s.date < filterStartDate) return false;
      if (filterEndDate && s.date > filterEndDate) return false;
      return true;
    });
  }, [sales, filterStartDate, filterEndDate]);

  const metrics = useMemo(() => {
    const paidSales = filteredSales.filter((s) => s.status === 'Pago');
    const pendingSales = filteredSales.filter((s) => s.status !== 'Pago');
    const todayPaid = sales.filter((s) => s.status === 'Pago' && s.date === todayISO);

    const revenueTotal = paidSales.reduce((acc, s) => acc + Number(s.total), 0);
    const revenueToday = todayPaid.reduce((acc, s) => acc + Number(s.total), 0);
    const pendingTotal = pendingSales.reduce((acc, s) => acc + Number(s.total), 0);

    const filteredExpenses = expenses.filter((e) => {
      if (filterStartDate && e.date < filterStartDate) return false;
      if (filterEndDate && e.date > filterEndDate) return false;
      return true;
    });
    const expensesTotal = filteredExpenses.reduce((acc, e) => acc + Number(e.value), 0);
    const netProfit = revenueTotal - expensesTotal;

    const suprimentos = cashMovements
      .filter((m) => m.type === 'abertura' || m.type === 'suprimento')
      .reduce((acc, m) => acc + Number(m.value), 0);
    const sangrias = cashMovements
      .filter((m) => m.type === 'sangria')
      .reduce((acc, m) => acc + Number(m.value), 0);
    const cashBalance = suprimentos - sangrias;

    return {
      revenueTotal,
      revenueToday,
      pendingTotal,
      expensesTotal,
      netProfit,
      cashBalance,
      todayCount: todayPaid.length,
      filteredCount: paidSales.length,
    };
  }, [sales, filteredSales, expenses, cashMovements, todayISO, filterStartDate, filterEndDate]);

  // Filtros do PDV e Clientes
  const filteredCatalog = useMemo(() => {
    return catalog.filter((item) => {
      const matchCat = pdvCategory === 'todos' || item.category === pdvCategory;
      const matchSearch = item.name.toLowerCase().includes(pdvSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [catalog, pdvCategory, pdvSearch]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.toLowerCase();
    return clients.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
    );
  }, [clients, clientSearch]);

  // Itens de navegação de acordo com o perfil
  const navItems = useMemo(() => {
    if (isAdmin) {
      return [
        { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
        { id: 'pdv', label: 'Lançamentos (PDV)', icon: ShoppingCart },
        { id: 'clients', label: 'Clientes (CRM)', icon: Users },
        { id: 'finance', label: 'Financeiro & Caixa', icon: Wallet },
        { id: 'services', label: 'Serviços & Equipe', icon: Scissors },
      ];
    }
    return [
      { id: 'pdv', label: 'Lançamentos (PDV)', icon: ShoppingCart },
      { id: 'clients', label: 'Clientes (CRM)', icon: Users },
    ];
  }, [isAdmin]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center text-[#5A1824] font-serif text-lg">
        Carregando sistema...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        logoSrc={logoSrc}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setActiveTab(user.role === 'admin' ? 'dashboard' : 'pdv');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#5A1824] flex flex-col md:flex-row">
      {/* Toast de feedback */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] px-4 py-3 rounded-xl shadow-xl text-sm font-bold flex items-center gap-2 border ${
            toast.type === 'error'
              ? 'bg-rose-800 text-white border-rose-500'
              : 'bg-[#5A1824] text-[#C5A059] border-[#C5A059]'
          }`}
        >
          {toast.type === 'error' ? (
            <XCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Botão fixo de Sair no canto superior direito (sempre visível no celular e desktop) */}
      <button
        onClick={handleLogout}
        title="Sair da conta"
        className="fixed top-3 right-3 z-50 px-3 py-1.5 rounded-lg bg-[#5A1824] text-[#C5A059] border border-[#C5A059]/60 text-xs font-bold shadow-lg flex items-center gap-1.5 hover:brightness-110 transition"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Sair</span>
      </button>

      {/* Cabeçalho Mobile */}
      <header className="md:hidden bg-[#5A1824] text-[#FAF6F0] px-4 py-3 flex items-center justify-between border-b-2 border-[#C5A059] sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1.5 rounded-lg bg-[#4A121D] text-[#C5A059]"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div>
            <h1 className="font-serif text-base font-bold leading-tight">Barbearia Nunes</h1>
            <p className="text-[10px] text-[#C5A059]">
              {currentUser.name} • {isAdmin ? 'Admin' : 'Barbeiro'}
            </p>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          isMobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 w-64' : 'hidden'
        } md:flex md:flex-col md:w-64 md:sticky md:top-0 md:h-screen bg-[#5A1824] text-[#FAF6F0] border-r-2 border-[#C5A059]/40 shadow-xl`}
      >
        <div className="p-6 text-center border-b border-[#C5A059]/20">
          <label className="cursor-pointer group inline-block">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#FAF6F0] border-2 border-[#C5A059] overflow-hidden flex items-center justify-center shadow-md">
              {logoSrc ? (
                <img src={logoSrc} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <Scissors className="w-7 h-7 text-[#5A1824]" />
              )}
            </div>
            <span className="block text-[10px] text-[#C5A059] mt-1.5 group-hover:underline">
              Trocar logo
            </span>
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
          <h2 className="font-serif text-xl font-bold mt-2">Barbearia Nunes</h2>
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4A121D] border border-[#C5A059]/30 text-[11px] text-[#C5A059]">
            {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
            <span>
              {currentUser.name} ({isAdmin ? 'Admin' : 'Barbeiro'})
            </span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-[#C5A059] text-[#5A1824] shadow-md'
                    : 'text-[#FAF6F0]/80 hover:bg-[#4A121D] hover:text-[#FAF6F0]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#C5A059]/20 space-y-2">
          <button
            onClick={fetchAllData}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#4A121D] text-[#C5A059] text-xs font-semibold hover:brightness-110 transition"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>{loadingData ? 'Sincronizando...' : 'Sincronizar dados'}</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-rose-900/60 text-rose-100 text-xs font-semibold hover:bg-rose-800 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair da conta</span>
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full pt-14 md:pt-8">
        {/* ================= ABA: VISÃO GERAL (ADMIN) ================= */}
        {activeTab === 'dashboard' && isAdmin && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-bold">Visão Geral & Histórico</h2>
                <p className="text-sm text-[#5A1824]/70">
                  Faturamento por período e histórico completo de vendas e serviços.
                </p>
              </div>

              {/* Filtro de Período */}
              <div className="bg-white rounded-2xl p-3 border border-[#C5A059]/30 shadow-sm flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => applyDatePreset('hoje')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#C5A059]/20 text-xs font-bold transition"
                  >
                    Hoje
                  </button>
                  <button
                    onClick={() => applyDatePreset('7dias')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#C5A059]/20 text-xs font-bold transition"
                  >
                    7 dias
                  </button>
                  <button
                    onClick={() => applyDatePreset('mes')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#C5A059]/20 text-xs font-bold transition"
                  >
                    Este mês
                  </button>
                  <button
                    onClick={() => applyDatePreset('tudo')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#C5A059]/20 text-xs font-bold transition"
                  >
                    Tudo
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#5A1824]/20 text-xs"
                  />
                  <span className="text-xs text-[#5A1824]/50">até</span>
                  <input
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#5A1824]/20 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>Faturamento Hoje</span>
                  <DollarSign className="w-4 h-4 text-[#C5A059]" />
                </div>
                <p className="text-2xl font-bold mt-2">{formatCurrency(metrics.revenueToday)}</p>
                <p className="text-xs text-[#5A1824]/60 mt-1">{metrics.todayCount} atendimento(s) pago(s)</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>Faturamento no Período</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-bold mt-2 text-emerald-700">{formatCurrency(metrics.revenueTotal)}</p>
                <p className="text-xs text-amber-700 mt-1">
                  {metrics.filteredCount} pago(s) • Pendente: {formatCurrency(metrics.pendingTotal)}
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>Despesas no Período</span>
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                </div>
                <p className="text-2xl font-bold mt-2 text-rose-700">{formatCurrency(metrics.expensesTotal)}</p>
                <p className="text-xs text-[#5A1824]/60 mt-1">{expenses.length} lançamento(s) totais</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>Lucro Líquido</span>
                  <Wallet className="w-4 h-4 text-[#5A1824]" />
                </div>
                <p className="text-2xl font-bold mt-2">{formatCurrency(metrics.netProfit)}</p>
                <p className="text-xs text-[#5A1824]/60 mt-1">Caixa físico: {formatCurrency(metrics.cashBalance)}</p>
              </div>
            </div>

            {/* Histórico de Vendas e Serviços */}
            <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-[#5A1824]/10 flex items-center justify-between">
                <h3 className="font-serif font-bold text-lg">
                  Histórico de Vendas e Serviços ({filteredSales.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                    <tr>
                      <th className="px-4 py-3">Data</th>
                      <th className="px-4 py-3">Cliente</th>
                      <th className="px-4 py-3">Itens</th>
                      <th className="px-4 py-3">Barbeiro</th>
                      <th className="px-4 py-3">Pagamento</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A1824]/10">
                    {filteredSales.map((s) => (
                      <tr key={s.id} className="hover:bg-[#FAF6F0]/60">
                        <td className="px-4 py-3 whitespace-nowrap">
                          {s.date} <span className="text-xs text-[#5A1824]/50">{s.time}</span>
                        </td>
                        <td className="px-4 py-3 font-medium">{s.client_name}</td>
                        <td className="px-4 py-3 text-xs text-[#5A1824]/80 max-w-[200px] truncate">
                          {Array.isArray(s.items)
                            ? s.items.map((i) => `${i.qty}x ${i.name}`).join(', ')
                            : '-'}
                        </td>
                        <td className="px-4 py-3">{s.barber_name}</td>
                        <td className="px-4 py-3">{s.payment_method}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              s.status === 'Pago'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-bold">{formatCurrency(s.total)}</td>
                        <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                          {s.status !== 'Pago' && (
                            <button
                              onClick={() => handleMarkAsPaid(s.id)}
                              className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              title="Confirmar Pagamento"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteSale(s.id)}
                            className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredSales.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-8 text-center text-[#5A1824]/50">
                          Nenhuma venda encontrada neste período.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA: PDV ================= */}
        {activeTab === 'pdv' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Catálogo */}
            <div className="lg:col-span-2 space-y-4">
              <div>
                <h2 className="font-serif text-2xl font-bold">Lançamentos (PDV)</h2>
                <p className="text-sm text-[#5A1824]/70">
                  Toque nos serviços ou produtos para adicionar ao atendimento.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A1824]/40" />
                  <input
                    type="text"
                    value={pdvSearch}
                    onChange={(e) => setPdvSearch(e.target.value)}
                    placeholder="Buscar serviço ou produto..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-[#C5A059]/30 text-sm focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
                <div className="flex gap-2">
                  {[
                    { id: 'todos', label: 'Todos' },
                    { id: 'servico', label: 'Serviços' },
                    { id: 'produto', label: 'Produtos' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setPdvCategory(cat.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                        pdvCategory === cat.id
                          ? 'bg-[#5A1824] text-[#C5A059] border-[#5A1824]'
                          : 'bg-white text-[#5A1824] border-[#C5A059]/30'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {filteredCatalog.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => addToCart(item)}
                    className="bg-white rounded-2xl p-4 border border-[#C5A059]/30 shadow-sm hover:border-[#5A1824] text-left transition flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C5A059]">
                        {item.category === 'servico' ? 'Serviço' : 'Produto'}
                      </span>
                      <h4 className="font-bold text-sm mt-1">{item.name}</h4>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-serif font-bold text-base">{formatCurrency(item.price)}</span>
                      <span className="w-7 h-7 rounded-full bg-[#FAF6F0] text-[#5A1824] flex items-center justify-center">
                        <Plus className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Carrinho / Comanda */}
            <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/40 shadow-md space-y-4 h-fit">
              <h3 className="font-serif font-bold text-lg border-b border-[#5A1824]/10 pb-2">
                Comanda Atual
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold uppercase text-[#5A1824]/60">Barbeiro</label>
                  <select
                    value={selectedBarberId}
                    onChange={(e) => setSelectedBarberId(e.target.value)}
                    disabled={!isAdmin}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                  >
                    {barbers.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-[#5A1824]/60">Cliente</label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                  >
                    <option value="">Cliente Avulso</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="divide-y divide-[#5A1824]/10 max-h-60 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{item.name}</p>
                      <p className="text-xs text-[#5A1824]/60">{formatCurrency(item.price)} un.</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateCartQty(item.id, -1)}
                        className="w-6 h-6 rounded-md bg-[#FAF6F0] flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.qty}</span>
                      <button
                        onClick={() => updateCartQty(item.id, 1)}
                        className="w-6 h-6 rounded-md bg-[#FAF6F0] flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
                {cart.length === 0 && (
                  <p className="py-6 text-center text-xs text-[#5A1824]/50">
                    Nenhum item na comanda.
                  </p>
                )}
              </div>

              {/* Desconto */}
              <div className="flex gap-2 items-center">
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                  className="px-2 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-xs font-bold"
                >
                  <option value="R$">R$</option>
                  <option value="%">%</option>
                </select>
                <input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder="Desconto"
                  className="flex-1 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
              </div>

              {/* Pagamento e Status */}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-xs font-semibold"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
                <select
                  value={saleStatus}
                  onChange={(e) => setSaleStatus(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-xs font-semibold"
                >
                  <option value="Pago">Pago</option>
                  <option value="Pendente">Pendente (Fiado)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-[#5A1824]/10 space-y-1">
                <div className="flex justify-between text-xs text-[#5A1824]/70">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-xs text-rose-600">
                    <span>Desconto</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-1">
                  <span>Total</span>
                  <span>{formatCurrency(totalSale)}</span>
                </div>
              </div>

              <button
                onClick={handleFinishSale}
                className="w-full py-3 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold text-sm hover:brightness-110 transition shadow-md"
              >
                Finalizar Lançamento
              </button>
            </div>
          </div>
        )}

        {/* ================= ABA: CLIENTES (CRM) ================= */}
        {activeTab === 'clients' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-bold">Clientes (CRM)</h2>
              <p className="text-sm text-[#5A1824]/70">
                Cadastre clientes e anote preferências de corte ou barba.
              </p>
            </div>

            <form
              onSubmit={handleAddClient}
              className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder="Nome do cliente *"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <input
                type="text"
                value={newClientPhone}
                onChange={(e) => setNewClientPhone(e.target.value)}
                placeholder="WhatsApp / Telefone"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <input
                type="text"
                value={newClientPref}
                onChange={(e) => setNewClientPref(e.target.value)}
                placeholder="Preferência (ex: degradê baixo)"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold text-sm hover:brightness-110 transition"
              >
                + Cadastrar Cliente
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#5A1824]/10">
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar cliente por nome ou telefone..."
                  className="w-full max-w-sm px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                    <tr>
                      <th className="px-4 py-3">Nome</th>
                      <th className="px-4 py-3">Telefone</th>
                      <th className="px-4 py-3">Preferências</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A1824]/10">
                    {filteredClients.map((c) => (
                      <tr key={c.id} className="hover:bg-[#FAF6F0]/60">
                        <td className="px-4 py-3 font-semibold">{c.name}</td>
                        <td className="px-4 py-3">{c.phone || '-'}</td>
                        <td className="px-4 py-3 text-[#5A1824]/70">{c.preferences || '-'}</td>
                        <td className="px-4 py-3 text-right">
                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteClient(c.id)}
                              className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredClients.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-[#5A1824]/50">
                          Nenhum cliente cadastrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA: FINANCEIRO & CAIXA (ADMIN) ================= */}
        {activeTab === 'finance' && isAdmin && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-bold">Financeiro & Caixa</h2>
              <p className="text-sm text-[#5A1824]/70">
                Controle de despesas, suprimentos, sangrias e comissões da equipe.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Lançar Despesa */}
              <form
                onSubmit={handleAddExpense}
                className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-3"
              >
                <h3 className="font-serif font-bold text-lg">Lançar Despesa</h3>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                >
                  <option>Aluguel / Contas</option>
                  <option>Produtos / Insumos</option>
                  <option>Manutenção</option>
                  <option>Marketing</option>
                  <option>Outros</option>
                </select>
                <input
                  type="text"
                  required
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  placeholder="Descrição da despesa"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  value={expenseValue}
                  onChange={(e) => setExpenseValue(e.target.value)}
                  placeholder="Valor (R$)"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-rose-700 text-white font-bold text-sm hover:bg-rose-800"
                >
                  Registrar Despesa
                </button>
              </form>

              {/* Movimentação de Caixa */}
              <form
                onSubmit={handleAddCashMovement}
                className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-3"
              >
                <h3 className="font-serif font-bold text-lg">Movimentação de Caixa</h3>
                <select
                  value={cashType}
                  onChange={(e) => setCashType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                >
                  <option value="abertura">Abertura de Caixa</option>
                  <option value="suprimento">Suprimento (Entrada)</option>
                  <option value="sangria">Sangria (Retirada)</option>
                </select>
                <input
                  type="text"
                  value={cashDesc}
                  onChange={(e) => setCashDesc(e.target.value)}
                  placeholder="Observação"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  value={cashValue}
                  onChange={(e) => setCashValue(e.target.value)}
                  placeholder="Valor (R$)"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold text-sm hover:brightness-110"
                >
                  Registrar no Caixa
                </button>
              </form>
            </div>

            {/* Comissões */}
            <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-4">
              <h3 className="font-serif font-bold text-lg">Comissões Pendentes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {barbers.map((b) => {
                  const serviceRate = Number(b.commission_rate ?? 50);
                  const productRate = Number(b.product_commission_rate ?? 15);
                  const unpaidSales = sales.filter(
                    (s) => s.barber_id === b.id && s.status === 'Pago' && !s.commission_paid
                  );

                  let serviceTotal = 0;
                  let productTotal = 0;
                  unpaidSales.forEach((s) => {
                    const items = Array.isArray(s.items) ? s.items : [];
                    const saleSubtotal =
                      Number(s.subtotal) ||
                      items.reduce((acc, i) => acc + Number(i.price) * i.qty, 0);
                    const discountRatio =
                      saleSubtotal > 0 ? Number(s.total) / saleSubtotal : 1;

                    items.forEach((i) => {
                      const itemNet = Number(i.price) * i.qty * discountRatio;
                      if (i.category === 'produto') {
                        productTotal += itemNet;
                      } else {
                        serviceTotal += itemNet;
                      }
                    });
                  });

                  const serviceComm = (serviceTotal * serviceRate) / 100;
                  const productComm = (productTotal * productRate) / 100;
                  const commValue = serviceComm + productComm;

                  return (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C5A059]/30 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <h4 className="font-bold">{b.name}</h4>
                        <p className="text-xs text-[#5A1824]/70 mt-0.5">
                          Serviços ({serviceRate}%): {formatCurrency(serviceComm)}
                        </p>
                        <p className="text-xs text-[#5A1824]/70">
                          Produtos ({productRate}%): {formatCurrency(productComm)}
                        </p>
                        <p className="text-xl font-bold mt-1.5">{formatCurrency(commValue)}</p>
                      </div>
                      <button
                        onClick={() => handlePayBarberCommission(b.id)}
                        className="w-full py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
                      >
                        Marcar como Paga
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA: SERVIÇOS & EQUIPE (ADMIN) ================= */}
        {activeTab === 'services' && isAdmin && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-bold">Serviços, Produtos & Equipe</h2>
              <p className="text-sm text-[#5A1824]/70">
                Gerencie preços separados por categoria e ajuste a comissão (%) de cada barbeiro.
              </p>
            </div>

            {/* Edição da Equipe (Comissão) */}
            <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-4">
              <h3 className="font-serif font-bold text-lg">Equipe & Comissões</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {barbers.map((b) => {
                  const serviceInputVal =
                    editingCommissions[b.id] !== undefined
                      ? editingCommissions[b.id]
                      : String(b.commission_rate ?? 50);
                  const productInputVal =
                    editingProductCommissions[b.id] !== undefined
                      ? editingProductCommissions[b.id]
                      : String(b.product_commission_rate ?? 15);
                  return (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C5A059]/30 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-sm">{b.name}</h4>
                          <span className="text-[10px] uppercase font-bold text-[#C5A059]">
                            {b.role === 'admin' ? 'Administrador' : 'Barbeiro'}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-white border border-[#C5A059]/30">
                          S: {b.commission_rate ?? 50}% | P: {b.product_commission_rate ?? 15}%
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#5A1824]/60 mb-1">
                            Serviços (%)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={serviceInputVal}
                            onChange={(e) =>
                              setEditingCommissions((prev) => ({
                                ...prev,
                                [b.id]: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg bg-white border border-[#5A1824]/20 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#5A1824]/60 mb-1">
                            Produtos (%)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={productInputVal}
                            onChange={(e) =>
                              setEditingProductCommissions((prev) => ({
                                ...prev,
                                [b.id]: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg bg-white border border-[#5A1824]/20 text-sm"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => handleUpdateBarberCommission(b.id)}
                        className="w-full py-2 rounded-lg bg-[#5A1824] text-[#C5A059] text-xs font-bold hover:brightness-110 flex items-center justify-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Salvar Comissões</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Formulário de Novo Serviço / Produto */}
            <form
              onSubmit={handleSaveCatalogItem}
              className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Nome do serviço ou produto"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <select
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              >
                <option value="servico">Serviço</option>
                <option value="produto">Produto</option>
              </select>
              <input
                type="number"
                step="0.01"
                required
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                placeholder="Preço (R$)"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110"
              >
                <Save className="w-4 h-4" />
                <span>{editingItemId ? 'Salvar Alteração' : 'Adicionar ao Catálogo'}</span>
              </button>
            </form>

            {/* Duas tabelas separadas: Serviços e Produtos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Tabela de Serviços */}
              <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 bg-[#5A1824] text-[#C5A059] font-serif font-bold text-base">
                  Serviços ({catalog.filter((i) => i.category === 'servico').length})
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                    <tr>
                      <th className="px-4 py-3">Nome</th>
                      <th className="px-4 py-3 text-right">Preço</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A1824]/10">
                    {catalog
                      .filter((i) => i.category === 'servico')
                      .map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAF6F0]/60">
                          <td className="px-4 py-3 font-semibold">{item.name}</td>
                          <td className="px-4 py-3 text-right font-bold">{formatCurrency(item.price)}</td>
                          <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => handleEditCatalogItem(item)}
                              className="p-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteCatalogItem(item.id)}
                              className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {/* Tabela de Produtos */}
              <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 bg-[#5A1824] text-[#C5A059] font-serif font-bold text-base">
                  Produtos ({catalog.filter((i) => i.category === 'produto').length})
                </div>
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                    <tr>
                      <th className="px-4 py-3">Nome</th>
                      <th className="px-4 py-3 text-right">Preço</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A1824]/10">
                    {catalog
                      .filter((i) => i.category === 'produto')
                      .map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAF6F0]/60">
                          <td className="px-4 py-3 font-semibold">{item.name}</td>
                          <td className="px-4 py-3 text-right font-bold">{formatCurrency(item.price)}</td>
                          <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => handleEditCatalogItem(item)}
                              className="p-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteCatalogItem(item.id)}
                              className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}