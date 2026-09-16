import { win7Icons, type IconName } from '../data/icons'

type Props = {
  name: IconName
  className?: string
  alt?: string
}

export function WinIcon({ name, className, alt = '' }: Props) {
  return <img className={className} src={win7Icons[name]} alt={alt} draggable="false" />
}
