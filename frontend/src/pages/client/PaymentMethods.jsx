import { useContext, useEffect, useState } from 'react';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';

const emptyForm = { type: 'card', label: '', detailsMasked: '', isDefault: false };

const PaymentMethods = () => {
  const { user } = useContext(AuthContext);
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    try {
      const res = await api.get(`/clients/${user.id}/payment-methods`);
      setMethods(res.data);
    } catch (e) {
      console.error('Failed to load payment methods', e);
      alert('Erreur de chargement des moyens de paiement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user?.id) load(); }, [user]);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const reset = () => { setForm(emptyForm); setEditingId(null); };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editingId) {
        const res = await api.put(`/clients/${user.id}/payment-methods/${editingId}`, form);
        setMethods(methods.map(m => m.id === editingId ? res.data : m));
      } else {
        const res = await api.post(`/clients/${user.id}/payment-methods`, form);
        setMethods([res.data, ...methods]);
      }
      reset();
    } catch (e) {
      console.error('Failed to save method', e);
      alert('Échec de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id) => {
    if (!confirm('Supprimer ce moyen de paiement ?')) return;
    try {
      await api.delete(`/clients/${user.id}/payment-methods/${id}`);
      setMethods(methods.filter(m => m.id !== id));
    } catch (e) {
      console.error('Failed to delete method', e);
      alert('Échec de la suppression');
    }
  };

  const makeDefault = async (id) => {
    try {
      const method = methods.find(m => m.id === id);
      const res = await api.put(`/clients/${user.id}/payment-methods/${id}`, { ...method, isDefault: true });
      // refresh all to reflect only one default
      await load();
    } catch (e) {
      console.error('Failed to set default', e);
      alert('Échec de l\'opération');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-20 px-6 md:px-12 text-left">
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8">
          <h2 className="text-2xl font-black text-gray-900 mb-6">Ajouter / Modifier</h2>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Type</label>
              <select name="type" value={form.type} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200">
                <option value="card">Carte</option>
                <option value="bank_transfer">Virement</option>
                <option value="cash">Espèces</option>
                <option value="paypal">PayPal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Label</label>
              <input name="label" value={form.label} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200" placeholder="Visa **** 4242" />
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Détails masqués</label>
              <input name="detailsMasked" value={form.detailsMasked} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200" placeholder="**** **** **** 4242" />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-bold text-gray-600">
              <input type="checkbox" name="isDefault" checked={form.isDefault} onChange={onChange} /> Définir par défaut
            </label>
            <div className="flex items-center gap-3">
              <button disabled={saving} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-black text-xs uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60">
                {editingId ? (saving ? 'Mise à jour...' : 'Mettre à jour') : (saving ? 'Ajout...' : 'Ajouter')}
              </button>
              {editingId && (
                <button type="button" onClick={reset} className="px-4 py-3 rounded-xl bg-gray-100 text-gray-700 font-black text-xs uppercase tracking-widest hover:bg-gray-200">
                  Annuler
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8">
          <h2 className="text-2xl font-black text-gray-900 mb-6">Mes moyens de paiement</h2>
          {methods.length === 0 && <p className="text-gray-500">Aucun moyen de paiement.</p>}
          <div className="space-y-3">
            {methods.map(m => (
              <div key={m.id} className={`p-4 rounded-2xl border ${m.isDefault ? 'border-emerald-200 bg-emerald-50' : 'border-gray-100 bg-gray-50'} flex items-center justify-between`}>
                <div>
                  <div className="text-sm font-black text-gray-900">{m.label || m.type}</div>
                  <div className="text-xs font-bold text-gray-500">{m.detailsMasked}</div>
                  {m.isDefault && <div className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Par défaut</div>}
                </div>
                <div className="flex gap-2">
                  {!m.isDefault && (
                    <button onClick={() => makeDefault(m.id)} className="text-[10px] font-black uppercase tracking-widest bg-white text-emerald-600 px-3 py-2 rounded-xl border border-emerald-200 hover:bg-emerald-600 hover:text-white transition-all">
                      Par défaut
                    </button>
                  )}
                  <button onClick={() => { setEditingId(m.id); setForm({ type: m.type, label: m.label || '', detailsMasked: m.detailsMasked || '', isDefault: m.isDefault }); }} className="text-[10px] font-black uppercase tracking-widest bg-white text-indigo-600 px-3 py-2 rounded-xl border border-indigo-200 hover:bg-indigo-600 hover:text-white transition-all">
                    Modifier
                  </button>
                  <button onClick={() => onDelete(m.id)} className="text-[10px] font-black uppercase tracking-widest bg-white text-red-600 px-3 py-2 rounded-xl border border-red-200 hover:bg-red-600 hover:text-white transition-all">
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentMethods;
