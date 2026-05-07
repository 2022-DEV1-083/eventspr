import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../api/api';
import { Package, ArrowLeft, Edit2, X, Plus } from 'lucide-react';

const AdminPackages = () => {
  const navigate = useNavigate();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPackage, setEditingPackage] = useState(null);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/packages');
      setPackages(res.data || []);
    } catch (error) {
      console.error('Error fetching packages', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePackage = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/admin/packages/${editingPackage.id}`, {
        name: editingPackage.name,
        tier: editingPackage.tier,
        totalPrice: editingPackage.totalPrice,
        discountPercent: editingPackage.discountPercent,
        finalPrice: editingPackage.totalPrice * (1 - (editingPackage.discountPercent || 0) / 100),
        status: editingPackage.status
      });
      setPackages(packages.map(p => p.id === editingPackage.id ? res.data : p));
      setEditingPackage(null);
      alert('Package mis à jour avec succès');
    } catch (error) {
      alert('Échec de la mise à jour du package');
    }
  };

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
        <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tighter">Gestion des Packages</h1>
        <p className="text-gray-500 font-medium mt-2">Configurez les offres groupées pour les événements.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className={`lg:col-span-${editingPackage ? '7' : '12'} grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-500`}>
          {packages.length > 0 ? packages.map(pkg => (
            <div key={pkg.id} className="p-8 bg-white rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <h4 className="text-xl font-black text-gray-900">{pkg.name}</h4>
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg mt-2 inline-block">
                      {pkg.tier}
                    </span>
                  </div>
                  <button 
                    onClick={() => setEditingPackage(pkg)}
                    className="p-3 bg-gray-50 text-gray-400 rounded-xl hover:bg-gray-900 hover:text-white transition-all"
                  >
                    <Edit2 size={18} />
                  </button>
               </div>
               
               <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-1">Prix Final</p>
                    <p className="text-3xl font-black text-gray-900 tracking-tighter">{pkg.finalPrice}€</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400 line-through font-bold">{pkg.totalPrice}€</p>
                    <p className="text-sm text-emerald-600 font-black">-{pkg.discountPercent}%</p>
                  </div>
               </div>
            </div>
          )) : (
            <div className="col-span-full text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-gray-200">
               <Package size={48} className="mx-auto text-gray-300 mb-4" />
               <p className="text-gray-400 font-bold">Aucun package configuré</p>
            </div>
          )}
        </div>

        {editingPackage && (
          <div className="lg:col-span-5">
            <div className="bg-white rounded-[2.5rem] shadow-2xl border border-indigo-50 p-10 sticky top-28">
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black text-gray-900 italic">Modifier Package</h3>
                <button onClick={() => setEditingPackage(null)} className="p-2 hover:bg-gray-50 rounded-xl transition-colors text-gray-400">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleUpdatePackage} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Nom du Package</label>
                  <input 
                    type="text" value={editingPackage.name} 
                    onChange={e => setEditingPackage({...editingPackage, name: e.target.value})}
                    className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold focus:ring-2 ring-indigo-100 outline-none"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Prix Total (€)</label>
                    <input 
                      type="number" value={editingPackage.totalPrice} 
                      onChange={e => setEditingPackage({...editingPackage, totalPrice: parseFloat(e.target.value)})}
                      className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold focus:ring-2 ring-indigo-100 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Remise (%)</label>
                    <input 
                      type="number" value={editingPackage.discountPercent} 
                      onChange={e => setEditingPackage({...editingPackage, discountPercent: parseFloat(e.target.value)})}
                      className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold focus:ring-2 ring-indigo-100 outline-none"
                    />
                  </div>
                </div>

                <div>
                   <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Tier</label>
                   <select 
                      value={editingPackage.tier}
                      onChange={e => setEditingPackage({...editingPackage, tier: e.target.value})}
                      className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold focus:ring-2 ring-indigo-100 outline-none"
                   >
                      <option value="ESSENTIAL">ESSENTIAL</option>
                      <option value="SILVER">SILVER</option>
                      <option value="GOLD">GOLD</option>
                      <option value="LUXURY">LUXURY</option>
                   </select>
                </div>

                <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-gray-900 transition-all shadow-xl shadow-indigo-100">
                  Mettre à jour le Package
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPackages;
