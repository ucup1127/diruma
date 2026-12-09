"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  Users,
  Wifi,
  Tv,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  BASE_MEETING_HOURS,
  BASE_MEETING_PRICE,
  BOOKING_DP_AMOUNT,
  CLOSING_HOUR,
  DIRUMA_SOCIALS,
  EXTRA_HOUR_PRICE,
  OPERATING_HOURS,
  addDaysToJakartaDate,
  buildBookingWhatsAppUrl,
  calculateMeetingRoomPrice,
  formatDisplayDate,
  formatHour,
  formatIDR,
  getJakartaCurrentHour,
  getJakartaDateString,
} from "@/lib/utils";

interface CreatedBookingInfo {
  bookingCode: string;
  customerName: string;
  phoneNumber: string;
  bookingDate: string;
  startHour: number;
  endHour: number;
  durationHours: number;
  totalPrice: number;
  whatsappUrl: string;
}

export function MeetingRoomBooking() {
  const [todayStr, setTodayStr] = useState<string>("");
  const [maxDateStr, setMaxDateStr] = useState<string>("");
  const [currentHour, setCurrentHour] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [bookedHours, setBookedHours] = useState<number[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(true);
  const [challengeToken, setChallengeToken] = useState<string>("");

  const [startHour, setStartHour] = useState<number | null>(null);
  const [endHour, setEndHour] = useState<number | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [slotHint, setSlotHint] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [confirmedBooking, setConfirmedBooking] =
    useState<CreatedBookingInfo | null>(null);

  const fetchChallenge = useCallback(async () => {
    try {
      const res = await fetch("/api/bookings/challenge", { cache: "no-store" });
      const json = await res.json();
      if (typeof json.challengeToken === "string") {
        setChallengeToken(json.challengeToken);
      }
    } catch (err) {
      console.error("Failed to fetch booking security challenge:", err);
    }
  }, []);

  const fetchSlots = useCallback(async (date: string) => {
    try {
      const res = await fetch(`/api/bookings?date=${encodeURIComponent(date)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (Array.isArray(json.bookedHours)) {
        setBookedHours(json.bookedHours);
      } else {
        setBookedHours([]);
      }
    } catch (err) {
      console.error("Failed to fetch booking slots:", err);
      setBookedHours([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const t = getJakartaDateString();
    const maxD = addDaysToJakartaDate(60);
    const nowHour = getJakartaCurrentHour();

    (async () => {
      try {
        const [slotsRes, challengeRes] = await Promise.all([
          fetch(`/api/bookings?date=${encodeURIComponent(t)}`, {
            cache: "no-store",
          }),
          fetch("/api/bookings/challenge", { cache: "no-store" }),
        ]);
        const slotsJson = await slotsRes.json();
        const challengeJson = await challengeRes.json();
        if (!active) return;

        setTodayStr(t);
        setMaxDateStr(maxD);
        setCurrentHour(nowHour);
        setSelectedDate(t);
        setBookedHours(
          Array.isArray(slotsJson.bookedHours) ? slotsJson.bookedHours : []
        );
        if (typeof challengeJson.challengeToken === "string") {
          setChallengeToken(challengeJson.challengeToken);
        }
      } catch (err) {
        console.error("Failed to initialize booking:", err);
        if (active) {
          setTodayStr(t);
          setMaxDateStr(maxD);
          setCurrentHour(nowHour);
          setSelectedDate(t);
          setBookedHours([]);
        }
      } finally {
        if (active) setLoadingSlots(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleDateChange = (nextDate: string) => {
    const targetDate = nextDate || todayStr;
    setSelectedDate(targetDate);
    setStartHour(null);
    setEndHour(null);
    setSlotHint(null);
    setLoadingSlots(true);
    void fetchSlots(targetDate);
  };

  const bookedSet = useMemo(() => new Set(bookedHours), [bookedHours]);

  const isHourUnavailable = useCallback(
    (hour: number) => {
      if (bookedSet.has(hour)) return true;
      if (selectedDate && selectedDate === todayStr && hour <= currentHour) {
        return true;
      }
      return false;
    },
    [bookedSet, selectedDate, todayStr, currentHour]
  );

  const isRangeAvailable = useCallback(
    (start: number, end: number) => {
      if (
        start < OPERATING_HOURS[0] ||
        end > CLOSING_HOUR ||
        end - start < BASE_MEETING_HOURS
      ) {
        return false;
      }
      for (let h = start; h < end; h++) {
        if (isHourUnavailable(h)) return false;
      }
      return true;
    },
    [isHourUnavailable]
  );

  const handleSlotTap = (hour: number) => {
    if (isHourUnavailable(hour)) return;
    setSlotHint(null);
    setSubmitError(null);

    if (startHour === null || endHour === null) {
      if (isRangeAvailable(hour, hour + BASE_MEETING_HOURS)) {
        setStartHour(hour);
        setEndHour(hour + BASE_MEETING_HOURS);
        return;
      }
      for (let offset = 1; offset < BASE_MEETING_HOURS; offset++) {
        const candStart = hour - offset;
        const candEnd = candStart + BASE_MEETING_HOURS;
        if (isRangeAvailable(candStart, candEnd)) {
          setStartHour(candStart);
          setEndHour(candEnd);
          return;
        }
      }
      setSlotHint(
        "Slot ini tidak memiliki 3 jam kosong berurutan. Pilih jam lain yang tersedia."
      );
      return;
    }

    if (hour === startHour) {
      setStartHour(null);
      setEndHour(null);
      return;
    }

    if (hour > startHour) {
      const candidateEnd = hour + 1;
      if (candidateEnd - startHour < BASE_MEETING_HOURS) {
        if (isRangeAvailable(startHour, startHour + BASE_MEETING_HOURS)) {
          setEndHour(startHour + BASE_MEETING_HOURS);
        } else {
          setSlotHint("Minimal durasi booking adalah 3 jam berurutan.");
        }
        return;
      }
      if (isRangeAvailable(startHour, candidateEnd)) {
        setEndHour(candidateEnd);
      } else if (isRangeAvailable(hour, hour + BASE_MEETING_HOURS)) {
        setStartHour(hour);
        setEndHour(hour + BASE_MEETING_HOURS);
      } else {
        setSlotHint(
          "Rentang tidak boleh melewati jam yang sudah dibooking atau terlewat."
        );
      }
      return;
    }

    if (hour < startHour) {
      if (isRangeAvailable(hour, endHour)) {
        setStartHour(hour);
      } else if (isRangeAvailable(hour, hour + BASE_MEETING_HOURS)) {
        setStartHour(hour);
        setEndHour(hour + BASE_MEETING_HOURS);
      } else {
        setSlotHint("Rentang tidak bisa melewati jam yang sudah dibooking.");
      }
    }
  };

  const handleAdjustDuration = (delta: number) => {
    if (startHour === null || endHour === null) return;
    setSlotHint(null);
    const nextEnd = endHour + delta;
    if (nextEnd - startHour < BASE_MEETING_HOURS) {
      setSlotHint("Durasi minimum pemakaian Meeting Room adalah 3 jam.");
      return;
    }
    if (nextEnd > CLOSING_HOUR) {
      setSlotHint("Melebihi jam operasional (tutup pukul 21:00 WIB).");
      return;
    }
    if (!isRangeAvailable(startHour, nextEnd)) {
      setSlotHint("Jam berikutnya sudah dibooking tamu lain.");
      return;
    }
    setEndHour(nextEnd);
  };

  const durationHours =
    startHour !== null && endHour !== null ? endHour - startHour : 0;
  const totalPrice = calculateMeetingRoomPrice(durationHours);
  const extraHours = Math.max(0, durationHours - BASE_MEETING_HOURS);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (
      startHour === null ||
      endHour === null ||
      durationHours < BASE_MEETING_HOURS
    ) {
      setSubmitError("Pilih minimal 3 jam berurutan pada grid waktu di atas.");
      return;
    }
    if (!customerName.trim() || !phoneNumber.trim()) {
      setSubmitError("Mohon lengkapi Nama Lengkap dan Nomor WhatsApp Anda.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phoneNumber: phoneNumber.trim(),
          bookingDate: selectedDate,
          startHour,
          endHour,
          notes: notes.trim() || undefined,
          challengeToken,
          website: honeypot,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || "Gagal menyimpan reservasi.");
        await Promise.all([fetchSlots(selectedDate), fetchChallenge()]);
        return;
      }

      const booking = json.data;
      const whatsappUrl = buildBookingWhatsAppUrl({
        bookingCode: booking.bookingCode,
        customerName: booking.customerName,
        phoneNumber: booking.phoneNumber,
        bookingDate: booking.bookingDate,
        startHour: booking.startHour,
        endHour: booking.endHour,
        durationHours: booking.durationHours,
        totalPrice: booking.totalPrice,
      });

      setConfirmedBooking({
        bookingCode: booking.bookingCode,
        customerName: booking.customerName,
        phoneNumber: booking.phoneNumber,
        bookingDate: booking.bookingDate,
        startHour: booking.startHour,
        endHour: booking.endHour,
        durationHours: booking.durationHours,
        totalPrice: booking.totalPrice,
        whatsappUrl,
      });

      setStartHour(null);
      setEndHour(null);
      setCustomerName("");
      setPhoneNumber("");
      setNotes("");
      await Promise.all([fetchSlots(selectedDate), fetchChallenge()]);

      // Direct customer to Admin WhatsApp (0821-4340-233) for DP & schedule confirmation
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error("Booking submit error:", err);
      setSubmitError("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="meeting-room"
      className="relative bg-transparent py-4 text-[#16201A] sm:py-8"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#1E6B43] uppercase">
            Ruang Privat • Kapasitas 10 Orang
          </p>
          <h2
            className="mt-2.5 text-3xl leading-[1.12] font-normal tracking-tight text-[#142D20] sm:text-4xl"
            style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
          >
            Booking{" "}
            <span className="italic text-[#1E6B43]">Meeting Room</span>
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#58675E] sm:text-[15px]">
            Reservasi ruangan memerlukan{" "}
            <strong>DP {formatIDR(BOOKING_DP_AMOUNT)}</strong> untuk mengunci
            jadwal dan dikonfirmasi langsung ke WhatsApp Admin (
            <strong>{DIRUMA_SOCIALS.whatsappDisplay}</strong>). Minimal order
            menu dipenuhi di tempat saat kedatangan.
          </p>
        </motion.div>

        {/* Policy Highlights & Facilities (DP 100k + minimum order) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div className="rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] p-4">
            <p className="text-[11px] font-semibold tracking-wider text-[#66766D] uppercase">
              DP Booking Ruangan
            </p>
            <p className="mt-1.5 text-xl font-bold text-[#1E6B43]">
              {formatIDR(BOOKING_DP_AMOUNT)}
            </p>
            <p className="mt-0.5 text-xs text-[#5C6D63]">
              Dikonfirmasi via WhatsApp Admin ({DIRUMA_SOCIALS.whatsappDisplay})
            </p>
          </div>
          <div className="rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] p-4">
            <p className="text-[11px] font-semibold tracking-wider text-[#66766D] uppercase">
              Minimal Order (Di Tempat)
            </p>
            <p className="mt-1.5 text-xl font-bold text-[#142D20]">
              {formatIDR(BASE_MEETING_PRICE)}{" "}
              <span className="text-xs font-medium text-[#5C6D63]">
                / 3 jam (+{formatIDR(EXTRA_HOUR_PRICE)}/jam)
              </span>
            </p>
            <p className="mt-0.5 text-xs text-[#5C6D63]">
              Pesanan menu saat pemakaian ruang di lokasi
            </p>
          </div>
          <div className="flex flex-col justify-center gap-2 rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#142D20]">
              <Users className="h-4 w-4 shrink-0 text-[#1E6B43]" />
              <span>Hingga 10 Kursi + Meja Rapat</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#142D20]">
              <Tv className="h-4 w-4 shrink-0 text-[#1E6B43]" />
              <span>Smart TV 55&quot; + HDMI + Whiteboard</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#142D20]">
              <Wifi className="h-4 w-4 shrink-0 text-[#1E6B43]" />
              <span>Dedicated Wi-Fi 150 Mbps</span>
            </div>
          </div>
        </motion.div>

        {/* Main Interactive Booking Grid + Form */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Date Picker & Clickable Hourly Slot Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.06 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-3xl border border-[#E3EAE5] bg-[#F8FAF8] p-5 sm:p-6 lg:col-span-7"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-[#142D20] sm:text-lg">
                  1. Pilih Tanggal &amp; Slot Jam
                </h3>
                <p className="mt-0.5 text-xs text-[#5C6D63]">
                  Tap slot jam untuk memilih minimal 3 jam berurutan (09:00 –
                  21:00 WIB)
                </p>
              </div>
              <div className="relative">
                <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#1E6B43]" />
                <input
                  type="date"
                  value={selectedDate}
                  min={todayStr}
                  max={maxDateStr}
                  onChange={(e) => handleDateChange(e.target.value)}
                  aria-label="Pilih tanggal booking"
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-white pr-3 pl-10 text-base font-semibold text-[#142D20] outline-none [color-scheme:light] focus:border-[#1E6B43] sm:text-sm"
                />
              </div>
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#5C6D63]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded-sm border border-[#DCE5DF] bg-white" />
                Tersedia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded-sm bg-[#1E6B43]" />
                Dipilih
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded-sm bg-[#E5EBE7]" />
                Booked / Lewat
              </span>
            </div>

            {/* Slots Grid (Mobile 3 cols, Desktop 4 cols, touch target >= 58px) */}
            {loadingSlots ? (
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {OPERATING_HOURS.map((h) => (
                  <div
                    key={h}
                    className="h-14 animate-pulse rounded-2xl bg-[#E8EFEA]"
                  />
                ))}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {OPERATING_HOURS.map((hour) => {
                  const isBooked = bookedSet.has(hour);
                  const isPast =
                    !isBooked &&
                    Boolean(selectedDate) &&
                    selectedDate === todayStr &&
                    hour <= currentHour;
                  const unavailable = isBooked || isPast;
                  const isSelected =
                    startHour !== null &&
                    endHour !== null &&
                    hour >= startHour &&
                    hour < endHour;

                  return (
                    <button
                      key={hour}
                      type="button"
                      disabled={unavailable}
                      onClick={() => handleSlotTap(hour)}
                      className={`flex min-h-[58px] flex-col items-center justify-center rounded-2xl border px-2 py-2 text-center transition-all ${
                        unavailable
                          ? "cursor-not-allowed border-[#E6ECE7] bg-[#ECF1ED] text-[#97A59D]"
                          : isSelected
                            ? "border-[#1E6B43] bg-[#1E6B43] text-white shadow-sm ring-2 ring-[#1E6B43]/25"
                            : "border-[#DCE5DF] bg-white text-[#142D20] hover:border-[#1E6B43]/60 active:scale-95"
                      }`}
                    >
                      <span className="text-xs font-bold sm:text-sm">
                        {formatHour(hour)}
                      </span>
                      <span
                        className={`mt-0.5 text-[10px] font-medium ${
                          unavailable
                            ? "text-[#8C9B92]"
                            : isSelected
                              ? "text-white/90"
                              : "text-[#1E6B43]"
                        }`}
                      >
                        {isBooked
                          ? "Booked"
                          : isPast
                            ? "Lewat"
                            : isSelected
                              ? "Dipilih"
                              : "Kosong"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {slotHint && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{slotHint}</span>
              </div>
            )}

            {/* Quick Duration Controls when a range is active */}
            {startHour !== null && endHour !== null && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5DF] bg-white p-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#142D20]">
                  <Clock className="h-4 w-4 text-[#1E6B43]" />
                  <span>
                    {formatHour(startHour)} – {formatHour(endHour)} WIB (
                    {durationHours} Jam)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAdjustDuration(-1)}
                    aria-label="Kurangi 1 jam"
                    className="inline-flex h-11 items-center gap-1 rounded-xl border border-[#DCE5DF] bg-[#F6F8F6] px-3 text-xs font-semibold text-[#142D20] transition active:scale-95"
                  >
                    <Minus className="h-3.5 w-3.5" />
                    <span>1 Jam</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustDuration(1)}
                    aria-label="Tambah 1 jam"
                    className="inline-flex h-11 items-center gap-1 rounded-xl border border-[#DCE5DF] bg-[#F6F8F6] px-3 text-xs font-semibold text-[#142D20] transition active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>1 Jam</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStartHour(null);
                      setEndHour(null);
                      setSlotHint(null);
                    }}
                    aria-label="Reset pilihan"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE5DF] bg-[#F6F8F6] text-[#5C6D63] transition active:scale-95"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>

          {/* Right: Summary, Minimal Order Warning & Booking Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.06 }}
            transition={{ duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-3xl border border-[#E3EAE5] bg-[#F8FAF8] p-5 sm:p-6 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#142D20] sm:text-lg">
                2. Data Pemesan &amp; Reservasi
              </h3>
              <span
                title="Dilindungi anti-bot, rate limit, & verifikasi server"
                className="inline-flex items-center gap-1 rounded-full bg-[#EAF2EC] px-2.5 py-1 text-[10px] font-semibold text-[#1E6B43]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Terproteksi</span>
              </span>
            </div>

            {/* Summary Box (DP 100k + Minimal Order) */}
            <div className="mt-4 rounded-2xl bg-[#142D20] p-4 text-white">
              <div className="flex items-center justify-between gap-2 text-xs text-white/70">
                <span>Tanggal</span>
                <span className="text-right font-medium text-white">
                  {formatDisplayDate(selectedDate)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-white/70">
                <span>Jadwal Jam</span>
                <span className="text-right font-medium text-white">
                  {startHour !== null && endHour !== null
                    ? `${formatHour(startHour)} - ${formatHour(endHour)} WIB (${durationHours} Jam)`
                    : "Belum dipilih"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-white/70">
                <span>DP Booking (Konfirmasi WA)</span>
                <span className="rounded-full bg-[#24593D] px-2.5 py-0.5 text-[11px] font-bold text-[#B6ECCB]">
                  {formatIDR(BOOKING_DP_AMOUNT)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-3">
                <div>
                  <span className="block text-[11px] font-semibold tracking-wider text-white/80 uppercase">
                    Ketentuan Minimal Order
                  </span>
                  <span className="text-[11px] text-white/60">
                    {durationHours > 0
                      ? `Di lokasi (${durationHours} jam${
                          extraHours > 0 ? `, +${extraHours} jam ekstra` : ""
                        })`
                      : "Pesanan menu saat datang di tempat"}
                  </span>
                </div>
                <span className="text-xl font-bold text-[#9FE0B3]">
                  {durationHours > 0
                    ? formatIDR(totalPrice)
                    : formatIDR(BASE_MEETING_PRICE)}
                </span>
              </div>
            </div>

            {/* Peringatan DP & Minimal Order */}
            <div className="mt-4 rounded-2xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold text-amber-950">
                    Peringatan DP &amp; Minimal Order
                  </p>
                  <p className="mt-0.5 text-amber-900">
                    Booking membutuhkan{" "}
                    <strong>DP {formatIDR(BOOKING_DP_AMOUNT)}</strong> yang
                    dikonfirmasi ke WhatsApp Admin (
                    <strong>{DIRUMA_SOCIALS.whatsappDisplay}</strong>) serta
                    minimal order menu{" "}
                    <strong>
                      {durationHours > 0
                        ? formatIDR(totalPrice)
                        : `${formatIDR(BASE_MEETING_PRICE)} (3 jam)`}
                    </strong>{" "}
                    yang diselesaikan di tempat.
                  </p>
                </div>
              </div>
            </div>

            {confirmedBooking && (
              <div className="mt-4 rounded-2xl border border-[#1E6B43]/30 bg-[#EBF5EE] p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1E6B43]" />
                  <div className="text-xs text-[#16201A]">
                    <p className="text-sm font-bold text-[#142D20]">
                      Booking Tercatat ({confirmedBooking.bookingCode})
                    </p>
                    <p className="mt-1 text-[#46564C]">
                      Slot{" "}
                      <strong>
                        {formatHour(confirmedBooking.startHour)} –{" "}
                        {formatHour(confirmedBooking.endHour)} WIB
                      </strong>{" "}
                      sedang menunggu konfirmasi{" "}
                      <strong>DP {formatIDR(BOOKING_DP_AMOUNT)}</strong>.
                      Silakan lanjutkan konfirmasi ke WhatsApp Admin (
                      <strong>{DIRUMA_SOCIALS.whatsappDisplay}</strong>).
                    </p>
                    <a
                      href={confirmedBooking.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-bold text-white shadow-xs transition hover:brightness-95 active:scale-95"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>
                        Lanjut ke WhatsApp Admin ({DIRUMA_SOCIALS.whatsappDisplay})
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {/* Invisible anti-bot honeypot field */}
              <div aria-hidden="true" className="hidden">
                <label htmlFor="booking-website">Website</label>
                <input
                  id="booking-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="booking-name"
                  className="mb-1.5 block text-xs font-semibold text-[#142D20]"
                >
                  Nama Lengkap *
                </label>
                <input
                  id="booking-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Budi Santoso / Tim Kreatif"
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-white px-3.5 text-base text-[#142D20] placeholder-[#89978E] outline-none focus:border-[#1E6B43] sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-phone"
                  className="mb-1.5 block text-xs font-semibold text-[#142D20]"
                >
                  Nomor Telepon / WhatsApp *
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  required
                  maxLength={20}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-white px-3.5 text-base text-[#142D20] placeholder-[#89978E] outline-none focus:border-[#1E6B43] sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-notes"
                  className="mb-1.5 block text-xs font-semibold text-[#142D20]"
                >
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  id="booking-notes"
                  type="text"
                  maxLength={200}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: 8 orang, butuh kabel HDMI"
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-white px-3.5 text-base text-[#142D20] placeholder-[#89978E] outline-none focus:border-[#1E6B43] sm:text-sm"
                />
              </div>

              {submitError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || durationHours < BASE_MEETING_HOURS}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1E6B43] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(30,107,67,0.22)] transition hover:bg-[#175535] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <MessageCircle className="h-5 w-5" />
                <span>
                  {submitting
                    ? "Menyimpan Reservasi..."
                    : "Booking Sekarang & Konfirmasi WA"}
                </span>
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
