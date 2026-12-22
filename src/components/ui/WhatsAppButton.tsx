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
    >
      <MessageCircle className="w-6 h-6 text-white shrink-0" fill="white" />
      <span className="hidden lg:inline text-xs font-bold tracking-tight whitespace-nowrap text-white">
        WhatsApp / Send Rx
      </span>
    </button>
  );
}
