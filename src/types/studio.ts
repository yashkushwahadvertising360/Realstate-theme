export type PlatformId =
  | 'ig-square'
  | 'ig-portrait'
  | 'ig-story'
  | 'fb-feed'
  | 'fb-square';

export interface PlatformPreset {
  id: PlatformId;
  platform: 'Instagram' | 'Facebook';
  name: string;
  shortName: string;
  width: number;
  height: number;
  ratioLabel: string;
}

export type ListingStatus =
  | 'Just Listed'
  | 'Open House'
  | 'Price Reduced'
  | 'Under Contract'
  | 'Just Sold'
  | 'Exclusive Offering'
  | 'New Construction';

export interface PropertyDetails {
  status: ListingStatus;
  price: string;
  headline: string;
  address: string;
  beds: string;
  baths: string;
  sqft: string;
  openHouse: string;
  agentName: string;
  brokerage: string;
  contact: string;
  primaryImage: string;
  secondaryImage: string;
  agentHeadshot: string;
  brokerageLogo: string;
}

export interface ColorTheme {
  id: string;
  name: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentText: string;
  scrimColor: string;
  scrimOpacity: number;
}

export interface FontPairing {
  id: string;
  name: string;
  displayFont: string;
  bodyFont: string;
  displayWeight: number;
  category: string;
}

export type ElementKind =
  | 'image'
  | 'text'
  | 'shape'
  | 'badge'
  | 'specs'
  | 'agent-card'
  | 'divider'
  | 'logo';

export type PropertyBindingKey =
  | 'status'
  | 'price'
  | 'headline'
  | 'address'
  | 'openHouse'
  | 'primaryImage'
  | 'secondaryImage'
  | 'agentHeadshot'
  | 'brokerageLogo';

export interface CanvasElement {
  id: string;
  name: string;
  kind: ElementKind;
  bindingKey?: PropertyBindingKey;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity: number;
  visible: boolean;
  locked: boolean;

  // Typography
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  letterSpacing?: number;
  lineHeight?: number;
  textAlign?: 'left' | 'center' | 'right';
  textTransform?: 'none' | 'uppercase';
  color?: string;

  // Box / Shape / Badge styling
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  paddingX?: number;
  paddingY?: number;
  shadow?: boolean;

  // Image styling
  imageSrc?: string;
  objectFit?: 'cover' | 'contain';
  overlayColor?: string;
  overlayOpacity?: number;
  overlayGradient?:
    | 'none'
    | 'bottom'
    | 'top'
    | 'left'
    | 'right'
    | 'full'
    | 'fade-bottom-bg'
    | 'fade-top-bg'
    | 'fade-left-bg'
    | 'fade-right-bg';
}

export interface UploadedAsset {
  id: string;
  name: string;
  src: string;
  category: 'photo' | 'logo' | 'headshot' | 'sticker';
  createdAt: number;
}

export type FadeMode = 'fade' | 'non-fade';

export type TemplateId =
  | 'editorial-split'
  | 'dusk-fullbleed'
  | 'gallery-frame'
  | 'architectural-grid'
  | 'minimal-band'
  | 'floating-dossier'
  | 'dual-collage'
  | 'bold-statement'
  | 'open-house-ribbon'
  | 'spotlight-card'
  | 'diagonal-terrace'
  | 'monograph-poster'
  | 'penthouse-arch'
  | 'atelier-lookbook'
  | 'skyline-panorama'
  | 'vault-edition';

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  description: string;
  category: string;
}

export interface TemplateVariantPreset {
  index: number;
  id: string;
  code: string;
  name: string;
  templateId: TemplateId;
  archetypeName: string;
  category: string;
  fadeMode: FadeMode;
  theme: ColorTheme;
  fontPairing: FontPairing;
  flipHorizontal: boolean;
  cornerRadius: number;
  borderScale?: number;
  scrimBoost?: number;
  textAlignOverride?: 'left' | 'center' | 'right';
}

export interface SavedDraft {
  id: string;
  name: string;
  updatedAt: number;
  platformId: PlatformId;
  templateId: TemplateId;
  fadeMode?: FadeMode;
  theme: ColorTheme;
  fontPairing: FontPairing;
  property: PropertyDetails;
  elements: CanvasElement[];
}
