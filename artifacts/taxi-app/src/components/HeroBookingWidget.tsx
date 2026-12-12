import { useState, useRef, useMemo, useEffect } from "react";
import { Button } from "@/components/ui";
import {
  Phone,
  X,
  ChevronDown,
  Mail,
  CheckCircle2,
  AlertCircle,
  User,
  MapPin,
  Flag,
  Clock,
  CalendarClock,
  Users,
  MessageSquare,
} from "lucide-react";
import { m as motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useCreateBooking } from "@/hooks/use-bookings";
import { AddressField } from "@/components/AddressField";
import { inferRideServices } from "@/lib/ride-services";

type Mode = "text" | "auswahl";

/** Wert im Zeit-Auswahlfeld, der das freie Datumsfeld einblendet. */
const CUSTOM_TIME = "custom";

/** Placeholder for the free-text tab, which has no address fields of its own. */
const NOT_SPECIFIED = "Nicht angegeben";

/**
 * Pickup times offered in the guided tab: "as soon as possible" plus
 * quarter-hour slots covering the next 24 hours. One simple rule instead of
 * mixed granularities, and a native select renders it as a scroll picker on
 * phones.
 */
function buildTimeSlots(): { value: string; label: string }[] {
  const now = new Date();
  const start = new Date(now);
  start.setSeconds(0, 0);
  const remainder = start.getMinutes() % 15;
  start.setMinutes(start.getMinutes() + (15 - remainder));

  const today = now.toDateString();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toDateString();
  const timeFormat = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" });
  const dayFormat = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });

  return Array.from({ length: 96 }, (_, index) => {
    const slot = new Date(start.getTime() + index * 15 * 60 * 1000);
    const day = slot.toDateString();
    const dayLabel =
      day === today
        ? "Heute"
        : day === tomorrow
          ? "Morgen"
          : dayFormat.format(slot);
    const time = timeFormat.format(slot);
    return { value: slot.toISOString(), label: `${dayLabel} ${time}` };
  });
}

