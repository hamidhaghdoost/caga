import type { ComponentType, SVGProps } from 'react'
import { PlusIcon as OPlus } from '@heroicons/react/24/outline'
import { PlusIcon as MPlus } from '@heroicons/react/20/solid'
import { PlusIcon as SPlus } from '@heroicons/react/16/solid'
import { ChevronLeftIcon as OChevronLeft } from '@heroicons/react/24/outline'
import { ChevronLeftIcon as MChevronLeft } from '@heroicons/react/20/solid'
import { ChevronLeftIcon as SChevronLeft } from '@heroicons/react/16/solid'
import { ChevronRightIcon as OChevronRight } from '@heroicons/react/24/outline'
import { ChevronRightIcon as MChevronRight } from '@heroicons/react/20/solid'
import { ChevronRightIcon as SChevronRight } from '@heroicons/react/16/solid'
import { ChevronDownIcon as OChevronDown } from '@heroicons/react/24/outline'
import { ChevronDownIcon as MChevronDown } from '@heroicons/react/20/solid'
import { ChevronDownIcon as SChevronDown } from '@heroicons/react/16/solid'
import { BanknotesIcon as OBanknotes } from '@heroicons/react/24/outline'
import { BanknotesIcon as MBanknotes } from '@heroicons/react/20/solid'
import { BanknotesIcon as SBanknotes } from '@heroicons/react/16/solid'
import { UsersIcon as OUsers } from '@heroicons/react/24/outline'
import { UsersIcon as MUsers } from '@heroicons/react/20/solid'
import { UsersIcon as SUsers } from '@heroicons/react/16/solid'
import { ArrowsRightLeftIcon as OArrowsRightLeft } from '@heroicons/react/24/outline'
import { ArrowsRightLeftIcon as MArrowsRightLeft } from '@heroicons/react/20/solid'
import { ArrowsRightLeftIcon as SArrowsRightLeft } from '@heroicons/react/16/solid'
import { FireIcon as OFire } from '@heroicons/react/24/outline'
import { FireIcon as MFire } from '@heroicons/react/20/solid'
import { FireIcon as SFire } from '@heroicons/react/16/solid'
import { ChartPieIcon as OChartPie } from '@heroicons/react/24/outline'
import { ChartPieIcon as MChartPie } from '@heroicons/react/20/solid'
import { ChartPieIcon as SChartPie } from '@heroicons/react/16/solid'
import { CalendarDaysIcon as OCalendarDays } from '@heroicons/react/24/outline'
import { CalendarDaysIcon as MCalendarDays } from '@heroicons/react/20/solid'
import { CalendarDaysIcon as SCalendarDays } from '@heroicons/react/16/solid'
import { CalculatorIcon as OCalculator } from '@heroicons/react/24/outline'
import { CalculatorIcon as MCalculator } from '@heroicons/react/20/solid'
import { CalculatorIcon as SCalculator } from '@heroicons/react/16/solid'
import { TrophyIcon as OTrophy } from '@heroicons/react/24/outline'
import { TrophyIcon as MTrophy } from '@heroicons/react/20/solid'
import { TrophyIcon as STrophy } from '@heroicons/react/16/solid'
import { PauseIcon as OPause } from '@heroicons/react/24/outline'
import { PauseIcon as MPause } from '@heroicons/react/20/solid'
import { PauseIcon as SPause } from '@heroicons/react/16/solid'
import { PlayIcon as OPlay } from '@heroicons/react/24/outline'
import { PlayIcon as MPlay } from '@heroicons/react/20/solid'
import { PlayIcon as SPlay } from '@heroicons/react/16/solid'
import { BackwardIcon as OBackward } from '@heroicons/react/24/outline'
import { BackwardIcon as MBackward } from '@heroicons/react/20/solid'
import { BackwardIcon as SBackward } from '@heroicons/react/16/solid'
import { XMarkIcon as OXMark } from '@heroicons/react/24/outline'
import { XMarkIcon as MXMark } from '@heroicons/react/20/solid'
import { XMarkIcon as SXMark } from '@heroicons/react/16/solid'
import { PlayCircleIcon as OPlayCircle } from '@heroicons/react/24/outline'
import { PlayCircleIcon as MPlayCircle } from '@heroicons/react/20/solid'
import { PlayCircleIcon as SPlayCircle } from '@heroicons/react/16/solid'
import { PencilSquareIcon as OPencilSquare } from '@heroicons/react/24/outline'
import { PencilSquareIcon as MPencilSquare } from '@heroicons/react/20/solid'
import { PencilSquareIcon as SPencilSquare } from '@heroicons/react/16/solid'
import { TrashIcon as OTrash } from '@heroicons/react/24/outline'
import { TrashIcon as MTrash } from '@heroicons/react/20/solid'
import { TrashIcon as STrash } from '@heroicons/react/16/solid'
import { LockClosedIcon as OLockClosed } from '@heroicons/react/24/outline'
import { LockClosedIcon as MLockClosed } from '@heroicons/react/20/solid'
import { LockClosedIcon as SLockClosed } from '@heroicons/react/16/solid'
import { UserPlusIcon as OUserPlus } from '@heroicons/react/24/outline'
import { UserPlusIcon as MUserPlus } from '@heroicons/react/20/solid'
import { UserPlusIcon as SUserPlus } from '@heroicons/react/16/solid'
import { ArchiveBoxIcon as OArchiveBox } from '@heroicons/react/24/outline'
import { ArchiveBoxIcon as MArchiveBox } from '@heroicons/react/20/solid'
import { ArchiveBoxIcon as SArchiveBox } from '@heroicons/react/16/solid'
import { ArrowUturnLeftIcon as OArrowUturnLeft } from '@heroicons/react/24/outline'
import { ArrowUturnLeftIcon as MArrowUturnLeft } from '@heroicons/react/20/solid'
import { ArrowUturnLeftIcon as SArrowUturnLeft } from '@heroicons/react/16/solid'
import { ShieldCheckIcon as OShieldCheck } from '@heroicons/react/24/outline'
import { ShieldCheckIcon as MShieldCheck } from '@heroicons/react/20/solid'
import { ShieldCheckIcon as SShieldCheck } from '@heroicons/react/16/solid'
import { KeyIcon as OKey } from '@heroicons/react/24/outline'
import { KeyIcon as MKey } from '@heroicons/react/20/solid'
import { KeyIcon as SKey } from '@heroicons/react/16/solid'
import { ArrowRightStartOnRectangleIcon as OArrowRightStartOnRectangle } from '@heroicons/react/24/outline'
import { ArrowRightStartOnRectangleIcon as MArrowRightStartOnRectangle } from '@heroicons/react/20/solid'
import { ArrowRightStartOnRectangleIcon as SArrowRightStartOnRectangle } from '@heroicons/react/16/solid'
import { HomeIcon as OHome } from '@heroicons/react/24/outline'
import { HomeIcon as MHome } from '@heroicons/react/20/solid'
import { HomeIcon as SHome } from '@heroicons/react/16/solid'
import { ChartBarIcon as OChartBar } from '@heroicons/react/24/outline'
import { ChartBarIcon as MChartBar } from '@heroicons/react/20/solid'
import { ChartBarIcon as SChartBar } from '@heroicons/react/16/solid'
import { FaceSmileIcon as OFaceSmile } from '@heroicons/react/24/outline'
import { FaceSmileIcon as MFaceSmile } from '@heroicons/react/20/solid'
import { FaceSmileIcon as SFaceSmile } from '@heroicons/react/16/solid'
import { BuildingStorefrontIcon as OBuildingStorefront } from '@heroicons/react/24/outline'
import { BuildingStorefrontIcon as MBuildingStorefront } from '@heroicons/react/20/solid'
import { BuildingStorefrontIcon as SBuildingStorefront } from '@heroicons/react/16/solid'
import { Bars2Icon as OBars2 } from '@heroicons/react/24/outline'
import { Bars2Icon as MBars2 } from '@heroicons/react/20/solid'
import { Bars2Icon as SBars2 } from '@heroicons/react/16/solid'
import { Cog6ToothIcon as OCog6Tooth } from '@heroicons/react/24/outline'
import { Cog6ToothIcon as MCog6Tooth } from '@heroicons/react/20/solid'
import { Cog6ToothIcon as SCog6Tooth } from '@heroicons/react/16/solid'
import { ChevronUpDownIcon as OChevronUpDown } from '@heroicons/react/24/outline'
import { ChevronUpDownIcon as MChevronUpDown } from '@heroicons/react/20/solid'
import { ChevronUpDownIcon as SChevronUpDown } from '@heroicons/react/16/solid'
import { CheckIcon as OCheck } from '@heroicons/react/24/outline'
import { CheckIcon as MCheck } from '@heroicons/react/20/solid'
import { CheckIcon as SCheck } from '@heroicons/react/16/solid'
import { EyeIcon as OEye } from '@heroicons/react/24/outline'
import { EyeIcon as MEye } from '@heroicons/react/20/solid'
import { EyeIcon as SEye } from '@heroicons/react/16/solid'
import { EyeSlashIcon as OEyeSlash } from '@heroicons/react/24/outline'
import { EyeSlashIcon as MEyeSlash } from '@heroicons/react/20/solid'
import { EyeSlashIcon as SEyeSlash } from '@heroicons/react/16/solid'
import { UserIcon as OUser } from '@heroicons/react/24/outline'
import { UserIcon as MUser } from '@heroicons/react/20/solid'
import { UserIcon as SUser } from '@heroicons/react/16/solid'
import { SunIcon as OSun } from '@heroicons/react/24/outline'
import { SunIcon as MSun } from '@heroicons/react/20/solid'
import { SunIcon as SSun } from '@heroicons/react/16/solid'
import { MoonIcon as OMoon } from '@heroicons/react/24/outline'
import { MoonIcon as MMoon } from '@heroicons/react/20/solid'
import { MoonIcon as SMoon } from '@heroicons/react/16/solid'
import { ComputerDesktopIcon as OComputerDesktop } from '@heroicons/react/24/outline'
import { ComputerDesktopIcon as MComputerDesktop } from '@heroicons/react/20/solid'
import { ComputerDesktopIcon as SComputerDesktop } from '@heroicons/react/16/solid'
import { LockOpenIcon as OLockOpen } from '@heroicons/react/24/outline'
import { LockOpenIcon as MLockOpen } from '@heroicons/react/20/solid'
import { LockOpenIcon as SLockOpen } from '@heroicons/react/16/solid'
import { ExclamationTriangleIcon as OExclamationTriangle } from '@heroicons/react/24/outline'
import { ExclamationTriangleIcon as MExclamationTriangle } from '@heroicons/react/20/solid'
import { ExclamationTriangleIcon as SExclamationTriangle } from '@heroicons/react/16/solid'
import { CheckCircleIcon as OCheckCircle } from '@heroicons/react/24/outline'
import { CheckCircleIcon as MCheckCircle } from '@heroicons/react/20/solid'
import { CheckCircleIcon as SCheckCircle } from '@heroicons/react/16/solid'

