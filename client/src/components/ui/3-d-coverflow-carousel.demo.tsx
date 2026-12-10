import { CoverFlowCarousel, type CoverFlowItem } from '@/components/ui/3-d-coverflow-carousel';

const DEMO_ITEMS: CoverFlowItem[] = [
  {
    id: 'karta',
    title: 'Karta Ledger Engine',
    img: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80',
    href: '/works/karta-ledger-engine',
  },
  {
    id: 'monolith',
    title: 'Monolith Design System',
    img: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1400&q=80',
    href: '/works/monolith-design-system',
  },
  {
    id: 'orbital',
    title: 'Orbital Spatial Lab',
    img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80',
    href: '/works/orbital-spatial-lab',
  },
];

export default function CoverFlowCarouselDemo() {
  return (
    <div className="w-full min-h-screen bg-ink flex items-center justify-center px-4">
      <CoverFlowCarousel items={DEMO_ITEMS} />
    </div>
  );
}
