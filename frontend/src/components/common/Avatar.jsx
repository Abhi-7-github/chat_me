export default function Avatar({
  initials,
  color = '#172D75',
  online = false,
  size = 'md',
  src = null,
}) {
  const sizeClasses = {
    xs: 'w-7 h-7 text-[11px]',
    sm: 'w-9 h-9 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-20 h-20 text-2xl',
  }[size];

  const dotSize = size === 'xl' || size === 'lg' ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5';

  return (
    <div className="relative inline-flex shrink-0">
      {src ? (
        <img
          src={src}
          alt={initials || 'User avatar'}
          className={`${sizeClasses} rounded-full object-cover border border-[var(--border-color)]`}
        />
      ) : (
        <div
          className={`${sizeClasses} rounded-full flex items-center justify-center font-heading font-semibold text-white select-none`}
          style={{ backgroundColor: color }}
        >
          {initials}
        </div>
      )}
      {online && (
        <span
          className={`absolute bottom-0 right-0 ${dotSize} rounded-full bg-[#22C55E] ring-2 ring-[var(--bg-sidebar)]`}
          title="Online"
        />
      )}
    </div>
  );
}
