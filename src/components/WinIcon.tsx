import { win7Icons, win7IconsSmall, type IconName } from '../data/icons'

type Props = {
  name: IconName
  className?: string
  alt?: string
  /** Drawn at 16px: prefer the hand-tuned small bitmap when there is one. */
  small?: boolean
}

export function WinIcon({ name, className, alt = '', small = false }: Props) {
  return <img className={className} src={(small && win7IconsSmall[name]) || win7Icons[name]} alt={alt} draggable="false" />
}
