import supafilmIcon from '@/assets/supafilm-icon.webp'
import repsetIcon from '@/assets/repset-icon.webp'
import mythikaIcon from '@/assets/mythika-icon.webp'
import ribeyeIcon from '@/assets/ribeye-icon.webp'
import barracudaCard from '@/assets/barracuda-card.webp'

export interface Project {
    id: number
    title: string
    description: { en: string; es: string }
    image: string
    liveUrl: string
    repoUrl?: string
    featured?: boolean
    tags?: string[]
}

export const projects: Project[] = [
    {
        id: 11,
        title: 'SupaFilm: Script to Screen',
        description: {
            en: 'An iOS teleprompter that keeps your eyeline on the lens, with AI script writing and one-take edits that turn a recording into a post-ready vertical video.',
            es: 'Un teleprompter para iOS que mantiene tu mirada en el lente, con escritura de guiones por IA y ediciones de una sola toma que convierten una grabación en un video vertical listo para publicar.',
        },
        image: supafilmIcon,
        liveUrl: '/supafilm',
        featured: true,
        tags: ['Flutter', 'iOS', 'AI'],
    },
    {
        id: 10,
        title: 'RepSet: Open Training Platform',
        description: {
            en: 'A free, open-source training app with a 500+ exercise library, templates, live session tracking and progress history, plus an AI assistant that builds routines.',
            es: 'Una app de entrenamiento gratuita y open source con una biblioteca de más de 500 ejercicios, plantillas, seguimiento de sesión en vivo e historial de progreso, más un asistente de IA que arma rutinas.',
        },
        image: repsetIcon,
        liveUrl: '/repset',
        repoUrl: 'https://github.com/oscarmiranda90/open-repset',
        featured: true,
        tags: ['Flutter', 'Dart', 'Open Source'],
    },
    {
        id: 9,
        title: 'Mythika: Puzzle Tournament',
        description: {
            en: 'A real-time puzzle battle game for iOS, with 9 gods across 3 pantheons and a 25-level campaign. Built with Flutter/BLoC, Supabase and Cloudflare Durable Objects for multiplayer.',
            es: 'Un juego de batallas de puzzle en tiempo real para iOS, con 9 dioses en 3 panteones y una campaña de 25 niveles. Flutter/BLoC, Supabase y Cloudflare Durable Objects para el multiplayer.',
        },
        image: mythikaIcon,
        liveUrl: 'https://apps.apple.com/us/app/mythika-puzzle-tournament/id6517363482',
        featured: true,
        tags: ['Flutter', 'BLoC', 'Cloudflare', 'Real-time'],
    },
    {
        id: 12,
        title: 'Barracuda Fencing',
        description: {
            en: 'A Florida fencing company run as a 100% automated business: an Astro website, GoHighLevel automations, Meta Ads campaigns and a WhatsApp bot.',
            es: 'Una empresa de cercas en Florida operada de forma 100% automatizada: sitio web en Astro, automatizaciones en GoHighLevel, campañas de Meta Ads y bot de WhatsApp.',
        },
        image: barracudaCard,
        liveUrl: 'https://www.barracudafencing.com',
        featured: true,
        tags: ['Astro', 'GoHighLevel', 'Automation', 'Meta Ads', 'WhatsApp bot'],
    },
    {
        id: 1,
        title: 'Invitta',
        description: {
            en: 'Web platform for creating digital invitations with RSVP management, seating charts, and event coordination tools.',
            es: 'Plataforma web para crear invitaciones digitales con gestión de confirmaciones, asignación de asientos y herramientas de coordinación de eventos.',
        },
        image: 'https://placehold.co/600x400/FDE047/000000?text=Invitta',
        liveUrl: 'https://invitta.app',
        featured: true,
        tags: ['Next.js', 'TypeScript', 'Cloudflare Workers', 'R2', 'Supabase', 'Web'],
    },
    {
        id: 2,
        title: 'TGC Maker',
        description: {
            en: 'Tool for creating beautiful trading game cards using shaders and layered composition, built for easy integration into Flutter apps or any production pipeline.',
            es: 'Herramienta para crear hermosas trading game cards usando shaders y composicion por capas, pensada para integrarse facilmente en apps Flutter o cualquier pipeline de produccion.',
        },
        image: 'https://placehold.co/600x400/0A0A0A/FDE047?text=TGC+Maker',
        liveUrl: 'https://tgc-maker-web.pages.dev',
        repoUrl: 'https://github.com/oscarmiranda90/tgc-maker',
        featured: true,
        tags: ['Flutter', 'Dart', 'Tooling'],
    },
    {
        id: 3,
        title: 'Moira: Manifestation Coach',
        description: {
            en: 'AI-powered manifestation and mindset coaching app to help users achieve their goals.',
            es: 'App de coaching de manifestación y mentalidad con IA para ayudar a los usuarios a alcanzar sus metas.',
        },
        image: 'https://placehold.co/600x400/000000/FDE047?text=Moira',
        liveUrl: 'https://apps.apple.com/us/app/moira-manifestation-journal/id6751951846',
        featured: true,
        tags: ['Flutter', 'Firebase', 'AI Companion'],
    },
    {
        id: 4,
        title: 'Ribeye: Carnivore Diet Tracker',
        description: {
            en: 'Nutrition tracker built for the carnivore diet - log meals, macros and stay on track.',
            es: 'Rastreador de nutrición para la dieta carnívora - registra comidas, macros y mantente en curso.',
        },
        image: ribeyeIcon,
        liveUrl: 'https://apps.apple.com/us/app/ribeye-carnivore-diet/id6754494858',
        featured: true,
        tags: ['Flutter', 'Supabase', 'Mobile'],
    },
    {
        id: 5,
        title: 'Dougsoluciones.com',
        description: {
            en: 'E-commerce and catalog platform for a clinical laboratory supply company. Sells reagents, consumables, and diagnostic equipment to labs across Venezuela.',
            es: 'Plataforma de e-commerce y catálogo para una empresa de insumos de laboratorio clínico. Vende reactivos, consumibles y equipos de diagnóstico a laboratorios en Venezuela.',
        },
        image: 'https://placehold.co/600x400/FDE047/000000?text=DougSoluciones',
        liveUrl: 'https://www.dougsoluciones.com',
        tags: ['React', 'E-commerce', 'Web'],
    },
    {
        id: 7,
        title: 'LEF Studio',
        description: {
            en: 'Creative production studio with a fully equipped multi-use space - portrait & commercial photography, video production, and podcast recording.',
            es: 'Estudio de producción creativa con un espacio multiuso completamente equipado - fotografía de retratos y comercial, producción de video y grabación de podcast.',
        },
        image: 'https://placehold.co/600x400/111111/FFFFFF?text=LEF+Studio',
        liveUrl: 'https://www.lefstudio.com/',
        tags: ['Next.js', 'Web'],
    },
    {
        id: 8,
        title: 'Hierro Negro',
        description: {
            en: 'E-commerce platform and admin panel for a construction materials retailer - hardware, steel, and building supplies sold wholesale and retail.',
            es: 'Plataforma de e-commerce y panel de administración para ferretería y materiales de construcción - hierro, herramientas e insumos al detal y al mayor.',
        },
        image: 'https://placehold.co/600x400/1a1a1a/FDE047?text=Hierro+Negro',
        liveUrl: 'https://hierronegro-react-13w.pages.dev/',
        tags: ['React', 'E-commerce', 'Web'],
    },
]
