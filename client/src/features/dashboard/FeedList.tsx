import type { CSSProperties, ReactNode } from 'react';
import AnimatedList from '@/components/react-bits/AnimatedList';

export interface FeedItem {
  id: number;
  title: ReactNode;
  description: ReactNode;
  meta: ReactNode;
  icon: ReactNode;
}

/** Flat rows instead of the component's default raised tiles, to sit inside a panel. */
const flat = {
  '--al-tile': 'transparent',
  '--al-tile-edge': 'transparent',
  '--al-tile-highlight': 'transparent',
  '--al-tile-shadow': '0 0 transparent',
  '--al-ink': 'hsl(var(--foreground))',
  '--al-muted': 'hsl(var(--muted))',
  '--al-well': 'transparent'
} as CSSProperties;

/** A short list of things to open: point, or use the arrow keys, and press Enter. */
export function FeedList({ label, items, onSelect }: { label: string; items: FeedItem[]; onSelect: () => void }) {
  return (
    <div className="p-1 md:p-1.5">
      <AnimatedList
        label={label}
        items={items}
        onItemSelect={onSelect}
        theme="light"
        accentColor="#1458cc"
        animation="fade"
        animateOnce
        frame={false}
        showGradients={false}
        displayScrollbar={false}
        radius={8}
        gap={2}
        width="100%"
        maxHeight="none"
        style={flat}
      />
    </div>
  );
}
