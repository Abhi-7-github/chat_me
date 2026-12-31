export default function BrandLogo({ showText = true, showTagline = false, size = 'md' }) {
  const iconSize = size === 'lg' ? 44 : size === 'sm' ? 32 : 36;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="flex items-center justify-center rounded-xl shrink-0 border border-[#E2E8F0] bg-[#F1F5FF] shadow-xs"
        style={{ width: iconSize, height: iconSize }}
      >
        <svg
          width={Math.round(iconSize * 0.62)}
          height={Math.round(iconSize * 0.62)}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 6.5C4 5.11929 5.11929 4 6.5 4H17.5C18.8807 4 20 5.11929 20 6.5V14.5C20 15.8807 18.8807 17 17.5 17H10.5L6 20.5V17H6.5C5.11929 17 4 15.8807 4 14.5V6.5Z"
            fill="#FFFFFF"
            stroke="#071D70"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="10.5" r="1.25" fill="#071D70" />
          <circle cx="12" cy="10.5" r="1.25" fill="#FF7A18" />
          <circle cx="15" cy="10.5" r="1.25" fill="#071D70" />
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <div className="font-heading font-bold tracking-tight text-[#071D70] text-base">
            LEE <span className="text-[#FF7A18]">CHAT</span>
          </div>
          {showTagline && (
            <div className="text-[11px] font-medium tracking-wide text-[#64748B]">
              Connect Without Limits.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
