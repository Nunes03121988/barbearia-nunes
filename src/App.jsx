// ... existing code ...
  // Autenticação e Perfil (admin vs barber)
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncLoading, setSyncLoading] = useState(false);

  // Carrega todos os dados reais do Supabase após o login
  const loadDataFromSupabase = async () => {
    setSyncLoading(true);
    try {
      const [
        { data: profilesData },
        { data: catalogData },
        { data: clientsData },
        { data: salesData },
        { data: expensesData },
        { data: movementsData },
      ] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('catalog').select('*').order('created_at', { ascending: true }),
        supabase.from('clients').select('*').order('created_at', { ascending: false }),
        supabase.from('sales').select('*').order('created_at', { ascending: false }),
        supabase.from('expenses').select('*').order('created_at', { ascending: false }),
        supabase.from('cash_movements').select('*').order('created_at', { ascending: false }),
      ]);

      setData((prev) => {
        const barbers =
          profilesData && profilesData.length > 0
            ? profilesData.map((p) => ({
                id: p.id,
                name: p.name,
                role: p.role === 'admin' ? 'Administrador / Dono' : 'Barbeiro',
                commissionRate: Number(p.commission_rate ?? 50),
              }))
            : prev.barbers;

        const catalog =
          catalogData && catalogData.length > 0
            ? catalogData.map((c) => ({
                id: c.id,
                name: c.name,
                category: c.category,
                price: Number(c.price),
              }))
            : prev.catalog;

        const clients = clientsData
          ? clientsData.map((c) => ({
              id: c.id,
              name: c.name,
              phone: c.phone || '',
              preferences: c.preferences || '',
            }))
          : prev.clients;

        const sales = salesData
          ? salesData.map((s) => ({
              id: s.id,
              date: s.date,
              time: s.time,
              barberId: s.barber_id,
              barberName: s.barber_name,
              clientId: s.client_id,
              clientName: s.client_name,
              items: Array.isArray(s.items) ? s.items : [],
              subtotal: Number(s.subtotal),
              discountType: s.discount_type || 'R$',
              discountInput: Number(s.discount_value || 0),
              discountValue: Number(s.discount_value || 0),
              total: Number(s.total),
              paymentMethod: s.payment_method,
              status: s.status,
              commissionPaid: Boolean(s.commission_paid),
            }))
          : prev.sales;

        const expenses = expensesData
          ? expensesData.map((e) => ({
              id: e.id,
              date: e.date,
              category: e.category,
              description: e.description,
              value: Number(e.value),
            }))
          : prev.expenses;

        const movements = movementsData
          ? movementsData.map((m) => ({
              id: m.id,
              date: m.date,
              time: m.time,
              type: m.type,
              description: m.description || '',
              value: Number(m.value),
            }))
          : prev.cashRegister.movements;

        const lastOpen = movements.find((m) => m.type === 'abertura');
        const lastClose = movements.find((m) => m.type === 'fechamento');
        const isOpen =
          lastOpen && (!lastClose || `${lastOpen.date} ${lastOpen.time}` >= `${lastClose.date} ${lastClose.time}`)
            ? true
            : prev.cashRegister.isOpen;

        return {
          ...prev,
          barbers,
          catalog,
          clients,
          sales,
          expenses,
          cashRegister: {
            ...prev.cashRegister,
            isOpen,
            openingBalance: lastOpen ? lastOpen.value : prev.cashRegister.openingBalance,
            movements: movements.filter((m) => m.type === 'suprimento' || m.type === 'sangria'),
          },
        };
      });
    } catch (err) {
      console.error('Erro ao sincronizar com Supabase:', err);
    } finally {
      setSyncLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const loadSession = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData?.session?.user;
        if (user && mounted) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();
          setCurrentUser({
            id: user.id,
            email: user.email,
            name: profile?.name || user.email.split('@')[0],
            role: profile?.role || 'barber',
            commission_rate: profile?.commission_rate ?? 50,
          });
          if ((profile?.role || 'barber') === 'barber') {
            setActiveTab('pdv');
          }
          await loadDataFromSupabase();
        }
      } catch (err) {
        console.error('Erro ao verificar sessão:', err);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };
    loadSession();
    return () => {
      mounted = false;
    };
  }, []);
