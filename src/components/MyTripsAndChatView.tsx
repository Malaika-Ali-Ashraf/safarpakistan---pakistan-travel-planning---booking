import { useEffect, useRef, useState } from 'react';
import { Calendar, Download, MessageSquare, Plane, Send, XCircle } from 'lucide-react';
import type { BookingRecord, ChatMessage, TravelerType, UserAccount } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { formatCompactCurrency, formatCurrency, formatDateShort } from '../utils/format.ts';
import { downloadBookingInvoicePdf } from '../utils/pdfInvoice.ts';

interface MyTripsAndChatViewProps {
  currentUser: UserAccount | null;
  travelerType: TravelerType;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onStartBooking: () => void;
  initialOpenChatBookingId?: number | null;
}

export function MyTripsAndChatView({
  currentUser,
  travelerType,
  isSignedIn,
  onRequireSignIn,
  onStartBooking,
  initialOpenChatBookingId = null,
}: MyTripsAndChatViewProps) {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Upcoming' | 'Completed' | 'Cancelled'>('All');
  const [activeChatBookingId, setActiveChatBookingId] = useState<number | null>(initialOpenChatBookingId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const loadBookings = () => {
    if (!isSignedIn) {
      setLoading(false);
      return;
    }
    authFetch('/api/bookings')
      .then((res) => res.json())
      .then((data) => {
        const list = (data.bookings ?? []) as BookingRecord[];
        setBookings(list);
        if (!activeChatBookingId) {
          const firstWithGuide = list.find((b) => b.guideId);
          if (firstWithGuide) setActiveChatBookingId(firstWithGuide.id);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, [isSignedIn]);

  useEffect(() => {
    if (!activeChatBookingId || !isSignedIn) return;
    let active = true;

    const fetchMessages = () => {
      authFetch(`/api/bookings/${activeChatBookingId}/messages`)
        .then((res) => (res.ok ? res.json() : { messages: [] }))
        .then((data) => {
          if (!active) return;
          setMessages(data.messages ?? []);
          setBookings((prev) =>
            prev.map((b) => (b.id === activeChatBookingId ? { ...b, unreadCount: 0 } : b)),
          );
        })
        .catch(() => {});
    };

    fetchMessages();
    const timer = setInterval(fetchMessages, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeChatBookingId, isSignedIn]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!isSignedIn) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-3xl font-bold text-[#0B3C5D]">My Trips &amp; Guide Inbox</h1>
        <p className="text-sm text-[#37474F] max-w-md mx-auto">
          Sign in to manage your upcoming Pakistan trips, download PDF invoices, and exchange real-time messages with your hired guide.
        </p>
        <button
          type="button"
          onClick={onRequireSignIn}
          className="px-5 py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-medium rounded-lg"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const filteredBookings = bookings.filter((b) => statusFilter === 'All' || b.status === statusFilter);
  const activeChatBooking = bookings.find((b) => b.id === activeChatBookingId);

  async function handleCancelBooking(bookingId: number) {
    setActionMsg(null);
    const res = await authFetch(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
    if (res.ok) {
      setActionMsg('Booking cancelled and demo refund processed.');
      loadBookings();
    }
  }

  async function handleQuickPay(bookingId: number) {
    const method = travelerType === 'Pakistani' ? 'JazzCash' : 'Card';
    const res = await authFetch(`/api/bookings/${bookingId}/pay`, {
      method: 'POST',
      body: JSON.stringify({ method }),
    });
    if (res.ok) {
      setActionMsg(`Payment completed via ${method}.`);
      loadBookings();
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeChatBookingId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await authFetch(`/api/bookings/${activeChatBookingId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ message: draft.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.message) {
        setMessages((prev) => [...prev, data.message]);
        setDraft('');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0B3C5D]">My Trips &amp; Guide Chat</h1>
          <p className="text-sm text-[#37474F]">Track bookings, download PDF invoices, or message your assigned guide</p>
        </div>
        <button
          type="button"
          onClick={onStartBooking}
          className="px-4 py-2.5 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap self-start"
        >
          Plan New Trip
        </button>
      </div>

      {actionMsg && (
        <div className="bg-[#E8F5E9] border border-[#2E7D32]/25 text-[#1B5E20] px-4 py-3 rounded-xl text-sm font-medium">
          {actionMsg}
        </div>
      )}

      {/* Status Filter */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(['All', 'Upcoming', 'Completed', 'Cancelled'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              statusFilter === st ? 'bg-[#2E7D32] text-white' : 'text-[#37474F] hover:text-[#0B3C5D]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Bookings List */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <div className="space-y-3">
              <div className="h-36 bg-slate-100 rounded-xl animate-pulse" />
              <div className="h-36 bg-slate-100 rounded-xl animate-pulse" />
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <Calendar className="w-8 h-8 text-[#0277BD] mx-auto" />
              <p className="text-sm text-[#37474F]">No bookings found in this status.</p>
              <button
                type="button"
                onClick={onStartBooking}
                className="px-4 py-2 bg-[#2E7D32] text-white text-xs font-medium rounded-lg"
              >
                Create Your First Booking
              </button>
            </div>
          ) : (
            filteredBookings.map((b) => (
              <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#0277BD] font-medium">
                      Booking <span className="font-mono-tabular">#{b.id}</span> · {b.status} · Payment: {b.payment?.status ?? 'Pending'}
                    </div>
                    <h2 className="text-xl font-semibold text-[#0B3C5D] mt-0.5">
                      {b.city?.name ?? 'Pakistan Trip'}
                    </h2>
                    <div className="text-xs text-slate-500 mt-1">
                      {formatDateShort(b.startDate)} · {b.days} days · {b.persons} traveler(s) · {b.budgetLevel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold font-mono-tabular text-[#1B5E20]">
                      {formatCurrency(b.totalCost, travelerType)}
                    </div>
                    <div className="text-[11px] text-slate-500">{b.hotelName}</div>
                  </div>
                </div>

                {(b.outboundFlight || b.returnFlight) && (
                  <div className="bg-[#E1F2FB]/65 rounded-lg p-3 text-xs text-[#0B3C5D] space-y-1">
                    {b.outboundFlight && (
                      <div className="flex items-center gap-2 font-mono-tabular">
                        <Plane className="w-3.5 h-3.5 text-[#0277BD]" />
                        <span>
                          Outbound: {b.outboundFlight.airline} {b.outboundFlight.flightNo} ({b.outboundFlight.fromAirport?.iataCode} → {b.outboundFlight.toAirport?.iataCode})
                        </span>
                      </div>
                    )}
                    {b.returnFlight && (
                      <div className="flex items-center gap-2 font-mono-tabular">
                        <Plane className="w-3.5 h-3.5 text-[#0277BD]" />
                        <span>
                          Return: {b.returnFlight.airline} {b.returnFlight.flightNo} ({b.returnFlight.fromAirport?.iataCode} → {b.returnFlight.toAirport?.iataCode})
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="text-xs text-[#37474F]">
                    {b.guide ? (
                      <span>Guide: <strong>{b.guide.user?.name ?? 'Assigned Guide'}</strong></span>
                    ) : (
                      <span className="text-slate-400">Self-guided (no guide attached)</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadBookingInvoicePdf(b, travelerType)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 hover:border-[#0277BD] text-[#0B3C5D] text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PDF Invoice
                    </button>

                    {b.guideId && (
                      <button
                        type="button"
                        onClick={() => setActiveChatBookingId(b.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                          activeChatBookingId === b.id
                            ? 'bg-[#0277BD] text-white'
                            : 'bg-[#E1F2FB] text-[#0B3C5D] hover:bg-[#cbe6f7]'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chat {b.unreadCount > 0 ? `(${b.unreadCount})` : ''}
                      </button>
                    )}

                    {b.payment?.status !== 'Paid' && b.status !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => handleQuickPay(b.id)}
                        className="px-3 py-1.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-medium rounded-lg whitespace-nowrap"
                      >
                        Pay Now
                      </button>
                    )}

                    {b.status === 'Upcoming' && (
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(b.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel &amp; Refund
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 1-to-1 Personal Chat Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col h-[540px] sticky top-20">
          <div className="px-5 py-4 bg-[#0B3C5D] text-white flex items-center justify-between">
            <div>
              <div className="text-xs text-[#E1F2FB]">Private Booking Thread</div>
              <h3 className="text-base font-semibold">
                {activeChatBooking
                  ? `${activeChatBooking.city?.name ?? 'Trip'} · ${
                      currentUser?.id === activeChatBooking.userId
                        ? activeChatBooking.guide?.user?.name ?? 'Guide'
                        : activeChatBooking.traveler?.name ?? 'Traveler'
                    }`
                  : 'Select a Booking with Guide'}
              </h3>
            </div>
            <MessageSquare className="w-5 h-5 text-[#E1F2FB]" />
          </div>

          {!activeChatBooking || !activeChatBooking.guideId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-sm text-slate-500 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300" />
              <p>Private 1-to-1 chat opens automatically once you book a trip with a local guide.</p>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    Start planning arrival logistics, meeting points, and custom stops with your guide.
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === currentUser?.id;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div className="text-[11px] text-slate-500 mb-0.5 px-1">
                          {m.senderName} · {new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div
                          className={`max-w-[82%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${
                            isMine ? 'bg-[#2E7D32] text-white' : 'bg-white border border-slate-200 text-[#37474F]'
                          }`}
                        >
                          {m.message}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
