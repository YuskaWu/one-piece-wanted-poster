import type { WantedImageInfo } from './types'

import bellySignImageUrl from './images/belly.png'
import wantedImageUrl from './images/one-piece-wanted.png'

export const ONE_PIECE_WANTED_IMAGE: WantedImageInfo = {
  imageUrl: wantedImageUrl,
  bellyImageUrl: bellySignImageUrl,
  photoPosition: { x: 74, y: 252, width: 638, height: 484 },
  namePosition: { x: 87, y: 826, width: 586, height: 114 },
  bountyInfo: {
    x: 82,
    y: 958,
    width: 592,
    height: 85,
    bellyMarginRight: 18,
    fontSize: 52.5
  },
  // the disclaimer at the bottom left, on the left of "MARINE"
  footerPosition: { x: 70, y: 1040, width: 422, height: 64 },
  boundaryOffset: {
    left: 10,
    right: 10,
    top: 10,
    bottom: 10
  }
}
