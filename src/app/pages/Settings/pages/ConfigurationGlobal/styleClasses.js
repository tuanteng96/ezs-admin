export const mutedClass = 'text-[13px] text-[color:var(--config-muted)]'
export const enabledClass = 'text-[13px] text-[#16836e] dark:text-[#64d4b6]'

const buttonBaseClass =
  'inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[9px] border px-4 py-2.5 text-[13px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[color:var(--config-accent)] [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0'

export const buttonClass = `${buttonBaseClass} border-[color:var(--config-border)] bg-[var(--config-surface)] text-[color:var(--config-text)] hover:border-[color:var(--config-accent)] hover:bg-[var(--config-subtle)]`

export const softButtonClass = `${buttonBaseClass} border-transparent bg-[var(--config-tint)] text-[color:var(--config-accent)] hover:border-[color:var(--config-accent)] hover:bg-[var(--config-subtle)]`

export const primaryButtonClass = `${buttonBaseClass} border-transparent bg-primary text-white hover:bg-primary/90`

export const typeClass =
  'inline-block w-fit rounded-[5px] border border-[color:var(--config-border)] bg-[var(--config-subtle)] px-1.5 py-0.5 [font-family:monospace] text-[11px] leading-[1.5] text-[color:var(--config-muted)]'

export const previewClass =
  'min-w-0 rounded-[14px] border border-[color:var(--config-border)] bg-[var(--config-surface)] p-[18px] [@media(min-width:1100px)]:sticky [@media(min-width:1100px)]:top-4'

export const previewTitleClass =
  'mb-1.5 flex items-center gap-2 text-sm font-semibold [&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0'
