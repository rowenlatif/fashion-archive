import { Path, Svg } from 'react-native-svg';

import { colors } from '@/theme';

// Path data extracted directly from the Figma "PRIMITIVES" page icon set —
// see assets/icons/*.svg for the source exports these were taken from.
const icons = {
  // Default rendered size is 12x12 unless noted — per design rule "when in
  // doubt, 12x12". close and chevron are the two documented exceptions.
  grid: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 4.4H12.4M0.4 8.4H12.4M4.4 0.4V12.4M8.4 0.4V12.4M1.73333 0.4H11.0667C11.803 0.4 12.4 0.996954 12.4 1.73333V11.0667C12.4 11.803 11.803 12.4 11.0667 12.4H1.73333C0.996954 12.4 0.4 11.803 0.4 11.0667V1.73333C0.4 0.996954 0.996954 0.4 1.73333 0.4Z',
  },
  calendar: {
    viewBox: '0 0 11.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M3.45556 0.4V2.8M8.34444 0.4V2.8M0.4 5.2H11.4M1.62222 1.6H10.1778C10.8528 1.6 11.4 2.13726 11.4 2.8V11.2C11.4 11.8627 10.8528 12.4 10.1778 12.4H1.62222C0.947207 12.4 0.4 11.8627 0.4 11.2V2.8C0.4 2.13726 0.947207 1.6 1.62222 1.6Z',
  },
  info: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M6.4 8.8V6.4M6.4 4H6.406M12.4 6.4C12.4 9.71371 9.71371 12.4 6.4 12.4C3.08629 12.4 0.4 9.71371 0.4 6.4C0.4 3.08629 3.08629 0.4 6.4 0.4C9.71371 0.4 12.4 3.08629 12.4 6.4Z',
  },
  link: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M5.19319 7.00401C5.45232 7.35079 5.78293 7.63773 6.16259 7.84537C6.54225 8.053 6.96208 8.17647 7.3936 8.20741C7.82512 8.23834 8.25824 8.17602 8.66358 8.02466C9.06893 7.87331 9.43701 7.63646 9.74287 7.33018L11.5531 5.51814C12.1027 4.94855 12.4068 4.18567 12.3999 3.39382C12.393 2.60197 12.0757 1.8445 11.5163 1.28456C10.957 0.724612 10.2002 0.406995 9.40919 0.400114C8.61813 0.393233 7.85602 0.697639 7.28701 1.24777L6.24915 2.28063M7.60681 5.79599C7.34768 5.44921 7.01707 5.16227 6.63741 4.95463C6.25775 4.747 5.83792 4.62353 5.4064 4.59259C4.97488 4.56166 4.54176 4.62398 4.13642 4.77534C3.73107 4.92669 3.36299 5.16354 3.05713 5.46982L1.24692 7.28186C0.69734 7.85145 0.39324 8.61433 0.400114 9.40618C0.406988 10.198 0.724286 10.9555 1.28367 11.5154C1.84305 12.0754 2.59976 12.393 3.39081 12.3999C4.18187 12.4068 4.94397 12.1024 5.51299 11.5522L6.54482 10.5194',
  },
  edit: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M8.20003 2.20027L10.6001 4.60032M11.9045 3.28749C12.2217 2.97034 12.3999 2.54016 12.4 2.09158C12.4001 1.643 12.2219 1.21277 11.9048 0.89554C11.5876 0.578307 11.1574 0.400056 10.7089 0.4C10.2603 0.399944 9.83007 0.578087 9.51284 0.89524L1.50517 8.90482C1.36586 9.04373 1.26284 9.21475 1.20517 9.40283L0.412561 12.0141C0.397054 12.066 0.395883 12.1211 0.409171 12.1736C0.42246 12.2261 0.449713 12.274 0.488039 12.3123C0.526365 12.3506 0.574335 12.3777 0.626858 12.3909C0.679381 12.4042 0.734499 12.4029 0.786364 12.3873L3.39819 11.5953C3.58609 11.5381 3.7571 11.4357 3.89619 11.2971L11.9045 3.28749Z',
  },
  close: {
    viewBox: '0 0 7.80001 8.80001',
    strokeWidth: 0.8,
    defaultWidth: 7,
    defaultHeight: 8,
    d: 'M7.40001 0.400005L0.400005 8.40001M0.400005 0.400005L7.40001 8.40001',
  },
  chevron: {
    viewBox: '0 0 12.8 6.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 6,
    d: 'M0.4 0.4L6.4 6.4L12.4 0.4',
  },
  plus: {
    viewBox: '0 0 24 24',
    strokeWidth: 1.5,
    defaultWidth: 24,
    defaultHeight: 24,
    d: 'M5 12H19M12 5V19',
  },
  time: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M6.4 2.8V6.4L8.8 7.6M12.4 6.4C12.4 9.71371 9.71371 12.4 6.4 12.4C3.08629 12.4 0.4 9.71371 0.4 6.4C0.4 3.08629 3.08629 0.4 6.4 0.4C9.71371 0.4 12.4 3.08629 12.4 6.4Z',
  },
  category: {
    viewBox: '0 0 13.8 9.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M4.95 4.9H8.85M0.4 2.97143C0.917172 2.97143 1.41316 3.17462 1.77886 3.53629C2.14455 3.89797 2.35 4.38851 2.35 4.9C2.35 5.41149 2.14455 5.90203 1.77886 6.26371C1.41316 6.62538 0.917172 6.82857 0.4 6.82857V8.11429C0.4 8.45528 0.536964 8.7823 0.780761 9.02342C1.02456 9.26454 1.35522 9.4 1.7 9.4H12.1C12.4448 9.4 12.7754 9.26454 13.0192 9.02342C13.263 8.7823 13.4 8.45528 13.4 8.11429V6.82857C12.8828 6.82857 12.3868 6.62538 12.0211 6.26371C11.6554 5.90203 11.45 5.41149 11.45 4.9C11.45 4.38851 11.6554 3.89797 12.0211 3.53629C12.3868 3.17462 12.8828 2.97143 13.4 2.97143V1.68571C13.4 1.34472 13.263 1.0177 13.0192 0.776577C12.7754 0.535459 12.4448 0.4 12.1 0.4H1.7C1.35522 0.4 1.02456 0.535459 0.780761 0.776577C0.536964 1.0177 0.4 1.34472 0.4 1.68571V2.97143Z',
  },
  // Tab bar glyphs — drawn to match the set above (12.8 viewBox, 0.8 stroke,
  // round caps). Rendered at 20pt in the tab bar.
  hanger: {
    viewBox: '0 0 12.8 10.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 10,
    d: 'M4.8 2C4.8 1.11634 5.51634 0.4 6.4 0.4C7.28366 0.4 8 1.11634 8 2C8 2.88366 7.28366 3.6 6.4 3.6V5.2M6.4 5.2L12.0464 9.43479C12.4307 9.72305 12.2268 10.4 11.7464 10.4H1.05359C0.573221 10.4 0.369319 9.72305 0.753595 9.43479L6.4 5.2Z',
  },
  // Two overlapping frames — multi-select in the photo picker.
  multiselect: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M3.2 0.4H11.0667C11.803 0.4 12.4 0.996954 12.4 1.73333V9.6M1.73333 3.2H8.26667C9.00305 3.2 9.6 3.79695 9.6 4.53333V11.0667C9.6 11.803 9.00305 12.4 8.26667 12.4H1.73333C0.996954 12.4 0.4 11.803 0.4 11.0667V4.53333C0.4 3.79695 0.996954 3.2 1.73333 3.2Z',
  },
  search: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M12.4 12.4L9.27696 9.27696M10.8 5.6C10.8 8.47188 8.47188 10.8 5.6 10.8C2.72812 10.8 0.4 8.47188 0.4 5.6C0.4 2.72812 2.72812 0.4 5.6 0.4C8.47188 0.4 10.8 2.72812 10.8 5.6Z',
  },
  events: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M6.4 0.4L7.84 4.96L12.4 6.4L7.84 7.84L6.4 12.4L4.96 7.84L0.4 6.4L4.96 4.96L6.4 0.4Z',
  },
  profile: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 12.4C0.4 9.97 3.08629 8 6.4 8C9.71371 8 12.4 9.97 12.4 12.4M9.6 3.6C9.6 5.36731 8.16731 6.8 6.4 6.8C4.63269 6.8 3.2 5.36731 3.2 3.6C3.2 1.83269 4.63269 0.4 6.4 0.4C8.16731 0.4 9.6 1.83269 9.6 3.6Z',
  },
  // Logging-flow glyphs — same 12.8 grid and 0.8 stroke as the set above.
  check: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M2.4 6.8L5.2 9.6L10.4 3.6',
  },
  filter: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 2.4H12.4M2.8 6.4H10M5.2 10.4H7.6',
  },
  // Background removal (Phase 2 placeholder).
  wand: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 12.4L8 4.8M9.6 0.4V2.4M12.4 3.2H10.4M11.6 1.2L10.4 2.4M8 0.8L8.4 1.6M12 4.8L11.2 4.4',
  },
  // Color field — a drop.
  color: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M6.4 0.4C6.4 0.4 2 5.2 2 8C2 10.4301 3.96995 12.4 6.4 12.4C8.83005 12.4 10.8 10.4301 10.8 8C10.8 5.2 6.4 0.4 6.4 0.4Z',
  },
  // Category glyphs.
  top: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M4.4 0.4L0.4 2.8L1.6 5.2L3.2 4.4V12.4H9.6V4.4L11.2 5.2L12.4 2.8L8.4 0.4C8.4 1.50457 7.50457 2.4 6.4 2.4C5.29543 2.4 4.4 1.50457 4.4 0.4Z',
  },
  bottom: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M2.4 0.4H10.4L11.6 12.4H8L6.4 4.4L4.8 12.4H1.2L2.4 0.4ZM2.4 2.4H10.4',
  },
  dress: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M4.8 0.4V3.2L3.6 5.6L1.2 12.4H11.6L9.2 5.6L8 3.2V0.4M3.6 5.6H9.2',
  },
  shoes: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 8.2V3.4H3.6L5.6 5.4L10.8 6.6C11.7 6.8 12.4 7.6 12.4 8.5V9.4H0.4V8.2Z',
  },
  outerwear: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M4.4 0.4L0.4 2.4V12.4H4.4M8.4 0.4L12.4 2.4V12.4H8.4M4.4 0.4L6.4 3.6L8.4 0.4M6.4 3.6V12.4M4.4 12.4H8.4',
  },
  accessory: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M1.6 4.4H11.2L12.4 12.4H0.4L1.6 4.4ZM4 4.4V3.2C4 1.65 5.07 0.4 6.4 0.4C7.73 0.4 8.8 1.65 8.8 3.2V4.4',
  },
  // Feed — a vertical stack of posts.
  feed: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M1.73333 0.4H11.0667C11.803 0.4 12.4 0.996954 12.4 1.73333V4.66667C12.4 5.40305 11.803 6 11.0667 6H1.73333C0.996954 6 0.4 5.40305 0.4 4.66667V1.73333C0.4 0.996954 0.996954 0.4 1.73333 0.4ZM1.73333 6.8H11.0667C11.803 6.8 12.4 7.39695 12.4 8.13333V11.0667C12.4 11.803 11.803 12.4 11.0667 12.4H1.73333C0.996954 12.4 0.4 11.803 0.4 11.0667V8.13333C0.4 7.39695 0.996954 6.8 1.73333 6.8Z',
  },
  // Photo library source.
  photo: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M12.4 8.4L9.2 5.2L2 12.4M1.73333 0.4H11.0667C11.803 0.4 12.4 0.996954 12.4 1.73333V11.0667C12.4 11.803 11.803 12.4 11.0667 12.4H1.73333C0.996954 12.4 0.4 11.803 0.4 11.0667V1.73333C0.4 0.996954 0.996954 0.4 1.73333 0.4ZM5.2 4.4C5.2 4.84183 4.84183 5.2 4.4 5.2C3.95817 5.2 3.6 4.84183 3.6 4.4C3.6 3.95817 3.95817 3.6 4.4 3.6C4.84183 3.6 5.2 3.95817 5.2 4.4Z',
  },
  // Scan with the camera — viewfinder corners.
  scan: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 3.6V1.73333C0.4 0.996954 0.996954 0.4 1.73333 0.4H3.6M9.2 0.4H11.0667C11.803 0.4 12.4 0.996954 12.4 1.73333V3.6M12.4 9.2V11.0667C12.4 11.803 11.803 12.4 11.0667 12.4H9.2M3.6 12.4H1.73333C0.996954 12.4 0.4 11.803 0.4 11.0667V9.2M0.4 6.4H12.4',
  },
  // Delete.
  trash: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 2.8H12.4M4.4 2.8V1.2C4.4 0.758172 4.75817 0.4 5.2 0.4H7.6C8.04183 0.4 8.4 0.758172 8.4 1.2V2.8M2 2.8L2.8 11.6C2.8 12.0418 3.15817 12.4 3.6 12.4H9.2C9.64183 12.4 10 12.0418 10 11.6L10.8 2.8',
  },
  // Freeform collage — two offset frames.
  freeform: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M1.6 0.4H5.6C6.26274 0.4 6.8 0.937258 6.8 1.6V5.6C6.8 6.26274 6.26274 6.8 5.6 6.8H1.6C0.937258 6.8 0.4 6.26274 0.4 5.6V1.6C0.4 0.937258 0.937258 0.4 1.6 0.4ZM7.2 5.6H11.2C11.8627 5.6 12.4 6.13726 12.4 6.8V11.2C12.4 11.8627 11.8627 12.4 11.2 12.4H7.2C6.53726 12.4 6 11.8627 6 11.2V6.8C6 6.13726 6.53726 5.6 7.2 5.6Z',
  },
  // Save for later — a bookmark.
  bookmark: {
    viewBox: '0 0 10.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 10,
    defaultHeight: 12,
    d: 'M0.4 1.6C0.4 0.937258 0.937258 0.4 1.6 0.4H9.2C9.86274 0.4 10.4 0.937258 10.4 1.6V12.4L5.4 9.2L0.4 12.4V1.6Z',
  },
  // Price — a swing tag.
  price: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M7.2 0.4H12.4V5.6L5.6 12.4L0.4 7.2L7.2 0.4ZM10 3.6C10 3.93137 9.73137 4.2 9.4 4.2C9.06863 4.2 8.8 3.93137 8.8 3.6C8.8 3.26863 9.06863 3 9.4 3C9.73137 3 10 3.26863 10 3.6Z',
  },
  // Notifications.
  bell: {
    viewBox: '0 0 11.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 11,
    defaultHeight: 12,
    d: 'M9.4 4C9.4 3.04522 9.02072 2.12955 8.34558 1.45442C7.67045 0.779285 6.75478 0.4 5.8 0.4C4.84522 0.4 3.92955 0.779285 3.25442 1.45442C2.57928 2.12955 2.2 3.04522 2.2 4C2.2 8.2 0.4 9.4 0.4 9.4H11.2C11.2 9.4 9.4 8.2 9.4 4ZM6.838 11.8C6.73251 11.9819 6.58109 12.1328 6.39891 12.2377C6.21673 12.3426 6.01023 12.3978 5.8 12.3978C5.58977 12.3978 5.38327 12.3426 5.20109 12.2377C5.01891 12.1328 4.86749 11.9819 4.762 11.8',
  },
  // Like.
  heart: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M11.1 2.06C10.81 1.77 10.47 1.54 10.09 1.38C9.71 1.22 9.31 1.14 8.9 1.14C8.49 1.14 8.09 1.22 7.71 1.38C7.33 1.54 6.99 1.77 6.7 2.06L6.4 2.36L6.1 2.06C5.51 1.47 4.72 1.14 3.9 1.14C3.07 1.14 2.28 1.47 1.7 2.06C1.11 2.64 0.79 3.43 0.79 4.26C0.79 5.08 1.11 5.88 1.7 6.46L6.4 11.16L11.1 6.46C11.39 6.17 11.62 5.83 11.78 5.45C11.94 5.07 12.02 4.67 12.02 4.26C12.02 3.85 11.94 3.45 11.78 3.07C11.62 2.69 11.39 2.35 11.1 2.06Z',
  },
  // Comments.
  comment: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M12.4 6.07C12.4 6.95 12.2 7.81 11.8 8.59C11.33 9.53 10.61 10.32 9.71 10.88C8.82 11.43 7.79 11.73 6.73 11.73C5.86 11.73 4.99 11.53 4.21 11.13L0.4 12.4L1.67 8.59C1.27 7.81 1.07 6.95 1.07 6.07C1.07 5.01 1.37 3.98 1.92 3.09C2.48 2.19 3.27 1.47 4.21 1C4.99 0.6 5.86 0.4 6.73 0.4H7.07C8.46 0.48 9.77 1.06 10.75 2.05C11.74 3.03 12.32 4.34 12.4 5.73V6.07Z',
  },
  // Share — a paper plane.
  share: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M12.4 0.4L5.8 7M12.4 0.4L8.2 12.4L5.8 7M12.4 0.4L0.4 4.6L5.8 7',
  },
  // Remix — two looping arrows.
  remix: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M9.4 0.4L11.8 2.8L9.4 5.2M1 6.4V5.2C1 4.56 1.25 3.95 1.7 3.5C2.15 3.05 2.76 2.8 3.4 2.8H11.8M3.4 12.4L1 10L3.4 7.6M11.8 6.4V7.6C11.8 8.24 11.55 8.85 11.1 9.3C10.65 9.75 10.04 10 9.4 10H1',
  },
  // Events — a ticket stub with a perforated tear line.
  ticket: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 3.6C0.4 3.16 0.76 2.8 1.2 2.8H11.6C12.04 2.8 12.4 3.16 12.4 3.6V5.2C11.74 5.2 11.2 5.74 11.2 6.4C11.2 7.06 11.74 7.6 12.4 7.6V9.2C12.4 9.64 12.04 10 11.6 10H1.2C0.76 10 0.4 9.64 0.4 9.2V7.6C1.06 7.6 1.6 7.06 1.6 6.4C1.6 5.74 1.06 5.2 0.4 5.2V3.6ZM8.4 2.8V3.6M8.4 5.6V7.2M8.4 9.2V10',
  },
  // A four-point sparkle (brand badge, stickers).
  sparkle: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M6.4 0.6C6.8 4.2 8.6 6 12.2 6.4C8.6 6.8 6.8 8.6 6.4 12.2C6 8.6 4.2 6.8 0.6 6.4C4.2 6 6 4.2 6.4 0.6Z',
  },
  // Opens elsewhere (a website) — an arrow out of the corner.
  external: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M3.6 9.2L9.2 3.6M4.4 3.6H9.2V8.4',
  },
  // Private — a padlock.
  lock: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M3.2 5.8V4C3.2 2.23 4.63 0.8 6.4 0.8C8.17 0.8 9.6 2.23 9.6 4V5.8M2.6 5.8H10.2C10.75 5.8 11.2 6.25 11.2 6.8V11C11.2 11.55 10.75 12 10.2 12H2.6C2.05 12 1.6 11.55 1.6 11V6.8C1.6 6.25 2.05 5.8 2.6 5.8Z',
  },
  // RSVP "Maybe" — a crescent moon.
  crescent: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M10.6 8.2C9.9 8.6 9.1 8.8 8.2 8.8C5.6 8.8 3.6 6.8 3.6 4.2C3.6 3.3 3.8 2.5 4.2 1.8C2.4 2.6 1.2 4.4 1.2 6.4C1.2 9.2 3.6 11.6 6.4 11.6C8.4 11.6 10.2 10.4 10.6 8.2Z',
  },
  // RSVP "Can't go" — a circle with a slash.
  declined: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M11.6 6.4C11.6 9.27 9.27 11.6 6.4 11.6C3.53 11.6 1.2 9.27 1.2 6.4C1.2 3.53 3.53 1.2 6.4 1.2C9.27 1.2 11.6 3.53 11.6 6.4ZM2.72 10.08L10.08 2.72',
  },
  // A place — a map pin.
  location: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M10.8 5.4C10.8 9 6.4 12.2 6.4 12.2C6.4 12.2 2 9 2 5.4C2 2.97 3.97 1 6.4 1C8.83 1 10.8 2.97 10.8 5.4ZM8 5.4C8 6.28 7.28 7 6.4 7C5.52 7 4.8 6.28 4.8 5.4C4.8 4.52 5.52 3.8 6.4 3.8C7.28 3.8 8 4.52 8 5.4Z',
  },
  // Settings — a gear.
  settings: {
    viewBox: '0 0 24 24',
    strokeWidth: 1.4,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
  },
  // Verified (brand profiles) — a check in a scalloped seal.
  verified: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M6.4 0.6L7.9 1.7L9.7 1.6L10.3 3.3L11.8 4.4L11.2 6.1L11.8 7.9L10.3 9L9.7 10.7L7.9 10.6L6.4 11.7L4.9 10.6L3.1 10.7L2.5 9L1 7.9L1.6 6.1L1 4.4L2.5 3.3L3.1 1.6L4.9 1.7L6.4 0.6ZM4.3 6.2L5.7 7.6L8.5 4.8',
  },
  // Pinned to a profile — a push pin.
  pin: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M4.6 0.8H8.2L7.8 4.8L9.8 7.2H3L5 4.8L4.6 0.8ZM6.4 7.2V12',
  },
  // Add a person (invite a collaborator).
  invite: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M8.4 11.6V10.4C8.4 9.08 7.32 8 6 8H2.8C1.48 8 0.4 9.08 0.4 10.4V11.6M10.8 4V7.6M12.6 5.8H9M6.8 3.6C6.8 4.93 5.73 6 4.4 6C3.07 6 2 4.93 2 3.6C2 2.27 3.07 1.2 4.4 1.2C5.73 1.2 6.8 2.27 6.8 3.6Z',
  },
  // More — three dots.
  more: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M2.2 6.4C2.2 6.73 1.93 7 1.6 7C1.27 7 1 6.73 1 6.4C1 6.07 1.27 5.8 1.6 5.8C1.93 5.8 2.2 6.07 2.2 6.4ZM7 6.4C7 6.73 6.73 7 6.4 7C6.07 7 5.8 6.73 5.8 6.4C5.8 6.07 6.07 5.8 6.4 5.8C6.73 5.8 7 6.07 7 6.4ZM11.8 6.4C11.8 6.73 11.53 7 11.2 7C10.87 7 10.6 6.73 10.6 6.4C10.6 6.07 10.87 5.8 11.2 5.8C11.53 5.8 11.8 6.07 11.8 6.4Z',
  },
  // Visibility — an eye.
  eye: {
    viewBox: '0 0 12.8 12.8',
    strokeWidth: 0.8,
    defaultWidth: 12,
    defaultHeight: 12,
    d: 'M0.4 6.4C0.4 6.4 2.6 2 6.4 2C10.2 2 12.4 6.4 12.4 6.4C12.4 6.4 10.2 10.8 6.4 10.8C2.6 10.8 0.4 6.4 0.4 6.4ZM8 6.4C8 7.28 7.28 8 6.4 8C5.52 8 4.8 7.28 4.8 6.4C4.8 5.52 5.52 4.8 6.4 4.8C7.28 4.8 8 5.52 8 6.4Z',
  },
} as const;

