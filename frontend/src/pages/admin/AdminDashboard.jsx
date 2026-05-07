import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/api';
import { Users, Calendar, CreditCard, Trash2, Search, ArrowUpRight, TrendingUp, Sparkles, Package, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

const AdminDashboard = () => {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({ totalUsers: 0, totalEvents: 0, totalRevenue: 0 });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, paymentsRes, statsRes] = await Promise.all([
          api.get('/admin/users'),
          api.get('/admin/payments'),
          api.get('/admin/stats')
        ]);
        setUsers(usersRes.data || []);
        setPayments(paymentsRes.data || []);
        setStatsData(statsRes.data);
      } catch (error) {
        console.error('Error fetching admin data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleClearData = async () => {
    if (window.confirm('ATTENTION : Voulez-vous vraiment supprimer toutes les réservations, avis et événements ? Cette action est irréversible.')) {
      try {
        await api.delete('/admin/clear-data');
        alert('Données supprimées avec succès');
        window.location.reload();
      } catch (error) {
        alert('Échec de la suppression des données');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const stats = [
    { label: t('roles.client') + 's', value: users.filter(u => u.roles?.some(r => {
      const roleName = typeof r === 'string' ? r : (r.name || r);
      return roleName && roleName.includes('CLIENT');
    })).length, icon: <Users size={24} />, color: 'bg-blue-600', trend: '+12%', link: '/admin/users' },
    { label: t('roles.vendor') + 's', value: users.filter(u => u.roles?.some(r => {
      const roleName = typeof r === 'string' ? r : (r.name || r);
      return roleName && roleName.includes('VENDOR');
    })).length, icon: <Sparkles size={24} />, color: 'bg-purple-600', trend: '+8%', link: '/admin/vendors' },
    { label: 'Revenu Total', value: `${statsData?.totalVolume || 0}€`, icon: <TrendingUp size={24} />, color: 'bg-indigo-600', trend: '+5%', link: '/admin/transactions' },
    { label: 'Commissions', value: `${statsData?.totalCommissions || 0}€`, icon: <CreditCard size={24} />, color: 'bg-emerald-600', trend: '+18%', link: '/admin/transactions' },
  ];

  return (
    <div className="bg-gray-50/50 min-h-screen pt-24 pb-20 w-full overflow-x-hidden font-sans">
      <div className="w-full px-6 md:px-12">
        <header className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <span className="inline-block px-4 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-[0.2em] rounded-full mb-4">
              {t('roles.admin')} Panel
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-gray-900 tracking-tighter leading-none">{t('nav.dashboard')}</h1>
            <p className="text-gray-500 font-medium mt-4 max-w-xl text-lg">Gérez votre plateforme avec une vue d'ensemble claire et des outils dédiés.</p>
          </div>
          <button 
            onClick={handleClearData}
            className="px-8 py-4 bg-red-50 text-red-600 border border-red-100 rounded-2xl font-black text-xs uppercase tracking-widest shadow-sm hover:bg-red-600 hover:text-white transition-all"
          >
             Effacer les données
          </button>
        </header>
        
        {/* Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {stats.map((stat, idx) => (
            <Link to={stat.link} key={stat.label}>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col justify-between group hover:shadow-2xl transition-all duration-500 h-full cursor-pointer"
              >
                <div className="flex justify-between items-start mb-8">
                  <div className={`${stat.color} p-4 rounded-2xl text-white shadow-lg group-hover:scale-110 transition-transform`}>
                    {stat.icon}
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-600 font-black text-xs bg-emerald-50 px-2.5 py-1.5 rounded-xl">
                    <TrendingUp size={14} /> {stat.trend}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">{stat.label}</p>
                  <div className="flex justify-between items-end">
                    <p className="text-4xl font-black text-gray-900 tracking-tighter">{stat.value}</p>
                    <ArrowRight className="text-gray-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" size={24} />
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Quick Access Sections */}
          <div className="lg:col-span-2 space-y-12">
            
            {/* Recent Users Preview */}
            <section className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50 flex justify-between items-center">
                <h2 className="text-2xl font-black text-gray-900 italic tracking-tight flex items-center gap-4">
                  <div className="w-1.5 h-8 bg-blue-600 rounded-full" />
                  Utilisateurs Récents
                </h2>
                <Link to="/admin/users" className="text-xs font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800 transition-colors">
                  Voir tout
                </Link>
              </div>
              <div className="p-8">
                 <div className="space-y-4">
                    {users.slice(0, 5).map(u => (
                      <div key={u.id} className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-2xl transition-colors">
                         <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 font-black text-sm">
                               {u.fullName?.charAt(0)}
                            </div>
                            <div>
                               <p className="font-bold text-gray-900">{u.fullName}</p>
                               <p className="text-xs text-gray-500">{u.email}</p>
                            </div>
                         </div>
                         <span className="text-[9px] font-black px-3 py-1 bg-gray-100 text-gray-500 rounded-lg uppercase tracking-widest">
                            {u.roles?.[0]?.replace('ROLE_', '') || 'USER'}
                         </span>
                      </div>
                    ))}
                 </div>
              </div>
            </section>

            {/* Vendors & Packages Shortcuts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <Link to="/admin/vendors" className="group">
                  <div className="p-10 bg-purple-600 rounded-[2.5rem] text-white shadow-xl shadow-purple-100 hover:scale-[1.02] transition-all">
                     <Sparkles size={40} className="mb-6" />
                     <h3 className="text-3xl font-black tracking-tighter mb-2">Gestion Vendors</h3>
                     <p className="text-purple-100 font-medium mb-8">Gérez les prestataires, leurs services et profils.</p>
                     <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center group-hover:bg-white group-hover:text-purple-600 transition-all">
                        <ArrowRight size={24} />
                     </div>
                  </div>
               </Link>
               <Link to="/admin/packages" className="group">
                  <div className="p-10 bg-indigo-600 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100 hover:scale-[1.02] transition-all">
                     <Package size={40} className="mb-6" />
                     <h3 className="text-3xl font-black tracking-tighter mb-2">Gestion Packages</h3>
                     <p className="text-indigo-100 font-medium mb-8">Configurez les offres et remises globales.</p>
                     <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center group-hover:bg-white group-hover:text-indigo-600 transition-all">
                        <ArrowRight size={24} />
                     </div>
                  </div>
               </Link>
            </div>
          </div>

          {/* Transactions Sidebar Preview */}
          <section className="lg:col-span-1">
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 p-10 h-full flex flex-col">
               <div className="flex justify-between items-center mb-10">
                  <h2 className="text-2xl font-black text-gray-900 italic tracking-tight flex items-center gap-4">
                    <div className="w-1.5 h-8 bg-indigo-600 rounded-full" />
                    Flux
                  </h2>
                  <Link to="/admin/transactions" className="text-xs font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800">
                    Détails
                  </Link>
               </div>
               
               <div className="space-y-6 flex-1">
                 {payments.slice(0, 8).map((p, idx) => (
                   <div key={idx} className="flex items-center justify-between p-5 bg-gray-50 rounded-[1.5rem] border border-transparent hover:border-indigo-100 hover:bg-white hover:shadow-lg transition-all cursor-pointer group">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                          <ArrowUpRight size={20} />
                        </div>
                        <div>
                          <p className="font-black text-gray-900 text-sm mb-1 line-clamp-1">{p.eventName}</p>
                          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{p.totalAmount}€</p>
                        </div>
                      </div>
                      <div className={`w-2 h-2 rounded-full ${p.status === 'CONFIRMED' ? 'bg-emerald-500' : 'bg-orange-500'}`} />
                   </div>
                 ))}
               </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
