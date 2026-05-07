import { useContext, useEffect, useState } from 'react';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';

const ClientProfile = () => {
  const { user, logout } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/clients/${user.id}`);
        setProfile(res.data);
      } catch (e) {
        console.error('Failed to load profile', e);
        alert('Erreur de chargement du profil');
      } finally {
        setLoading(false);
      }
    };
    if (user?.id) load();
  }, [user]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const body = {
        fullName: profile.fullName,
        phone: profile.phone || '',
        avatarUrl: profile.avatarUrl || ''
      };
      const res = await api.put(`/clients/${user.id}`, body);
      setProfile(res.data);
      alert('Profil mis à jour');
    } catch (e) {
      console.error('Failed to save profile', e);
      alert('Échec de la mise à jour');
    } finally {
      setSaving(false);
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
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-gray-100 shadow-sm p-8 md:p-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-black tracking-tight text-gray-900">Mon Profil</h1>
          <button onClick={logout} className="text-xs font-black uppercase tracking-widest text-red-500 hover:text-red-600">Se déconnecter</button>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Nom complet</label>
            <input name="fullName" value={profile?.fullName || ''} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Téléphone</label>
            <input name="phone" value={profile?.phone || ''} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Avatar URL</label>
            <input name="avatarUrl" value={profile?.avatarUrl || ''} onChange={onChange} className="w-full px-4 py-3 rounded-xl border border-gray-2 00 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div className="flex items-center gap-3">
            <button disabled={saving} className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-black text-xs uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60">
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClientProfile;
