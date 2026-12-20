import { GraduationCap } from 'lucide-react';

export default function Logo({ light = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 18 : 22;
  const boxSize = size === 'sm' ? 32 : 40;
  return (
    <div className="flex items-center gap-2" style={{ gap: '0.65rem' }}>
      <div
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: 10,
          background: 'linear-gradient(135deg, #2563eb, #0b1e42)',
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
          flexShrink: 0,
        }}
      >
        <GraduationCap size={iconSize} />
      </div>
      <div style={{ lineHeight: 1.1 }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: size === 'sm' ? '1.05rem' : '1.22rem',
            color: light ? '#ffffff' : 'var(--text-primary)',
            letterSpacing: '-0.02em',
          }}
        >
          My College
        </div>
        <div
          style={{
            fontSize: '0.68rem',
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: light ? '#93c5fd' : 'var(--royal-600)',
          }}
        >
          Excellence · Innovation
        </div>
      </div>
    </div>
  );
}