type Svg = ComponentType<SVGProps<SVGSVGElement>>
export type IconName = 'plus' | 'chevron-left' | 'chevron-right' | 'chevron-down' | 'banknotes' | 'users' | 'arrows-right-left' | 'fire' | 'chart-pie' | 'calendar-days' | 'calculator' | 'trophy' | 'pause' | 'play' | 'backward' | 'x-mark' | 'play-circle' | 'pencil-square' | 'trash' | 'lock-closed' | 'user-plus' | 'archive-box' | 'arrow-uturn-left' | 'shield-check' | 'key' | 'arrow-right-start-on-rectangle' | 'home' | 'chart-bar' | 'face-smile' | 'building-storefront' | 'bars-2' | 'cog' | 'chevrons-up-down' | 'check' | 'eye' | 'eye-slash' | 'user' | 'sun' | 'moon' | 'computer-desktop' | 'lock-open' | 'exclamation-triangle' | 'check-circle'
export type IconVariant = 'outline' | 'mini' | 'micro'

const icons: Record<IconName, Record<IconVariant, Svg>> = {
  'plus': { outline: OPlus, mini: MPlus, micro: SPlus },
  'chevron-left': { outline: OChevronLeft, mini: MChevronLeft, micro: SChevronLeft },
  'chevron-right': { outline: OChevronRight, mini: MChevronRight, micro: SChevronRight },
  'chevron-down': { outline: OChevronDown, mini: MChevronDown, micro: SChevronDown },
  'banknotes': { outline: OBanknotes, mini: MBanknotes, micro: SBanknotes },
  'users': { outline: OUsers, mini: MUsers, micro: SUsers },
  'arrows-right-left': { outline: OArrowsRightLeft, mini: MArrowsRightLeft, micro: SArrowsRightLeft },
  'fire': { outline: OFire, mini: MFire, micro: SFire },
  'chart-pie': { outline: OChartPie, mini: MChartPie, micro: SChartPie },
  'calendar-days': { outline: OCalendarDays, mini: MCalendarDays, micro: SCalendarDays },
  'calculator': { outline: OCalculator, mini: MCalculator, micro: SCalculator },
  'trophy': { outline: OTrophy, mini: MTrophy, micro: STrophy },
  'pause': { outline: OPause, mini: MPause, micro: SPause },
  'play': { outline: OPlay, mini: MPlay, micro: SPlay },
  'backward': { outline: OBackward, mini: MBackward, micro: SBackward },
  'x-mark': { outline: OXMark, mini: MXMark, micro: SXMark },
  'play-circle': { outline: OPlayCircle, mini: MPlayCircle, micro: SPlayCircle },
  'pencil-square': { outline: OPencilSquare, mini: MPencilSquare, micro: SPencilSquare },
  'trash': { outline: OTrash, mini: MTrash, micro: STrash },
  'lock-closed': { outline: OLockClosed, mini: MLockClosed, micro: SLockClosed },
  'user-plus': { outline: OUserPlus, mini: MUserPlus, micro: SUserPlus },
  'archive-box': { outline: OArchiveBox, mini: MArchiveBox, micro: SArchiveBox },
  'arrow-uturn-left': { outline: OArrowUturnLeft, mini: MArrowUturnLeft, micro: SArrowUturnLeft },
  'shield-check': { outline: OShieldCheck, mini: MShieldCheck, micro: SShieldCheck },
  'key': { outline: OKey, mini: MKey, micro: SKey },
  'arrow-right-start-on-rectangle': { outline: OArrowRightStartOnRectangle, mini: MArrowRightStartOnRectangle, micro: SArrowRightStartOnRectangle },
  'home': { outline: OHome, mini: MHome, micro: SHome },
  'chart-bar': { outline: OChartBar, mini: MChartBar, micro: SChartBar },
  'face-smile': { outline: OFaceSmile, mini: MFaceSmile, micro: SFaceSmile },
  'building-storefront': { outline: OBuildingStorefront, mini: MBuildingStorefront, micro: SBuildingStorefront },
  'bars-2': { outline: OBars2, mini: MBars2, micro: SBars2 },
  'cog': { outline: OCog6Tooth, mini: MCog6Tooth, micro: SCog6Tooth },
  'chevrons-up-down': { outline: OChevronUpDown, mini: MChevronUpDown, micro: SChevronUpDown },
  'check': { outline: OCheck, mini: MCheck, micro: SCheck },
  'eye': { outline: OEye, mini: MEye, micro: SEye },
  'eye-slash': { outline: OEyeSlash, mini: MEyeSlash, micro: SEyeSlash },
  'user': { outline: OUser, mini: MUser, micro: SUser },
  'sun': { outline: OSun, mini: MSun, micro: SSun },
  'moon': { outline: OMoon, mini: MMoon, micro: SMoon },
  'computer-desktop': { outline: OComputerDesktop, mini: MComputerDesktop, micro: SComputerDesktop },
  'lock-open': { outline: OLockOpen, mini: MLockOpen, micro: SLockOpen },
  'exclamation-triangle': { outline: OExclamationTriangle, mini: MExclamationTriangle, micro: SExclamationTriangle },
  'check-circle': { outline: OCheckCircle, mini: MCheckCircle, micro: SCheckCircle },
}

export function Icon({ name, variant = 'outline', className = '' }: { name: IconName; variant?: IconVariant; className?: string }) {
  const Cmp = icons[name][variant]
  const size = variant === 'micro' ? 'size-4' : variant === 'mini' ? 'size-5' : 'size-6'
  return <Cmp aria-hidden="true" className={`shrink-0 ${size} ${className}`} data-flux-icon />
}
