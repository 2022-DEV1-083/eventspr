import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../api/api';
import { Users, Search, ShieldCheck, ShieldAlert, Edit2, History, Trash2, ArrowLeft, Check, X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../../context/LanguageContext';

const AdminUsers = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [editingUser, setEditingUser] = useState(null);
  const [userHistory, setUserHistory] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/users');
      setUsers(res.data || []);
      setFilteredUsers(res.data || []);
    } catch (error) {
      console.error('Error fetching users', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id) => {
    if (window.confirm('Voulez-vous vraiment supprimer cet utilisateur ?')) {
      try {
        await api.delete(`/admin/users/${id}`);
        setUsers(users.filter(u => u.id !== id));
        setFilteredUsers(filteredUsers.filter(u => u.id !== id));
      } catch (error) {
        alert('Échec de la suppression');
      }
    }
  };

  const toggleUserStatus = async (id, currentStatus) => {
    try {
      const newStatus = !currentStatus;
      const res = await api.patch(`/admin/users/${id}/status?active=${newStatus}`);
      const updatedUser = res.data;
      setUsers(users.map(u => u.id === id ? { ...u, active: updatedUser.active } : u));
      setFilteredUsers(filteredUsers.map(u => u.id === id ? { ...u, active: updatedUser.active } : u));
    } catch (error) {
      alert('Échec du changement de statut');
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/admin/users/${editingUser.id}`, {
        fullName: editingUser.fullName,
        phone: editingUser.phone,
        active: editingUser.active,
        verified: editingUser.verified,
        roles: editingUser.roles
      });
      const updatedUser = res.data;
      setUsers(users.map(u => u.id === editingUser.id ? updatedUser : u));
      setFilteredUsers(filteredUsers.map(u => u.id === editingUser.id ? updatedUser : u));
      setEditingUser(null);
      alert('Utilisateur mis à jour');
    } catch (error) {
      alert('Échec de la mise à jour');
    }
  };

  const fetchUserHistory = async (userId) => {
    try {
      const res = await api.get(`/admin/users/${userId}/bookings`);
      setUserHistory({ userId, bookings: res.data });
    } catch (error) {
      alert('Échec du chargement de l\'historique');
    }
  };

  const filteredByTab = (filteredUsers || []).filter(u => {
    if (activeTab === 'ALL') return true;
    const userRoles = u.roles || [];
    return userRoles.some(r => {
      const roleName = typeof r === 'string' ? r : (r.name || r);
      return roleName && roleName.toUpperCase().includes(activeTab.toUpperCase());
    });
  });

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
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tighter">Gestion des Utilisateurs</h1>
            <p className="text-gray-500 font-medium mt-2">Gérez les comptes clients, prestataires et administrateurs.</p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Rechercher par nom, email..." 
              className="w-full pl-12 pr-6 py-4 bg-white rounded-2xl text-sm outline-none border border-gray-100 focus:border-indigo-100 shadow-sm transition-all font-medium" 
              onChange={(e) => {
                const term = e.target.value.toLowerCase();
                setFilteredUsers(users.filter(u => 
                  u.fullName?.toLowerCase().includes(term) || 
                  u.email?.toLowerCase().includes(term)
                ));
              }}
            />
          </div>
        </div>
      </header>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
        {/* Tabs */}
        <div className="flex space-x-8 px-10 border-b border-gray-100 pt-8">
          {['ALL', 'ADMIN', 'CLIENT', 'VENDOR'].map((role) => (
            <button
              key={role}
              onClick={() => setActiveTab(role)}
              className={`pb-4 text-[11px] font-black uppercase tracking-[0.2em] transition-all border-b-2 ${
                activeTab === role 
                  ? 'border-indigo-600 text-indigo-600' 
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              {role === 'ALL' ? 'Tous' : t(`roles.${role.toLowerCase()}`)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
          {/* Main List */}
          <div className={`lg:col-span-${editingUser || userHistory ? '7' : '12'} overflow-x-auto transition-all duration-500`}>
            <table className="w-full text-left">
              <thead className="bg-gray-50/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-10 py-6">Utilisateur</th>
                  <th className="px-10 py-6">Rôles</th>
                  <th className="px-10 py-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredByTab.length > 0 ? filteredByTab.map(u => (
                  <tr key={u.id} className={`hover:bg-gray-50/30 transition-colors group ${editingUser?.id === u.id || userHistory?.userId === u.id ? 'bg-indigo-50/30' : ''}`}>
                    <td className="px-10 py-8">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 font-black text-lg shadow-sm">
                          {u.fullName?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-black text-gray-900 text-lg leading-tight">{u.fullName || 'Sans nom'}</p>
                            {u.verified && <ShieldCheck size={16} className="text-emerald-500" />}
                            {!u.active && <ShieldAlert size={16} className="text-red-500" title="Bloqué" />}
                          </div>
                          <p className="text-gray-500 font-medium text-sm">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <div className="flex flex-wrap gap-2">
                        {(u.roles || []).map(role => {
                          const roleName = typeof role === 'string' ? role : (role.name || role);
                          if (!roleName) return null;
                          const isVendor = roleName.toUpperCase().includes('VENDOR');
                          const isAdmin = roleName.toUpperCase().includes('ADMIN');
                          return (
                            <span key={roleName} className={`text-[10px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest ${
                              isAdmin ? 'bg-red-50 text-red-600' : isVendor ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-blue-600'
                            }`}>
                              {roleName.replace('ROLE_', '')}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-10 py-8 text-right">
                      <div className="flex justify-end gap-2">
                        {u.roles?.some(r => {
                          const roleName = typeof r === 'string' ? r : (r.name || r);
                          return roleName.includes('VENDOR') || roleName.includes('CLIENT');
                        }) && (
                          <button 
                            onClick={() => {
                              const isVendor = u.roles?.some(r => {
                                const roleName = typeof r === 'string' ? r : (r.name || r);
                                return roleName.includes('VENDOR');
                              });
                              // If vendor, we need vendorId. But here we have userId. 
                              // For simplicity, let's assume we can redirect to a profile view that handles it.
                              if (isVendor) {
                                // We might need to fetch the vendorId first or have it in the user object
                                navigate(`/vendor-admin/${u.id}`); // This will need backend adjustment if it expects vendorId
                              } else {
                                navigate(`/client-admin/${u.id}`);
                              }
                            }}
                            title="Voir Profil Complet"
                            className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all"
                          >
                            <ExternalLink size={18} />
                          </button>
                        )}
                        <button 
                          onClick={() => { setUserHistory(null); setEditingUser(null); setTimeout(() => fetchUserHistory(u.id), 10); }}
                          className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all"
                        >
                          <History size={18} />
                        </button>
                        <button 
                          onClick={() => { setUserHistory(null); setEditingUser(u); }}
                          className="w-10 h-10 bg-gray-50 text-gray-600 rounded-xl flex items-center justify-center hover:bg-gray-900 hover:text-white transition-all"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => toggleUserStatus(u.id, u.active !== false)}
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                            u.active !== false 
                            ? 'bg-orange-50 text-orange-600 hover:bg-orange-600 hover:text-white' 
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          {u.active !== false ? <ShieldAlert size={18} /> : <ShieldCheck size={18} />}
                        </button>
                        <button 
                          onClick={() => deleteUser(u.id)}
                          className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center hover:bg-red-600 hover:text-white transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="3" className="px-10 py-20 text-center">
                      <Users size={48} className="mx-auto text-gray-300 mb-4" />
                      <p className="text-gray-400 font-bold">Aucun utilisateur trouvé</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Side Panel (Edit or History) - No Modal */}
          {(editingUser || userHistory) && (
            <div className="lg:col-span-5 bg-gray-50 border-l border-gray-100 p-10 overflow-y-auto max-h-[calc(100vh-200px)]">
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black text-gray-900 italic">
                  {editingUser ? 'Modifier Utilisateur' : 'Historique des réservations'}
                </h3>
                <button 
                  onClick={() => { setEditingUser(null); setUserHistory(null); }}
                  className="p-2 hover:bg-white rounded-xl transition-colors text-gray-400 hover:text-gray-900 shadow-sm"
                >
                  <X size={24} />
                </button>
              </div>

              {editingUser && (
                <form onSubmit={handleUpdateUser} className="space-y-8">
                  <div className="space-y-6">
                    <div>
                      <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">Nom Complet</label>
                      <input 
                        type="text" value={editingUser.fullName} 
                        onChange={e => setEditingUser({...editingUser, fullName: e.target.value})}
                        className="w-full px-6 py-4 bg-white rounded-2xl outline-none focus:ring-2 ring-indigo-100 font-bold shadow-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">Téléphone</label>
                      <input 
                        type="text" value={editingUser.phone || ''} 
                        onChange={e => setEditingUser({...editingUser, phone: e.target.value})}
                        className="w-full px-6 py-4 bg-white rounded-2xl outline-none focus:ring-2 ring-indigo-100 font-bold shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-400 mb-2">Rôles de l'utilisateur</label>
                    <div className="flex flex-wrap gap-3">
                      {['ADMIN', 'CLIENT', 'VENDOR'].map(role => {
                        const isSelected = editingUser.roles?.some(r => {
                          const roleName = typeof r === 'string' ? r : (r.name || r);
                          return roleName === role || roleName === `ROLE_${role}`;
                        });
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => {
                              const currentRoles = editingUser.roles || [];
                              let newRoles;
                              if (isSelected) {
                                newRoles = currentRoles.filter(r => {
                                  const roleName = typeof r === 'string' ? r : (r.name || r);
                                  return roleName !== role && roleName !== `ROLE_${role}`;
                                });
                              } else {
                                newRoles = [...currentRoles, role];
                              }
                              setEditingUser({...editingUser, roles: newRoles});
                            }}
                            className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                              isSelected 
                                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                                : 'bg-white text-gray-400 hover:bg-gray-100 border border-gray-100'
                            }`}
                          >
                            {t(`roles.${role.toLowerCase()}`)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-10">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="checkbox" checked={editingUser.active !== false} 
                        onChange={e => setEditingUser({...editingUser, active: e.target.checked})}
                        className="w-5 h-5 rounded-lg border-gray-300 text-indigo-600"
                      />
                      <span className="font-bold text-gray-700">Compte Actif</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="checkbox" checked={editingUser.verified} 
                        onChange={e => setEditingUser({...editingUser, verified: e.target.checked})}
                        className="w-5 h-5 rounded-lg border-gray-300 text-emerald-600"
                      />
                      <span className="font-bold text-gray-700">Vérifié</span>
                    </label>
                  </div>

                  <button type="submit" className="w-full py-5 bg-gray-900 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-xl">
                    Enregistrer les modifications
                  </button>
                </form>
              )}

              {userHistory && (
                <div className="space-y-4">
                  {userHistory.bookings.length > 0 ? userHistory.bookings.map(b => (
                    <div key={b.id} className="p-6 bg-white rounded-2xl border border-gray-100 flex justify-between items-center shadow-sm">
                      <div>
                        <p className="font-black text-gray-900">{b.eventName || 'Événement'}</p>
                        <p className="text-sm text-gray-500 font-medium">{new Date(b.bookingDate).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-gray-900">{b.totalAmount}€</p>
                        <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg ${b.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                          {b.status}
                        </span>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                      <History size={48} className="mx-auto text-gray-300 mb-4" />
                      <p className="text-gray-400 font-bold">Aucune réservation trouvée</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminUsers;
