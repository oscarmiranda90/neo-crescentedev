import screenshot from '@/assets/ribeye-screenshot.webp'
import TRexMascot from './TRexMascot'

export default function RibeyeHomePreview({ paused, reduced, active }: { paused: boolean; reduced: boolean; active: boolean }) {
    return (
        <div className="ribeye-home-preview">
            <img src={screenshot} alt="" width={885} height={1920} decoding="async" loading="eager" />
            <div className="ribeye-home-preview__habitat">
                <svg className="ribeye-home-preview__ground" viewBox="0 0 512 512" fill="none" aria-hidden="true">
                    <path d="M8 430H504 M30 485 Q42 459 54 485 M446 475 Q458 447 474 475 M80 430 Q85 414 91 430 M396 430L406 409 417 430Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="431" cy="45" r="24" stroke="currentColor" strokeWidth="2" />
                </svg>
                <TRexMascot playful paused={paused || !active} reduced={reduced} />
            </div>
        </div>
    )
}
