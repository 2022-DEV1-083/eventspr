import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../api/api';
import { CreditCard, ArrowLeft, ArrowRight, User, ShoppingBag, Calendar, AlertCircle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

const AdminTransactions = () => {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const res = await api.get('/admin/payments');
        setPayments(res.data || []);
      } catch (error) {
        console.error('Error fetching payments', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPayments();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-gray-50/50 min-h-screen pt-24 pb-20 px-6 md:px-12 font-sans">
      <header className="mb-12">
        <button 
          onClick={() => navigate('/admin')}
          className="flex items-center gap-2 text-gray-500 hover:text-indigo-600 font-bold mb-6 transition-colors"
        >
          <ArrowLeft size={20} /> Retour au Dashboard
        </button>
        <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tighter">Flux des Transactions</h1>
        <p className="text-gray-500 font-medium mt-2">Visualisez le flux complet entre Clients, Prestataires et Administration.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Liste des transactions */}
        <div className={`lg:col-span-${selectedTransaction ? '5' : '12'} space-y-4`}>
          {payments.length > 0 ? payments.map((p, idx) => (
            <div 
              key={idx} 
              onClick={() => setSelectedTransaction(p)}
              className={`p-6 bg-white rounded-3xl border transition-all cursor-pointer group shadow-sm hover:shadow-xl ${selectedTransaction?.id === p.id ? 'border-indigo-600 ring-2 ring-indigo-50' : 'border-gray-100'}`}
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${p.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                    <CreditCard size={24} />
                  </div>
                  <div>
                    <p className="font-black text-gray-900">{p.eventName}</p>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{p.clientName}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-gray-900 text-xl">{p.totalAmount}€</p>
                  <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${p.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                    {p.status}
                  </span>
                </div>
              </div>
            </div>
          )) : (
            <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-gray-200">
               <CreditCard size={48} className="mx-auto text-gray-300 mb-4" />
               <p className="text-gray-400 font-bold">Aucune transaction trouvée</p>
            </div>
          )}
        </div>

        {/* Détails du flux */}
        {selectedTransaction && (
          <div className="lg:col-span-7">
            <div className="bg-white rounded-[2.5rem] shadow-2xl border border-indigo-50 p-10 sticky top-28">
              <div className="flex justify-between items-center mb-12">
                <h3 className="text-2xl font-black text-gray-900 italic">Détails du Flux</h3>
                <button onClick={() => setSelectedTransaction(null)} className="text-gray-400 hover:text-gray-900 transition-colors">
                  Fermer
                </button>
              </div>

              {/* Visual Flow Visualization */}
              <div className="relative space-y-16">
                {/* 1. Client to Platform */}
                <div className="flex items-start gap-8 relative">
                  <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg z-10">
                    <User size={32} />
                  </div>
                  <div className="flex-1 pt-2">
                    <h4 className="text-lg font-black text-gray-900">Client : {selectedTransaction.clientName}</h4>
                    <p className="text-gray-500 text-sm font-medium">Paiement initié pour l'événement <span className="text-indigo-600 font-bold">"{selectedTransaction.eventName}"</span></p>
                    <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-xs font-black uppercase">
                      Montant payé : {selectedTransaction.totalAmount}€
                    </div>
                  </div>
                  {/* Connector Line */}
                  <div className="absolute left-8 top-16 w-0.5 h-16 bg-gray-100" />
                </div>

                {/* 2. Platform (Admin) processing */}
                <div className="flex items-start gap-8 relative">
                  <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg z-10">
                    <ShieldCheck size={32} />
                  </div>
                  <div className="flex-1 pt-2">
                    <h4 className="text-lg font-black text-gray-900">Plateforme Eventora</h4>
                    <p className="text-gray-500 text-sm font-medium">Réception du paiement et calcul des commissions.</p>
                    <div className="mt-4 grid grid-cols-2 gap-4">
                       <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Commission (10%)</p>
                          <p className="text-xl font-black text-emerald-700">{(selectedTransaction.totalAmount * 0.1).toFixed(2)}€</p>
                       </div>
                       <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">Net pour Vendor</p>
                          <p className="text-xl font-black text-indigo-700">{(selectedTransaction.totalAmount * 0.9).toFixed(2)}€</p>
                       </div>
                    </div>
                  </div>
                  {/* Connector Line */}
                  <div className="absolute left-8 top-16 w-0.5 h-16 bg-gray-100" />
                </div>

                {/* 3. Payout to Vendor */}
                <div className="flex items-start gap-8">
                  <div className="w-16 h-16 bg-purple-600 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg z-10">
                    <Calendar size={32} />
                  </div>
                  <div className="flex-1 pt-2">
                    <h4 className="text-lg font-black text-gray-900">Vendor / Prestataire</h4>
                    <p className="text-gray-500 text-sm font-medium">Reversement des fonds après service.</p>
                    <div className="mt-4 flex items-center gap-3 text-emerald-600 font-bold bg-emerald-50 w-fit px-4 py-2 rounded-xl text-sm">
                       <CheckCircle2 size={18} /> Statut : {selectedTransaction.status}
                    </div>
                  </div>
                </div>
              </div>

              {/* Problem Resolution Box */}
              <div className="mt-12 p-8 bg-red-50 rounded-[2rem] border border-red-100">
                 <div className="flex items-center gap-3 mb-4 text-red-600">
                    <AlertCircle size={24} />
                    <h5 className="font-black text-lg uppercase tracking-tight">Zone de Résolution</h5>
                 </div>
                 <p className="text-red-700/70 text-sm font-medium mb-6">En cas de litige entre le client et le prestataire, vous pouvez suspendre le reversement ou initier un remboursement.</p>
                 <div className="flex gap-4">
                    <button className="flex-1 py-4 bg-white text-red-600 border border-red-200 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-sm">
                       Suspendre
                    </button>
                    <button className="flex-1 py-4 bg-red-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-800 transition-all shadow-lg shadow-red-100">
                       Rembourser
                    </button>
                 </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminTransactions;
