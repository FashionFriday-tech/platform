'use client';
import React, { useEffect, useRef, useState } from 'react';

import { CONTACT_INQUIRY_TYPES, CreateContactInquirySchema } from '@ff/schemas';
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  HandshakeIcon,
  InstagramIcon,
  MailIcon,
  MapPinIcon,
  SendIcon,
  SparklesIcon,
  StoreIcon,
  UsersIcon,
} from '@ff/ui';
import { toast } from 'sonner';

import { SOCIAL_PROFILES } from '@/config/social';

interface InteractionCardProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
  tag: string;
  onClick?: () => void;
}

// CUSTOM SELECT WITH RADIO BUTTONS
const CustomSelect = ({
  options,
  label,
  value,
  onChange,
}: {
  options: readonly string[];
  label: string;
  value: string;
  onChange: (value: string) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative space-y-1" ref={dropdownRef}>
      <label className="text-foreground-subtle ml-4 text-[10px] font-black tracking-widest uppercase">
        {label}
      </label>
      <div
        onClick={() => {
          setIsOpen(!isOpen);
        }}
        className="border-border bg-background hover:border-brand flex w-full cursor-pointer items-center justify-between rounded-full border px-8 py-5 transition-colors"
      >
        <span className="text-[11px] font-black tracking-widest uppercase select-none">
          {value}
        </span>
        <ChevronDownIcon
          size={16}
          className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {isOpen && (
        <div className="bg-background border-border animate-in fade-in zoom-in-95 absolute top-full left-0 z-50 mt-2 w-full rounded-[2.5rem] border p-2 shadow-2xl duration-200">
          {options.map((option) => (
            <div
              key={option}
              onClick={() => {
                onChange(option);
                setIsOpen(false);
              }}
              className="hover:bg-background-muted group flex cursor-pointer items-center justify-between rounded-full px-6 py-4 text-sm font-black uppercase transition-colors"
            >
              <span>{option}</span>
              {/* CUSTOM RADIO BUTTON */}
              <div
                className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition-all ${
                  value === option ? 'border-brand' : 'border-border'
                }`}
              >
                {value === option && (
                  <div className="bg-brand animate-in zoom-in h-2 w-2 rounded-full duration-300" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

type InquiryType = (typeof CONTACT_INQUIRY_TYPES)[number];

export function ContactPage() {
  const [inquiryType, setInquiryType] = useState<InquiryType>(CONTACT_INQUIRY_TYPES[0]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const formSectionRef = useRef<HTMLDivElement>(null);

  const selectInquiryAndScroll = (type: InquiryType) => {
    setInquiryType(type);
    setSubmitStatus(null);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitStatus(null);

    const parsed = CreateContactInquirySchema.safeParse({
      inquiryType,
      fullName,
      email,
      websiteUrl: websiteUrl.trim() || undefined,
      message,
    });

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Please check your form details.';
      setSubmitStatus({ type: 'error', text: firstError });
      toast.error(firstError);
      return;
    }

    setIsSubmitting(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
      const res = await fetch(`${API_URL}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const json = (await res.json().catch(() => ({}))) as { message?: string | string[] };

      if (!res.ok) {
        const apiMessage = Array.isArray(json.message)
          ? json.message[0]
          : json.message || 'Failed to send inquiry. Please try again.';
        throw new Error(apiMessage);
      }

      const successMsg =
        (typeof json.message === 'string' && json.message) ||
        'Your inquiry has been received. Our team will get back to you shortly.';
      setSubmitStatus({ type: 'success', text: successMsg });
      toast.success(successMsg);
      setFullName('');
      setEmail('');
      setWebsiteUrl('');
      setMessage('');
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setSubmitStatus({ type: 'error', text: errorMsg });
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-background text-foreground min-h-screen pb-20 transition-colors duration-500">
      {/* 1. SOFT HERO SECTION */}
      <section className="px-6 pt-32 pb-20">
        <div className="mx-auto max-w-7xl space-y-8 text-center">
          <div className="border-border bg-background-muted inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-black tracking-[0.3em] uppercase">
            <span className="relative flex h-2 w-2">
              <span className="bg-brand absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
              <span className="bg-brand relative inline-flex h-2 w-2 rounded-full" />
            </span>
            Direct Access Node
          </div>
          <h1 className="text-6xl leading-[0.9] font-black tracking-[-0.04em] uppercase italic md:text-[8vw]">
            Let's Build <br />
            <span className="text-foreground-subtle italic">The Future.</span>
          </h1>
          <p className="text-foreground-muted mx-auto max-w-xl text-lg font-medium italic">
            Whether you're looking for a fit, a partnership, or a platform to sell—you've reached
            the right coordinate.
          </p>
        </div>
      </section>

      {/* 2. THE CURVED INTERACTION TILES */}
      <section className="mx-auto mb-32 grid max-w-7xl grid-cols-1 gap-6 px-6 md:grid-cols-2 lg:grid-cols-4">
        <InteractionCard
          icon={<SparklesIcon size={24} />}
          title="Influencer"
          desc="Join our Ambassador Program"
          tag="Creators"
          onClick={() => {
            selectInquiryAndScroll('Influencer / Content Creator');
          }}
        />
        <InteractionCard
          icon={<StoreIcon size={24} />}
          title="Seller"
          desc="List your brand on our platform"
          tag="B2B"
          onClick={() => {
            selectInquiryAndScroll('Brand / Seller Application');
          }}
        />
        <InteractionCard
          icon={<HandshakeIcon size={24} />}
          title="Partner"
          desc="Collaborations & Marketing"
          tag="Strategic"
          onClick={() => {
            selectInquiryAndScroll('Strategic Partner / Collab');
          }}
        />
        <InteractionCard
          icon={<UsersIcon size={24} />}
          title="Support"
          desc="Order & Sizing Assistance"
          tag="Client"
          onClick={() => {
            selectInquiryAndScroll('Customer Support');
          }}
        />
      </section>

      {/* 3. MULTI-PURPOSE DISPATCH CENTER */}
      <section className="mx-auto max-w-7xl">
        <div className="bg-background border-border relative overflow-hidden rounded-[4rem] border">
          <div className="relative z-10 grid grid-cols-1 gap-16 lg:grid-cols-12">
            {/* LEFT: INFO */}
            <div className="space-y-12 p-10 md:p-20 lg:col-span-5">
              <div className="space-y-6">
                <h2 className="text-5xl leading-none font-black tracking-tighter uppercase italic">
                  Drop us <br /> a note.
                </h2>
                <p className="text-foreground-muted max-w-sm leading-relaxed font-medium">
                  Select your inquiry type so we can route your message to the correct department
                  immediately.
                </p>
              </div>

              <div className="space-y-8">
                <a
                  href={SOCIAL_PROFILES.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex cursor-pointer items-center gap-6"
                >
                  <div className="bg-background border-border rounded-full border p-4 transition-transform group-hover:scale-110">
                    <ArrowUpRightIcon size={20} />
                  </div>
                  <div>
                    <span className="border-brand border-b text-sm font-black tracking-widest uppercase italic">
                      WhatsApp Support: +91 75589 69093
                    </span>
                    <p className="text-foreground-subtle mt-1 text-[10px] font-bold tracking-wider uppercase">
                      Order Help, Tracking &amp; Return Claims
                    </p>
                  </div>
                </a>
                <a
                  href="mailto:support@fashionfriday.in"
                  className="group flex cursor-pointer items-center gap-6"
                >
                  <div className="bg-background border-border rounded-full border p-4 transition-transform group-hover:scale-110">
                    <MailIcon size={20} />
                  </div>
                  <div>
                    <span className="border-brand border-b text-sm font-black tracking-widest uppercase italic">
                      support@fashionfriday.in
                    </span>
                    <p className="text-foreground-subtle mt-1 text-[10px] font-bold tracking-wider uppercase">
                      Official Support &amp; Grievance Email
                    </p>
                  </div>
                </a>
                <a
                  href={SOCIAL_PROFILES.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex cursor-pointer items-center gap-6"
                >
                  <div className="bg-background border-border rounded-full border p-4 transition-transform group-hover:scale-110">
                    <InstagramIcon size={20} />
                  </div>
                  <span className="border-brand border-b text-sm font-black tracking-widest uppercase italic">
                    @fashionfriday.in
                  </span>
                </a>
                <div className="flex items-start gap-6">
                  <div className="bg-background border-border rounded-full border p-4">
                    <MapPinIcon size={20} />
                  </div>
                  <div>
                    <span className="text-sm font-black tracking-widest uppercase italic">
                      FASHION FRIDAY
                    </span>
                    <address className="text-foreground-subtle mt-1 text-[11px] leading-relaxed font-bold tracking-wider uppercase not-italic">
                      Forza Mall, Chembra Road, Near Tirur Bus Stand
                      <br />
                      Tirur, Kerala 676101, India
                    </address>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: THE FORM */}
            <div
              id="contact-form"
              ref={formSectionRef}
              className="bg-background border-border rounded-[3rem] border p-6 shadow-2xl shadow-black/5 md:p-12 lg:col-span-7"
            >
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="space-y-1">
                  <CustomSelect
                    label="I am reaching out as a..."
                    options={CONTACT_INQUIRY_TYPES}
                    value={inquiryType}
                    onChange={(val) => {
                      setInquiryType(val as InquiryType);
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                    }}
                    placeholder="FULL NAME"
                    className="border-border focus:border-brand w-full rounded-full border bg-transparent px-8 py-5 text-[11px] font-black tracking-widest uppercase outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                    }}
                    placeholder="EMAIL ADDRESS"
                    className="border-border focus:border-brand w-full rounded-full border bg-transparent px-8 py-5 text-[11px] font-black tracking-widest uppercase outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-foreground-subtle ml-4 text-[10px] font-black tracking-widest uppercase">
                    Portfolio / Website Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => {
                      setWebsiteUrl(e.target.value);
                    }}
                    placeholder="HTTPS://"
                    className="border-border focus:border-brand w-full rounded-full border bg-transparent px-8 py-5 text-[11px] font-black tracking-widest uppercase outline-none"
                  />
                </div>

                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                  }}
                  placeholder="TELL US ABOUT YOUR VISION..."
                  className="border-border focus:border-brand w-full resize-none rounded-4xl border bg-transparent px-8 py-6 text-[11px] font-black tracking-widest uppercase outline-none"
                />

                {submitStatus && (
                  <p
                    role="status"
                    className={`rounded-2xl border px-5 py-3 text-xs font-bold tracking-wider uppercase ${
                      submitStatus.type === 'success'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                        : 'border-red-500/30 bg-red-500/10 text-red-500'
                    }`}
                  >
                    {submitStatus.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-brand text-brand-foreground flex w-full cursor-pointer items-center justify-center gap-4 rounded-full py-6 text-[11px] font-black tracking-[0.4em] uppercase transition-all hover:scale-[0.98] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? 'Sending...' : 'Send Transmission'} <SendIcon size={16} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER MINI */}
      <footer className="px-6 py-10 pb-6 text-center">
        <p className="text-[10px] tracking-[1em] text-white/30 uppercase">
          Fashion Friday © 2026 / Defined in India
        </p>
      </footer>
    </div>
  );
}

function InteractionCard({ icon, title, desc, tag, onClick }: InteractionCardProps) {
  return (
    <div
      onClick={onClick}
      className="bg-background border-border hover:bg-brand hover:text-brand-foreground group relative cursor-pointer overflow-hidden rounded-[3rem] border p-8 shadow-sm transition-all duration-500"
    >
      <div className="absolute top-6 right-8 text-[10px] font-black tracking-widest uppercase opacity-20">
        {tag}
      </div>
      <div className="relative z-10 space-y-12">
        <div className="bg-background-muted group-hover:bg-brand-foreground group-hover:text-brand border-border w-fit rounded-2xl border p-4 transition-colors">
          {icon}
        </div>
        <div className="space-y-2">
          <h3 className="flex items-center gap-2 text-2xl font-black tracking-tighter uppercase italic">
            {title}{' '}
            <ChevronRightIcon
              size={20}
              className="-translate-x-4 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
            />
          </h3>
          <p className="text-xs leading-tight font-medium tracking-widest uppercase opacity-60">
            {desc}
          </p>
        </div>
      </div>
    </div>
  );
}
