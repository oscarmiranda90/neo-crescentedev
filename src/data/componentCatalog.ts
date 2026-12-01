// The still and clip were rendered with Vivi's original shader and procedural paper.
import slimeCover from '@/assets/slime-tile.webp'
import slimeClip from '@/assets/slime-tile.mp4'
import stickerCover from '@/assets/sticker-peel-tile.webp'
import stickerClip from '@/assets/sticker-peel-tile.mp4'

type ComponentEntry = {
  slug: string
  title: string
  category: 'shaders' | 'interactions' | 'textures'
  license: string
  image: string
  clip?: string
  imageAltKey: string
  descriptionKey: string
}

export const componentCatalog: readonly ComponentEntry[] = [
  {
    slug: 'slime',
    title: 'Slime Canvas',
    category: 'shaders',
    license: 'MIT',
    image: slimeCover,
    clip: slimeClip,
    imageAltKey: 'components.coverAlt',
    descriptionKey: 'components.cardDescription',
  },
  {
    slug: 'sticker-peel',
    title: 'Sticker Peel',
    category: 'interactions',
    license: 'MIT',
    image: stickerCover,
    clip: stickerClip,
    imageAltKey: 'stickerPeel.coverAlt',
    descriptionKey: 'stickerPeel.cardDescription',
  },
  {
    slug: 'product-box',
    title: 'Product Box 3D',
    category: 'interactions',
    license: 'MIT',
    image: '/midnight/product-box-tile.webp',
    imageAltKey: 'midnight.boxAlt',
    descriptionKey: 'midnight.box',
  },
  {
    slug: 'paper-print',
    title: 'Paper Print',
    category: 'textures',
    license: 'MIT',
    image: '/midnight/paper-print-tile.webp',
    imageAltKey: 'midnight.paperAlt',
    descriptionKey: 'midnight.paper',
  },
]
