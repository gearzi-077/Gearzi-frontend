import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Check, X, Loader2, AlertCircle, Tag, Store, Layers } from 'lucide-react';
import { categoryService, brandService, shopService, getApiError } from '../../api/services';

const inputClass = 'w-full bg-[#000000] border border-[#ffffff]/10 rounded-xl px-4 py-2.5 text-white text-sm font-medium placeholder-[#ffffff]/20 focus:outline-none focus:border-[#00DF81]/50 transition-colors';
const labelClass = 'block text-[10px] font-black text-[#ffffff]/40 uppercase tracking-wider mb-1.5';

const fetchCatalog = () => Promise.all([categoryService.getAll(), brandService.getAll(), shopService.getAll()]);

// ─────────────────────────────────────────
// Categories / brands: simple name lists
// ─────────────────────────────────────────
const NameList = ({ title, icon: Icon, items, service, onChanged, onError }) => {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
      onChanged();
      return true;
    } catch (err) {
      onError(getApiError(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (await run(() => service.create({ name: newName.trim() }))) setNewName('');
  };

  const save = async (id) => {
    if (!editName.trim()) return;
    if (await run(() => service.update(id, { name: editName.trim() }))) setEditingId(null);
  };

  const remove = (item) => {
    if (window.confirm(`Delete "${item.name}"? This only works if no products use it.`)) {
      run(() => service.delete(item.id));
    }
  };

  return (
    <section className="bg-[#121212] border border-[#ffffff]/10 rounded-2xl p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-lg font-black text-white mb-4">
        <Icon size={18} className="text-[#00DF81]" /> {title}
        <span className="text-[#ffffff]/30 text-sm font-bold">({items.length})</span>
      </h2>

      <form onSubmit={add} className="flex gap-2 mb-4">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={`New ${title.toLowerCase().replace(/s$/, '').replace(/ie$/, 'y')}...`}
          aria-label={`New ${title}`}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={busy || !newName.trim()}
          aria-label={`Add ${title}`}
          className="shrink-0 px-4 rounded-xl bg-[#00DF81] text-black font-black disabled:opacity-40"
        >
          <Plus size={18} />
        </button>
      </form>

      <ul className="divide-y divide-[#ffffff]/5">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 py-2">
            {editingId === item.id ? (
              <>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  aria-label={`Rename ${item.name}`}
                  className={inputClass}
                  autoFocus
                />
                <button onClick={() => save(item.id)} disabled={busy} aria-label="Save" className="p-2.5 text-[#00DF81]"><Check size={16} /></button>
                <button onClick={() => setEditingId(null)} aria-label="Cancel" className="p-2.5 text-[#ffffff]/50"><X size={16} /></button>
              </>
            ) : (
              <>
                <span className="flex-1 text-sm font-medium text-white truncate">{item.name}</span>
                <button
                  onClick={() => { setEditingId(item.id); setEditName(item.name); }}
                  aria-label={`Rename ${item.name}`}
                  className="p-2.5 text-[#ffffff]/50 hover:text-white"
                >
                  <Pencil size={14} />
                </button>
                <button onClick={() => remove(item)} disabled={busy} aria-label={`Delete ${item.name}`} className="p-2.5 text-[#ffffff]/30 hover:text-red-400">
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

// ─────────────────────────────────────────
// Shops: pickup locations shown on rental details
// ─────────────────────────────────────────
const emptyShop = { name: '', owner_name: '', phone: '', location: '', email: '' };

const ShopForm = ({ initial, onSubmit, onCancel, busy }) => {
  const [form, setForm] = useState({ ...emptyShop, ...initial, email: initial?.email || '' });
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    onSubmit({ ...form, email: form.email.trim() || null });
  };
  return (
    <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#000000]/40 border border-[#ffffff]/5 rounded-xl p-3">
      <div><label className={labelClass}>Shop name *</label><input name="name" required value={form.name} onChange={set} className={inputClass} /></div>
      <div><label className={labelClass}>Location *</label><input name="location" required value={form.location} onChange={set} className={inputClass} /></div>
      <div><label className={labelClass}>Owner / manager *</label><input name="owner_name" required value={form.owner_name} onChange={set} autoComplete="name" className={inputClass} /></div>
      <div><label className={labelClass}>Phone *</label><input name="phone" type="tel" inputMode="tel" required value={form.phone} onChange={set} placeholder="+91XXXXXXXXXX" className={inputClass} /></div>
      <div className="sm:col-span-2"><label className={labelClass}>Email</label><input name="email" type="email" inputMode="email" autoCapitalize="none" value={form.email} onChange={set} className={inputClass} /></div>
      <div className="sm:col-span-2 flex gap-3">
        <button type="button" onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-[#ffffff]/10 text-white font-bold text-sm">Cancel</button>
        <button type="submit" disabled={busy} className="flex-1 py-2.5 rounded-xl bg-[#00DF81] text-black font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save shop
        </button>
      </div>
    </form>
  );
};

const ShopList = ({ shops, onChanged, onError }) => {
  const [mode, setMode] = useState(null); // null | 'new' | shop id
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
      setMode(null);
      onChanged();
    } catch (err) {
      onError(getApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-[#121212] border border-[#ffffff]/10 rounded-2xl p-4 sm:p-5 lg:col-span-2">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="flex items-center gap-2 text-lg font-black text-white">
          <Store size={18} className="text-[#00DF81]" /> Shops
          <span className="text-[#ffffff]/30 text-sm font-bold">({shops.length})</span>
        </h2>
        {mode !== 'new' && (
          <button onClick={() => setMode('new')} className="flex items-center gap-1.5 text-sm font-bold text-[#00DF81] px-3 py-2">
            <Plus size={16} /> Add shop
          </button>
        )}
      </div>

      {mode === 'new' && (
        <div className="mb-4">
          <ShopForm onSubmit={(data) => run(() => shopService.create(data))} onCancel={() => setMode(null)} busy={busy} />
        </div>
      )}

      <ul className="space-y-3">
        {shops.map((shop) => (
          <li key={shop.id}>
            {mode === shop.id ? (
              <ShopForm
                initial={shop}
                onSubmit={(data) => run(() => shopService.update(shop.id, { ...data, is_active: shop.is_active }))}
                onCancel={() => setMode(null)}
                busy={busy}
              />
            ) : (
              <div className="flex items-start gap-3 bg-[#000000]/40 border border-[#ffffff]/5 rounded-xl p-3">
                <div className="flex-1 min-w-0 text-sm">
                  <p className="font-bold text-white">{shop.name}</p>
                  <p className="text-[#ffffff]/60">{shop.location} · {shop.owner_name}</p>
                  <p className="text-[#ffffff]/60">{shop.phone}{shop.email ? ` · ${shop.email}` : ''}</p>
                </div>
                <button onClick={() => setMode(shop.id)} aria-label={`Edit ${shop.name}`} className="p-2.5 text-[#ffffff]/50 hover:text-white">
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => window.confirm(`Delete ${shop.name}? This only works if no products are listed under it.`) && run(() => shopService.delete(shop.id))}
                  aria-label={`Delete ${shop.name}`}
                  className="p-2.5 text-[#ffffff]/30 hover:text-red-400"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

const Catalog = () => {
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [shops, setShops] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const applyData = useCallback(([c, b, s]) => {
    setCategories(c);
    setBrands(b);
    setShops(s);
  }, []);

  const reload = () => {
    setError(null);
    fetchCatalog().then(applyData, (err) => setError(getApiError(err)));
  };

  useEffect(() => {
    let active = true;
    fetchCatalog()
      .then((data) => active && applyData(data), (err) => active && setError(getApiError(err)))
      .finally(() => active && setIsLoading(false));
    return () => { active = false; };
  }, [applyData]);

  return (
    <div className="bg-[#000000] text-white min-h-full shrink-0 p-4 sm:p-6 lg:p-10">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">Catalog setup</h1>
        <p className="text-[#ffffff]/40 font-medium mt-1">Categories, brands and shops used when adding gear.</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-6 text-red-400 text-sm font-medium">
          <AlertCircle size={16} className="shrink-0" /> {error}
          <button onClick={() => setError(null)} aria-label="Dismiss" className="ml-auto p-1"><X size={14} /></button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-[#00DF81]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <NameList title="Categories" icon={Layers} items={categories} service={categoryService} onChanged={reload} onError={setError} />
          <NameList title="Brands" icon={Tag} items={brands} service={brandService} onChanged={reload} onError={setError} />
          <ShopList shops={shops} onChanged={reload} onError={setError} />
        </div>
      )}
    </div>
  );
};

export default Catalog;
