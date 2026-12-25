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
  Phone,
  Trash2,
  Edit3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Menu,
  X,
  CreditCard,
  Smartphone,
  Banknote,
  RotateCcw,
  AlertTriangle,
  Lock,
  Unlock,
  ArrowDownCircle,
  ArrowUpCircle,
  FileSpreadsheet,
  Award,
  UserPlus,
  User,
  Percent,
  Check,
  Clock,
  Receipt,
  MessageCircle,
  SlidersHorizontal
} from 'lucide-react';

// ============================================================================
// LOGO OFICIAL DA BARBEARIA NUNES (IMAGEM ORIGINAL COM FALLBACK FIEL)
// ============================================================================

const LOGO_STORAGE_KEY = 'barbearia_nunes_logo_custom';
const LOGO_POS_STORAGE_KEY = 'barbearia_nunes_logo_pos';

const BarbeariaNunesLogo = ({
  className = 'w-12 h-12',
  logoSrc,
  logoPos = { zoom: 108, x: 50, y: 50 },
  onUploadClick,
}) => {
  return (
    <div
      onClick={onUploadClick}
      title={onUploadClick ? 'Clique para carregar ou ajustar a logo' : 'Barbearia Nunes'}
      className={`${className} relative rounded-full shrink-0 aspect-square overflow-hidden bg-[#FAF6F0] border-2 border-[#C5A059] shadow-lg flex items-center justify-center ${
        onUploadClick ? 'cursor-pointer group' : ''
      }`}
    >
      {logoSrc ? (
        <img
          src={logoSrc}
          alt="Logo Barbearia Nunes"
          className="w-full h-full object-cover object-center select-none pointer-events-none"
          style={{
            transform: `translate(${(logoPos.x - 50) * 1}%, ${(logoPos.y - 50) * 1}%) scale(${logoPos.zoom / 100})`,
            transformOrigin: 'center center',
          }}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center select-none bg-[#FAF6F0] p-1">
          <span className="text-[7px] font-serif font-black tracking-wider text-[#5A1824] leading-none mb-0.5 uppercase">
            Barbearia Nunes
          </span>
          <div className="relative flex items-center justify-center leading-none font-serif font-black">
            <span className="text-xl text-[#5A1824] -mr-1.5 z-10 drop-shadow-[0_1px_0_rgba(250,246,240,1)]">
              B
            </span>
            <span className="text-xl text-[#C5A059] translate-y-0.5">
              N
            </span>
          </div>
          <span className="text-[6px] text-[#5A1824]/80 leading-none mt-0.5">
            ✂
          </span>
        </div>
      )}

      {onUploadClick && (
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <span className="text-[9px] font-bold text-[#FAF6F0] text-center leading-tight px-1">
            Trocar Logo
          </span>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// CONSTANTES, UTILITÁRIOS E DADOS INICIAIS
// ============================================================================

const STORAGE_KEY = 'barbearia_nunes_gestao_v2';

const formatBRL = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);

const getDateStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getNowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const formatDateBR = (dateStr) => {
  if (!dateStr) return '--/--/----';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

const formatShortDate = (dateStr) => {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d}/${m}`;
};

const daysBetween = (dateStr) => {
  if (!dateStr) return 999;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  const past = new Date(y, m - 1, d);
  return Math.max(0, Math.floor((now - past) / (1000 * 60 * 60 * 24)));
};

const createInitialData = () => {
  const today = getDateStr(0);
  return {
    barbers: [
      { id: 'barber-1', name: 'Henrique', role: 'Barbeiro Master', commissionRate: 50 },
      { id: 'barber-2', name: 'Kauan', role: 'Barbeiro', commissionRate: 50 },
    ],
    catalog: [
      { id: 'srv-1', name: 'Corte Degradê', category: 'servico', price: 35 },
      { id: 'srv-2', name: 'Corte Social', category: 'servico', price: 30 },
      { id: 'srv-3', name: 'Barba Completa', category: 'servico', price: 25 },
      { id: 'srv-4', name: 'Corte + Barba (Combo)', category: 'servico', price: 55 },
      { id: 'srv-5', name: 'Sobrancelha na Navalha', category: 'servico', price: 10 },
      { id: 'prd-1', name: 'Pomada Modeladora Matte', category: 'produto', price: 35 },
      { id: 'prd-2', name: 'Óleo para Barba', category: 'produto', price: 30 },
      { id: 'prd-3', name: 'Minoxidil 5%', category: 'produto', price: 65 },
    ],
    clients: [
      { id: 'cli-1', name: 'Lucas Almeida', phone: '(85) 99123-4567', preferences: 'Degradê navalhado baixo, tesoura em cima' },
      { id: 'cli-2', name: 'Mateus Silva', phone: '(85) 99234-5678', preferences: 'Social na máquina 2, pezinho reto' },
      { id: 'cli-3', name: 'Gabriel Costa', phone: '(85) 99345-6789', preferences: 'Mid fade + barba lenhador' },
      { id: 'cli-4', name: 'Rafael Sousa', phone: '(85) 99456-7890', preferences: 'Americano com risquinho na lateral' },
    ],
    sales: [
      {
        id: 'sale-1',
        date: today,
        time: '09:30',
        barberId: 'barber-1',
        barberName: 'Henrique',
        clientId: 'cli-1',
        clientName: 'Lucas Almeida',
        items: [{ id: 'srv-4', name: 'Corte + Barba (Combo)', category: 'servico', price: 55, qty: 1 }],
        subtotal: 55,
        discountType: 'R$',
        discountInput: 0,
        discountValue: 0,
        total: 55,
        paymentMethod: 'PIX',
        status: 'Pago',
        commissionPaid: false,
      },
      {
        id: 'sale-2',
        date: today,
        time: '11:15',
        barberId: 'barber-2',
        barberName: 'Kauan',
        clientId: 'cli-2',
        clientName: 'Mateus Silva',
        items: [
          { id: 'srv-1', name: 'Corte Degradê', category: 'servico', price: 35, qty: 1 },
          { id: 'prd-1', name: 'Pomada Modeladora Matte', category: 'produto', price: 35, qty: 1 },
        ],
        subtotal: 70,
        discountType: 'R$',
        discountInput: 5,
        discountValue: 5,
        total: 65,
        paymentMethod: 'Dinheiro',
        status: 'Pago',
        commissionPaid: false,
      },
      {
        id: 'sale-3',
        date: getDateStr(-2),
        time: '16:40',
        barberId: 'barber-1',
        barberName: 'Henrique',
        clientId: 'cli-3',
        clientName: 'Gabriel Costa',
        items: [{ id: 'srv-1', name: 'Corte Degradê', category: 'servico', price: 35, qty: 1 }],
        subtotal: 35,
        discountType: 'R$',
        discountInput: 0,
        discountValue: 0,
        total: 35,
        paymentMethod: 'Crédito',
        status: 'Pago',
        commissionPaid: false,
      },
      {
        id: 'sale-4',
        date: getDateStr(-35),
        time: '14:20',
        barberId: 'barber-2',
        barberName: 'Kauan',
        clientId: 'cli-4',
        clientName: 'Rafael Sousa',
        items: [{ id: 'srv-2', name: 'Corte Social', category: 'servico', price: 30, qty: 1 }],
        subtotal: 30,
        discountType: 'R$',
        discountInput: 0,
        discountValue: 0,
        total: 30,
        paymentMethod: 'Débito',
        status: 'Pago',
        commissionPaid: true,
      },
    ],
    expenses: [
      { id: 'exp-1', date: getDateStr(-3), category: 'Produtos / Insumos', description: 'Lâminas descartáveis e golas higiênicas', value: 85 },
      { id: 'exp-2', date: getDateStr(-10), category: 'Energia', description: 'Conta de luz do mês', value: 210 },
    ],
    cashRegister: {
      isOpen: true,
      openedAt: today,
      openedTime: '08:00',
      openingBalance: 100,
      movements: [],
    },
  };
};

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Erro ao ler localStorage:', e);
    }
    return createInitialData();
  });

  // Estado da imagem original da logo (salva no navegador)
  const [logoSrc, setLogoSrc] = useState(() => {
    try {
      return localStorage.getItem(LOGO_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  // Estado de enquadramento fino da logo (Zoom, X, Y)
  const [logoPos, setLogoPos] = useState(() => {
    try {
      const saved = localStorage.getItem(LOGO_POS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { zoom: 108, x: 50, y: 50 };
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOGO_POS_STORAGE_KEY, JSON.stringify(logoPos));
    } catch {}
  }, [logoPos]);

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (!rawDataUrl) {
        setLogoFeedback({ type: 'error', text: 'Não foi possível ler o arquivo.' });
        return;
      }

      // Redimensiona via canvas para caber com folga no localStorage (evita perder a imagem em tela inteira/reload)
      const img = new Image();
      img.onload = () => {
        try {
          const maxSize = 256;
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const optimizedDataUrl = canvas.toDataURL('image/png');
          localStorage.setItem(LOGO_STORAGE_KEY, optimizedDataUrl);
          setLogoSrc(optimizedDataUrl);
          setLogoFeedback({ type: 'success', text: 'Logo atualizada e salva permanentemente!' });
          showToast('Logo oficial salva com sucesso!');
          setTimeout(() => setShowLogoModal(false), 600);
        } catch (err) {
          console.warn('Falha ao salvar versão otimizada:', err);
          setLogoSrc(rawDataUrl);
          setLogoFeedback({
            type: 'success',
            text: 'Logo aplicada nesta sessão! (O navegador bloqueou o salvamento local.)',
          });
        }
      };
      img.onerror = () => {
        setLogoSrc(rawDataUrl);
        try {
          localStorage.setItem(LOGO_STORAGE_KEY, rawDataUrl);
        } catch {}
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      setLogoFeedback({ type: 'error', text: 'Erro ao ler o arquivo de imagem.' });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const triggerLogoUpload = () => {
    setLogoFeedback(null);
    setLogoUrlInput(logoSrc.startsWith('http') ? logoSrc : '');
    setShowLogoModal(true);
  };

  const handleSaveLogoUrl = (e) => {
    e.preventDefault();
    const trimmed = logoUrlInput.trim();
    if (!trimmed) {
      setLogoFeedback({ type: 'error', text: 'Cole um link de imagem válido.' });
      return;
    }
    setLogoSrc(trimmed);
    try {
      localStorage.setItem(LOGO_STORAGE_KEY, trimmed);
    } catch (err) {
      console.error('Erro ao salvar URL da logo:', err);
    }
    setLogoFeedback({ type: 'success', text: 'Logo atualizada via link!' });
    showToast('Logo atualizada via link!');
    setTimeout(() => setShowLogoModal(false), 600);
  };

  const handleRemoveLogo = () => {
    setLogoSrc('');
    setLogoUrlInput('');
    setLogoFeedback(null);
    try {
      localStorage.removeItem(LOGO_STORAGE_KEY);
    } catch (err) {
      console.error('Erro ao remover logo:', err);
    }
    setShowLogoModal(false);
    showToast('Logo restaurada para o padrão.');
  };

  const [showLogoModal, setShowLogoModal] = useState(false);
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [logoFeedback, setLogoFeedback] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Estados do PDV Rápido
  const [cart, setCart] = useState([]);
  const [pdvBarberId, setPdvBarberId] = useState('barber-1');
  const [pdvClientMode, setPdvClientMode] = useState('cadastrado'); // 'cadastrado' | 'avulso'
  const [pdvClientId, setPdvClientId] = useState('');
  const [pdvClientSearch, setPdvClientSearch] = useState('');
  const [pdvDiscountType, setPdvDiscountType] = useState('R$'); // 'R$' | '%'
  const [pdvDiscountInput, setPdvDiscountInput] = useState('');
  const [pdvPaymentMethod, setPdvPaymentMethod] = useState('PIX');
  const [pdvStatus, setPdvStatus] = useState('Pago');
  const [pdvCatalogFilter, setPdvCatalogFilter] = useState('todos');

  // Estados do CRM
  const [crmFilter, setCrmFilter] = useState('todos'); // 'todos' | 'inativos'
  const [crmSearch, setCrmSearch] = useState('');
  const [showClientModal, setShowClientModal] = useState(false);
  const [editingClientPref, setEditingClientPref] = useState(null);
  const [newClientForm, setNewClientForm] = useState({ name: '', phone: '', preferences: '' });

  // Estados de Caixa & Financeiro
  const [showCashMovModal, setShowCashMovModal] = useState(null); // 'suprimento' | 'sangria' | 'abrir' | 'fechar' | null
  const [cashMovForm, setCashMovForm] = useState({ value: '', description: '' });
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ category: 'Produtos / Insumos', description: '', value: '' });

  // Estados de Serviços & Equipe
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [editingCatalogItem, setEditingCatalogItem] = useState(null);
  const [catalogForm, setCatalogForm] = useState({ name: '', category: 'servico', price: '' });

  // Salvar automaticamente no localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Erro ao salvar localStorage:', e);
    }
  }, [data]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  const today = getDateStr(0);
  const currentMonthPrefix = today.slice(0, 7);

  // ==========================================================================
  // CÁLCULOS INTEGRADOS EM TEMPO REAL
  // ==========================================================================

  const analytics = useMemo(() => {
    const todaySales = data.sales.filter((s) => s.date === today);
    const todayPaidSales = todaySales.filter((s) => s.status === 'Pago');
    const todayRevenue = todayPaidSales.reduce((acc, s) => acc + Number(s.total), 0);
    const ticketMedio = todayPaidSales.length > 0 ? todayRevenue / todayPaidSales.length : 0;

    // Dinheiro em Gaveta (Saldo Inicial + Vendas Pagas em Dinheiro + Suprimentos - Sangrias)
    const cashSalesToday = todayPaidSales
      .filter((s) => s.paymentMethod === 'Dinheiro')
      .reduce((acc, s) => acc + Number(s.total), 0);

    const cashMovToday = data.cashRegister.movements.filter((m) => m.date === today);
    const suprimentosToday = cashMovToday
      .filter((m) => m.type === 'suprimento')
      .reduce((acc, m) => acc + Number(m.value), 0);
    const sangriasToday = cashMovToday
      .filter((m) => m.type === 'sangria')
      .reduce((acc, m) => acc + Number(m.value), 0);

    const dinheiroEmGaveta = data.cashRegister.isOpen
      ? Number(data.cashRegister.openingBalance) + cashSalesToday + suprimentosToday - sangriasToday
      : 0;

    // Mês atual (DRE Simplificado)
    const monthSalesPaid = data.sales.filter(
      (s) => s.date.startsWith(currentMonthPrefix) && s.status === 'Pago'
    );
    const dreReceitaBruta = monthSalesPaid.reduce((acc, s) => acc + Number(s.subtotal), 0);
    const dreDescontos = monthSalesPaid.reduce((acc, s) => acc + Number(s.discountValue), 0);
    const dreReceitaLiquida = dreReceitaBruta - dreDescontos;

    const dreComissoes = monthSalesPaid.reduce((acc, s) => {
      const barber = data.barbers.find((b) => b.id === s.barberId);
      const rate = barber ? Number(barber.commissionRate) : 0;
      return acc + (Number(s.total) * rate) / 100;
    }, 0);

    const monthExpenses = data.expenses.filter((e) => e.date.startsWith(currentMonthPrefix));
    const dreDespesas = monthExpenses.reduce((acc, e) => acc + Number(e.value), 0);
    const dreLucroLiquido = dreReceitaLiquida - dreComissoes - dreDespesas;
    const dreMargem = dreReceitaLiquida > 0 ? (dreLucroLiquido / dreReceitaLiquida) * 100 : 0;

    // Gráfico dos últimos 7 dias
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const dateStr = getDateStr(-i);
      const total = data.sales
        .filter((s) => s.date === dateStr && s.status === 'Pago')
        .reduce((acc, s) => acc + Number(s.total), 0);
      last7Days.push({ dateStr, label: formatShortDate(dateStr), total });
    }
    const max7Days = Math.max(...last7Days.map((d) => d.total), 100);

    // Mix de pagamentos (do mês pago)
    const methods = ['PIX', 'Crédito', 'Débito', 'Dinheiro'];
    const totalMixBase = monthSalesPaid.reduce((acc, s) => acc + Number(s.total), 0);
    const paymentMix = methods.map((method) => {
      const total = monthSalesPaid
        .filter((s) => s.paymentMethod === method)
        .reduce((acc, s) => acc + Number(s.total), 0);
      const pct = totalMixBase > 0 ? (total / totalMixBase) * 100 : 0;
      return { method, total, pct };
    });

    // Ranking de Barbeiros e Comissões
    const barberRanking = data.barbers
      .map((barber) => {
        const bSalesPaid = data.sales.filter(
          (s) => s.barberId === barber.id && s.status === 'Pago'
        );
        const totalRevenue = bSalesPaid.reduce((acc, s) => acc + Number(s.total), 0);
        const totalCommission = (totalRevenue * Number(barber.commissionRate)) / 100;
        const pendingSales = bSalesPaid.filter((s) => !s.commissionPaid);
        const pendingCommission = pendingSales.reduce(
          (acc, s) => acc + (Number(s.total) * Number(barber.commissionRate)) / 100,
          0
        );
        return {
          ...barber,
          count: bSalesPaid.length,
          totalRevenue,
          totalCommission,
          pendingCommission,
          pendingCount: pendingSales.length,
        };
      })
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    // CRM enriquecido automaticamente a partir das vendas
    const enrichedClients = data.clients.map((client) => {
      const cSales = data.sales
        .filter((s) => s.clientId === client.id && s.status === 'Pago')
        .sort((a, b) => b.date.localeCompare(a.date));
      const totalVisits = cSales.length;
      const totalSpent = cSales.reduce((acc, s) => acc + Number(s.total), 0);
      const lastVisit = cSales[0]?.date || null;
      const daysSince = lastVisit ? daysBetween(lastVisit) : 999;
      const isInactive = daysSince >= 30;
      return { ...client, totalVisits, totalSpent, lastVisit, daysSince, isInactive };
    });

    const inactiveClientsCount = enrichedClients.filter((c) => c.isInactive).length;

    return {
      todayRevenue,
      todayPaidCount: todayPaidSales.length,
      ticketMedio,
      cashSalesToday,
      suprimentosToday,
      sangriasToday,
      dinheiroEmGaveta,
      dreReceitaBruta,
      dreDescontos,
      dreReceitaLiquida,
      dreComissoes,
      dreDespesas,
      dreLucroLiquido,
      dreMargem,
      last7Days,
      max7Days,
      paymentMix,
      barberRanking,
      enrichedClients,
      inactiveClientsCount,
    };
  }, [data, today, currentMonthPrefix]);

  // ==========================================================================
  // FUNÇÕES DO PDV RÁPIDO
  // ==========================================================================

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

  const cartSubtotal = cart.reduce((acc, i) => acc + Number(i.price) * i.qty, 0);
  const cartDiscountValue = useMemo(() => {
    const num = Number(pdvDiscountInput) || 0;
    if (num <= 0) return 0;
    if (pdvDiscountType === '%') {
      return Math.min(cartSubtotal, (cartSubtotal * Math.min(100, num)) / 100);
    }
    return Math.min(cartSubtotal, num);
  }, [cartSubtotal, pdvDiscountType, pdvDiscountInput]);
  const cartTotal = Math.max(0, cartSubtotal - cartDiscountValue);

  const handleFinalizeSale = () => {
    if (cart.length === 0) return;
    const barber = data.barbers.find((b) => b.id === pdvBarberId) || data.barbers[0];
    const selectedClient =
      pdvClientMode === 'cadastrado' ? data.clients.find((c) => c.id === pdvClientId) : null;

    const newSale = {
      id: `sale-${Date.now()}`,
      date: today,
      time: getNowTime(),
      barberId: barber.id,
      barberName: barber.name,
      clientId: selectedClient ? selectedClient.id : null,
      clientName: selectedClient ? selectedClient.name : 'Cliente Avulso',
      items: cart.map((i) => ({ ...i })),
      subtotal: cartSubtotal,
      discountType: pdvDiscountType,
      discountInput: Number(pdvDiscountInput) || 0,
      discountValue: cartDiscountValue,
      total: cartTotal,
      paymentMethod: pdvPaymentMethod,
      status: pdvStatus,
      commissionPaid: false,
    };

    setData((prev) => ({ ...prev, sales: [newSale, ...prev.sales] }));
    setCart([]);
    setPdvDiscountInput('');
    setPdvClientId('');
    setPdvClientSearch('');
    setPdvStatus('Pago');
    showToast(`Lançamento de ${formatBRL(cartTotal)} registrado com sucesso!`);
  };

  const handleMarkSalePaid = (saleId) => {
    setData((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => (s.id === saleId ? { ...s, status: 'Pago' } : s)),
    }));
    showToast('Pagamento confirmado e atualizado no Caixa!');
  };

  const handleDeleteSale = (saleId) => {
    setData((prev) => ({ ...prev, sales: prev.sales.filter((s) => s.id !== saleId) }));
    showToast('Lançamento removido.');
  };

  // ==========================================================================
  // FUNÇÕES DE CRM
  // ==========================================================================

  const handleSaveNewClient = (e) => {
    e.preventDefault();
    if (!newClientForm.name.trim()) return;
    const client = {
      id: `cli-${Date.now()}`,
      name: newClientForm.name.trim(),
      phone: newClientForm.phone.trim() || '(85) 90000-0000',
      preferences: newClientForm.preferences.trim(),
    };
    setData((prev) => ({ ...prev, clients: [client, ...prev.clients] }));
    setNewClientForm({ name: '', phone: '', preferences: '' });
    setShowClientModal(false);
    showToast('Cliente cadastrado no CRM!');
  };

  const handleSavePreferences = (clientId, preferences) => {
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === clientId ? { ...c, preferences } : c)),
    }));
    setEditingClientPref(null);
    showToast('Preferências de corte atualizadas!');
  };

  const getWhatsAppUrl = (client) => {
    const digits = (client.phone || '').replace(/\D/g, '');
    const msg = `Fala ${client.name}! Tudo bem? Aqui é da Barbearia Nunes (@barbearia_nunes_0). Já faz um tempinho desde seu último corte, bora renovar o visual essa semana?`;
    return `https://wa.me/55${digits}?text=${encodeURIComponent(msg)}`;
  };

  // ==========================================================================
  // FUNÇÕES DE CAIXA & FINANCEIRO
  // ==========================================================================

  const handleCashAction = (e) => {
    e.preventDefault();
    const val = Number(cashMovForm.value) || 0;
    if (showCashMovModal === 'abrir') {
      setData((prev) => ({
        ...prev,
        cashRegister: {
          isOpen: true,
          openedAt: today,
          openedTime: getNowTime(),
          openingBalance: val,
          movements: [],
        },
      }));
      showToast(`Caixa aberto com saldo inicial de ${formatBRL(val)}!`);
    } else if (showCashMovModal === 'fechar') {
      setData((prev) => ({
        ...prev,
        cashRegister: { ...prev.cashRegister, isOpen: false },
      }));
      showToast('Caixa fechado com sucesso!');
    } else if (showCashMovModal === 'suprimento' || showCashMovModal === 'sangria') {
      if (val <= 0) return;
      const mov = {
        id: `mov-${Date.now()}`,
        date: today,
        time: getNowTime(),
        type: showCashMovModal,
        description:
          cashMovForm.description.trim() ||
          (showCashMovModal === 'suprimento' ? 'Entrada de troco' : 'Retirada de caixa'),
        value: val,
      };
      setData((prev) => ({
        ...prev,
        cashRegister: {
          ...prev.cashRegister,
          movements: [mov, ...prev.cashRegister.movements],
        },
      }));
      showToast(
        `${showCashMovModal === 'suprimento' ? 'Suprimento' : 'Sangria'} de ${formatBRL(val)} registrado!`
      );
    }
    setCashMovForm({ value: '', description: '' });
    setShowCashMovModal(null);
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!expenseForm.description.trim() || !expenseForm.value) return;
    const exp = {
      id: `exp-${Date.now()}`,
      date: today,
      category: expenseForm.category,
      description: expenseForm.description.trim(),
      value: Number(expenseForm.value),
    };
    setData((prev) => ({ ...prev, expenses: [exp, ...prev.expenses] }));
    setExpenseForm({ category: 'Produtos / Insumos', description: '', value: '' });
    setShowExpenseModal(false);
    showToast('Despesa lançada no DRE do mês!');
  };

  const handleDeleteExpense = (id) => {
    setData((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    showToast('Despesa removida.');
  };

  // ==========================================================================
  // FUNÇÕES DE SERVIÇOS & EQUIPE
  // ==========================================================================

  const handleSaveCatalogItem = (e) => {
    e.preventDefault();
    if (!catalogForm.name.trim() || !catalogForm.price) return;
    if (editingCatalogItem) {
      setData((prev) => ({
        ...prev,
        catalog: prev.catalog.map((i) =>
          i.id === editingCatalogItem.id
            ? { ...i, name: catalogForm.name.trim(), category: catalogForm.category, price: Number(catalogForm.price) }
            : i
        ),
      }));
      showToast('Item atualizado!');
    } else {
      const item = {
        id: `cat-${Date.now()}`,
        name: catalogForm.name.trim(),
        category: catalogForm.category,
        price: Number(catalogForm.price),
      };
      setData((prev) => ({ ...prev, catalog: [...prev.catalog, item] }));
      showToast('Novo item adicionado ao catálogo!');
    }
    setShowCatalogModal(false);
    setEditingCatalogItem(null);
    setCatalogForm({ name: '', category: 'servico', price: '' });
  };

  const handleDeleteCatalogItem = (id) => {
    setData((prev) => ({ ...prev, catalog: prev.catalog.filter((i) => i.id !== id) }));
    showToast('Item removido do catálogo.');
  };

  const handleUpdateCommissionRate = (barberId, rate) => {
    const clamped = Math.max(0, Math.min(100, Number(rate) || 0));
    setData((prev) => ({
      ...prev,
      barbers: prev.barbers.map((b) => (b.id === barberId ? { ...b, commissionRate: clamped } : b)),
    }));
  };

  const handlePayBarberCommission = (barberId) => {
    setData((prev) => ({
      ...prev,
      sales: prev.sales.map((s) =>
        s.barberId === barberId && s.status === 'Pago' ? { ...s, commissionPaid: true } : s
      ),
    }));
    showToast('Comissões pendentes marcadas como pagas!');
  };

  const handleResetDemo = () => {
    setData(createInitialData());
    setCart([]);
    showToast('Dados de demonstração restaurados!');
  };

  // ==========================================================================
  // HELPERS VISUAIS
  // ==========================================================================

  const getPaymentIcon = (method) => {
    if (method === 'PIX') return <Smartphone className="w-4 h-4" />;
    if (method === 'Crédito' || method === 'Débito') return <CreditCard className="w-4 h-4" />;
    return <Banknote className="w-4 h-4" />;
  };

  const navItems = [
    { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'pdv', label: 'Lançamentos (PDV)', icon: ShoppingCart },
    { id: 'crm', label: 'Clientes (CRM)', icon: Users, badge: analytics.inactiveClientsCount },
    { id: 'financeiro', label: 'Caixa & Financeiro', icon: Wallet },
    { id: 'servicos', label: 'Serviços & Equipe', icon: Scissors },
  ];

  // ==========================================================================
  // RENDERIZAÇÃO
  // ==========================================================================

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2A1B1D] flex flex-col lg:flex-row font-sans selection:bg-[#C5A059]/30">
      {/* INPUT OCULTO PARA CARREGAR A IMAGEM ORIGINAL DA LOGO */}
      <input
        id="bn-logo-upload-input"
        type="file"
        accept="image/*"
        onChange={handleLogoUpload}
        className="hidden"
      />

      {/* TOAST DE NOTIFICAÇÃO */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 bg-[#4A121D] text-[#FAF6F0] border border-[#C5A059] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#C5A059] shrink-0" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* BARRA LATERAL FIXA (DESKTOP) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-[#5A1824] text-[#FAF6F0] border-r border-[#C5A059]/30 shrink-0 justify-between sticky top-0 h-screen">
        <div>
          {/* Identidade da Marca */}
          <div className="p-6 border-b border-[#C5A059]/25 bg-[#4A121D]">
            <div className="flex items-center gap-3.5">
              <BarbeariaNunesLogo
                className="w-14 h-14"
                logoSrc={logoSrc}
                logoPos={logoPos}
                onUploadClick={triggerLogoUpload}
              />
              <div>
                <h1 className="font-serif text-xl font-bold tracking-wide text-[#FAF6F0] leading-tight">
                  Barbearia Nunes
                </h1>
                <p className="text-xs text-[#C5A059] font-medium tracking-wider">@barbearia_nunes_0</p>
                <button
                  type="button"
                  onClick={triggerLogoUpload}
                  className="mt-1.5 text-[11px] font-semibold text-[#F3ECE2]/90 underline hover:text-[#C5A059] transition"
                >
                  Trocar logo
                </button>
              </div>
            </div>
          </div>

          {/* Status rápido do Caixa */}
          <div className="px-5 py-3.5 border-b border-[#C5A059]/15 bg-[#4A121D]/60 flex items-center justify-between">
            <span className="text-xs text-[#F3ECE2]/80 flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${data.cashRegister.isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
              Caixa {data.cashRegister.isOpen ? 'Aberto' : 'Fechado'}
            </span>
            <span className="text-xs font-bold text-[#C5A059]">
              {formatBRL(analytics.dinheiroEmGaveta)}
            </span>
          </div>

          {/* Menu */}
          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-[#C5A059] text-[#4A121D] font-bold shadow-md'
                      : 'text-[#F3ECE2]/85 hover:bg-[#4A121D] hover:text-[#FAF6F0]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${active ? 'text-[#4A121D]' : 'text-[#C5A059]'}`} />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        active ? 'bg-[#4A121D] text-[#C5A059]' : 'bg-amber-500 text-[#4A121D]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#C5A059]/20 space-y-2.5 bg-[#4A121D]/40">
          <button
            onClick={() => setActiveTab('pdv')}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#C5A059] to-[#B89348] text-[#4A121D] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition shadow-lg"
          >
            <Plus className="w-4 h-4" />
            Novo Lançamento
          </button>
          <button
            onClick={handleResetDemo}
            className="w-full py-2 rounded-lg text-xs text-[#F3ECE2]/60 hover:text-[#C5A059] flex items-center justify-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar dados iniciais
          </button>
        </div>
      </aside>

      {/* HEADER MOBILE */}
      <header className="lg:hidden bg-[#5A1824] text-[#FAF6F0] px-4 py-3.5 flex items-center justify-between sticky top-0 z-30 border-b border-[#C5A059]/30 shadow-md">
        <div className="flex items-center gap-2.5">
          <BarbeariaNunesLogo
            className="w-10 h-10"
            logoSrc={logoSrc}
            logoPos={logoPos}
            onUploadClick={triggerLogoUpload}
          />
          <div>
            <h1 className="font-serif text-base font-bold leading-tight">Barbearia Nunes</h1>
            <p className="text-[11px] text-[#C5A059]">@barbearia_nunes_0</p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg bg-[#4A121D] text-[#C5A059]"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* DRAWER MOBILE */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setMobileMenuOpen(false)}>
          <div className="bg-[#5A1824] w-72 h-full p-5 flex flex-col justify-between shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="space-y-2">
              <div className="flex items-center justify-between pb-4 mb-2 border-b border-[#C5A059]/25">
                <span className="font-serif font-bold text-[#FAF6F0] text-lg">Menu</span>
                <button onClick={() => setMobileMenuOpen(false)} className="text-[#C5A059]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium ${
                      active ? 'bg-[#C5A059] text-[#4A121D] font-bold' : 'text-[#F3ECE2]/85 hover:bg-[#4A121D]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-5 h-5" />
                      {item.label}
                    </span>
                    {item.badge > 0 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500 text-[#4A121D]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleResetDemo}
              className="w-full py-2 text-xs text-[#F3ECE2]/60 hover:text-[#C5A059] flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar dados iniciais
            </button>
          </div>
        </div>
      )}

      {/* ÁREA DE CONTEÚDO */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* CABEÇALHO DA SEÇÃO */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#5A1824]/15 pb-4">
            <div className="flex items-center gap-3.5">
              <BarbeariaNunesLogo
                className="w-12 h-12 hidden sm:flex"
                logoSrc={logoSrc}
                logoPos={logoPos}
                onUploadClick={triggerLogoUpload}
              />
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#5A1824]">
                  {navItems.find((i) => i.id === activeTab)?.label}
                </h2>
                <p className="text-sm text-[#5A1824]/70 mt-0.5">
                  Gestão integrada em tempo real • {formatDateBR(today)}
                </p>
              </div>
            </div>
            {activeTab !== 'pdv' && (
              <button
                onClick={() => setActiveTab('pdv')}
                className="px-4 py-2.5 rounded-xl bg-[#5A1824] text-[#C5A059] text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#4A121D] transition shadow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                Abrir PDV Rápido
              </button>
            )}
          </div>

          {/* ============================================================== */}
          {/* 1. VISÃO GERAL (DASHBOARD)                                     */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* 4 KPI Cards Principais */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-[#5A1824]/10 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5A1824]/60">
                      Faturamento do Dia
                    </span>
                    <div className="p-2 rounded-xl bg-[#5A1824] text-[#C5A059]">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-[#5A1824] mt-3">{formatBRL(analytics.todayRevenue)}</p>
                  <p className="text-xs text-emerald-700 mt-1 flex items-center gap-1 font-medium">
                    <TrendingUp className="w-3.5 h-3.5" /> {analytics.todayPaidCount} lançamentos pagos hoje
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-[#5A1824]/10 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5A1824]/60">
                      Ticket Médio
                    </span>
                    <div className="p-2 rounded-xl bg-[#F3ECE2] text-[#B89348]">
                      <Award className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-[#5A1824] mt-3">{formatBRL(analytics.ticketMedio)}</p>
                  <p className="text-xs text-[#5A1824]/60 mt-1">Média por atendimento pago hoje</p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-[#C5A059]/40 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#5A1824]/60">
                      Dinheiro em Gaveta
                    </span>
                    <div className="p-2 rounded-xl bg-[#F3ECE2] text-[#5A1824]">
                      <Banknote className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-[#5A1824] mt-3">
                    {formatBRL(analytics.dinheiroEmGaveta)}
                  </p>
                  <p className="text-xs text-[#5A1824]/60 mt-1">
                    {data.cashRegister.isOpen
                      ? 'Saldo inicial + Dinheiro + Supr. - Sang.'
                      : 'Caixa fechado no momento'}
                  </p>
                </div>

                <div className="bg-[#5A1824] text-[#FAF6F0] rounded-2xl p-5 border border-[#C5A059]/50 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#C5A059]">
                      Lucro Líquido (Mês)
                    </span>
                    <div className="p-2 rounded-xl bg-[#C5A059] text-[#4A121D]">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-[#FAF6F0] mt-3">
                    {formatBRL(analytics.dreLucroLiquido)}
                  </p>
                  <p className="text-xs text-[#C5A059] mt-1 font-medium">
                    Margem estimada de {analytics.dreMargem.toFixed(1)}%
                  </p>
                </div>
              </div>

              {/* Gráfico Últimos 7 Dias + Mix de Pagamentos */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Gráfico de Barras 7 Dias */}
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#5A1824]/10 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#5A1824]">
                        Faturamento dos Últimos 7 Dias
                      </h3>
                      <p className="text-xs text-[#5A1824]/60">Apenas vendas com status Pago</p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F3ECE2] text-[#5A1824]">
                      Total 7d: {formatBRL(analytics.last7Days.reduce((a, b) => a + b.total, 0))}
                    </span>
                  </div>

                  <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6">
                    {analytics.last7Days.map((day) => {
                      const heightPct = Math.max(8, (day.total / analytics.max7Days) * 100);
                      const isToday = day.dateStr === today;
                      return (
                        <div key={day.dateStr} className="flex-1 flex flex-col items-center h-full justify-end group">
                          <span className="text-[11px] font-bold text-[#5A1824] mb-1.5 opacity-90">
                            {day.total > 0 ? `R$${day.total.toFixed(0)}` : 'R$0'}
                          </span>
                          <div className="w-full max-w-[52px] flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-xl transition-all duration-500 ${
                                isToday
                                  ? 'bg-gradient-to-t from-[#5A1824] to-[#C5A059] shadow-md'
                                  : 'bg-[#5A1824]/80 group-hover:bg-[#5A1824]'
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span
                            className={`text-xs mt-2 font-semibold ${
                              isToday ? 'text-[#B89348]' : 'text-[#5A1824]/70'
                            }`}
                          >
                            {isToday ? 'Hoje' : day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mix de Pagamentos */}
                <div className="bg-white rounded-2xl p-6 border border-[#5A1824]/10 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#5A1824] mb-1">
                      Mix de Pagamentos (Mês)
                    </h3>
                    <p className="text-xs text-[#5A1824]/60 mb-5">Distribuição percentual recebida</p>

                    <div className="space-y-4">
                      {analytics.paymentMix.map((item) => (
                        <div key={item.method} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold text-[#5A1824] flex items-center gap-2">
                              {getPaymentIcon(item.method)} {item.method}
                            </span>
                            <span className="font-bold text-[#5A1824]">
                              {formatBRL(item.total)}{' '}
                              <span className="text-xs font-normal text-[#5A1824]/60">
                                ({item.pct.toFixed(0)}%)
                              </span>
                            </span>
                          </div>
                          <div className="w-full h-3 bg-[#F3ECE2] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#5A1824] to-[#C5A059] transition-all duration-500"
                              style={{ width: `${item.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Ranking de Barbeiros */}
              <div className="bg-white rounded-2xl p-6 border border-[#5A1824]/10 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-serif text-lg font-bold text-[#5A1824] flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#C5A059]" />
                    Ranking de Barbeiros & Comissões Automáticas
                  </h3>
                  <button
                    onClick={() => setActiveTab('servicos')}
                    className="text-xs font-bold text-[#5A1824] hover:text-[#B89348] underline"
                  >
                    Gerenciar equipe e %
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analytics.barberRanking.map((barber, index) => (
                    <div
                      key={barber.id}
                      className="p-5 rounded-2xl bg-[#FAF6F0] border border-[#5A1824]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-[#5A1824] text-[#C5A059] font-serif text-xl font-bold flex items-center justify-center shadow">
                          #{index + 1}
                        </div>
                        <div>
                          <h4 className="font-bold text-lg text-[#5A1824]">{barber.name}</h4>
                          <p className="text-xs text-[#5A1824]/70">
                            {barber.count} atendimentos pagos • Comissão: {barber.commissionRate}%
                          </p>
                        </div>
                      </div>
                      <div className="text-left sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-[#5A1824]/10">
                        <span className="text-xs text-[#5A1824]/60 block">Faturamento Gerado</span>
                        <span className="text-xl font-bold text-[#5A1824]">
                          {formatBRL(barber.totalRevenue)}
                        </span>
                        <span className="block text-xs font-semibold text-[#B89348]">
                          Comissão: {formatBRL(barber.totalCommission)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. LANÇAMENTOS (PDV RÁPIDO)                                    */}
          {/* ============================================================== */}
          {activeTab === 'pdv' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Coluna Esquerda: Catálogo de Serviços e Produtos */}
                <div className="xl:col-span-7 bg-white rounded-2xl p-5 border border-[#5A1824]/10 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-serif text-lg font-bold text-[#5A1824]">
                      Selecione Serviços e Produtos
                    </h3>
                    <div className="flex gap-1.5">
                      {[
                        { id: 'todos', label: 'Todos' },
                        { id: 'servico', label: 'Serviços' },
                        { id: 'produto', label: 'Produtos' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setPdvCatalogFilter(f.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                            pdvCatalogFilter === f.id
                              ? 'bg-[#5A1824] text-[#C5A059]'
                              : 'bg-[#F3ECE2] text-[#5A1824] hover:bg-[#C5A059]/20'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {data.catalog
                      .filter((item) => pdvCatalogFilter === 'todos' || item.category === pdvCatalogFilter)
                      .map((item) => {
                        const inCart = cart.find((c) => c.id === item.id);
                        return (
                          <button
                            key={item.id}
                            onClick={() => addToCart(item)}
                            className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between min-h-[100px] ${
                              inCart
                                ? 'bg-[#5A1824] text-[#FAF6F0] border-[#C5A059] shadow-md'
                                : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/15 hover:border-[#C5A059]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                  inCart
                                    ? 'bg-[#C5A059] text-[#4A121D]'
                                    : item.category === 'servico'
                                    ? 'bg-[#5A1824]/10 text-[#5A1824]'
                                    : 'bg-[#C5A059]/25 text-[#5A1824]'
                                }`}
                              >
                                {item.category === 'servico' ? 'Serviço' : 'Produto'}
                              </span>
                              {inCart && (
                                <span className="text-xs font-bold bg-[#FAF6F0] text-[#5A1824] w-6 h-6 rounded-full flex items-center justify-center">
                                  {inCart.qty}
                                </span>
                              )}
                            </div>
                            <div className="mt-3">
                              <p className="font-bold text-sm leading-tight">{item.name}</p>
                              <p className={`text-base font-bold mt-1 ${inCart ? 'text-[#C5A059]' : 'text-[#5A1824]'}`}>
                                {formatBRL(item.price)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Coluna Direita: Carrinho & Fechamento */}
                <div className="xl:col-span-5 bg-white rounded-2xl border border-[#5A1824]/15 shadow-sm overflow-hidden flex flex-col">
                  <div className="bg-[#5A1824] text-[#FAF6F0] px-5 py-4 flex items-center justify-between">
                    <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5 text-[#C5A059]" /> Carrinho
                    </h3>
                    <span className="text-xs font-bold bg-[#C5A059] text-[#4A121D] px-2.5 py-0.5 rounded-full">
                      {cart.reduce((a, i) => a + i.qty, 0)} itens
                    </span>
                  </div>

                  <div className="p-5 space-y-4 flex-1">
                    {/* Itens do Carrinho */}
                    {cart.length === 0 ? (
                      <div className="py-8 text-center text-[#5A1824]/50 bg-[#FAF6F0] rounded-xl border border-dashed border-[#5A1824]/20 text-sm">
                        Toque nos serviços ou produtos ao lado para adicionar ao carrinho.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                        {cart.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/10"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#5A1824] truncate">{item.name}</p>
                              <p className="text-xs text-[#5A1824]/60">
                                {formatBRL(item.price)} un.
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => updateCartQty(item.id, -1)}
                                className="w-7 h-7 rounded-lg bg-white border border-[#5A1824]/20 flex items-center justify-center text-[#5A1824] hover:bg-[#F3ECE2]"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-sm font-bold w-5 text-center">{item.qty}</span>
                              <button
                                onClick={() => updateCartQty(item.id, 1)}
                                className="w-7 h-7 rounded-lg bg-[#5A1824] text-[#C5A059] flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Barbeiro */}
                    <div>
                      <label className="text-xs font-bold uppercase text-[#5A1824]/70">Barbeiro Responsável</label>
                      <div className="grid grid-cols-2 gap-2 mt-1.5">
                        {data.barbers.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setPdvBarberId(b.id)}
                            className={`py-2.5 rounded-xl text-sm font-bold border transition ${
                              pdvBarberId === b.id
                                ? 'bg-[#5A1824] text-[#C5A059] border-[#5A1824]'
                                : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/15'
                            }`}
                          >
                            {b.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Cliente: Cadastrado ou Avulso */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase text-[#5A1824]/70">Cliente</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPdvClientMode('cadastrado')}
                          className={`py-2 rounded-xl text-xs font-bold border transition ${
                            pdvClientMode === 'cadastrado'
                              ? 'bg-[#C5A059] text-[#4A121D] border-[#C5A059]'
                              : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/15'
                          }`}
                        >
                          Cliente Cadastrado
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPdvClientMode('avulso');
                            setPdvClientId('');
                          }}
                          className={`py-2 rounded-xl text-xs font-bold border transition ${
                            pdvClientMode === 'avulso'
                              ? 'bg-[#C5A059] text-[#4A121D] border-[#C5A059]'
                              : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/15'
                          }`}
                        >
                          Cliente Avulso
                        </button>
                      </div>
                      {pdvClientMode === 'cadastrado' && (
                        <div className="space-y-1.5">
                          <div className="relative">
                            <Search className="w-4 h-4 text-[#5A1824]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              placeholder="Buscar cliente..."
                              value={pdvClientSearch}
                              onChange={(e) => setPdvClientSearch(e.target.value)}
                              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                            />
                          </div>
                          <select
                            value={pdvClientId}
                            onChange={(e) => setPdvClientId(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm font-medium text-[#5A1824]"
                          >
                            <option value="">-- Selecione um cliente --</option>
                            {data.clients
                              .filter((c) => c.name.toLowerCase().includes(pdvClientSearch.toLowerCase()))
                              .map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name} ({c.phone})
                                </option>
                              ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Desconto */}
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <label className="text-xs font-bold uppercase text-[#5A1824]/70">Desconto</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={pdvDiscountInput}
                          onChange={(e) => setPdvDiscountInput(e.target.value)}
                          placeholder="0,00"
                          className="w-full mt-1 px-3 py-2 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm font-bold text-[#5A1824]"
                        />
                      </div>
                      <div className="flex rounded-xl overflow-hidden border border-[#5A1824]/20">
                        {['R$', '%'].map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setPdvDiscountType(t)}
                            className={`px-3.5 py-2 text-sm font-bold ${
                              pdvDiscountType === t ? 'bg-[#5A1824] text-[#C5A059]' : 'bg-[#FAF6F0] text-[#5A1824]'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Forma de Pagamento */}
                    <div>
                      <label className="text-xs font-bold uppercase text-[#5A1824]/70">Forma de Pagamento</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1.5">
                        {['PIX', 'Crédito', 'Débito', 'Dinheiro'].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPdvPaymentMethod(m)}
                            className={`py-2 px-1 rounded-xl text-xs font-bold border transition ${
                              pdvPaymentMethod === m
                                ? 'bg-[#5A1824] text-[#C5A059] border-[#5A1824]'
                                : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/15'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Status: Pago / Pendente */}
                    <div>
                      <label className="text-xs font-bold uppercase text-[#5A1824]/70">Status do Pagamento</label>
                      <div className="grid grid-cols-2 gap-2 mt-1.5">
                        {['Pago', 'Pendente'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setPdvStatus(st)}
                            className={`py-2 rounded-xl text-xs font-bold border transition ${
                              pdvStatus === st
                                ? st === 'Pago'
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-amber-500 text-[#4A121D] border-amber-500'
                                : 'bg-[#FAF6F0] text-[#5A1824] border-[#5A1824]/15'
                            }`}
                          >
                            {st === 'Pago' ? '✓ Pago na hora' : '⏳ Pendente / Fiado'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Totais e Botão Finalizar */}
                    <div className="pt-3 border-t border-[#5A1824]/15 space-y-1 text-sm">
                      <div className="flex justify-between text-[#5A1824]/70">
                        <span>Subtotal</span>
                        <span>{formatBRL(cartSubtotal)}</span>
                      </div>
                      {cartDiscountValue > 0 && (
                        <div className="flex justify-between text-rose-700 font-medium">
                          <span>Desconto ({pdvDiscountType})</span>
                          <span>- {formatBRL(cartDiscountValue)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-xl font-bold text-[#5A1824] pt-1">
                        <span>Total</span>
                        <span>{formatBRL(cartTotal)}</span>
                      </div>
                    </div>

                    <button
                      disabled={cart.length === 0}
                      onClick={handleFinalizeSale}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#5A1824] to-[#4A121D] text-[#C5A059] font-bold text-sm hover:brightness-110 transition shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Finalizar Lançamento ({formatBRL(cartTotal)})
                    </button>
                  </div>
                </div>
              </div>

              {/* Lista de Vendas Recentes com Baixa de Pendentes */}
              <div className="bg-white rounded-2xl border border-[#5A1824]/10 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-[#5A1824]/10 flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-[#5A1824] flex items-center gap-2">
                    <Receipt className="w-5 h-5 text-[#C5A059]" /> Vendas Recentes
                  </h3>
                  <span className="text-xs font-semibold text-[#5A1824]/60">
                    {data.sales.filter((s) => s.status === 'Pendente').length} pendente(s)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#FAF6F0] text-[#5A1824] text-xs uppercase tracking-wider border-b border-[#5A1824]/10">
                        <th className="py-3 px-4">Data / Hora</th>
                        <th className="py-3 px-4">Cliente</th>
                        <th className="py-3 px-4">Itens</th>
                        <th className="py-3 px-4">Barbeiro</th>
                        <th className="py-3 px-4">Pagamento</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#5A1824]/10">
                      {data.sales.slice(0, 12).map((sale) => (
                        <tr key={sale.id} className="hover:bg-[#FAF6F0]/60">
                          <td className="py-3 px-4 whitespace-nowrap text-[#5A1824]/75">
                            {formatDateBR(sale.date)} <span className="text-xs">{sale.time}</span>
                          </td>
                          <td className="py-3 px-4 font-bold text-[#5A1824]">{sale.clientName}</td>
                          <td className="py-3 px-4 text-xs text-[#5A1824]/80 max-w-xs truncate">
                            {sale.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                          </td>
                          <td className="py-3 px-4 text-[#5A1824]">{sale.barberName}</td>
                          <td className="py-3 px-4 whitespace-nowrap">{sale.paymentMethod}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                                sale.status === 'Pago'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {sale.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-[#5A1824] whitespace-nowrap">
                            {formatBRL(sale.total)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                            {sale.status === 'Pendente' && (
                              <button
                                onClick={() => handleMarkSalePaid(sale.id)}
                                className="text-xs px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold hover:bg-emerald-800"
                              >
                                Dar Baixa
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteSale(sale.id)}
                              className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 inline-flex"
                              title="Excluir venda"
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

          {/* ============================================================== */}
          {/* 3. CLIENTES (CRM)                                              */}
          {/* ============================================================== */}
          {activeTab === 'crm' && (
            <div className="space-y-5">
              {/* Barra de Filtros e Busca */}
              <div className="bg-white p-4 rounded-2xl border border-[#5A1824]/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setCrmFilter('todos')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
                      crmFilter === 'todos' ? 'bg-[#5A1824] text-[#C5A059]' : 'bg-[#FAF6F0] text-[#5A1824]'
                    }`}
                  >
                    Todos ({analytics.enrichedClients.length})
                  </button>
                  <button
                    onClick={() => setCrmFilter('inativos')}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${
                      crmFilter === 'inativos' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Inativos 30+ dias ({analytics.inactiveClientsCount})
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-[#5A1824]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar por nome ou WhatsApp..."
                      value={crmSearch}
                      onChange={(e) => setCrmSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                    />
                  </div>
                  <button
                    onClick={() => setShowClientModal(true)}
                    className="px-4 py-2 rounded-xl bg-[#5A1824] text-[#C5A059] text-sm font-bold flex items-center gap-1.5 shrink-0 hover:bg-[#4A121D]"
                  >
                    <UserPlus className="w-4 h-4" /> Novo
                  </button>
                </div>
              </div>

              {/* Cards de Clientes */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {analytics.enrichedClients
                  .filter((c) => (crmFilter === 'inativos' ? c.isInactive : true))
                  .filter(
                    (c) =>
                      c.name.toLowerCase().includes(crmSearch.toLowerCase()) ||
                      c.phone.toLowerCase().includes(crmSearch.toLowerCase())
                  )
                  .map((client) => (
                    <div
                      key={client.id}
                      className={`bg-white rounded-2xl p-5 border shadow-sm space-y-4 transition ${
                        client.isInactive ? 'border-amber-400 ring-1 ring-amber-200' : 'border-[#5A1824]/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-lg text-[#5A1824]">{client.name}</h4>
                            {client.isInactive && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> {client.daysSince === 999 ? 'Sem visitas' : `${client.daysSince}d sem voltar`}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5A1824]/70 flex items-center gap-1 mt-1">
                            <Phone className="w-3.5 h-3.5" /> {client.phone}
                          </p>
                        </div>

                        <a
                          href={getWhatsAppUrl(client)}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition flex items-center gap-1.5 shrink-0 shadow-sm"
                          title="Chamar no WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" /> WhatsApp
                        </a>
                      </div>

                      {/* Estatísticas Automáticas */}
                      <div className="grid grid-cols-3 gap-2 text-center bg-[#FAF6F0] p-3 rounded-xl border border-[#5A1824]/10">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-[#5A1824]/60 block">Visitas</span>
                          <span className="font-bold text-[#5A1824] text-base">{client.totalVisits}</span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-[#5A1824]/60 block">Gasto Total</span>
                          <span className="font-bold text-[#5A1824] text-sm">{formatBRL(client.totalSpent)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-[#5A1824]/60 block">Última Visita</span>
                          <span className="font-bold text-[#5A1824] text-xs">{formatDateBR(client.lastVisit)}</span>
                        </div>
                      </div>

                      {/* Preferências de Corte Editável */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase text-[#5A1824]/60">Preferências de Corte</span>
                          {editingClientPref?.id !== client.id && (
                            <button
                              onClick={() => setEditingClientPref({ id: client.id, text: client.preferences || '' })}
                              className="text-xs font-bold text-[#B89348] hover:underline flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" /> Editar
                            </button>
                          )}
                        </div>

                        {editingClientPref?.id === client.id ? (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={editingClientPref.text}
                              onChange={(e) => setEditingClientPref({ ...editingClientPref, text: e.target.value })}
                              className="w-full p-2 rounded-lg border border-[#C5A059] bg-[#FAF6F0] text-xs text-[#5A1824]"
                              placeholder="Ex: Degradê navalhado, máquina 1 lateral..."
                            />
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => setEditingClientPref(null)}
                                className="text-xs px-2.5 py-1 rounded-lg bg-[#F3ECE2] text-[#5A1824]"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={() => handleSavePreferences(client.id, editingClientPref.text)}
                                className="text-xs px-3 py-1 rounded-lg bg-[#5A1824] text-[#C5A059] font-bold"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-[#5A1824]/80 bg-[#FAF6F0]/70 p-2.5 rounded-lg border border-[#5A1824]/5 min-h-[42px]">
                            {client.preferences || 'Nenhuma preferência registrada.'}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4A. CAIXA & FINANCEIRO                                         */}
          {/* ============================================================== */}
          {activeTab === 'financeiro' && (
            <div className="space-y-6">
              {/* Painel de Controle do Caixa */}
              <div className="bg-white rounded-2xl p-6 border border-[#5A1824]/15 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#5A1824]/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-3 rounded-xl ${
                        data.cashRegister.isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {data.cashRegister.isOpen ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-bold text-[#5A1824]">
                        Caixa {data.cashRegister.isOpen ? 'Aberto' : 'Fechado'}
                      </h3>
                      <p className="text-xs text-[#5A1824]/70">
                        {data.cashRegister.isOpen
                          ? `Aberto em ${formatDateBR(data.cashRegister.openedAt)} às ${data.cashRegister.openedTime}`
                          : 'Abra o caixa para iniciar o controle de troco e gaveta'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {data.cashRegister.isOpen ? (
                      <>
                        <button
                          onClick={() => setShowCashMovModal('suprimento')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-800"
                        >
                          <ArrowUpCircle className="w-4 h-4" /> + Suprimento
                        </button>
                        <button
                          onClick={() => setShowCashMovModal('sangria')}
                          className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-amber-700"
                        >
                          <ArrowDownCircle className="w-4 h-4" /> - Sangria
                        </button>
                        <button
                          onClick={() => setShowCashMovModal('fechar')}
                          className="px-3.5 py-2 rounded-xl bg-[#5A1824] text-[#C5A059] text-xs font-bold flex items-center gap-1.5 hover:bg-[#4A121D]"
                        >
                          <Lock className="w-4 h-4" /> Fechar Caixa
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setShowCashMovModal('abrir')}
                        className="px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 hover:bg-emerald-800"
                      >
                        <Unlock className="w-4 h-4" /> Abrir Caixa
                      </button>
                    )}
                  </div>
                </div>

                {/* Resumo da Gaveta */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/10">
                    <span className="text-[11px] font-bold uppercase text-[#5A1824]/60 block">Saldo Inicial</span>
                    <span className="text-lg font-bold text-[#5A1824]">{formatBRL(data.cashRegister.openingBalance)}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/10">
                    <span className="text-[11px] font-bold uppercase text-emerald-700 block">(+) Dinheiro Hoje</span>
                    <span className="text-lg font-bold text-emerald-800">{formatBRL(analytics.cashSalesToday)}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/10">
                    <span className="text-[11px] font-bold uppercase text-emerald-700 block">(+) Suprimentos</span>
                    <span className="text-lg font-bold text-emerald-800">{formatBRL(analytics.suprimentosToday)}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/10">
                    <span className="text-[11px] font-bold uppercase text-rose-700 block">(-) Sangrias</span>
                    <span className="text-lg font-bold text-rose-800">{formatBRL(analytics.sangriasToday)}</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#5A1824] text-[#FAF6F0] col-span-2 lg:col-span-1">
                    <span className="text-[11px] font-bold uppercase text-[#C5A059] block">Saldo em Gaveta</span>
                    <span className="text-lg font-bold text-[#FAF6F0]">{formatBRL(analytics.dinheiroEmGaveta)}</span>
                  </div>
                </div>

                {/* Movimentações de Hoje */}
                {data.cashRegister.movements.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A1824]/60">
                      Movimentações de Gaveta (Suprimentos e Sangrias)
                    </h4>
                    <div className="divide-y divide-[#5A1824]/10 bg-[#FAF6F0] rounded-xl px-4">
                      {data.cashRegister.movements.map((mov) => (
                        <div key={mov.id} className="py-2.5 flex items-center justify-between text-sm">
                          <div>
                            <span className="font-bold text-[#5A1824]">{mov.description}</span>
                            <span className="text-xs text-[#5A1824]/60 ml-2">
                              {formatDateBR(mov.date)} {mov.time}
                            </span>
                          </div>
                          <span
                            className={`font-bold ${
                              mov.type === 'suprimento' ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {mov.type === 'suprimento' ? '+' : '-'} {formatBRL(mov.value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* DRE Simplificado + Despesas */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* DRE do Mês */}
                <div className="bg-white rounded-2xl border border-[#5A1824]/15 shadow-sm overflow-hidden">
                  <div className="bg-[#5A1824] text-[#FAF6F0] px-5 py-4 flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-[#C5A059]" />
                    <h3 className="font-serif text-lg font-bold">DRE Simplificado do Mês</h3>
                  </div>
                  <div className="p-5 divide-y divide-[#5A1824]/10 text-sm">
                    <div className="py-3 flex justify-between font-bold text-[#5A1824]">
                      <span>(+) Receita Bruta (Vendas Pagas)</span>
                      <span>{formatBRL(analytics.dreReceitaBruta)}</span>
                    </div>
                    <div className="py-3 flex justify-between text-rose-700">
                      <span>(-) Descontos Concedidos</span>
                      <span>- {formatBRL(analytics.dreDescontos)}</span>
                    </div>
                    <div className="py-3 flex justify-between font-bold text-[#5A1824] bg-[#FAF6F0] px-3 -mx-3 rounded-lg">
                      <span>(=) Receita Líquida</span>
                      <span>{formatBRL(analytics.dreReceitaLiquida)}</span>
                    </div>
                    <div className="py-3 flex justify-between text-rose-700">
                      <span>(-) Comissões da Equipe</span>
                      <span>- {formatBRL(analytics.dreComissoes)}</span>
                    </div>
                    <div className="py-3 flex justify-between text-rose-700">
                      <span>(-) Despesas Operacionais</span>
                      <span>- {formatBRL(analytics.dreDespesas)}</span>
                    </div>
                    <div className="py-4 flex justify-between items-center bg-[#5A1824] text-[#FAF6F0] px-4 -mx-5 -mb-5 mt-2">
                      <div>
                        <span className="font-bold text-base block">(=) Lucro Líquido do Mês</span>
                        <span className="text-xs text-[#C5A059]">Margem Líquida: {analytics.dreMargem.toFixed(1)}%</span>
                      </div>
                      <span className="text-2xl font-bold text-[#C5A059]">
                        {formatBRL(analytics.dreLucroLiquido)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Despesas Operacionais */}
                <div className="bg-white rounded-2xl border border-[#5A1824]/15 shadow-sm overflow-hidden flex flex-col">
                  <div className="px-5 py-4 border-b border-[#5A1824]/10 flex items-center justify-between">
                    <h3 className="font-serif text-lg font-bold text-[#5A1824] flex items-center gap-2">
                      <TrendingDown className="w-5 h-5 text-rose-700" /> Despesas do Mês
                    </h3>
                    <button
                      onClick={() => setShowExpenseModal(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#5A1824] text-[#C5A059] text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Lançar Despesa
                    </button>
                  </div>
                  <div className="divide-y divide-[#5A1824]/10 flex-1 max-h-80 overflow-y-auto">
                    {data.expenses.map((exp) => (
                      <div key={exp.id} className="p-4 flex items-center justify-between hover:bg-[#FAF6F0]">
                        <div>
                          <p className="font-bold text-sm text-[#5A1824]">{exp.description}</p>
                          <p className="text-xs text-[#5A1824]/60">
                            {exp.category} • {formatDateBR(exp.date)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-rose-700 text-sm">- {formatBRL(exp.value)}</span>
                          <button
                            onClick={() => handleDeleteExpense(exp.id)}
                            className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4B. SERVIÇOS & EQUIPE                                          */}
          {/* ============================================================== */}
          {activeTab === 'servicos' && (
            <div className="space-y-6">
              {/* Gestão da Equipe e Comissões */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {data.barbers.map((barber) => {
                  const stats = analytics.barberRanking.find((b) => b.id === barber.id) || {
                    count: 0,
                    totalRevenue: 0,
                    pendingCommission: 0,
                    pendingCount: 0,
                  };
                  return (
                    <div
                      key={barber.id}
                      className="bg-white rounded-2xl border border-[#5A1824]/15 shadow-sm overflow-hidden"
                    >
                      <div className="bg-[#5A1824] text-[#FAF6F0] px-5 py-4 flex items-center justify-between">
                        <div>
                          <h3 className="font-serif text-xl font-bold">{barber.name}</h3>
                          <p className="text-xs text-[#C5A059]">{barber.role}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-[#F3ECE2]/70 block">Comissão a Pagar</span>
                          <span className="text-xl font-bold text-[#C5A059]">
                            {formatBRL(stats.pendingCommission)}
                          </span>
                        </div>
                      </div>
                      <div className="p-5 space-y-4">
                        <div className="bg-[#FAF6F0] p-4 rounded-xl border border-[#5A1824]/10 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#5A1824] flex items-center gap-1.5">
                              <Percent className="w-4 h-4 text-[#C5A059]" /> Percentual de Comissão
                            </span>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={barber.commissionRate}
                                onChange={(e) => handleUpdateCommissionRate(barber.id, e.target.value)}
                                className="w-16 text-center py-1 rounded-lg border border-[#5A1824]/20 bg-white font-bold text-[#5A1824]"
                              />
                              <span className="font-bold text-[#5A1824]">%</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={barber.commissionRate}
                            onChange={(e) => handleUpdateCommissionRate(barber.id, e.target.value)}
                            className="w-full accent-[#C5A059]"
                          />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <span className="text-[#5A1824]/70">
                            {stats.pendingCount} atendimento(s) pendente(s) de acerto
                          </span>
                          <button
                            disabled={stats.pendingCommission <= 0}
                            onClick={() => handlePayBarberCommission(barber.id)}
                            className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-40 flex items-center gap-1.5"
                          >
                            <Check className="w-4 h-4" /> Marcar Comissão como Paga
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* CRUD de Serviços e Produtos */}
              <div className="bg-white rounded-2xl border border-[#5A1824]/15 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-[#5A1824]/10 flex items-center justify-between">
                  <h3 className="font-serif text-lg font-bold text-[#5A1824]">
                    Catálogo de Serviços e Produtos
                  </h3>
                  <button
                    onClick={() => {
                      setEditingCatalogItem(null);
                      setCatalogForm({ name: '', category: 'servico', price: '' });
                      setShowCatalogModal(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#5A1824] text-[#C5A059] text-xs font-bold flex items-center gap-1.5 hover:bg-[#4A121D]"
                  >
                    <Plus className="w-4 h-4" /> Novo Item
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#5A1824]/10">
                  {['servico', 'produto'].map((cat) => (
                    <div key={cat} className="p-5 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A1824]/60 flex items-center gap-2">
                        {cat === 'servico' ? <Scissors className="w-4 h-4 text-[#C5A059]" /> : <ShoppingBag className="w-4 h-4 text-[#C5A059]" />}
                        {cat === 'servico' ? 'Serviços' : 'Produtos'}
                      </h4>
                      <div className="space-y-2">
                        {data.catalog
                          .filter((i) => i.category === cat)
                          .map((item) => (
                            <div
                              key={item.id}
                              className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/10 flex items-center justify-between"
                            >
                              <span className="font-bold text-sm text-[#5A1824]">{item.name}</span>
                              <div className="flex items-center gap-3">
                                <span className="font-bold text-[#5A1824]">{formatBRL(item.price)}</span>
                                <button
                                  onClick={() => {
                                    setEditingCatalogItem(item);
                                    setCatalogForm({ name: item.name, category: item.category, price: item.price });
                                    setShowCatalogModal(true);
                                  }}
                                  className="p-1.5 rounded-lg text-[#5A1824]/70 hover:bg-white"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteCatalogItem(item.id)}
                                  className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ================================================================== */}
      {/* MODAIS                                                             */}
      {/* ================================================================== */}

      {/* MODAL: NOVO CLIENTE */}
      {showClientModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-[#C5A059]/40">
            <div className="bg-[#5A1824] text-[#FAF6F0] px-6 py-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">Novo Cliente</h3>
              <button onClick={() => setShowClientModal(false)} className="text-[#C5A059]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveNewClient} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#5A1824]/70">Nome *</label>
                <input
                  required
                  type="text"
                  value={newClientForm.name}
                  onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-[#5A1824]/70">WhatsApp / Telefone</label>
                <input
                  type="text"
                  placeholder="(85) 99999-9999"
                  value={newClientForm.phone}
                  onChange={(e) => setNewClientForm({ ...newClientForm, phone: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-[#5A1824]/70">Preferências de Corte</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Degradê navalhado, máquina 1 lateral..."
                  value={newClientForm.preferences}
                  onChange={(e) => setNewClientForm({ ...newClientForm, preferences: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold">
                Salvar Cliente
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CAIXA (ABRIR, FECHAR, SUPRIMENTO, SANGRIA) */}
      {showCashMovModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-[#C5A059]/40">
            <div className="bg-[#5A1824] text-[#FAF6F0] px-6 py-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold capitalize">
                {showCashMovModal === 'abrir'
                  ? 'Abrir Caixa'
                  : showCashMovModal === 'fechar'
                  ? 'Fechar Caixa'
                  : showCashMovModal === 'suprimento'
                  ? 'Novo Suprimento (Troco)'
                  : 'Nova Sangria (Retirada)'}
              </h3>
              <button onClick={() => setShowCashMovModal(null)} className="text-[#C5A059]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCashAction} className="p-6 space-y-4">
              {showCashMovModal === 'fechar' ? (
                <div className="space-y-3 text-sm">
                  <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#5A1824]/15 space-y-1.5">
                    <div className="flex justify-between"><span>Saldo Inicial:</span><strong>{formatBRL(data.cashRegister.openingBalance)}</strong></div>
                    <div className="flex justify-between text-emerald-700"><span>Vendas em Dinheiro:</span><strong>+{formatBRL(analytics.cashSalesToday)}</strong></div>
                    <div className="flex justify-between text-emerald-700"><span>Suprimentos:</span><strong>+{formatBRL(analytics.suprimentosToday)}</strong></div>
                    <div className="flex justify-between text-rose-700"><span>Sangrias:</span><strong>-{formatBRL(analytics.sangriasToday)}</strong></div>
                    <div className="flex justify-between text-base font-bold text-[#5A1824] pt-2 border-t border-[#5A1824]/15">
                      <span>Esperado em Gaveta:</span>
                      <span>{formatBRL(analytics.dinheiroEmGaveta)}</span>
                    </div>
                  </div>
                  <button type="submit" className="w-full py-3 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold">
                    Confirmar Fechamento de Caixa
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#5A1824]/70">
                      {showCashMovModal === 'abrir' ? 'Saldo Inicial de Troco (R$)' : 'Valor (R$) *'}
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      value={cashMovForm.value}
                      onChange={(e) => setCashMovForm({ ...cashMovForm, value: e.target.value })}
                      className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm font-bold"
                    />
                  </div>
                  {showCashMovModal !== 'abrir' && (
                    <div>
                      <label className="text-xs font-bold uppercase text-[#5A1824]/70">Descrição / Motivo</label>
                      <input
                        type="text"
                        value={cashMovForm.description}
                        onChange={(e) => setCashMovForm({ ...cashMovForm, description: e.target.value })}
                        placeholder={showCashMovModal === 'suprimento' ? 'Ex: Troco extra' : 'Ex: Retirada rápida'}
                        className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                      />
                    </div>
                  )}
                  <button type="submit" className="w-full py-3 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold">
                    Confirmar
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVA DESPESA */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-[#C5A059]/40">
            <div className="bg-[#5A1824] text-[#FAF6F0] px-6 py-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">Nova Despesa Operacional</h3>
              <button onClick={() => setShowExpenseModal(false)} className="text-[#C5A059]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddExpense} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#5A1824]/70">Categoria</label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                >
                  <option>Produtos / Insumos</option>
                  <option>Aluguel</option>
                  <option>Energia</option>
                  <option>Água</option>
                  <option>Internet / Telefone</option>
                  <option>Outros</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-[#5A1824]/70">Descrição *</label>
                <input
                  required
                  type="text"
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  placeholder="Ex: Compra de toalhas descartáveis"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-[#5A1824]/70">Valor (R$) *</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={expenseForm.value}
                  onChange={(e) => setExpenseForm({ ...expenseForm, value: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm font-bold"
                />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-rose-800 text-white font-bold">
                Lançar Despesa
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO / EDITAR SERVIÇO OU PRODUTO */}
      {showCatalogModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-[#C5A059]/40">
            <div className="bg-[#5A1824] text-[#FAF6F0] px-6 py-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">
                {editingCatalogItem ? 'Editar Item' : 'Novo Serviço / Produto'}
              </h3>
              <button onClick={() => setShowCatalogModal(false)} className="text-[#C5A059]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveCatalogItem} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-[#5A1824]/70">Nome *</label>
                <input
                  required
                  type="text"
                  value={catalogForm.name}
                  onChange={(e) => setCatalogForm({ ...catalogForm, name: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-[#5A1824]/70">Categoria</label>
                  <select
                    value={catalogForm.category}
                    onChange={(e) => setCatalogForm({ ...catalogForm, category: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                  >
                    <option value="servico">Serviço</option>
                    <option value="produto">Produto</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-[#5A1824]/70">Preço (R$) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={catalogForm.price}
                    onChange={(e) => setCatalogForm({ ...catalogForm, price: e.target.value })}
                    className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm font-bold"
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-[#5A1824] text-[#C5A059] font-bold">
                Salvar no Catálogo
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURAR LOGO */}
      {showLogoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-[#C5A059]/40">
            <div className="bg-[#5A1824] text-[#FAF6F0] px-6 py-4 flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">Logo da Barbearia Nunes</h3>
              <button onClick={() => setShowLogoModal(false)} className="text-[#C5A059]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              {logoFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold ${
                    logoFeedback.type === 'error'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {logoFeedback.text}
                </div>
              )}
              <div className="flex flex-col items-center gap-3">
                <BarbeariaNunesLogo className="w-28 h-28" logoSrc={logoSrc} logoPos={logoPos} />
                <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-[#5A1824] text-[#C5A059] text-sm font-bold hover:bg-[#4A121D] transition">
                  Escolher arquivo do computador/celular
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {logoSrc && (
                <div className="bg-[#FAF6F0] p-4 rounded-xl border border-[#5A1824]/15 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#5A1824]">
                      Ajustar Enquadramento
                    </span>
                    <button
                      type="button"
                      onClick={() => setLogoPos({ zoom: 108, x: 50, y: 50 })}
                      className="text-[11px] font-bold text-[#B89348] hover:underline"
                    >
                      Centralizar
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <label className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-[#5A1824] w-20">Zoom ({logoPos.zoom}%)</span>
                      <input
                        type="range"
                        min="100"
                        max="180"
                        value={logoPos.zoom}
                        onChange={(e) => setLogoPos((p) => ({ ...p, zoom: Number(e.target.value) }))}
                        className="flex-1 accent-[#5A1824]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-[#5A1824] w-20">Horizontal ({logoPos.x}%)</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={logoPos.x}
                        onChange={(e) => setLogoPos((p) => ({ ...p, x: Number(e.target.value) }))}
                        className="flex-1 accent-[#5A1824]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-[#5A1824] w-20">Vertical ({logoPos.y}%)</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={logoPos.y}
                        onChange={(e) => setLogoPos((p) => ({ ...p, y: Number(e.target.value) }))}
                        className="flex-1 accent-[#5A1824]"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="border-t border-[#5A1824]/10 pt-4">
                <form onSubmit={handleSaveLogoUrl} className="space-y-3">
                  <label className="text-xs font-bold uppercase text-[#5A1824]/70">
                    Ou cole o link direto da imagem (URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://exemplo.com/minha-logo.png"
                    value={logoUrlInput}
                    onChange={(e) => setLogoUrlInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-[#C5A059] text-[#4A121D] text-sm font-bold hover:brightness-105"
                    >
                      Aplicar Link
                    </button>
                    {logoSrc && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-sm font-bold hover:bg-rose-100"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}