// ... existing code ...
  const handleFinalizeSale = async () => {
    if (cart.length === 0) return;
    const barber = data.barbers.find((b) => b.id === pdvBarberId) || data.barbers[0];
    const selectedClient =
      pdvClientMode === 'cadastrado' ? data.clients.find((c) => c.id === pdvClientId) : null;

    const payload = {
      date: today,
      time: getNowTime(),
      barber_id: barber?.id && barber.id.length > 20 ? barber.id : null,
      barber_name: barber?.name || 'Henrique',
      client_id: selectedClient && selectedClient.id.length > 20 ? selectedClient.id : null,
      client_name: selectedClient ? selectedClient.name : 'Cliente Avulso',
      items: cart.map((i) => ({ ...i })),
      subtotal: cartSubtotal,
      discount_type: pdvDiscountType,
      discount_value: cartDiscountValue,
      total: cartTotal,
      payment_method: pdvPaymentMethod,
      status: pdvStatus,
      commission_paid: false,
    };

    try {
      const { data: inserted, error } = await supabase.from('sales').insert(payload).select().single();
      if (error) throw error;

      const newSale = {
        id: inserted.id,
        date: inserted.date,
        time: inserted.time,
        barberId: inserted.barber_id,
        barberName: inserted.barber_name,
        clientId: inserted.client_id,
        clientName: inserted.client_name,
        items: inserted.items,
        subtotal: Number(inserted.subtotal),
        discountType: inserted.discount_type,
        discountInput: Number(inserted.discount_value || 0),
        discountValue: Number(inserted.discount_value || 0),
        total: Number(inserted.total),
        paymentMethod: inserted.payment_method,
        status: inserted.status,
        commissionPaid: Boolean(inserted.commission_paid),
      };

      setData((prev) => ({ ...prev, sales: [newSale, ...prev.sales] }));
      setCart([]);
      setPdvDiscountInput('');
      setPdvClientId('');
      setPdvClientSearch('');
      setPdvStatus('Pago');
      showToast(`Venda de ${formatBRL(cartTotal)} salva na nuvem!`);
    } catch (err) {
      console.error('Erro ao salvar venda:', err);
      showToast('Erro ao salvar venda na nuvem.');
    }
  };

  const handleMarkSalePaid = async (saleId) => {
    try {
      const { error } = await supabase.from('sales').update({ status: 'Pago' }).eq('id', saleId);
      if (error) throw error;
      setData((prev) => ({
        ...prev,
        sales: prev.sales.map((s) => (s.id === saleId ? { ...s, status: 'Pago' } : s)),
      }));
      showToast('Pagamento confirmado na nuvem!');
    } catch (err) {
      console.error('Erro ao dar baixa:', err);
      showToast('Erro ao atualizar pagamento.');
    }
  };

  const handleDeleteSale = async (saleId) => {
    try {
      const { error } = await supabase.from('sales').delete().eq('id', saleId);
      if (error) throw error;
      setData((prev) => ({ ...prev, sales: prev.sales.filter((s) => s.id !== saleId) }));
      showToast('Lançamento removido da nuvem.');
    } catch (err) {
      console.error('Erro ao excluir venda:', err);
      showToast('Erro ao excluir lançamento.');
    }
  };

  // ==========================================================================
  // FUNÇÕES DE CRM
  // ==========================================================================

  const handleSaveNewClient = async (e) => {
    e.preventDefault();
    if (!newClientForm.name.trim()) return;
    try {
      const { data: inserted, error } = await supabase
        .from('clients')
        .insert({
          name: newClientForm.name.trim(),
          phone: newClientForm.phone.trim() || '(85) 90000-0000',
          preferences: newClientForm.preferences.trim(),
        })
        .select()
        .single();
      if (error) throw error;

      const client = {
        id: inserted.id,
        name: inserted.name,
        phone: inserted.phone || '',
        preferences: inserted.preferences || '',
      };
      setData((prev) => ({ ...prev, clients: [client, ...prev.clients] }));
      setNewClientForm({ name: '', phone: '', preferences: '' });
      setShowClientModal(false);
      showToast('Cliente salvo na nuvem!');
    } catch (err) {
      console.error('Erro ao cadastrar cliente:', err);
      showToast('Erro ao salvar cliente.');
    }
  };

  const handleSavePreferences = async (clientId, preferences) => {
    try {
      const { error } = await supabase
        .from('clients')
        .update({ preferences })
        .eq('id', clientId);
      if (error) throw error;
      setData((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === clientId ? { ...c, preferences } : c)),
      }));
      setEditingClientPref(null);
      showToast('Preferências atualizadas na nuvem!');
    } catch (err) {
      console.error('Erro ao salvar preferências:', err);
      showToast('Erro ao atualizar preferências.');
    }
  };
