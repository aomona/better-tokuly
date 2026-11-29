// Written by tools/dev/icons.mjs together with the images in public/splash. Do not edit by hand.

/**
 * The iPhone screens there is a launch image for, light and dark: CSS width
 * and height in portrait and the device pixel ratio. The image of each is
 * `/splash/iphone-<width × ratio>x<height × ratio>-<light|dark>.png`
 * (`splashScreens` in `head.ts`). Numbers rather than the finished
 * `<link>`s: every page's script carries this list.
 */
export const SPLASH_PHONES: readonly (readonly [width: number, height: number, ratio: number])[] = [
  [440, 956, 3], // iPhone 17 Pro Max, 16 Pro Max
  [420, 912, 3], // iPhone Air
  [402, 874, 3], // iPhone 17 Pro, 17, 16 Pro
  [430, 932, 3], // iPhone 16 Plus, 15 Pro Max, 15 Plus, 14 Pro Max
  [393, 852, 3], // iPhone 16, 15 Pro, 15, 14 Pro
  [428, 926, 3], // iPhone 14 Plus, 13 Pro Max, 12 Pro Max
  [390, 844, 3], // iPhone 16e, 14, 13 Pro, 13, 12 Pro, 12
  [375, 812, 3], // iPhone 13 mini, 12 mini, 11 Pro, XS, X
  [414, 896, 3], // iPhone 11 Pro Max, XS Max
  [414, 896, 2], // iPhone 11, XR
  [414, 736, 3], // iPhone 8 Plus
  [375, 667, 2], // iPhone SE (2nd and 3rd generation), 8
];
