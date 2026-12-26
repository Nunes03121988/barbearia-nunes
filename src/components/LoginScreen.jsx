import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, AlertCircle, Scissors } from 'lucide-react';
import { supabase } from '../supabaseClient';

export default function LoginScreen({ onLoginSuccess, logoSrc }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      // 1. Autentica no Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('E-mail ou senha incorretos.');
        }
        throw error;
      }

      const user = data.user;

      // 2. Busca o perfil (role: 'admin' ou 'barber') na tabela profiles
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError || !profile) {
        console.error('Erro ao buscar perfil no Supabase:', profileError);
        const isOwner = user.email?.toLowerCase() === 'hn03121988@gmail.com';
        onLoginSuccess({
          id: user.id,
          email: user.email,
          name: isOwner ? 'Henrique' : user.email.split('@')[0],
          role: isOwner ? 'admin' : 'barber',
          commission_rate: 50,
        });
        return;
      }

      onLoginSuccess({
        id: user.id,
        email: user.email,
        name: profile.name,
        role: profile.role, // 'admin' ou 'barber'
        commission_rate: profile.commission_rate,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Não foi possível entrar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#C5A059]/40 overflow-hidden">
        {/* Topo Vinho e Dourado */}
        <div className="bg-[#5A1824] px-8 py-8 text-center border-b-4 border-[#C5A059]">
          <div className="w-20 h-20 mx-auto rounded-full bg-[#FAF6F0] border-2 border-[#C5A059] shadow-lg overflow-hidden flex items-center justify-center mb-4">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="Barbearia Nunes"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center">
                <Scissors className="w-7 h-7 text-[#5A1824]" />
                <span className="text-[8px] font-bold text-[#5A1824] uppercase mt-0.5">
                  Nunes
                </span>
              </div>
            )}
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#FAF6F0] tracking-wide">
            Barbearia Nunes
          </h1>
          <p className="text-xs text-[#C5A059] font-medium tracking-wider mt-1">
            SISTEMA DE GESTÃO • ACESSO RESTRITO
          </p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleLogin} className="p-8 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#5A1824]/70">
              E-mail
            </label>
            <div className="relative mt-1.5">
              <Mail className="w-4 h-4 text-[#5A1824]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm text-[#5A1824] focus:outline-none focus:border-[#C5A059] focus:ring-2 focus:ring-[#C5A059]/20"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-[#5A1824]/70">
              Senha
            </label>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-[#5A1824]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#5A1824]/20 bg-[#FAF6F0] text-sm text-[#5A1824] focus:outline-none focus:border-[#C5A059] focus:ring-2 focus:ring-[#C5A059]/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#5A1824] to-[#4A121D] text-[#C5A059] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition shadow-lg disabled:opacity-60"
          >
            {loading ? 'Entrando...' : 'Entrar no Sistema'}
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}