export type IconName = keyof typeof icons;

const tintByColor = {
  black: colors.icons.black,
  gray: colors.text.gray,
  disabled: colors.icons.disabled,
  white: colors.text.white,
  red: colors.text.red,
} as const;

export type IconColor = keyof typeof tintByColor;

export type IconProps = {
  name: IconName;
  size?: number;
  color?: IconColor;
  rotation?: 0 | 90 | 180 | 270;
  // Solid instead of outlined (a hearted post).
  filled?: boolean;
  // Line weight relative to the glyph's own (1.6: beside bold text).
  weight?: number;
  // A specific theme color instead of a named one (e.g. a ticket's print color).
  tint?: string;
};

export function Icon({ name, size, color = 'black', rotation = 0, filled = false, weight = 1, tint }: IconProps) {
  const glyph = icons[name];
  const width = size ?? glyph.defaultWidth;
  const height = size ? size * (glyph.defaultHeight / glyph.defaultWidth) : glyph.defaultHeight;

  return (
    <Svg
      width={width}
      height={height}
      viewBox={glyph.viewBox}
      style={rotation ? { transform: [{ rotate: `${rotation}deg` }] } : undefined}>
      <Path
        d={glyph.d}
        fill={filled ? (tint ?? tintByColor[color]) : 'none'}
        stroke={tint ?? tintByColor[color]}
        strokeWidth={(('strokeWidth' in glyph ? glyph.strokeWidth : 1) as number) * weight}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
