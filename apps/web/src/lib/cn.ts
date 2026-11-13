type ClassValue = string | false | null | undefined

/** Joins class names, skipping falsy values: cn('btn', isActive && 'btn-active'). */
export const cn = (...classes: ClassValue[]): string => classes.filter(Boolean).join(' ')