// ... existing code ...
  const handleCashAction = async (e) => {
    e.preventDefault();
    const val = Number(cashMovForm.value) || 0;
    try {
      if (showCashMovModal === 'abrir') {
        await supabase.from('cash_movements').insert({
          date: today,
          time: getNowTime(),
          type: 'abertura',
          description: 'Abertura de caixa',
          value: val,
        });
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
        await supabase.from('cash_movements').insert({
          date: today,
          time: getNowTime(),
          type: 'fechamento',
          description: 'Fechamento de caixa',
          value: analytics.dinheiroEmGaveta,
        });
        setData((prev) => ({
          ...prev,
          cashRegister: { ...prev.cashRegister, isOpen: false },
        }));
        showToast('Caixa fechado na nuvem!');
      } else if (showCashMovModal === 'suprimento' || showCashMovModal === 'sangria') {
        if (val <= 0) return;
        const description =
          cashMovForm.description.trim() ||
          (showCashMovModal === 'suprimento' ? 'Entrada de troco' : 'Retirada de caixa');
        const { data: inserted, error } = await supabase
          .from('cash_movements')
          .insert({
            date: today,
            time: getNowTime(),
            type: showCashMovModal,
            description,
            value: val,
          })
          .select()
          .single();
        if (error) throw error;

        const mov = {
          id: inserted.id,
          date: inserted.date,
          time: inserted.time,
          type: inserted.type,
          description: inserted.description,
          value: Number(inserted.value),
        };
        setData((prev) => ({
          ...prev,
          cashRegister: {
            ...prev.cashRegister,
            movements: [mov, ...prev.cashRegister.movements],
          },
        }));
        showToast(
          `${showCashMovModal === 'suprimento' ? 'Suprimento' : 'Sangria'} de ${formatBRL(val)} salvo na nuvem!`
        );
      }
    } catch (err) {
      console.error('Erro na movimentação de caixa:', err);
      showToast('Erro ao registrar no caixa.');
    }
    setCashMovForm({ value: '', description: '' });
    setShowCashMovModal(null);
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.description.trim() || !expenseForm.value) return;
    try {
      const { data: inserted, error } = await supabase
        .from('expenses')
        .insert({
          date: today,
          category: expenseForm.category,
          description: expenseForm.description.trim(),
          value: Number(expenseForm.value),
        })
        .select()
        .single();
      if (error) throw error;

      const exp = {
        id: inserted.id,
        date: inserted.date,
        category: inserted.category,
        description: inserted.description,
        value: Number(inserted.value),
      };
      setData((prev) => ({ ...prev, expenses: [exp, ...prev.expenses] }));
      setExpenseForm({ category: 'Produtos / Insumos', description: '', value: '' });
      setShowExpenseModal(false);
      showToast('Despesa salva no DRE da nuvem!');
    } catch (err) {
      console.error('Erro ao lançar despesa:', err);
      showToast('Erro ao salvar despesa.');
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      const { error } = await supabase.from('expenses').delete().eq('id', id);
      if (error) throw error;
      setData((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
      showToast('Despesa removida da nuvem.');
    } catch (err) {
      console.error('Erro ao remover despesa:', err);
      showToast('Erro ao remover despesa.');
    }
  };

  // ==========================================================================
  // FUNÇÕES DE SERVIÇOS & EQUIPE
  // ==========================================================================

  const handleSaveCatalogItem = async (e) => {
    e.preventDefault();
    if (!catalogForm.name.trim() || !catalogForm.price) return;
    try {
      if (editingCatalogItem) {
        const { error } = await supabase
          .from('catalog')
          .update({
            name: catalogForm.name.trim(),
            category: catalogForm.category,
            price: Number(catalogForm.price),
          })
          .eq('id', editingCatalogItem.id);
        if (error) throw error;
        setData((prev) => ({
          ...prev,
          catalog: prev.catalog.map((i) =>
            i.id === editingCatalogItem.id
              ? { ...i, name: catalogForm.name.trim(), category: catalogForm.category, price: Number(catalogForm.price) }
              : i
          ),
        }));
        showToast('Item atualizado na nuvem!');
      } else {
        const { data: inserted, error } = await supabase
          .from('catalog')
          .insert({
            name: catalogForm.name.trim(),
            category: catalogForm.category,
            price: Number(catalogForm.price),
          })
          .select()
          .single();
        if (error) throw error;
        const item = {
          id: inserted.id,
          name: inserted.name,
          category: inserted.category,
          price: Number(inserted.price),
        };
        setData((prev) => ({ ...prev, catalog: [...prev.catalog, item] }));
        showToast('Novo item salvo no catálogo da nuvem!');
      }
    } catch (err) {
      console.error('Erro ao salvar catálogo:', err);
      showToast('Erro ao salvar item.');
    }
    setShowCatalogModal(false);
    setEditingCatalogItem(null);
    setCatalogForm({ name: '', category: 'servico', price: '' });
  };

  const handleDeleteCatalogItem = async (id) => {
    try {
      const { error } = await supabase.from('catalog').delete().eq('id', id);
      if (error) throw error;
      setData((prev) => ({ ...prev, catalog: prev.catalog.filter((i) => i.id !== id) }));
      showToast('Item removido da nuvem.');
    } catch (err) {
      console.error('Erro ao excluir item:', err);
      showToast('Erro ao remover item.');
    }
  };

  const handleUpdateCommissionRate = async (barberId, rate) => {
    const clamped = Math.max(0, Math.min(100, Number(rate) || 0));
    setData((prev) => ({
      ...prev,
      barbers: prev.barbers.map((b) => (b.id === barberId ? { ...b, commissionRate: clamped } : b)),
    }));
    if (barberId && barberId.length > 20) {
      await supabase.from('profiles').update({ commission_rate: clamped }).eq('id', barberId);
    }
  };

  const handlePayBarberCommission = async (barberId) => {
    try {
      await supabase
        .from('sales')
        .update({ commission_paid: true })
        .eq('barber_id', barberId)
        .eq('status', 'Pago');
      setData((prev) => ({
        ...prev,
        sales: prev.sales.map((s) =>
          s.barberId === barberId && s.status === 'Pago'
            ? { ...s, commissionPaid: true }
            : s
        ),
      }));
      showToast('Comissão marcada como paga na nuvem!');
    } catch (err) {
      console.error('Erro ao pagar comissão:', err);
      showToast('Erro ao atualizar comissão.');
    }
  };
// ... existing code ...
  if (!currentUser) {
    return (
      <LoginScreen
        logoSrc={logoSrc}
        onLoginSuccess={async (userProfile) => {
          setCurrentUser(userProfile);
          setActiveTab(userProfile.role === 'admin' ? 'dashboard' : 'pdv');
          await loadDataFromSupabase();
        }}
      />
    );
  }
// ... existing code ...