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
  Calendar,
  Clock,
  Ban,
  Bell,
  Send,
  Package,
  Truck,
  ArrowRightLeft,
  Download,
  FileText,
} from 'lucide-react';
import { supabase } from './supabaseClient';
import LoginScreen from './components/LoginScreen';

const INITIAL_CATALOG = [
  { id: 'c1', name: 'Corte Degradê', category: 'servico', price: 35, stock_qty: 0, in_use_qty: 0, min_stock: 0, active: true },
  { id: 'c2', name: 'Corte Social', category: 'servico', price: 30, stock_qty: 0, in_use_qty: 0, min_stock: 0, active: true },
  { id: 'c3', name: 'Barba Completa', category: 'servico', price: 25, stock_qty: 0, in_use_qty: 0, min_stock: 0, active: true },
  { id: 'c4', name: 'Corte + Barba (Combo)', category: 'servico', price: 55, stock_qty: 0, in_use_qty: 0, min_stock: 0, active: true },
  { id: 'c5', name: 'Sobrancelha na Navalha', category: 'servico', price: 10, stock_qty: 0, in_use_qty: 0, min_stock: 0, active: true },
  { id: 'c6', name: 'Pomada Modeladora Matte', category: 'produto', price: 35, stock_qty: 10, in_use_qty: 1, min_stock: 3, active: true },
  { id: 'c7', name: 'Óleo para Barba', category: 'produto', price: 30, stock_qty: 8, in_use_qty: 0, min_stock: 2, active: true },
  { id: 'c8', name: 'Minoxidil 5%', category: 'produto', price: 65, stock_qty: 5, in_use_qty: 0, min_stock: 2, active: true },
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

// Função para exportar dados em formato CSV compatível com Excel (pt-BR)
const exportToCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent =
    '\uFEFF' +
    [
      headers.map(escapeCell).join(';'),
      ...rows.map((row) => row.map(escapeCell).join(';')),
    ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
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
  const [appointments, setAppointments] = useState([]);
  const [supplierBills, setSupplierBills] = useState([]);
  const [barberAdvances, setBarberAdvances] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Estado de Vales / Adiantamentos de Barbeiros
  const [advBarberId, setAdvBarberId] = useState('');
  const [advDate, setAdvDate] = useState(getTodayISO());
  const [advDesc, setAdvDesc] = useState('');
  const [advAmount, setAdvAmount] = useState('');

  // Estado de Contas a Pagar (Fornecedores)
  const [billSupplier, setBillSupplier] = useState('');
  const [billDesc, setBillDesc] = useState('');
  const [billTotal, setBillTotal] = useState('');
  const [billDueDate, setBillDueDate] = useState(getTodayISO());
  const [partialPayAmounts, setPartialPayAmounts] = useState({});

  // Estado da Agenda & Notificações em tempo real
  const [agendaDate, setAgendaDate] = useState(getTodayISO());
  const [agendaBarberFilter, setAgendaBarberFilter] = useState('todos');
  const [aptType, setAptType] = useState('agendado'); // 'agendado' ou 'bloqueado'
  const [aptBarberId, setAptBarberId] = useState('');
  const [aptClientId, setAptClientId] = useState('');
  const [aptClientName, setAptClientName] = useState('');
  const [aptServiceName, setAptServiceName] = useState('');
  const [aptDate, setAptDate] = useState(getTodayISO());
  const [aptStartTime, setAptStartTime] = useState('09:00');
  const [aptEndTime, setAptEndTime] = useState('09:30');
  const [aptNotes, setAptNotes] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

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
  const [itemCostPrice, setItemCostPrice] = useState('');
  const [itemStockQty, setItemStockQty] = useState('0');
  const [itemMinStock, setItemMinStock] = useState('5');
  const [itemInUseQty, setItemInUseQty] = useState('0');

  // Estado de Filtro de Período (Visão Geral / Histórico)
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Estado de edição de comissão da equipe
  const [editingCommissions, setEditingCommissions] = useState({});
  const [editingChemicalCommissions, setEditingChemicalCommissions] = useState({});
  const [editingProductCommissions, setEditingProductCommissions] = useState({});
  const [editingAllowances, setEditingAllowances] = useState({});

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Verifica sessão existente no Supabase ao abrir o app
  useEffect(() => {
    let mounted = true;
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          const user = session.user;
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          if (profileError || !profile) {
            const isOwner = user.email?.toLowerCase() === 'hn03121988@gmail.com';
            const fallbackUser = {
              id: user.id,
              email: user.email,
              name: isOwner ? 'Henrique' : user.email.split('@')[0],
              role: isOwner ? 'admin' : 'barber',
              commission_rate: 50,
              chemical_commission_rate: 40,
              product_commission_rate: 15,
              weekly_allowance: 0,
            };
            setCurrentUser(fallbackUser);
            setActiveTab(fallbackUser.role === 'admin' ? 'dashboard' : 'agenda');
          } else {
            const loggedUser = {
              id: user.id,
              email: user.email,
              name: profile.name,
              role: profile.role,
              commission_rate: profile.commission_rate ?? 50,
              chemical_commission_rate: profile.chemical_commission_rate ?? 40,
              product_commission_rate: profile.product_commission_rate ?? 15,
              weekly_allowance: profile.weekly_allowance ?? 0,
            };
            setCurrentUser(loggedUser);
            setActiveTab(loggedUser.role === 'admin' ? 'dashboard' : 'agenda');
          }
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
      const [pRes, catRes, cliRes, sRes, eRes, cmRes, aptRes, sbRes, advRes] = await Promise.all([
        supabase.from('profiles').select('*').order('name'),
        supabase.from('catalog').select('*').order('category').order('name'),
        supabase.from('clients').select('*').order('name'),
        supabase.from('sales').select('*').order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').order('created_at', { ascending: false }),
        supabase.from('cash_movements').select('*').order('created_at', { ascending: false }),
        supabase.from('appointments').select('*').order('date').order('start_time'),
        supabase.from('supplier_bills').select('*').order('due_date', { ascending: true }),
        supabase.from('barber_advances').select('*').order('date', { ascending: false }),
      ]);

      if (pRes.data && pRes.data.length > 0) {
        setBarbers(pRes.data);
        setSelectedBarberId((prev) => prev || currentUser.id || pRes.data[0].id);
        setAptBarberId((prev) => prev || currentUser.id || pRes.data[0].id);
        setAdvBarberId((prev) => prev || pRes.data[0].id);
      } else {
        setBarbers([currentUser]);
        setSelectedBarberId(currentUser.id);
        setAptBarberId(currentUser.id);
        setAdvBarberId(currentUser.id);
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
      setAppointments(aptRes.data || []);
      setSupplierBills(sbRes.data || []);
      setBarberAdvances(advRes.data || []);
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

  // Notificações em tempo real (Supabase Realtime) para Agenda e PDV
  useEffect(() => {
    if (!currentUser) return;

    const channel = supabase
      .channel('bn-realtime-updates')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'appointments' },
        (payload) => {
          const newApt = payload.new;
          if (!newApt) return;

          setAppointments((prev) => {
            if (prev.some((a) => a.id === newApt.id)) return prev;
            return [...prev, newApt].sort((a, b) =>
              `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`)
            );
          });

          // Notifica o barbeiro dono do horário
          if (newApt.status === 'agendado' && newApt.barber_id === currentUser.id) {
            const msg = `Novo agendamento para você: ${newApt.client_name || 'Cliente'} • ${newApt.service_name || 'Serviço'} às ${newApt.start_time}`;
            showToast(msg, 'success');
            setNotifications((prev) => [
              {
                id: `apt-${newApt.id}`,
                message: msg,
                date: newApt.date,
                read: false,
                createdAt: getCurrentTime(),
              },
              ...prev,
            ]);
          } else if (
            currentUser.role === 'admin' &&
            newApt.status === 'agendado' &&
            newApt.barber_id !== currentUser.id
          ) {
            const barberName =
              barbers.find((b) => b.id === newApt.barber_id)?.name || 'Um barbeiro';
            const msg = `O barbeiro ${barberName} realizou um agendamento: ${newApt.client_name || 'Cliente'} • ${newApt.service_name || 'Serviço'} às ${newApt.start_time}`;
            showToast(msg, 'success');
            setNotifications((prev) => [
              {
                id: `apt-admin-${newApt.id}`,
                message: msg,
                date: newApt.date,
                read: false,
                createdAt: getCurrentTime(),
              },
              ...prev,
            ]);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sales' },
        (payload) => {
          const newSale = payload.new;
          if (!newSale) return;
          setSales((prev) => {
            if (prev.some((s) => s.id === newSale.id)) return prev;
            return [newSale, ...prev];
          });
          if (currentUser.role === 'admin' && newSale.barber_id !== currentUser.id) {
            const msg = `Novo atendimento: ${newSale.barber_name || 'Barbeiro'} • ${newSale.client_name || 'Cliente'} (${formatCurrency(newSale.total)})`;
            showToast(msg, 'success');
            setNotifications((prev) => [
              {
                id: `sale-${newSale.id}`,
                message: msg,
                date: newSale.date,
                read: false,
                createdAt: getCurrentTime(),
              },
              ...prev,
            ]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, barbers]);

  // Logout
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Erro ao sair:', err);
    }
    setCurrentUser(null);
    setCart([]);
    setNotifications([]);
  };

  // Upload local do logo
  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      setLogoSrc(result);
      localStorage.setItem('bn_logo', result);
      showToast('Logo atualizado!');
    };
    reader.readAsDataURL(file);
  };

  // --- Funções do PDV ---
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

  const subtotal = cart.reduce((acc, i) => acc + Number(i.price) * i.qty, 0);
  const numericDiscount = Number(discountValue) || 0;
  const discountAmount =
    discountType === '%' ? (subtotal * numericDiscount) / 100 : numericDiscount;
  const totalSale = Math.max(0, subtotal - discountAmount);

  const handleFinishSale = async () => {
    if (cart.length === 0) {
      showToast('Adicione pelo menos um item na comanda.', 'error');
      return;
    }
    const barber = barbers.find((b) => b.id === selectedBarberId) || currentUser;
    const client = clients.find((c) => c.id === selectedClientId);

    const payload = {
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
      const { data, error } = await supabase.from('sales').insert([payload]).select().single();
      if (error) throw error;

      // Baixa automática no estoque fechado para produtos vendidos
      for (const item of cart) {
        if (item.category === 'produto') {
          const catalogItem = catalog.find((c) => c.id === item.id);
          if (catalogItem) {
            const nextQty = Math.max(0, Number(catalogItem.stock_qty || 0) - item.qty);
            await supabase.from('catalog').update({ stock_qty: nextQty }).eq('id', item.id);
            setCatalog((prev) =>
              prev.map((c) => (c.id === item.id ? { ...c, stock_qty: nextQty } : c))
            );
          }
        }
      }

      setSales((prev) => (prev.some((s) => s.id === data.id) ? prev : [data, ...prev]));
      setCart([]);
      setSelectedClientId('');
      setDiscountValue('');
      setSaleStatus('Pago');
      showToast('Lançamento finalizado com sucesso!');
    } catch (err) {
      console.error('Erro ao finalizar venda:', err);
      showToast('Erro ao salvar lançamento no Supabase.', 'error');
    }
  };

  const handleMarkAsPaid = async (id) => {
    try {
      const { error } = await supabase.from('sales').update({ status: 'Pago' }).eq('id', id);
      if (error) throw error;
      setSales((prev) => prev.map((s) => (s.id === id ? { ...s, status: 'Pago' } : s)));
      showToast('Pagamento confirmado!');
    } catch (err) {
      showToast('Erro ao confirmar pagamento.', 'error');
    }
  };

  const handleDeleteSale = async (id) => {
    try {
      const { error } = await supabase.from('sales').delete().eq('id', id);
      if (error) throw error;
      setSales((prev) => prev.filter((s) => s.id !== id));
      showToast('Lançamento excluído.');
    } catch (err) {
      showToast('Erro ao excluir lançamento.', 'error');
    }
  };

  // Pagar comissão de um barbeiro (e quitar vales pendentes)
  const handlePayBarberCommission = async (barberId) => {
    const unpaidIds = sales
      .filter((s) => s.barber_id === barberId && s.status === 'Pago' && !s.commission_paid)
      .map((s) => s.id);
    const pendingAdvIds = barberAdvances
      .filter((a) => a.barber_id === barberId && !a.settled)
      .map((a) => a.id);

    if (unpaidIds.length === 0 && pendingAdvIds.length === 0) {
      showToast('Não há comissões ou vales pendentes para este barbeiro.', 'error');
      return;
    }
    try {
      if (unpaidIds.length > 0) {
        const { error } = await supabase
          .from('sales')
          .update({ commission_paid: true })
          .in('id', unpaidIds);
        if (error) throw error;
        setSales((prev) =>
          prev.map((s) => (unpaidIds.includes(s.id) ? { ...s, commission_paid: true } : s))
        );
      }
      if (pendingAdvIds.length > 0) {
        const { error: advErr } = await supabase
          .from('barber_advances')
          .update({ settled: true })
          .in('id', pendingAdvIds);
        if (advErr) throw advErr;
        setBarberAdvances((prev) =>
          prev.map((a) => (pendingAdvIds.includes(a.id) ? { ...a, settled: true } : a))
        );
      }
      showToast('Comissões e vales marcados como quitados!');
    } catch (err) {
      showToast('Erro ao baixar comissões.', 'error');
    }
  };

  // --- Vales / Adiantamentos ---
  const handleAddBarberAdvance = async (e) => {
    e.preventDefault();
    const amount = Number(String(advAmount).replace(',', '.'));
    const barberId = advBarberId || barbers[0]?.id;
    if (!barberId || isNaN(amount) || amount <= 0) {
      showToast('Informe um barbeiro e um valor válido para o vale.', 'error');
      return;
    }
    try {
      const { data, error } = await supabase
        .from('barber_advances')
        .insert([
          {
            barber_id: barberId,
            date: advDate || getTodayISO(),
            description: advDesc.trim() || 'Vale / Adiantamento',
            amount,
            settled: false,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      setBarberAdvances((prev) => [data, ...prev]);
      setAdvDesc('');
      setAdvAmount('');
      showToast('Vale registrado com sucesso!');
    } catch (err) {
      showToast(`Erro ao registrar vale: ${err?.message || 'verifique a tabela barber_advances'}`, 'error');
    }
  };

  const handleDeleteBarberAdvance = async (id) => {
    try {
      const { error } = await supabase.from('barber_advances').delete().eq('id', id);
      if (error) throw error;
      setBarberAdvances((prev) => prev.filter((a) => a.id !== id));
      showToast('Vale removido.');
    } catch (err) {
      showToast('Erro ao remover vale.', 'error');
    }
  };

  // --- Gerar PDF (Recibo / Demonstrativo Semanal do Barbeiro) ---
  const handleGenerateBarberPDF = (barber) => {
    const serviceRate = Number(barber.commission_rate ?? 50);
    const chemicalRate = Number(barber.chemical_commission_rate ?? 40);
    const productRate = Number(barber.product_commission_rate ?? 15);
    const allowance = Number(barber.weekly_allowance ?? 0);

    const unpaidSales = sales.filter(
      (s) => s.barber_id === barber.id && s.status === 'Pago' && !s.commission_paid
    );
    const pendingAdvs = barberAdvances.filter(
      (a) => a.barber_id === barber.id && !a.settled
    );

    let serviceTotal = 0;
    let chemicalTotal = 0;
    let productTotal = 0;

    const salesRowsHtml = unpaidSales
      .map((s) => {
        const items = Array.isArray(s.items) ? s.items : [];
        const saleSubtotal =
          Number(s.subtotal) || items.reduce((acc, i) => acc + Number(i.price) * i.qty, 0);
        const discountRatio = saleSubtotal > 0 ? Number(s.total) / saleSubtotal : 1;

        let saleComm = 0;
        items.forEach((i) => {
          const itemNet = Number(i.price) * i.qty * discountRatio;
          if (i.category === 'produto') {
            productTotal += itemNet;
            saleComm += (itemNet * productRate) / 100;
          } else if (i.category === 'quimica') {
            chemicalTotal += itemNet;
            saleComm += (itemNet * chemicalRate) / 100;
          } else {
            serviceTotal += itemNet;
            saleComm += (itemNet * serviceRate) / 100;
          }
        });

        const itemsText = items.map((i) => `${i.qty}x ${i.name}`).join(', ') || '-';
        return `
          <tr>
            <td>${s.date} ${s.time || ''}</td>
            <td>${s.client_name || 'Cliente Avulso'}</td>
            <td>${itemsText}</td>
            <td style="text-align:right">${formatCurrency(s.total)}</td>
            <td style="text-align:right;font-weight:bold">${formatCurrency(saleComm)}</td>
          </tr>
        `;
      })
      .join('');

    const advRowsHtml = pendingAdvs
      .map(
        (a) => `
          <tr>
            <td>${a.date}</td>
            <td>${a.description || 'Vale / Adiantamento'}</td>
            <td style="text-align:right;color:#b91c1c;font-weight:bold">-${formatCurrency(a.amount)}</td>
          </tr>
        `
      )
      .join('');

    const serviceComm = (serviceTotal * serviceRate) / 100;
    const chemicalComm = (chemicalTotal * chemicalRate) / 100;
    const productComm = (productTotal * productRate) / 100;
    const totalComm = serviceComm + chemicalComm + productComm;
    const totalAdv = pendingAdvs.reduce((acc, a) => acc + Number(a.amount || 0), 0);
    const netPayable = totalComm + allowance - totalAdv;

    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) {
      showToast('Permita pop-ups no navegador para gerar o PDF.', 'error');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Fechamento Semanal - ${barber.name} - Barbearia Nunes</title>
        <style>
          body { font-family: Arial, sans-serif; color: #2b181c; padding: 28px; max-width: 820px; margin: 0 auto; }
          .header { border-bottom: 3px solid #5A1824; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
          .header h1 { margin: 0; color: #5A1824; font-size: 24px; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #666; }
          h2 { font-size: 14px; color: #5A1824; text-transform: uppercase; margin: 20px 0 8px; border-left: 4px solid #C5A059; padding-left: 8px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 14px; }
          th, td { border: 1px solid #e5d8c8; padding: 8px; text-align: left; }
          th { background: #FAF6F0; color: #5A1824; }
          .summary { background: #FAF6F0; border: 1px solid #C5A059; border-radius: 8px; padding: 14px; margin-top: 16px; }
          .summary-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 13px; }
          .summary-total { border-top: 2px solid #5A1824; margin-top: 8px; padding-top: 8px; font-size: 18px; font-weight: bold; color: #5A1824; }
          .sign { margin-top: 40px; display: flex; justify-content: space-between; gap: 40px; font-size: 12px; }
          .sign div { flex: 1; border-top: 1px solid #333; text-align: center; padding-top: 6px; }
          .btn-print { background: #5A1824; color: #C5A059; border: none; padding: 10px 18px; font-weight: bold; border-radius: 6px; cursor: pointer; margin-bottom: 16px; }
          @media print { .btn-print { display: none; } body { padding: 0; } }
        </style>
      </head>
      <body>
        <button class="btn-print" onclick="window.print()">Salvar como PDF / Imprimir</button>
        <div class="header">
          <div>
            <h1>Barbearia Nunes</h1>
            <p>Demonstrativo Semanal de Comissões e Pagamento</p>
          </div>
          <div style="text-align:right;font-size:12px;">
            <strong>Barbeiro:</strong> ${barber.name}<br/>
            <strong>Emissão:</strong> ${getTodayISO()} às ${getCurrentTime()}
          </div>
        </div>

        <h2>Atendimentos Realizados (${unpaidSales.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Data / Hora</th>
              <th>Cliente</th>
              <th>Serviços / Produtos</th>
              <th style="text-align:right">Valor Venda</th>
              <th style="text-align:right">Comissão</th>
            </tr>
          </thead>
          <tbody>
            ${salesRowsHtml || '<tr><td colspan="5" style="text-align:center;color:#777">Nenhum atendimento pendente.</td></tr>'}
          </tbody>
        </table>

        <h2>Vales / Adiantamentos Descontados (${pendingAdvs.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Descrição</th>
              <th style="text-align:right">Valor</th>
            </tr>
          </thead>
          <tbody>
            ${advRowsHtml || '<tr><td colspan="3" style="text-align:center;color:#777">Nenhum vale pendente.</td></tr>'}
          </tbody>
        </table>

        <div class="summary">
          <div class="summary-row"><span>Comissão Serviços (${serviceRate}%)</span><span>${formatCurrency(serviceComm)}</span></div>
          <div class="summary-row"><span>Comissão Química (${chemicalRate}%)</span><span>${formatCurrency(chemicalComm)}</span></div>
          <div class="summary-row"><span>Comissão Produtos (${productRate}%)</span><span>${formatCurrency(productComm)}</span></div>
          <div class="summary-row"><strong>Subtotal Comissões</strong><strong>${formatCurrency(totalComm)}</strong></div>
          <div class="summary-row" style="color:#047857"><span>(+) Ajuda de Custo Semanal</span><span>${formatCurrency(allowance)}</span></div>
          <div class="summary-row" style="color:#b91c1c"><span>(-) Vales / Adiantamentos</span><span>-${formatCurrency(totalAdv)}</span></div>
          <div class="summary-row summary-total"><span>TOTAL LÍQUIDO A PAGAR</span><span>${formatCurrency(netPayable)}</span></div>
        </div>

        <div class="sign">
          <div>Barbearia Nunes (Admin)</div>
          <div>${barber.name}</div>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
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
      showToast('Erro ao registrar movimentação de caixa.', 'error');
    }
  };

  // --- Catálogo (Serviços, Produtos e Insumos) ---
  const handleSaveCatalogItem = async (e) => {
    e.preventDefault();
    const price = itemCategory === 'insumo' ? 0 : Number(itemPrice || 0);
    const cost_price = Number(itemCostPrice || 0);
    const isStockItem = itemCategory === 'produto' || itemCategory === 'insumo';
    const stock_qty = isStockItem ? Number(itemStockQty || 0) : 0;
    const min_stock = isStockItem ? Number(itemMinStock || 0) : 0;
    const in_use_qty = isStockItem ? Number(itemInUseQty || 0) : 0;

    if (!itemName.trim()) return;
    if (itemCategory !== 'insumo' && !price) return;

    const itemPayload = {
      name: itemName.trim(),
      category: itemCategory,
      price,
      cost_price,
      stock_qty,
      min_stock,
      in_use_qty,
    };

    try {
      if (editingItemId) {
        const { error } = await supabase
          .from('catalog')
          .update(itemPayload)
          .eq('id', editingItemId);
        if (error) throw error;
        setCatalog((prev) =>
          prev.map((i) => (i.id === editingItemId ? { ...i, ...itemPayload } : i))
        );
        showToast('Item atualizado!');
      } else {
        const { data, error } = await supabase
          .from('catalog')
          .insert([{ ...itemPayload, active: true }])
          .select()
          .single();
        if (error) throw error;
        setCatalog((prev) => [...prev, data]);
        showToast('Novo item adicionado ao catálogo!');
      }
      setEditingItemId(null);
      setItemName('');
      setItemPrice('');
      setItemCostPrice('');
      setItemStockQty('0');
      setItemMinStock('5');
      setItemInUseQty('0');
    } catch (err) {
      showToast('Erro ao salvar no catálogo.', 'error');
    }
  };

  const handleEditCatalogItem = (item) => {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemPrice(String(item.price ?? ''));
    setItemCostPrice(String(item.cost_price ?? '0'));
    setItemStockQty(String(item.stock_qty ?? '0'));
    setItemMinStock(String(item.min_stock ?? '5'));
    setItemInUseQty(String(item.in_use_qty ?? '0'));
  };

  // Transferir 1 unidade do Estoque Fechado para Em Uso (Bancada)
  const handleMoveToInUse = async (item) => {
    if (!isAdmin) return;
    const currentClosed = Number(item.stock_qty || 0);
    const currentInUse = Number(item.in_use_qty || 0);
    if (currentClosed <= 0) {
      showToast('Não há unidades fechadas no estoque para abrir.', 'error');
      return;
    }
    try {
      const nextClosed = currentClosed - 1;
      const nextInUse = currentInUse + 1;
      const { error } = await supabase
        .from('catalog')
        .update({ stock_qty: nextClosed, in_use_qty: nextInUse })
        .eq('id', item.id);
      if (error) throw error;
      setCatalog((prev) =>
        prev.map((c) =>
          c.id === item.id ? { ...c, stock_qty: nextClosed, in_use_qty: nextInUse } : c
        )
      );
      showToast(`1x ${item.name} movido para "Em uso"!`);
    } catch (err) {
      showToast('Erro ao transferir para uso.', 'error');
    }
  };

  // Dar baixa em 1 unidade do estoque Em Uso (frasco acabou)
  const handleFinishInUse = async (item) => {
    if (!isAdmin) return;
    const currentInUse = Number(item.in_use_qty || 0);
    if (currentInUse <= 0) return;
    try {
      const nextInUse = currentInUse - 1;
      const { error } = await supabase
        .from('catalog')
        .update({ in_use_qty: nextInUse })
        .eq('id', item.id);
      if (error) throw error;
      setCatalog((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, in_use_qty: nextInUse } : c))
      );
      showToast(`1x ${item.name} finalizado na bancada.`);
    } catch (err) {
      showToast('Erro ao dar baixa no uso.', 'error');
    }
  };

  // --- Fornecedores / Contas a Pagar ---
  const handleAddSupplierBill = async (e) => {
    e.preventDefault();
    const total = Number(String(billTotal).replace(',', '.'));
    if (!billSupplier.trim() || isNaN(total) || total <= 0) {
      showToast('Informe um fornecedor e um valor válido.', 'error');
      return;
    }
    try {
      const { data, error } = await supabase
        .from('supplier_bills')
        .insert([
          {
            supplier_name: billSupplier.trim(),
            description: billDesc.trim(),
            total_amount: total,
            paid_amount: 0,
            due_date: billDueDate || null,
            status: 'pendente',
          },
        ])
        .select()
        .single();
      if (error) throw error;
      setSupplierBills((prev) => [...prev, data]);
      setBillSupplier('');
      setBillDesc('');
      setBillTotal('');
      showToast('Conta de fornecedor registrada!');
    } catch (err) {
      console.error('Erro ao salvar conta de fornecedor:', err);
      showToast(`Erro: ${err?.message || 'verifique a tabela supplier_bills no Supabase'}`, 'error');
    }
  };

  const handlePaySupplierBill = async (bill, customAmount = null) => {
    const total = Number(bill.total_amount || 0);
    const alreadyPaid = Number(bill.paid_amount || 0);
    const remaining = Math.max(0, total - alreadyPaid);
    const payNow = customAmount !== null ? Number(customAmount) : remaining;

    if (!payNow || payNow <= 0) {
      showToast('Informe um valor válido para pagamento.', 'error');
      return;
    }

    const nextPaid = Math.min(total, alreadyPaid + payNow);
    const nextStatus = nextPaid >= total ? 'pago' : 'parcial';

    try {
      const { error } = await supabase
        .from('supplier_bills')
        .update({ paid_amount: nextPaid, status: nextStatus })
        .eq('id', bill.id);
      if (error) throw error;
      setSupplierBills((prev) =>
        prev.map((b) =>
          b.id === bill.id ? { ...b, paid_amount: nextPaid, status: nextStatus } : b
        )
      );
      setPartialPayAmounts((prev) => ({ ...prev, [bill.id]: '' }));
      showToast(
        nextStatus === 'pago'
          ? `Conta com ${bill.supplier_name} quitada!`
          : `Pagamento de ${formatCurrency(payNow)} registrado!`
      );
    } catch (err) {
      showToast('Erro ao registrar pagamento.', 'error');
    }
  };

  const handleDeleteSupplierBill = async (id) => {
    try {
      const { error } = await supabase.from('supplier_bills').delete().eq('id', id);
      if (error) throw error;
      setSupplierBills((prev) => prev.filter((b) => b.id !== id));
      showToast('Conta removida.');
    } catch (err) {
      showToast('Erro ao remover conta.', 'error');
    }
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
    const chemicalRate = Number(
      editingChemicalCommissions[barberId] !== undefined
        ? editingChemicalCommissions[barberId]
        : (barber?.chemical_commission_rate ?? 40)
    );
    const productRate = Number(
      editingProductCommissions[barberId] !== undefined
        ? editingProductCommissions[barberId]
        : (barber?.product_commission_rate ?? 15)
    );
    const weeklyAllowance = Number(
      String(
        editingAllowances[barberId] !== undefined
          ? editingAllowances[barberId]
          : (barber?.weekly_allowance ?? 0)
      ).replace(',', '.')
    );

    if (
      isNaN(serviceRate) ||
      serviceRate < 0 ||
      serviceRate > 100 ||
      isNaN(chemicalRate) ||
      chemicalRate < 0 ||
      chemicalRate > 100 ||
      isNaN(productRate) ||
      productRate < 0 ||
      productRate > 100 ||
      isNaN(weeklyAllowance) ||
      weeklyAllowance < 0
    ) {
      showToast('Informe comissões válidas (0% a 100%) e ajuda de custo válida.', 'error');
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          commission_rate: serviceRate,
          chemical_commission_rate: chemicalRate,
          product_commission_rate: productRate,
          weekly_allowance: weeklyAllowance,
        })
        .eq('id', barberId);
      if (error) throw error;
      setBarbers((prev) =>
        prev.map((b) =>
          b.id === barberId
            ? {
                ...b,
                commission_rate: serviceRate,
                chemical_commission_rate: chemicalRate,
                product_commission_rate: productRate,
                weekly_allowance: weeklyAllowance,
              }
            : b
        )
      );
      showToast('Comissões e ajuda de custo atualizadas!');
    } catch (err) {
      console.error('Erro ao atualizar comissão:', err);
      showToast('Erro ao atualizar comissão no Supabase.', 'error');
    }
  };

  // --- Agenda: criar agendamento ou bloqueio ---
  const handleSaveAppointment = async (e) => {
    e.preventDefault();
    const barberId = aptBarberId || currentUser.id;
    const selectedClient = clients.find((c) => c.id === aptClientId);

    const payload = {
      barber_id: barberId,
      client_id: aptType === 'agendado' && selectedClient ? selectedClient.id : null,
      client_name:
        aptType === 'bloqueado'
          ? 'HORÁRIO BLOQUEADO'
          : selectedClient
          ? selectedClient.name
          : aptClientName.trim() || 'Cliente Avulso',
      service_name: aptType === 'bloqueado' ? aptNotes.trim() || 'Indisponível' : aptServiceName || 'Corte',
      date: aptDate,
      start_time: aptStartTime,
      end_time: aptEndTime,
      status: aptType,
      notes: aptNotes.trim(),
    };

    try {
      const { data, error } = await supabase.from('appointments').insert([payload]).select().single();
      if (error) throw error;
      setAppointments((prev) => {
        if (prev.some((a) => a.id === data.id)) return prev;
        return [...prev, data].sort((a, b) =>
          `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`)
        );
      });
      setAptClientId('');
      setAptClientName('');
      setAptNotes('');
      showToast(aptType === 'bloqueado' ? 'Horário bloqueado!' : 'Agendamento criado!');
    } catch (err) {
      console.error('Erro ao salvar agendamento:', err);
      showToast('Erro ao salvar na agenda.', 'error');
    }
  };

  const handleUpdateAppointmentStatus = async (id, status) => {
    try {
      const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
      if (error) throw error;
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      showToast(`Status alterado para ${status}.`);
    } catch (err) {
      showToast('Erro ao atualizar agendamento.', 'error');
    }
  };

  const handleDeleteAppointment = async (id) => {
    try {
      const { error } = await supabase.from('appointments').delete().eq('id', id);
      if (error) throw error;
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      showToast('Registro removido da agenda.');
    } catch (err) {
      showToast('Erro ao remover da agenda.', 'error');
    }
  };

  const handleSendAppointmentToPDV = async (apt) => {
    setSelectedBarberId(apt.barber_id || currentUser.id);
    if (apt.client_id) {
      setSelectedClientId(apt.client_id);
    } else {
      setSelectedClientId('');
    }

    const aptService = (apt.service_name || '').trim().toLowerCase();
    const matchedService = catalog.find(
      (i) => (i.name || '').trim().toLowerCase() === aptService
    );

    if (matchedService) {
      setCart((prev) => {
        const existing = prev.find((i) => i.id === matchedService.id);
        if (existing) {
          return prev.map((i) =>
            i.id === matchedService.id ? { ...i, qty: i.qty + 1 } : i
          );
        }
        return [...prev, { ...matchedService, qty: 1 }];
      });
    } else if (apt.service_name) {
      setCart((prev) => [
        ...prev,
        {
          id: `apt-${apt.id}`,
          name: apt.service_name,
          category: 'servico',
          price: 0,
          qty: 1,
        },
      ]);
    }

    await handleUpdateAppointmentStatus(apt.id, 'concluido');
    setActiveTab('pdv');
    showToast('Agendamento enviado para a comanda no PDV!');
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
      if (item.category === 'insumo') return false;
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
        { id: 'agenda', label: 'Agenda', icon: Calendar },
        { id: 'pdv', label: 'Lançamentos (PDV)', icon: ShoppingCart },
        { id: 'clients', label: 'Clientes (CRM)', icon: Users },
        { id: 'finance', label: 'Financeiro & Caixa', icon: Wallet },
        { id: 'suppliers', label: 'Fornecedores', icon: Truck },
        { id: 'services', label: 'Serviços & Estoque', icon: Scissors },
      ];
    }
    return [
      { id: 'agenda', label: 'Agenda', icon: Calendar },
      { id: 'pdv', label: 'Lançamentos (PDV)', icon: ShoppingCart },
      { id: 'clients', label: 'Clientes (CRM)', icon: Users },
    ];
  }, [isAdmin]);

  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (agendaDate && a.date !== agendaDate) return false;
      if (!isAdmin && a.barber_id !== currentUser?.id) return false;
      if (isAdmin && agendaBarberFilter !== 'todos' && a.barber_id !== agendaBarberFilter) return false;
      return true;
    });
  }, [appointments, agendaDate, agendaBarberFilter, isAdmin, currentUser]);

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
          setActiveTab(user.role === 'admin' ? 'dashboard' : 'agenda');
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

      {/* Botão fixo de Sair e Sininho no canto superior direito */}
      <div className="fixed top-3 right-3 z-50 flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifDropdown((prev) => !prev);
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
            }}
            title="Notificações"
            className="p-1.5 rounded-lg bg-[#5A1824] text-[#C5A059] border border-[#C5A059]/60 shadow-lg hover:brightness-110 transition relative"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadNotifCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-[#C5A059]/40 overflow-hidden z-50">
              <div className="px-4 py-2.5 bg-[#5A1824] text-[#C5A059] text-xs font-bold flex items-center justify-between">
                <span>Notificações</span>
                {notifications.length > 0 && (
                  <button
                    onClick={() => setNotifications([])}
                    className="text-[10px] underline text-[#FAF6F0]"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-[#5A1824]/10">
                {notifications.map((n) => (
                  <div key={n.id} className="p-3 text-xs text-[#5A1824]">
                    <p className="font-semibold">{n.message}</p>
                    <p className="text-[10px] text-[#5A1824]/50 mt-0.5">{n.date} • {n.createdAt}</p>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="p-4 text-center text-xs text-[#5A1824]/50">
                    Nenhuma notificação nova.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          title="Sair da conta"
          className="px-3 py-1.5 rounded-lg bg-[#5A1824] text-[#C5A059] border border-[#C5A059]/60 text-xs font-bold shadow-lg flex items-center gap-1.5 hover:brightness-110 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sair</span>
        </button>
      </div>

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
        } md:flex md:flex-col md:w-64 md:sticky md:top-0 md:h-screen bg-[#5A1824] text-[#FAF6F0] border-r-4 border-[#C5A059] shrink-0`}
      >
        <div className="p-6 text-center border-b border-[#C5A059]/30">
          <div className="w-20 h-20 mx-auto rounded-full bg-[#FAF6F0] border-2 border-[#C5A059] overflow-hidden flex items-center justify-center mb-3 shadow-md">
            {logoSrc ? (
              <img src={logoSrc} alt="Logo" className="w-full h-full object-cover" />
            ) : (
              <Scissors className="w-8 h-8 text-[#5A1824]" />
            )}
          </div>
          <h1 className="font-serif text-xl font-bold text-[#FAF6F0]">Barbearia Nunes</h1>
          <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#4A121D] text-[10px] font-bold text-[#C5A059] uppercase">
            {isAdmin ? <ShieldCheck className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
            <span>{currentUser.name} • {isAdmin ? 'Admin' : 'Barbeiro'}</span>
          </div>
          <label className="block mt-2 text-[10px] text-[#C5A059] underline cursor-pointer">
            Trocar logo
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#C5A059] text-[#5A1824] shadow-md'
                    : 'text-[#FAF6F0]/80 hover:bg-[#4A121D] hover:text-[#C5A059]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#C5A059]/30 space-y-2">
          <button
            onClick={fetchAllData}
            className="w-full py-2 rounded-xl bg-[#4A121D] text-[#C5A059] text-xs font-bold flex items-center justify-center gap-2 hover:brightness-110 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{loadingData ? 'Sincronizando...' : 'Atualizar Dados'}</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-2 rounded-xl bg-rose-900/60 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-rose-800 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair da Conta</span>
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full space-y-6 pt-14 md:pt-8">
        {/* ================= ABA: VISÃO GERAL (ADMIN) ================= */}
        {activeTab === 'dashboard' && isAdmin && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-bold">Visão Geral & Histórico</h2>
                <p className="text-sm text-[#5A1824]/70">
                  Acompanhe o faturamento por período e o histórico de vendas e serviços.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'hoje', label: 'Hoje' },
                  { id: '7dias', label: '7 dias' },
                  { id: 'mes', label: 'Este mês' },
                  { id: 'tudo', label: 'Tudo' },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => applyDatePreset(preset.id)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#C5A059]/40 text-xs font-bold hover:bg-[#5A1824] hover:text-[#C5A059] transition"
                  >
                    {preset.label}
                  </button>
                ))}
                <input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#C5A059]/30 text-xs"
                />
                <span className="text-xs font-bold text-[#5A1824]/50">até</span>
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#C5A059]/30 text-xs"
                />
              </div>
            </div>

            {/* Cards de Métricas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>Faturamento (Período)</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="font-serif text-2xl font-bold mt-2">{formatCurrency(metrics.revenueTotal)}</p>
                <p className="text-xs text-[#5A1824]/60 mt-1">
                  {metrics.filteredCount} atendimento(s) pago(s)
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>Despesas (Período)</span>
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                </div>
                <p className="font-serif text-2xl font-bold mt-2 text-rose-700">
                  {formatCurrency(metrics.expensesTotal)}
                </p>
                <p className="text-xs text-[#5A1824]/60 mt-1">Saídas registradas</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>Lucro Líquido</span>
                  <DollarSign className="w-4 h-4 text-[#C5A059]" />
                </div>
                <p className="font-serif text-2xl font-bold mt-2 text-emerald-700">
                  {formatCurrency(metrics.netProfit)}
                </p>
                <p className="text-xs text-[#5A1824]/60 mt-1">Receita − Despesas</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-[#5A1824]/60">
                  <span>A Receber (Fiado)</span>
                  <Wallet className="w-4 h-4 text-amber-600" />
                </div>
                <p className="font-serif text-2xl font-bold mt-2 text-amber-700">
                  {formatCurrency(metrics.pendingTotal)}
                </p>
                <p className="text-xs text-[#5A1824]/60 mt-1">
                  Saldo caixa: {formatCurrency(metrics.cashBalance)}
                </p>
              </div>
            </div>

            {/* Tabela de Histórico de Vendas e Serviços */}
            <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-[#5A1824] text-[#C5A059] font-serif font-bold text-base flex flex-wrap items-center justify-between gap-2">
                <span>Histórico de Vendas e Serviços ({filteredSales.length})</span>
                <button
                  onClick={() => {
                    const headers = [
                      'Data',
                      'Hora',
                      'Barbeiro',
                      'Cliente',
                      'Itens',
                      'Pagamento',
                      'Status',
                      'Total (R$)',
                    ];
                    const rows = filteredSales.map((s) => [
                      s.date,
                      s.time,
                      s.barber_name,
                      s.client_name,
                      Array.isArray(s.items)
                        ? s.items.map((i) => `${i.qty}x ${i.name}`).join(', ')
                        : '-',
                      s.payment_method,
                      s.status,
                      Number(s.total || 0).toFixed(2).replace('.', ','),
                    ]);
                    exportToCSV('vendas-barbearia-nunes.csv', headers, rows);
                    showToast('Planilha de vendas exportada!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#C5A059] text-[#5A1824] text-xs font-sans font-bold flex items-center gap-1.5 hover:brightness-110 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar Excel</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                    <tr>
                      <th className="px-4 py-3">Data / Hora</th>
                      <th className="px-4 py-3">Barbeiro</th>
                      <th className="px-4 py-3">Cliente</th>
                      <th className="px-4 py-3">Itens</th>
                      <th className="px-4 py-3">Pagamento</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A1824]/10">
                    {filteredSales.map((s) => (
                      <tr key={s.id} className="hover:bg-[#FAF6F0]/60">
                        <td className="px-4 py-3 whitespace-nowrap text-xs">
                          <span className="font-semibold">{s.date}</span> • {s.time}
                        </td>
                        <td className="px-4 py-3">{s.barber_name}</td>
                        <td className="px-4 py-3">{s.client_name}</td>
                        <td className="px-4 py-3 text-xs text-[#5A1824]/80">
                          {Array.isArray(s.items)
                            ? s.items.map((i) => `${i.qty}x ${i.name}`).join(', ')
                            : '-'}
                        </td>
                        <td className="px-4 py-3 text-xs">{s.payment_method}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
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
                              className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              title="Confirmar pagamento"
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

        {/* ================= ABA: AGENDA ================= */}
        {activeTab === 'agenda' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-bold">Agenda & Bloqueios</h2>
                <p className="text-sm text-[#5A1824]/70">
                  Agende horários, bloqueie folgas/almoço e receba notificações em tempo real.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={agendaDate}
                  onChange={(e) => setAgendaDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white border border-[#C5A059]/30 text-sm"
                />
                {isAdmin && (
                  <select
                    value={agendaBarberFilter}
                    onChange={(e) => setAgendaBarberFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-white border border-[#C5A059]/30 text-sm"
                  >
                    <option value="todos">Todos os barbeiros</option>
                    {barbers.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Formulário de Novo Agendamento / Bloqueio */}
            <form
              onSubmit={handleSaveAppointment}
              className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-4"
            >
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAptType('agendado')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                    aptType === 'agendado'
                      ? 'bg-[#5A1824] text-[#C5A059] border-[#5A1824]'
                      : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/20'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Novo Agendamento</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAptType('bloqueado')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                    aptType === 'bloqueado'
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/20'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Bloquear Horário</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={aptBarberId}
                  onChange={(e) => setAptBarberId(e.target.value)}
                  disabled={!isAdmin}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                >
                  {barbers.map((b) => (
                    <option key={b.id} value={b.id}>
                      Barbeiro: {b.name}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  required
                  value={aptDate}
                  onChange={(e) => setAptDate(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />

                <input
                  type="time"
                  required
                  value={aptStartTime}
                  onChange={(e) => setAptStartTime(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />

                <input
                  type="time"
                  required
                  value={aptEndTime}
                  onChange={(e) => setAptEndTime(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />

                {aptType === 'agendado' && (
                  <>
                    <select
                      value={aptClientId}
                      onChange={(e) => setAptClientId(e.target.value)}
                      className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                    >
                      <option value="">Cliente avulso (ou escolha abaixo)</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    {!aptClientId && (
                      <input
                        type="text"
                        value={aptClientName}
                        onChange={(e) => setAptClientName(e.target.value)}
                        placeholder="Nome do cliente"
                        className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                      />
                    )}
                    <select
                      value={aptServiceName}
                      onChange={(e) => setAptServiceName(e.target.value)}
                      className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                    >
                      <option value="">Selecione o serviço</option>
                      {catalog
                        .filter((i) => i.category === 'servico' || i.category === 'quimica')
                        .map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.category === 'quimica' ? '[Química] ' : ''}
                            {s.name} ({formatCurrency(s.price)})
                          </option>
                        ))}
                    </select>
                  </>
                )}

                <input
                  type="text"
                  value={aptNotes}
                  onChange={(e) => setAptNotes(e.target.value)}
                  placeholder={aptType === 'bloqueado' ? 'Motivo (ex: Almoço, Folga)' : 'Observação opcional'}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
              </div>

              <button
                type="submit"
                className={`px-6 py-2.5 rounded-xl font-bold text-sm transition ${
                  aptType === 'bloqueado'
                    ? 'bg-rose-700 text-white hover:bg-rose-800'
                    : 'bg-[#5A1824] text-[#C5A059] hover:brightness-110'
                }`}
              >
                {aptType === 'bloqueado' ? 'Confirmar Bloqueio' : 'Confirmar Agendamento'}
              </button>
            </form>

            {/* Lista de horários do dia */}
            <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-[#5A1824] text-[#C5A059] font-serif font-bold text-base">
                Horários de {agendaDate} ({filteredAppointments.length})
              </div>
              <div className="divide-y divide-[#5A1824]/10">
                {filteredAppointments.map((apt) => {
                  const barber = barbers.find((b) => b.id === apt.barber_id);
                  const isBlocked = apt.status === 'bloqueado';
                  const isDone = apt.status === 'concluido';
                  return (
                    <div
                      key={apt.id}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isBlocked ? 'bg-rose-50/70' : isDone ? 'bg-emerald-50/50' : 'hover:bg-[#FAF6F0]/60'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="px-3 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#C5A059]/30 text-center shrink-0">
                          <p className="text-xs font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#C5A059]" />
                            {apt.start_time}
                          </p>
                          <p className="text-[10px] text-[#5A1824]/50">até {apt.end_time}</p>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-sm">
                              {isBlocked ? 'HORÁRIO BLOQUEADO' : apt.client_name}
                            </h4>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                isBlocked
                                  ? 'bg-rose-200 text-rose-800'
                                  : isDone
                                  ? 'bg-emerald-200 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {apt.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A1824]/70 mt-0.5">
                            {apt.service_name} • Barbeiro: <strong>{barber?.name || '-'}</strong>
                          </p>
                          {apt.notes && (
                            <p className="text-xs text-[#5A1824]/60 italic mt-0.5">{apt.notes}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {!isBlocked && !isDone && (
                          <button
                            onClick={() => handleSendAppointmentToPDV(apt)}
                            className="px-3 py-1.5 rounded-lg bg-[#5A1824] text-[#C5A059] text-xs font-bold flex items-center gap-1 hover:brightness-110"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Enviar p/ PDV</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteAppointment(apt.id)}
                          className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredAppointments.length === 0 && (
                  <p className="px-4 py-8 text-center text-sm text-[#5A1824]/50">
                    Nenhum agendamento ou bloqueio para esta data.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA: PDV ================= */}
        {activeTab === 'pdv' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
                    { id: 'quimica', label: 'Química' },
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
                        {item.category === 'servico'
                          ? 'Serviço'
                          : item.category === 'quimica'
                          ? 'Proc. Químico'
                          : 'Produto'}
                      </span>
                      <h4 className="font-bold text-sm mt-1">{item.name}</h4>
                      {item.category === 'produto' && (
                        <p
                          className={`text-[10px] font-bold mt-1 ${
                            (item.stock_qty ?? 0) <= (item.min_stock ?? 0)
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          Estoque: {item.stock_qty ?? 0} un.
                        </p>
                      )}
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
              <div className="p-4 border-b border-[#5A1824]/10 flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar cliente por nome ou telefone..."
                  className="w-full max-w-sm px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                {isAdmin && (
                  <button
                    onClick={() => {
                      const headers = ['Nome', 'Telefone', 'Preferências'];
                      const rows = filteredClients.map((c) => [
                        c.name,
                        c.phone || '',
                        c.preferences || '',
                      ]);
                      exportToCSV('clientes-barbearia-nunes.csv', headers, rows);
                      showToast('Planilha de clientes exportada!');
                    }}
                    className="px-3 py-2 rounded-xl bg-[#5A1824] text-[#C5A059] text-xs font-bold flex items-center gap-1.5 hover:brightness-110 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar Excel</span>
                  </button>
                )}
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

            {/* Lançamento de Vales / Adiantamentos */}
            <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-4">
              <h3 className="font-serif font-bold text-lg">Vales / Adiantamentos da Equipe</h3>
              <form
                onSubmit={handleAddBarberAdvance}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
              >
                <select
                  value={advBarberId}
                  onChange={(e) => setAdvBarberId(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                >
                  {barbers.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={advDate}
                  onChange={(e) => setAdvDate(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <input
                  type="text"
                  value={advDesc}
                  onChange={(e) => setAdvDesc(e.target.value)}
                  placeholder="Motivo (ex: Vale almoço)"
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  value={advAmount}
                  onChange={(e) => setAdvAmount(e.target.value)}
                  placeholder="Valor (R$)"
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-amber-700 text-white font-bold text-sm hover:bg-amber-800"
                >
                  + Lançar Vale
                </button>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                    <tr>
                      <th className="px-4 py-2.5">Data</th>
                      <th className="px-4 py-2.5">Barbeiro</th>
                      <th className="px-4 py-2.5">Descrição</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Valor</th>
                      <th className="px-4 py-2.5 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A1824]/10">
                    {barberAdvances.slice(0, 15).map((adv) => {
                      const bName = barbers.find((b) => b.id === adv.barber_id)?.name || '-';
                      return (
                        <tr key={adv.id} className="hover:bg-[#FAF6F0]/60">
                          <td className="px-4 py-2.5 text-xs">{adv.date}</td>
                          <td className="px-4 py-2.5 font-semibold">{bName}</td>
                          <td className="px-4 py-2.5 text-xs">{adv.description || '-'}</td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                adv.settled
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {adv.settled ? 'Descontado' : 'Pendente'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right font-bold text-rose-700">
                            {formatCurrency(adv.amount)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              onClick={() => handleDeleteBarberAdvance(adv.id)}
                              className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {barberAdvances.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-4 text-center text-xs text-[#5A1824]/50">
                          Nenhum vale registrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-4">
              <h3 className="font-serif font-bold text-lg">Fechamento Semanal & Comissões Pendentes</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {barbers.map((b) => {
                  const serviceRate = Number(b.commission_rate ?? 50);
                  const chemicalRate = Number(b.chemical_commission_rate ?? 40);
                  const productRate = Number(b.product_commission_rate ?? 15);
                  const weeklyAllowance = Number(b.weekly_allowance ?? 0);
                  const unpaidSales = sales.filter(
                    (s) => s.barber_id === b.id && s.status === 'Pago' && !s.commission_paid
                  );
                  const pendingAdvsTotal = barberAdvances
                    .filter((a) => a.barber_id === b.id && !a.settled)
                    .reduce((acc, a) => acc + Number(a.amount || 0), 0);

                  let serviceTotal = 0;
                  let chemicalTotal = 0;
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
                      } else if (i.category === 'quimica') {
                        chemicalTotal += itemNet;
                      } else {
                        serviceTotal += itemNet;
                      }
                    });
                  });

                  const serviceComm = (serviceTotal * serviceRate) / 100;
                  const chemicalComm = (chemicalTotal * chemicalRate) / 100;
                  const productComm = (productTotal * productRate) / 100;
                  const commValue = serviceComm + chemicalComm + productComm;
                  const netPayable = commValue + weeklyAllowance - pendingAdvsTotal;

                  return (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C5A059]/30 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <h4 className="font-bold">{b.name}</h4>
                        <p className="text-xs text-[#5A1824]/70">
                          Serviços ({serviceRate}%): {formatCurrency(serviceComm)}
                        </p>
                        <p className="text-xs text-[#5A1824]/70">
                          Química ({chemicalRate}%): {formatCurrency(chemicalComm)}
                        </p>
                        <p className="text-xs text-[#5A1824]/70">
                          Produtos ({productRate}%): {formatCurrency(productComm)}
                        </p>
                        {weeklyAllowance > 0 && (
                          <p className="text-xs font-semibold text-emerald-700">
                            (+) Ajuda de Custo: {formatCurrency(weeklyAllowance)}
                          </p>
                        )}
                        {pendingAdvsTotal > 0 && (
                          <p className="text-xs font-semibold text-rose-700">
                            (-) Vales Pendentes: -{formatCurrency(pendingAdvsTotal)}
                          </p>
                        )}
                        <div className="pt-1.5 mt-1.5 border-t border-[#5A1824]/15">
                          <span className="text-[10px] uppercase font-bold text-[#5A1824]/60">
                            Valor Líquido a Pagar
                          </span>
                          <p className="text-xl font-bold">{formatCurrency(netPayable)}</p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => handleGenerateBarberPDF(b)}
                          className="w-full py-2 rounded-lg bg-[#5A1824] text-[#C5A059] text-xs font-bold hover:brightness-110 flex items-center justify-center gap-1.5"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Gerar PDF / Recibo</span>
                        </button>
                        <button
                          onClick={() => handlePayBarberCommission(b.id)}
                          className="w-full py-2 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
                        >
                          Marcar como Paga
                        </button>
                      </div>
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

            <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-4">
              <h3 className="font-serif font-bold text-lg">Equipe & Comissões</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {barbers.map((b) => {
                  const serviceInputVal =
                    editingCommissions[b.id] !== undefined
                      ? editingCommissions[b.id]
                      : String(b.commission_rate ?? 50);
                  const chemicalInputVal =
                    editingChemicalCommissions[b.id] !== undefined
                      ? editingChemicalCommissions[b.id]
                      : String(b.chemical_commission_rate ?? 40);
                  const productInputVal =
                    editingProductCommissions[b.id] !== undefined
                      ? editingProductCommissions[b.id]
                      : String(b.product_commission_rate ?? 15);
                  const allowanceInputVal =
                    editingAllowances[b.id] !== undefined
                      ? editingAllowances[b.id]
                      : String(b.weekly_allowance ?? 0);
                  return (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-[#FAF6F0] border border-[#C5A059]/30 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm">{b.name}</h4>
                          <span className="text-[10px] uppercase font-bold text-[#C5A059]">
                            {b.role === 'admin' ? 'Administrador' : 'Barbeiro'}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-white border border-[#C5A059]/30">
                          S:{b.commission_rate ?? 50}% | Q:{b.chemical_commission_rate ?? 40}% | P:{b.product_commission_rate ?? 15}%
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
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
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#5A1824]/20 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#5A1824]/60 mb-1">
                            Química (%)
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={chemicalInputVal}
                            onChange={(e) =>
                              setEditingChemicalCommissions((prev) => ({
                                ...prev,
                                [b.id]: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#5A1824]/20 text-sm"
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
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#5A1824]/20 text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#5A1824]/60 mb-1">
                          Ajuda de Custo Semanal (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={allowanceInputVal}
                          onChange={(e) =>
                            setEditingAllowances((prev) => ({
                              ...prev,
                              [b.id]: e.target.value,
                            }))
                          }
                          placeholder="Ex: 100"
                          className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#5A1824]/20 text-sm"
                        />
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

            <form
              onSubmit={handleSaveCatalogItem}
              className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm space-y-3"
            >
              <h3 className="font-serif font-bold text-base">
                {editingItemId ? 'Editar Item / Estoque' : 'Cadastrar Serviço, Produto ou Insumo'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Nome do item"
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                />
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                >
                  <option value="servico">Serviço</option>
                  <option value="quimica">Procedimento Químico</option>
                  <option value="produto">Produto (Venda + Uso)</option>
                  <option value="insumo">Insumo (Só Uso Interno)</option>
                </select>
                {itemCategory !== 'insumo' && (
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="Preço de Venda (R$)"
                    className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                  />
                )}
                {(itemCategory === 'produto' || itemCategory === 'insumo') && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#5A1824]/70 mb-1">
                        Preço de Custo (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={itemCostPrice}
                        onChange={(e) => setItemCostPrice(e.target.value)}
                        placeholder="Ex: 15,00"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#5A1824]/70 mb-1">
                        Qtd. Fechado (Prateleira)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={itemStockQty}
                        onChange={(e) => setItemStockQty(e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#5A1824]/70 mb-1">
                        Qtd. Em Uso (Bancada)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={itemInUseQty}
                        onChange={(e) => setItemInUseQty(e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#5A1824]/70 mb-1">
                        Estoque Mínimo (Alerta)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={itemMinStock}
                        onChange={(e) => setItemMinStock(e.target.value)}
                        placeholder="5"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
                      />
                    </div>
                  </>
                )}
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingItemId ? 'Salvar Alteração' : 'Adicionar'}</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 gap-6">
              <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 bg-[#5A1824] text-[#C5A059] font-serif font-bold text-base">
                  Serviços & Procedimentos Químicos ({catalog.filter((i) => i.category === 'servico' || i.category === 'quimica').length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                      <tr>
                        <th className="px-4 py-3">Nome</th>
                        <th className="px-4 py-3">Tipo</th>
                        <th className="px-4 py-3 text-right">Preço</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#5A1824]/10">
                      {catalog
                        .filter((i) => i.category === 'servico' || i.category === 'quimica')
                        .map((item) => (
                          <tr key={item.id} className="hover:bg-[#FAF6F0]/60">
                            <td className="px-4 py-3 font-semibold">{item.name}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  item.category === 'quimica'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-[#FAF6F0] text-[#5A1824]'
                                }`}
                              >
                                {item.category === 'quimica' ? 'Química' : 'Serviço'}
                              </span>
                            </td>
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

              <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 bg-[#5A1824] text-[#C5A059] font-serif font-bold text-base flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  <span>
                    Estoque: Produtos & Insumos ({catalog.filter((i) => i.category === 'produto' || i.category === 'insumo').length})
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                      <tr>
                        <th className="px-4 py-3">Item</th>
                        <th className="px-4 py-3">Tipo</th>
                        <th className="px-4 py-3 text-right">Custo</th>
                        <th className="px-4 py-3 text-right">Venda</th>
                        <th className="px-4 py-3 text-center">Fechado</th>
                        <th className="px-4 py-3 text-center">Em Uso (Bancada)</th>
                        <th className="px-4 py-3 text-right">Ações de Estoque</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#5A1824]/10">
                      {catalog
                        .filter((i) => i.category === 'produto' || i.category === 'insumo')
                        .map((item) => {
                          const closed = Number(item.stock_qty || 0);
                          const inUse = Number(item.in_use_qty || 0);
                          const min = Number(item.min_stock || 0);
                          const lowStock = closed <= min;
                          return (
                            <tr key={item.id} className="hover:bg-[#FAF6F0]/60">
                              <td className="px-4 py-3 font-semibold">{item.name}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    item.category === 'insumo'
                                      ? 'bg-sky-100 text-sky-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {item.category === 'insumo' ? 'Uso Interno' : 'Venda'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right text-xs text-[#5A1824]/70">
                                {formatCurrency(item.cost_price || 0)}
                              </td>
                              <td className="px-4 py-3 text-right font-bold">
                                {item.category === 'insumo' ? '-' : formatCurrency(item.price)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                    lowStock
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-[#FAF6F0] text-[#5A1824]'
                                  }`}
                                >
                                  {closed} un.
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                    inUse > 0
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-gray-100 text-gray-500'
                                  }`}
                                >
                                  {inUse} aberto(s)
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                                <button
                                  onClick={() => handleMoveToInUse(item)}
                                  title="Abrir 1 unidade para uso na bancada"
                                  className="px-2 py-1.5 rounded-lg bg-[#5A1824] text-[#C5A059] text-[11px] font-bold hover:brightness-110 inline-flex items-center gap-1"
                                >
                                  <ArrowRightLeft className="w-3 h-3" />
                                  <span>Abrir +1</span>
                                </button>
                                <button
                                  onClick={() => handleFinishInUse(item)}
                                  disabled={inUse <= 0}
                                  title="Dar baixa em 1 unidade que acabou na bancada"
                                  className="px-2 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 disabled:opacity-40"
                                >
                                  Acabou -1
                                </button>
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
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= ABA: FORNECEDORES / CONTAS A PAGAR (ADMIN) ================= */}
        {activeTab === 'suppliers' && isAdmin && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-bold">Fornecedores & Contas a Pagar</h2>
              <p className="text-sm text-[#5A1824]/70">
                Controle exclusivo de compras de produtos e pagamentos semanais ou parciais ao fornecedor.
              </p>
            </div>

            {/* Resumo */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <p className="text-xs font-bold uppercase text-[#5A1824]/60">Total Comprado</p>
                <p className="font-serif text-2xl font-bold mt-1">
                  {formatCurrency(supplierBills.reduce((a, b) => a + Number(b.total_amount || 0), 0))}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <p className="text-xs font-bold uppercase text-[#5A1824]/60">Já Pago</p>
                <p className="font-serif text-2xl font-bold mt-1 text-emerald-700">
                  {formatCurrency(supplierBills.reduce((a, b) => a + Number(b.paid_amount || 0), 0))}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm">
                <p className="text-xs font-bold uppercase text-[#5A1824]/60">Saldo a Pagar</p>
                <p className="font-serif text-2xl font-bold mt-1 text-rose-700">
                  {formatCurrency(
                    supplierBills.reduce(
                      (a, b) => a + Math.max(0, Number(b.total_amount || 0) - Number(b.paid_amount || 0)),
                      0
                    )
                  )}
                </p>
              </div>
            </div>

            {/* Nova Conta */}
            <form
              onSubmit={handleAddSupplierBill}
              className="bg-white rounded-2xl p-5 border border-[#C5A059]/30 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
              <input
                type="text"
                required
                value={billSupplier}
                onChange={(e) => setBillSupplier(e.target.value)}
                placeholder="Fornecedor (ex: Distribuidora X)"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <input
                type="text"
                value={billDesc}
                onChange={(e) => setBillDesc(e.target.value)}
                placeholder="Produtos / Observação"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <input
                type="number"
                step="0.01"
                required
                value={billTotal}
                onChange={(e) => setBillTotal(e.target.value)}
                placeholder="Valor Total (R$)"
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <input
                type="date"
                value={billDueDate}
                onChange={(e) => setBillDueDate(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/20 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold text-sm hover:brightness-110"
              >
                + Lançar Conta
              </button>
            </form>

            {/* Tabela de Contas */}
            <div className="bg-white rounded-2xl border border-[#C5A059]/30 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-[#5A1824] text-[#C5A059] font-serif font-bold text-base flex flex-wrap items-center justify-between gap-2">
                <span>Histórico de Contas ({supplierBills.length})</span>
                <button
                  onClick={() => {
                    const headers = [
                      'Fornecedor',
                      'Descrição',
                      'Vencimento',
                      'Total (R$)',
                      'Pago (R$)',
                      'Restante (R$)',
                      'Status',
                    ];
                    const rows = supplierBills.map((b) => {
                      const total = Number(b.total_amount || 0);
                      const paid = Number(b.paid_amount || 0);
                      const remaining = Math.max(0, total - paid);
                      return [
                        b.supplier_name,
                        b.description || '',
                        b.due_date || '',
                        total.toFixed(2).replace('.', ','),
                        paid.toFixed(2).replace('.', ','),
                        remaining.toFixed(2).replace('.', ','),
                        b.status,
                      ];
                    });
                    exportToCSV('fornecedores-barbearia-nunes.csv', headers, rows);
                    showToast('Planilha de fornecedores exportada!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#C5A059] text-[#5A1824] text-xs font-sans font-bold flex items-center gap-1.5 hover:brightness-110 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar Excel</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF6F0] text-xs uppercase text-[#5A1824]/70">
                    <tr>
                      <th className="px-4 py-3">Fornecedor</th>
                      <th className="px-4 py-3">Vencimento</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3 text-right">Pago</th>
                      <th className="px-4 py-3 text-right">Restante</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Registrar Pagamento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5A1824]/10">
                    {supplierBills.map((bill) => {
                      const total = Number(bill.total_amount || 0);
                      const paid = Number(bill.paid_amount || 0);
                      const remaining = Math.max(0, total - paid);
                      return (
                        <tr key={bill.id} className="hover:bg-[#FAF6F0]/60">
                          <td className="px-4 py-3">
                            <p className="font-semibold">{bill.supplier_name}</p>
                            {bill.description && (
                              <p className="text-xs text-[#5A1824]/60">{bill.description}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">{bill.due_date || '-'}</td>
                          <td className="px-4 py-3 text-right font-semibold">{formatCurrency(total)}</td>
                          <td className="px-4 py-3 text-right text-emerald-700 font-semibold">
                            {formatCurrency(paid)}
                          </td>
                          <td className="px-4 py-3 text-right text-rose-700 font-bold">
                            {formatCurrency(remaining)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                bill.status === 'pago'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : bill.status === 'parcial'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {bill.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {bill.status !== 'pago' && (
                                <>
                                  <input
                                    type="number"
                                    step="0.01"
                                    placeholder="R$"
                                    value={partialPayAmounts[bill.id] || ''}
                                    onChange={(e) =>
                                      setPartialPayAmounts((prev) => ({
                                        ...prev,
                                        [bill.id]: e.target.value,
                                      }))
                                    }
                                    className="w-20 px-2 py-1 rounded-lg bg-[#FAF6F0] border border-[#5A1824]/20 text-xs"
                                  />
                                  <button
                                    onClick={() =>
                                      handlePaySupplierBill(bill, partialPayAmounts[bill.id])
                                    }
                                    className="px-2 py-1 rounded-lg bg-[#5A1824] text-[#C5A059] text-[11px] font-bold"
                                  >
                                    Pagar
                                  </button>
                                  <button
                                    onClick={() => handlePaySupplierBill(bill, null)}
                                    className="px-2 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-bold"
                                  >
                                    Quitar
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => handleDeleteSupplierBill(bill.id)}
                                className="p-1.5 rounded-lg bg-rose-100 text-rose-700 hover:bg-rose-200"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {supplierBills.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-[#5A1824]/50">
                          Nenhuma conta de fornecedor lançada.
                        </td>
                      </tr>
                    )}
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