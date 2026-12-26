// ... existing code ...
  // Estado para menu mobile
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Função para sair da conta com segurança
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Erro ao sair:', err);
    } finally {
      setCurrentUser(null);
      setIsMobileMenuOpen(false);
    }
  };
// ... existing code ...
      {/* Botão flutuante/fixo de Sair no canto superior direito (Mobile e Desktop) */}
      <button
        onClick={handleLogout}
        className="fixed top-3 right-3 z-50 px-3 py-1.5 rounded-lg bg-[#5A1824] text-[#C5A059] border border-[#C5A059]/40 text-xs font-bold shadow-md hover:brightness-110 transition"
      >
        Sair
      </button>
// ... existing code ...