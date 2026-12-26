import { MessageCircle } from 'lucide-react';
import { whatsappHref } from '@/config/site';

interface WhatsAppButtonProps {
  phoneNumber?: string;
  message?: string;
}

export function WhatsAppButton({
  phoneNumber = '',
  message = 'Hi, I want to book a test at Sawariya Diagnostic.',
}: WhatsAppButtonProps) {
  const handleClick = () => {
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = whatsappHref(message) || (phoneNumber ? `https://wa.me/${phoneNumber}?text=${encodedMessage}` : undefined);
    if (whatsappUrl) window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="whatsapp-float squircle-btn apple-pressable !hidden sm:!flex items-center justify-center cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
      aria-label="WhatsApp or send prescription photo"
      title="WhatsApp / Send Rx"
    >
      <MessageCircle className="w-6 h-6 text-white shrink-0" fill="white" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full right-0 mb-2 rounded-[10px] bg-[#0A1128] px-2.5 py-1 text-[11px] font-bold text-white whitespace-nowrap shadow-lg opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0"
      >
        WhatsApp / Send Rx
      </span>
    </button>
  );
}