export function HeroBookingWidget() {
  const reducedMotion = useReducedMotion();

  const [mode, setMode] = useState<Mode>("auswahl");
  const createBooking = useCreateBooking(mode === "text" ? "text" : "ride");

  // Nachricht und Telefon oder E-Mail genügen im Kontakt-Tab; alles Weitere gehört zum
  // Auswahl-Tab und bleibt beim Umschalten erhalten.
  const [message, setMessage]     = useState("");
  const [contact, setContact] = useState("");
  const [contactTouched, setContactTouched] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName]   = useState("");
  const [phone, setPhone]         = useState("");
  const [email, setEmail]         = useState("");

  const [pickup, setPickup]                 = useState("");
  const [destination, setDestination]       = useState("");
  const [expired, setExpired] = useState(false);
  const [timeSlot, setTimeSlot]             = useState("");
  const [customDateTime, setCustomDateTime] = useState("");
  const [passengers, setPassengers]         = useState("1");

  const [step, setStep] = useState(1);
  const [requestedService, setRequestedService] = useState("");
  const [requestId, setRequestId] = useState<number | null>(null);
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get("service");
    if (["Flughafentransfer", "Großraumtaxi", "Krankenfahrt", "Kurierfahrt"].includes(selected ?? "")) setRequestedService(selected!);
  }, []);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError]         = useState(false);

  const tabRefs = useRef<Partial<Record<Mode, HTMLButtonElement | null>>>({});

  const [timeSlots, setTimeSlots] = useState<ReturnType<typeof buildTimeSlots>>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const [rideNotes, setRideNotes] = useState("");
  useEffect(() => {
    const panel = dialog.current!;
    const show = () => {
      if (panel.open) return;
      const slots = buildTimeSlots();
      setTimeSlots(slots);
      setTimeSlot(current => current === CUSTOM_TIME || slots.some(slot => slot.value === current) ? current : "");
      setMode("auswahl");
      setStep(1);
      setExpired(false);
      setOpened(true);
      panel.showModal();
      panel.scrollTop = 0;
    };
    const fromAnchor = () => {
      if (!["#anfrage", "#fahrtanfrage"].includes(window.location.hash)) return;
      show();
      history.replaceState(history.state, "", location.pathname + location.search);
    };
    fromAnchor();
    window.addEventListener("hashchange", fromAnchor);
    window.addEventListener("taxi:request", show);
    return () => {
      window.removeEventListener("hashchange", fromAnchor);
      window.removeEventListener("taxi:request", show);
    };
  }, []);

  useEffect(() => {
    if (!opened || !dialog.current?.open) return;
    const panel = dialog.current;
    panel.scrollTop = 0;
    panel.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true });
  }, [opened, step, submitted]);
  // Untergrenze für das freie Datumsfeld: lokale Zeit, nicht UTC, sonst
  // verschiebt der Browser die Auswahl um den Zeitzonen-Offset.
  const minDateTime = useMemo(() => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }, [opened]);

  const summaryTime = timeSlot === CUSTOM_TIME && customDateTime
    ? new Date(customDateTime).toLocaleString("de-DE", {dateStyle: "short", timeStyle: "short"})
    : timeSlots.find(slot => slot.value === timeSlot)?.label || "Zeit telefonisch abstimmen";
  const rideValid = pickup.trim().length >= 2 && destination.trim().length >= 2 &&
    (timeSlot !== CUSTOM_TIME || (customDateTime !== "" && new Date(customDateTime).getTime() > Date.now()));
  const contactValid = /^\+?[0-9][0-9\s()\/-]{5,24}$/.test(phone.trim());
  const contactValue = contact.trim();
  const textContactIsEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue) && contactValue.length <= 254;
  const textContactIsPhone = /^\+?[0-9][0-9\s()\/-]{5,24}$/.test(contactValue);
  const textContactValid = textContactIsEmail || textContactIsPhone;
  const valid = mode === "text" ? message.trim().length >= 5 && textContactValid
    : step === 1 ? rideValid : rideValid && firstName.trim().length >= 2 && contactValid;

  function selectMode(next: Mode) {
    setMode(next);
    setError(false);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || createBooking.isPending) return;
    if (mode === "auswahl" && timeSlot && timeSlot !== CUSTOM_TIME && Date.parse(timeSlot) <= Date.now()) {
      setStep(1);
      setTimeSlots(buildTimeSlots());
      setTimeSlot("");
      setExpired(true);
      return;
    }
    if (mode === "auswahl" && step === 1) { setStep(2); return; }
    setError(false);

    const shared = {
      estimatedDistance: null,
      estimatedDuration: null,
      foundVia:          null,
    };

    // Die telefonische Abstimmung sendet keinen Zeitpunkt, ein gewählter Slot seinen ISO-Wert,
    // und beim freien Termin wird die lokale Eingabe nach ISO umgerechnet.
    const scheduledTime =
      timeSlot === CUSTOM_TIME
        ? customDateTime
          ? new Date(customDateTime).toISOString()
          : null
        : timeSlot || null;

    const services = inferRideServices({ pickup, destination, passengers: Number(passengers), requestedService });
    const serviceNote = services.length ? `Leistung: ${services.join(" · ")}` : "";

    const payload =
      mode === "text"
        ? {
            ...shared,
            // Kontaktanfragen enthalten Nachricht und genau den gewählten Kontaktweg;
            // die Streckenangaben bleiben als nicht angegeben markiert.
            customerPhone: textContactIsPhone ? contactValue : undefined,
            customerEmail: textContactIsEmail ? contactValue : null,
            pickupLocation: NOT_SPECIFIED,
            destination:    NOT_SPECIFIED,
            scheduledTime:  null,
            passengerCount: null,
            notes:          message.trim(),
          }
        : {
            ...shared,
            pickupLocation: pickup.trim(),
            destination:    destination.trim(),
            customerName:     firstName.trim(),
            customerLastName: lastName.trim(),
            customerPhone:    phone.trim(),
            customerEmail:    email.trim() || null,
            scheduledTime,
            passengerCount: Number(passengers),
            notes:          [serviceNote, rideNotes.trim()].filter(Boolean).join("\n") || null,
          };

    try {
      const receipt = await createBooking.mutateAsync({ data: payload });
      setRequestId(receipt.requestId);
      setSubmitted(true);
    } catch {
      setError(true);
    }
  };

  const fieldIcon =
    "w-full h-12 pl-11 pr-4 rounded-xl bg-black/30 border border-white/25 text-white placeholder:text-white/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/40 transition-all";
  const textarea =
    "w-full px-4 py-3.5 rounded-xl bg-black/30 border border-white/25 text-white placeholder:text-white/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/40 transition-all resize-none leading-relaxed";
  const select =
    "w-full h-12 pl-11 pr-9 rounded-xl bg-black/30 border border-white/25 text-white text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/40 transition-all";
  const sectionLabel =
    "text-[10px] font-black uppercase tracking-[0.28em] text-white/45 mb-2.5";

  return (
    <dialog
      ref={dialog}
      className="ride-sheet"
      data-lenis-prevent
      aria-label="Taxi B&B Essen – Anfrage"
      onClose={() => {
        setOpened(false);
        setError(false);
        if (submitted) {
          setStep(1);
          setSubmitted(false);
          setPickup(""); setDestination(""); setPassengers("1"); setTimeSlot(""); setCustomDateTime("");
          setFirstName(""); setLastName(""); setPhone(""); setEmail(""); setRideNotes("");
          setContact(""); setMessage(""); setContactTouched(false);
        }
      }}
      onCancel={event => { if (createBooking.isPending) event.preventDefault(); }}
      onClick={event => {
        if (event.target !== event.currentTarget || createBooking.isPending) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) event.currentTarget.close();
      }}
    >
      <div className="ride-bar">
        <a href="tel:0201707060" data-track="phone_hero"><Phone size={17} />0201 707060</a>
        <button type="button" disabled={createBooking.isPending} onClick={() => dialog.current?.close()} aria-label="Anfrage schließen"><X size={21} /></button>
      </div>
      {opened && <div>
        {!submitted && (
          <div className="px-3 pt-3 sm:px-5 sm:pt-5">
            <div
              role="tablist"
              aria-label="Art der Anfrage"
              className="relative isolate grid grid-cols-2 rounded-2xl border border-white/10 bg-black/30 p-1"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-1">
                <motion.div
                  className="h-full w-1/2 rounded-xl bg-primary shadow-sm"
                  initial={false}
                  animate={{ x: mode === "auswahl" ? "0%" : "100%" }}
                  transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }}
                />
              </div>
              {([
                { key: "auswahl", label: "Fahrt anfragen", Icon: CalendarClock },
                { key: "text", label: "Kontakt", Icon: MessageSquare },
              ] as const).map(({ key, label, Icon }) => {
                const active = mode === key;
                return (
                  <button
                    key={key}
                    id={`hero-tab-${key}`}
                    ref={(el) => { tabRefs.current[key] = el; }}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="hero-request-panel"
                    tabIndex={active ? 0 : -1}
                    disabled={createBooking.isPending}
                    onClick={() => selectMode(key)}
                    onKeyDown={(event) => {
                      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                      event.preventDefault();
                      const next: Mode = event.key === "Home" ? "auswahl" : event.key === "End" ? "text" : key === "text" ? "auswahl" : "text";
                      selectMode(next);
                      tabRefs.current[next]?.focus();
                    }}
                    className={`relative z-10 flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 py-3 text-center text-xs font-semibold transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-sm ${active ? "text-black" : "text-white/75 hover:text-white"}`}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div
          id="hero-request-panel"
          role={submitted ? undefined : "tabpanel"}
          aria-labelledby={submitted ? undefined : `hero-tab-${mode}`}
          className="p-5 sm:p-6"
        >

          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="flex flex-col items-center gap-3 py-6 text-center"
              >
                <CheckCircle2 className="w-12 h-12 text-primary" />
                <p data-step-heading tabIndex={-1} className="text-white font-semibold text-lg">Anfrage eingegangen</p>
                <p className="text-white/60 text-sm">
                  Anfrage #{requestId}. {mode === "text" ? "Wir melden uns bei Ihnen." : "Die Fahrt ist erst nach persönlicher Bestätigung verbindlich. Für eine sofortige Abholung rufen Sie bitte an."}
                </p>
              </motion.div>
            ) : (
              <motion.form key="form" data-booking-form data-form-kind={mode === "text" ? "text" : "ride"} onSubmit={handleSubmit} className="space-y-3">

                {/* Titel - immer sichtbar */}
                <div className="mb-4">
                  <h2 data-step-heading tabIndex={-1} className="text-xl sm:text-2xl lg:text-3xl font-display font-bold text-white leading-snug">
                    {mode === "text" ? "Wie können wir helfen?" : step === 1 ? "Wohin dürfen wir Sie fahren?" : "Wie erreichen wir Sie?"}
                  </h2>
                  <p className="text-sm sm:text-base font-semibold text-primary/90 mt-1.5">
                    {mode === "auswahl" ? `Schritt ${step} von 2` : "Wir melden uns telefonisch oder per E-Mail."}
                  </p>
                </div>

                {mode === "text" ? (
                  /* Kurze Kontaktanfrage: ein Feld für Telefon oder E-Mail. */
                  <div className="space-y-3"><textarea
                    aria-label="Ihre Nachricht"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    placeholder="Ihre Frage oder Ihr Fahrtwunsch"
                    className={textarea}
                  />
                    <div className="relative">
                      {contactValue.includes("@")
                        ? <Mail className="absolute left-4 top-4 w-4 h-4 text-white/50 pointer-events-none" aria-hidden="true" />
                        : <Phone className="absolute left-4 top-4 w-4 h-4 text-white/50 pointer-events-none" aria-hidden="true" />}
                      <input
                        type="text"
                        inputMode="text"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-label="Telefonnummer oder E-Mail"
                        aria-invalid={contactTouched && !textContactValid}
                        aria-describedby={contactTouched && !textContactValid ? "hero-contact-error" : undefined}
                        required
                        maxLength={254}
                        value={contact}
                        onChange={e => setContact(e.target.value)}
                        onBlur={() => setContactTouched(true)}
                        placeholder="Telefonnummer / E-Mail"
                        className={fieldIcon}
                      />
                    </div>
                    {contactTouched && !textContactValid && (
                      <p id="hero-contact-error" className="text-xs text-red-300" role="status">
                        Bitte geben Sie eine gültige Telefonnummer oder E-Mail-Adresse ein.
                      </p>
                    )}
                  </div>
                ) : (
                  <motion.div
                    key="auswahl"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-5"
                  >
                    {step === 1 && <div>
                      <p className={sectionLabel}>{requestedService || "Fahrt"}</p>
                      <div className="space-y-2.5">
                        <AddressField
                          value={pickup}
                          onChange={setPickup}
                          placeholder="Abholort"
                          icon={MapPin}
                          inputClassName={fieldIcon}
                        />
                        <AddressField
                          value={destination}
                          onChange={setDestination}
                          placeholder="Zielort"
                          icon={Flag}
                          inputClassName={fieldIcon}
                        />
                        <div className="grid grid-cols-1 gap-2.5">
                          <div className="relative">
                            <Clock className="absolute left-3.5 top-3.5 h-4 w-4 text-white/55 pointer-events-none z-10" />
                            <select
                              value={timeSlot}
                              onChange={(e) => { setTimeSlot(e.target.value); setExpired(false); }}
                              aria-label="Abholzeit"
                              className={select}
                            >
                              <option value="">Abholzeit absprechen</option>
                              {timeSlots.map((slot) => (
                                <option key={slot.value} value={slot.value}>
                                  {slot.label}
                                </option>
                              ))}
                              <option value={CUSTOM_TIME}>Späterer Termin…</option>
                            </select>
                            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50 text-[10px]"><ChevronDown size={16} /></span>
                          </div>
                          <div className="relative">
                            <Users className="absolute left-3.5 top-3.5 h-4 w-4 text-white/55 pointer-events-none z-10" />
                            <select
                              value={passengers}
                              onChange={(e) => setPassengers(e.target.value)}
                              aria-label="Personenanzahl"
                              className={select}
                            >
                              {[1, 2, 3, 4, 5, 6, 7].map((count) => (
                                <option key={count} value={String(count)}>
                                  {count} {count === 1 ? "Person" : "Personen"}
                                </option>
                              ))}
                              <option value="8">8 oder mehr</option>
                            </select>
                            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50 text-[10px]"><ChevronDown size={16} /></span>
                          </div>
                        </div>

                        {expired && <p role="status" className="text-sm text-primary">Die gewählte Zeit ist verstrichen. Bitte prüfen Sie die Abholzeit.</p>}
                        {/* Freier Termin: erlaubt Vorbestellungen beliebig weit
                            im Voraus, nicht nur innerhalb der nächsten 24
                            Stunden. */}
                        {timeSlot === CUSTOM_TIME && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            transition={{ duration: 0.25 }}
                            className="overflow-hidden"
                          >
                            <div className="relative pt-0.5">
                              <CalendarClock className="absolute left-3.5 top-4 h-4 w-4 text-white/55 pointer-events-none z-10" />
                              <input
                                type="datetime-local"
                                value={customDateTime}
                                min={minDateTime}
                                onChange={(e) => setCustomDateTime(e.target.value)}
                                aria-label="Datum und Uhrzeit der Fahrt"
                                className={fieldIcon}
                              />
                            </div>
                          </motion.div>
                        )}
                      </div>
                    </div>}
                    {step === 2 && <div className="space-y-4">
                    <button type="button" onClick={() => setStep(1)} className="text-primary text-sm">Fahrt ändern</button>
                    <p className="text-white/85 text-sm break-words">
                      {pickup} → {destination}<br />
                      {passengers === "8" ? "8 oder mehr" : passengers} {passengers === "1" ? "Person" : "Personen"} · {summaryTime}
                    </p>
                    {/* ── Anmerkungen ── */}
                    <div>
                      <p className={sectionLabel}>Besondere Anmerkungen</p>
                      <div className="relative">
                        <MessageSquare className="absolute left-3.5 top-3.5 h-4 w-4 text-white/55 pointer-events-none" />
                        <textarea
                          value={rideNotes}
                          onChange={(e) => setRideNotes(e.target.value)}
                          rows={2}
                          aria-label="Besondere Anmerkungen (optional)" placeholder="z. B. Kindersitz, Rollator, viel Gepäck (optional)"
                          className={`${textarea} pl-11`}
                        />
                      </div>
                    </div>

                    {/* ── Kontakt ── */}
                    <div>
                      <p className={sectionLabel}>Kontakt</p>
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 gap-2.5">
                          <div className="relative">
                            <User className="absolute left-3.5 top-3.5 h-4 w-4 text-white/55 pointer-events-none" />
                            <input
                              type="text"
                              value={firstName}
                              onChange={(e) => setFirstName(e.target.value)}
                              aria-label="Vorname" placeholder="Vorname"
                              autoComplete="given-name"
                              className={fieldIcon}
                            />
                          </div>
                          <div className="relative">
                            <User className="absolute left-3.5 top-3.5 h-4 w-4 text-white/55 pointer-events-none" />
                            <input
                              type="text"
                              value={lastName}
                              onChange={(e) => setLastName(e.target.value)}
                              aria-label="Nachname (optional)" placeholder="Nachname (optional)"
                              autoComplete="family-name"
                              className={fieldIcon}
                            />
                          </div>
                        </div>
                        <div className="relative">
                          <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-white/55 pointer-events-none" />
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            aria-label="Telefonnummer" placeholder="Telefonnummer"
                            autoComplete="tel"
                            className={fieldIcon}
                          />
                        </div>
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-white/55 pointer-events-none" />
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            aria-label="E-Mail (optional)" placeholder="E-Mail (optional)"
                            autoComplete="email"
                            className={fieldIcon}
                          />
                        </div>
                      </div>
                    </div>
                  </div>}
                  </motion.div>
                )}

                {error && (
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-red-500/15 border border-red-500/20 text-red-400 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Fehler beim Senden. Bitte rufen Sie uns direkt an.</span>
                  </div>
                )}
                {mode === "auswahl" && step === 2 && <p className="text-sm text-white/75">Wir bestätigen Ihre Fahrt persönlich.</p>}
                <Button
                  type="submit"
                  size="lg"
                  disabled={!valid || createBooking.isPending}
                  className="w-full text-sm font-semibold"
                  isLoading={createBooking.isPending}
                >
                  {createBooking.isPending ? "Wird gesendet…" : mode === "auswahl" && step === 1 ? "Weiter" : mode === "text" ? "Nachricht senden" : "Fahrt anfragen"}
                </Button>

              </motion.form>
            )}
          </AnimatePresence>

        </div>
      </div>}
    </dialog>
  );
}
