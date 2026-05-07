import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../api/api';
import { Sparkles, ArrowLeft, Search, Plus, X, Check, Edit2, ExternalLink } from 'lucide-react';

const AdminVendors = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingServiceTo, setAddingServiceTo] = useState(null);
  const [newService, setNewService] = useState({ name: '', price: '', description: '', priceType: 'fixed' });

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/vendors');
      setVendors(res.data || []);
    } catch (error) {
      console.error('Error fetching vendors', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/admin/vendors/${addingServiceTo.id}/services`, newService);
      setVendors(vendors.map(v => 
        v.id === addingServiceTo.id ? { ...v, services: [...(v.services || []), res.data] } : v
      ));
      setAddingServiceTo(null);
      setNewService({ name: '', price: '', description: '', priceType: 'fixed' });
      alert('Service ajouté avec succès');
    } catch (error) {
      alert('Échec de l\'ajout du service');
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
        <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tighter">Gestion des Prestataires</h1>
        <p className="text-gray-500 font-medium mt-2">Gérez les profils et les services de vos partenaires.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Liste des prestataires */}
        <div className={`lg:col-span-${addingServiceTo ? '7' : '12'} space-y-8 transition-all duration-500`}>
          {vendors.length > 0 ? vendors.map(v => (
            <div key={v.id} className="p-10 bg-white rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
              <div className="flex flex-col md:flex-row justify-between items-start gap-6 mb-10">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-purple-100 rounded-3xl flex items-center justify-center text-purple-600 font-black text-2xl group-hover:scale-110 transition-transform">
                    {v.businessName?.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-2xl font-black text-gray-900">{v.businessName}</h4>
                    <div className="flex flex-wrap gap-3 mt-2">
                       <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-lg text-[10px] font-black uppercase tracking-widest">{v.category}</span>
                       <span className="px-3 py-1 bg-gray-50 text-gray-500 rounded-lg text-[10px] font-black uppercase tracking-widest">{v.location}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => navigate(`/vendor-admin/${v.userId}`)}
                    className="px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-emerald-100 hover:bg-gray-900 transition-all flex items-center gap-2"
                  >
                    <ExternalLink size={18} /> Voir Profil
                  </button>
                  <button 
                    onClick={() => setAddingServiceTo(v)}
                    className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-gray-900 transition-all flex items-center gap-2"
                  >
                    <Plus size={18} /> Ajouter un Service
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <h5 className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] mb-4">Services Actifs</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                   {v.services && v.services.length > 0 ? v.services.map(s => (
                     <div key={s.id} className="p-6 bg-gray-50 rounded-2xl border border-transparent hover:border-indigo-100 hover:bg-white transition-all shadow-sm">
                        <div className="flex justify-between items-start mb-2">
                           <p className="font-black text-gray-900">{s.name}</p>
                           {!s.active && <span className="bg-red-50 text-red-600 text-[8px] px-2 py-1 rounded-md font-black">INACTIF</span>}
                        </div>
                        <p className="text-lg font-black text-indigo-600">{s.price}€ <span className="text-[10px] text-gray-400 font-bold">/ {s.priceType}</span></p>
                        {s.description && <p className="text-xs text-gray-500 mt-2 line-clamp-2">{s.description}</p>}
                     </div>
                   )) : (
                     <p className="text-sm text-gray-400 italic">Aucun service enregistré pour ce prestataire.</p>
                   )}
                </div>
              </div>
            </div>
          )) : (
            <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-gray-200">
               <Sparkles size={48} className="mx-auto text-gray-300 mb-4" />
               <p className="text-gray-400 font-bold">Aucun prestataire trouvé</p>
            </div>
          )}
        </div>

        {/* Side Panel Form - No Modal */}
        {addingServiceTo && (
          <div className="lg:col-span-5">
            <div className="bg-white rounded-[2.5rem] shadow-2xl border border-indigo-50 p-10 sticky top-28">
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-2xl font-black text-gray-900 italic leading-tight">Nouveau Service pour<br/>{addingServiceTo.businessName}</h3>
                <button onClick={() => setAddingServiceTo(null)} className="p-2 hover:bg-gray-50 rounded-xl transition-colors text-gray-400">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddService} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Nom du Service</label>
                  <input 
                    type="text" required
                    value={newService.name} 
                    onChange={e => setNewService({...newService, name: e.target.value})}
                    className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold focus:ring-2 ring-indigo-100 outline-none"
                    placeholder="ex: Menu Gastronomique"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Prix (€)</label>
                    <input 
                      type="number" required
                      value={newService.price} 
                      onChange={e => setNewService({...newService, price: e.target.value})}
                      className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold focus:ring-2 ring-indigo-100 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Type de Prix</label>
                    <select 
                      value={newService.priceType}
                      onChange={e => setNewService({...newService, priceType: e.target.value})}
                      className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold focus:ring-2 ring-indigo-100 outline-none"
                    >
                      <option value="fixed">Fixe</option>
                      <option value="per_person">Par Personne</option>
                      <option value="per_hour">Par Heure</option>
                      <option value="per_event">Par Événement</option>
                      <option value="per_item">Par Article</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Description</label>
                  <textarea 
                    value={newService.description} 
                    onChange={e => setNewService({...newService, description: e.target.value})}
                    className="w-full px-6 py-4 bg-gray-50 rounded-2xl font-bold h-32 resize-none focus:ring-2 ring-indigo-100 outline-none"
                    placeholder="Détails de la prestation..."
                  />
                </div>

                <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-gray-900 transition-all shadow-xl shadow-indigo-100">
                  Enregistrer le Service
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminVendors;
