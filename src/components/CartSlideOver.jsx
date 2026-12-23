import { useEffect, useState } from 'react';
import { X, Trash2, Minus, Plus, ShoppingCart, ArrowRight, Check, Loader2, AlertCircle, MapPin, LocateFixed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/cart';
import { useAuth } from '../context/AuthContext';
import { rentalService, getApiError } from '../api/services';
import useBodyScrollLock from '../hooks/useBodyScrollLock';
import { optimizeImage, hideOnError } from '../utils/image';

// Send the calendar day the user picked, not its UTC equivalent
// (toISOString() turns local midnight in IST into the previous day).
const toLocalDateTime = (date) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T00:00:00`;
};

const CartSlideOver = ({ isOpen, onClose, onLoginClick }) => {
  const { cartItems, updateDays, removeFromCart, clearCart, startDate, endDate } = useCart();
  const { user } = useAuth();

  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [locationText, setLocationText] = useState('');
  const [coords, setCoords] = useState(null); // { lat, lng, accuracy }
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState(null);

  // Ask the browser for the customer's GPS position (needs HTTPS + permission)
  const handleUseMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Location is not supported on this device — please type your area instead.');
      return;
    }
    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
        });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setGeoMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. You can allow it in your browser settings, or just type your area.'
            : 'Could not get your location — please type your area instead.'
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  // Pricing
  const subtotal = cartItems.reduce((acc, item) => acc + item.dailyRate * item.days, 0);

  // Close on ESC
  useEffect(() => {
    const handleEsc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // Lock body scroll (iOS-safe)
  useBodyScrollLock(isOpen);

  // Reset submit state when the cart closes (adjusting state during render,
  // per https://react.dev/learn/you-might-not-need-an-effect)
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) {
      setSubmitError(null);
      setSubmitSuccess(false);
    }
  }

  const formatDate = (date) => {
    if (!date) return '—';
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const handleCheckoutAction = async () => {
    if (!agreedToTerms) return;

    if (!user) {
      onLoginClick();
      return;
    }

    if (!startDate || !endDate) {
      setSubmitError('Please select rental dates from the header calendar first.');
      return;
    }

    // Phone — use user.phone, fallback to manually entered phone
    const phone = user.phone || checkoutPhone;
    if (!phone) {
      setSubmitError('Please enter your WhatsApp number to continue.');
      return;
    }

    const location = locationText.trim();
    if (location.length < 3) {
      setSubmitError('Please enter your area / location so we can arrange the nearest pickup.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const promises = cartItems.map((item) =>
        rentalService.create({
          product_id: item.id,
          customer_phone: phone,
          start_date: toLocalDateTime(startDate),
          end_date: toLocalDateTime(endDate),
          customer_location: location,
          customer_latitude: coords?.lat ?? null,
          customer_longitude: coords?.lng ?? null,
          notes: `Rental request for ${item.title}. Duration: ${item.days} day(s).`,
        })
      );

      await Promise.all(promises);
      setSubmitSuccess(true);
      clearCart();

      setTimeout(() => {
        setSubmitSuccess(false);
        onClose();
      }, 3000);

    } catch (err) {
      setSubmitError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-[#000000]/70 backdrop-blur-sm z-[998] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 h-[100dvh] z-[999] flex flex-col bg-[#101114] border-l border-[#ffffff]/10 shadow-2xl transform transition-[transform,visibility] duration-[400ms] ease-in-out w-full sm:w-[350px] md:w-[420px] ${
          isOpen ? 'translate-x-0' : 'translate-x-full invisible'
        }`}
      >
        {/* Header */}
        <div className="pt-[calc(env(safe-area-inset-top)+1.25rem)] px-6 pb-5 border-b border-[#ffffff]/10 flex items-center justify-between bg-[#101114] z-10 shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-black text-white tracking-tight">Your Cart</h2>
            <span className="bg-[#00DF81]/10 text-[#00DF81] text-[10px] font-bold px-2 py-1 rounded-md tracking-wider uppercase">
              {cartItems.length} items
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close cart"
            className="text-[#ffffff]/60 hover:text-white p-2.5 bg-[#ffffff]/5 hover:bg-[#ffffff]/10 rounded-full transition-colors"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        {/* Success State */}
        {submitSuccess && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 bg-[#00DF81]/10 rounded-full flex items-center justify-center mb-4 border border-[#00DF81]/30">
              <Check size={32} className="text-[#00DF81]" strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-black text-white mb-2">Request Sent!</h3>
            <p className="text-[#ffffff]/60 text-sm leading-relaxed">
              Your rental request has been submitted. The owner will contact you via WhatsApp shortly.
            </p>
          </div>
        )}

        {/* Cart Items */}
        {!submitSuccess && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 no-scrollbar">
            {cartItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full opacity-60 mt-10">
                <ShoppingCart size={56} className="mb-4 text-[#ffffff]/40" />
                <p className="text-lg font-medium text-white">Your cart is empty.</p>
                <p className="text-sm text-[#ffffff]/60 mt-2">Add some professional gear to get started.</p>
              </div>
            ) : (
              <>
                {/* Rental Date Summary */}
                {startDate && endDate && (
                  <div className="bg-[#00DF81]/5 border border-[#00DF81]/20 rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-[#ffffff]/40 font-bold uppercase tracking-wider mb-1">Rental Period</p>
                      <p className="text-sm font-bold text-white">
                        {formatDate(startDate)} → {formatDate(endDate)}
                      </p>
                    </div>
                    <div className="text-[#00DF81] text-xs font-bold bg-[#00DF81]/10 px-2 py-1 rounded-lg">
                      {Math.ceil((endDate - startDate) / (1000 * 3600 * 24))} days
                    </div>
                  </div>
                )}

                {/* Cart Items */}
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#000000] border border-[#ffffff]/5 p-3 sm:p-4 rounded-2xl flex gap-3 sm:gap-4 hover:border-[#00DF81]/30 transition-colors"
                  >
                    {/* Image */}
                    <div className="w-20 h-20 bg-[#121212] rounded-xl border border-[#ffffff]/5 p-2 flex items-center justify-center shrink-0 overflow-hidden">
                      {item.image_url ? (
                        <img
                          src={optimizeImage(item.image_url, 200)}
                          onError={hideOnError}
                          alt={item.title}
                          className="max-h-full max-w-full object-contain drop-shadow-md"
                        />
                      ) : item.image ? (
                        <img
                          src={optimizeImage(item.image, 200)}
                          onError={hideOnError}
                          alt={item.title}
                          className="max-h-full max-w-full object-contain drop-shadow-md"
                        />
                      ) : (
                        <ShoppingCart size={24} className="text-[#ffffff]/20" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-sm text-white leading-tight line-clamp-2">{item.title}</h3>
                        <p className="text-[10px] text-[#ffffff]/40 font-bold uppercase tracking-wider mt-1">
                          {item.category || 'Gear'}
                        </p>
                      </div>

                      <div className="flex justify-between items-end mt-3">
                        <div className="flex items-center bg-[#121212] border border-[#ffffff]/10 rounded-lg p-0.5">
                          <button
                            onClick={() => updateDays(item.id, -1)}
                            aria-label="Fewer days"
                            className="p-2 text-[#ffffff]/60 hover:text-white transition-colors"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center font-bold text-xs text-white">{item.days}d</span>
                          <button
                            onClick={() => updateDays(item.id, 1)}
                            aria-label="More days"
                            className="p-2 text-[#ffffff]/60 hover:text-white transition-colors"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <div className="text-right flex items-center gap-2">
                          <p className="text-[#00DF81] font-black text-sm">₹{item.dailyRate * item.days}</p>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.title}`}
                            className="p-2 -mr-2 text-[#ffffff]/30 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* Checkout Section */}
        {!submitSuccess && cartItems.length > 0 && (
          <div className="p-4 sm:p-6 pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:pb-[calc(env(safe-area-inset-bottom)+1.5rem)] border-t border-[#ffffff]/10 bg-[#101114] shrink-0">

            {/* Error */}
            {submitError && (
              <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-4">
                <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                <p className="text-red-400 text-xs font-medium">{submitError}</p>
              </div>
            )}

            {/* Phone input — only shown if user has no phone on file */}
            {user && !user.phone && (
              <div className="mb-4">
                <label className="block text-[10px] font-black text-[#ffffff]/40 uppercase tracking-wider mb-1.5">
                  Your WhatsApp Number
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={checkoutPhone}

                  onChange={(e) => setCheckoutPhone(e.target.value)}
                  placeholder="+91XXXXXXXXXX"
                  className="w-full bg-[#000000] border border-[#ffffff]/10 rounded-xl px-4 py-2.5 text-white text-sm font-medium placeholder-[#ffffff]/20 focus:outline-none focus:border-[#00DF81]/50 transition-colors"
                />
              </div>
            )}

            {/* Customer location — lets the owner arrange the nearest shop */}
            {user && (
              <div className="mb-4">
                <label htmlFor="checkout-location" className="block text-[10px] font-black text-[#ffffff]/40 uppercase tracking-wider mb-1.5">
                  Your Area / Location
                </label>
                <input
                  id="checkout-location"
                  type="text"
                  autoComplete="street-address"
                  maxLength={300}
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="e.g. Kakkanad, Kochi"
                  className="w-full bg-[#000000] border border-[#ffffff]/10 rounded-xl px-4 py-2.5 text-white text-sm font-medium placeholder-[#ffffff]/20 focus:outline-none focus:border-[#00DF81]/50 transition-colors"
                />
                <div className="flex items-center justify-between gap-2 mt-2">
                  {coords ? (
                    <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#00DF81]">
                      <MapPin size={13} /> Location pinned{coords.accuracy ? ` (±${coords.accuracy} m)` : ''}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#ffffff]/40">Optional: share your exact spot</span>
                  )}
                  <button
                    type="button"
                    onClick={coords ? () => setCoords(null) : handleUseMyLocation}
                    disabled={locating}
                    className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-2 rounded-lg bg-[#ffffff]/5 hover:bg-[#ffffff]/10 text-white transition-colors disabled:opacity-50 shrink-0"
                  >
                    {locating ? (
                      <><Loader2 size={13} className="animate-spin" /> Locating…</>
                    ) : coords ? (
                      <>Remove pin</>
                    ) : (
                      <><LocateFixed size={13} /> Use my location</>
                    )}
                  </button>
                </div>
                {geoMessage && (
                  <p className="text-[11px] text-amber-400 mt-1.5">{geoMessage}</p>
                )}
              </div>
            )}

            {/* Totals */}
            <div className="space-y-3 mb-5 text-sm">
              <div className="flex justify-between text-[#ffffff]/70 font-medium">
                <span>Subtotal</span>
                <span className="text-white">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#ffffff]/70 font-medium">
                <span>Delivery</span>
                <span className="text-[#00DF81]">Self Pickup</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-[#ffffff]/10">
                <span className="font-bold text-base text-white">Total</span>
                <span className="text-2xl font-black text-[#00DF81]">₹{subtotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Terms */}
            <label className="flex items-start gap-3 mb-4 cursor-pointer group">
              <div className="relative flex items-center justify-center shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  className="peer appearance-none w-5 h-5 border-2 border-[#ffffff]/20 rounded-md checked:bg-[#00DF81] checked:border-[#00DF81] transition-all cursor-pointer"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                />
                <Check
                  size={14}
                  className="absolute text-[#000000] opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity"
                  strokeWidth={3}
                />
              </div>
              <span className="text-[#ffffff]/60 text-xs font-medium leading-relaxed group-hover:text-[#ffffff]/80 transition-colors">
                I agree to the{' '}
                <Link to="/terms" onClick={onClose} className="text-[#00DF81] hover:underline">
                  Terms and Conditions
                </Link>{' '}
                and acknowledge that ID verification is required.
              </span>
            </label>

            {/* Submit Button */}
            <button
              onClick={handleCheckoutAction}
              disabled={!agreedToTerms || isSubmitting}
              className={`w-full font-black py-4 rounded-xl text-[15px] flex items-center justify-center gap-2 transition-all ${
                agreedToTerms && !isSubmitting
                  ? 'bg-[#00DF81] text-[#000000] hover:bg-[#00DF81]/90 shadow-[0_0_20px_rgba(0,223,129,0.2)] hover:scale-[1.01] cursor-pointer'
                  : 'bg-[#ffffff]/5 text-[#ffffff]/30 cursor-not-allowed border border-[#ffffff]/10'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Sending Request...
                </>
              ) : user ? (
                <>
                  Send Rental Request <ArrowRight size={18} strokeWidth={2.5} />
                </>
              ) : (
                <>
                  Login to Continue <ArrowRight size={18} strokeWidth={2.5} />
                </>
              )}
            </button>

            {user && (
              <p className="text-center text-[10px] text-[#ffffff]/30 mt-3 font-medium">
                Owner will confirm via WhatsApp to{' '}
                {user.phone || checkoutPhone || 'your number'}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default CartSlideOver;