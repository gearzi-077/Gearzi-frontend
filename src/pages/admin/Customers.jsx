import { useState, useEffect, useCallback } from 'react';
import {
  Search, Loader2, RefreshCw, ChevronDown, ChevronUp, Phone, Mail,
  UserX, UserCheck, AlertCircle, Users,
} from 'lucide-react';
import { userService, productService, getApiError } from '../../api/services';

const STATUS_STYLES = {
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  approved: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  completed: 'bg-[#00DF81]/10 text-[#00DF81] border-[#00DF81]/20',
  rejected: 'bg-red-500/10 text-red-400 border-red-500/20',
  cancelled: 'bg-[#ffffff]/5 text-[#ffffff]/40 border-[#ffffff]/10',
};

const formatDate = (value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  value ? new Date(value).toLocaleDateString('en-IN', opts) : '—';

const fetchCustomersData = () => Promise.all([userService.getCustomers(), productService.getAll()]);

const CustomerCard = ({ customer, productMap, onToggleActive, isUpdating }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rentals, setRentals] = useState(null);
  const [rentalsError, setRentalsError] = useState(null);

  const toggleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && rentals === null) {
      userService.getRentals(customer.id)
        .then(setRentals, (err) => setRentalsError(getApiError(err)));
    }
  };

  return (
    <div className={`bg-[#121212] border rounded-2xl overflow-hidden transition-colors ${customer.is_active ? 'border-[#ffffff]/10' : 'border-red-500/20 opacity-80'}`}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={isOpen}
        className="w-full text-left p-4 sm:p-5 flex items-start gap-4"
      >
        <div className="w-11 h-11 shrink-0 rounded-xl bg-[#00DF81]/10 border border-[#00DF81]/20 flex items-center justify-center text-[#00DF81] font-black uppercase">
          {customer.name?.[0] || '?'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-white truncate">{customer.name}</p>
            {!customer.is_active && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-red-500/10 text-red-400 border border-red-500/20">
                Deactivated
              </span>
            )}
          </div>
          <div className="mt-1 space-y-0.5 text-sm text-[#ffffff]/60">
            {customer.phone && <p className="flex items-center gap-1.5 truncate"><Phone size={13} className="shrink-0" /> {customer.phone}</p>}
            {customer.email && <p className="flex items-center gap-1.5 truncate"><Mail size={13} className="shrink-0" /> {customer.email}</p>}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xl font-black text-white">{customer.rental_count}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffffff]/40">Rentals</p>
        </div>
        <div className="text-[#ffffff]/40 self-center">
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-[#ffffff]/5 bg-[#000000]/40 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-[#121212] border border-[#ffffff]/5 rounded-xl p-3">
              <p className="text-[10px] text-[#ffffff]/40 font-bold uppercase tracking-wider mb-1">Joined</p>
              <p className="font-bold text-white">{formatDate(customer.created_at)}</p>
            </div>
            <div className="bg-[#121212] border border-[#ffffff]/5 rounded-xl p-3">
              <p className="text-[10px] text-[#ffffff]/40 font-bold uppercase tracking-wider mb-1">Last request</p>
              <p className="font-bold text-white">{formatDate(customer.last_rental_at)}</p>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-black text-[#ffffff]/30 uppercase tracking-widest mb-2">Rental history</p>
            {rentalsError ? (
              <p className="text-red-400 text-sm">{rentalsError}</p>
            ) : rentals === null ? (
              <Loader2 size={18} className="animate-spin text-[#00DF81]" />
            ) : rentals.length === 0 ? (
              <p className="text-[#ffffff]/40 text-sm">No rental requests yet.</p>
            ) : (
              <ul className="space-y-2">
                {rentals.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 bg-[#121212] border border-[#ffffff]/5 rounded-xl p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {productMap[r.product_id]?.name || `Product #${r.product_id}`}
                      </p>
                      <p className="text-xs text-[#ffffff]/50">
                        ORD-{String(r.id).padStart(3, '0')} · {formatDate(r.start_date, { day: 'numeric', month: 'short' })} – {formatDate(r.end_date, { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                    <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg border capitalize ${STATUS_STYLES[r.status] || STATUS_STYLES.pending}`}>
                      {r.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {customer.phone && (
              <a
                href={`https://wa.me/${customer.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-[#00DF81]/10 text-[#00DF81] border border-[#00DF81]/20 font-bold text-sm py-3 rounded-xl"
              >
                <Phone size={15} /> WhatsApp
              </a>
            )}
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onToggleActive(customer)}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 font-bold text-sm py-3 rounded-xl border transition-colors disabled:opacity-50 ${
                customer.is_active
                  ? 'bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20'
                  : 'bg-[#ffffff]/5 text-white border-[#ffffff]/10 hover:bg-[#ffffff]/10'
              }`}
            >
              {isUpdating ? <Loader2 size={15} className="animate-spin" /> : customer.is_active ? <UserX size={15} /> : <UserCheck size={15} />}
              {customer.is_active ? 'Deactivate account' : 'Reactivate account'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [productMap, setProductMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const applyData = useCallback(([users, products]) => {
    setCustomers(users);
    setProductMap(Object.fromEntries(products.map((p) => [p.id, p])));
    setError(null);
  }, []);

  const refresh = () => {
    setIsLoading(true);
    fetchCustomersData()
      .then(applyData, (err) => setError(getApiError(err)))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetchCustomersData()
      .then((data) => active && applyData(data), (err) => active && setError(getApiError(err)))
      .finally(() => active && setIsLoading(false));
    return () => { active = false; };
  }, [applyData]);

  const handleToggleActive = async (customer) => {
    const action = customer.is_active ? 'deactivate' : 'reactivate';
    const warning = customer.is_active
      ? `Deactivate ${customer.name}? They will be signed out and won't be able to log in or send rental requests.`
      : `Reactivate ${customer.name}?`;
    if (!window.confirm(warning)) return;
    setUpdatingId(customer.id);
    try {
      const updated = await userService.setActive(customer.id, !customer.is_active);
      setCustomers((list) => list.map((c) => (c.id === customer.id ? { ...c, is_active: updated.is_active } : c)));
    } catch (err) {
      setError(`Could not ${action} account: ${getApiError(err)}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const term = search.trim().toLowerCase();
  const filtered = customers.filter((c) =>
    !term ||
    c.name?.toLowerCase().includes(term) ||
    c.email?.toLowerCase().includes(term) ||
    c.phone?.includes(term)
  );
  const activeCount = customers.filter((c) => c.is_active).length;

  return (
    <div className="bg-[#000000] text-white min-h-full shrink-0 p-4 sm:p-6 lg:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">Customers</h1>
          <p className="text-[#ffffff]/40 font-medium mt-1">
            {customers.length} registered · {activeCount} active
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={isLoading}
          className="flex items-center gap-2 bg-[#ffffff]/5 hover:bg-[#ffffff]/10 border border-[#ffffff]/10 text-white font-bold text-sm px-4 py-2.5 rounded-xl transition-colors"
        >
          <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-6 text-red-400 text-sm font-medium">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </div>
      )}

      <div className="relative mb-6 max-w-md">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#ffffff]/30" />
        <input
          type="search"
          enterKeyHint="search"
          autoCorrect="off"
          aria-label="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone or email..."
          className="w-full bg-[#121212] border border-[#ffffff]/10 rounded-xl pl-10 pr-4 py-3 text-white text-sm placeholder-[#ffffff]/20 focus:outline-none focus:border-[#00DF81]/50 transition-colors"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-[#00DF81]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-[#121212] border border-[#ffffff]/10 rounded-2xl">
          <Users size={32} className="text-[#ffffff]/20 mb-3" />
          <p className="text-[#ffffff]/40 text-sm">
            {search ? 'No customers match your search.' : 'No customers have signed up yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4">
          {filtered.map((customer) => (
            <CustomerCard
              key={customer.id}
              customer={customer}
              productMap={productMap}
              onToggleActive={handleToggleActive}
              isUpdating={updatingId === customer.id}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Customers;
