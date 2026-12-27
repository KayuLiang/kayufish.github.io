import { toPng } from 'html-to-image';

type LayoutKind = 'existing' | 'text' | 'shape' | 'image' | 'frame' | 'clone';
type LayoutBreakpoint = 'desktop' | 'tablet' | 'mobile';
type LayoutCanvasMode = 'viewport' | 'document';
type LayoutContainerKind = 'group' | 'frame' | 'section';
type LayoutSizingMode = 'fixed' | 'hug' | 'fill';
type LayoutVariableType = 'color' | 'number' | 'string' | 'boolean';

type ManualGuide = {
  id: string;
  axis: 'x' | 'y';
  position: number;
};

type AdjustmentCategory = 'color' | 'blur' | 'texture' | 'stylize' | 'effect';
type AdjustmentType = 'hue-saturation' | 'color-balance' | 'curves' | 'gradient-map' | 'color-overlay' | 'gaussian-blur' | 'motion-blur' | 'perspective-blur' | 'lens-blur' | 'radial-blur' | 'surface-blur' | 'noise' | 'scanlines' | 'paper-grain' | 'sharpen' | 'glow' | 'glitch' | 'halftone' | 'chromatic' | 'stroke' | 'emboss' | 'comic' | 'oil-paint' | 'watercolor' | 'pixelate';
type AdjustmentParameter = number | string;
type LayerAdjustment = { id: string; type: AdjustmentType; category: AdjustmentCategory; enabled: boolean; amount: number; params?: Record<string, AdjustmentParameter> };

type LayoutValues = {
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  linked: boolean;
  origin: string;
  locked: boolean;
  alphaLocked: boolean;
  hidden: boolean;
  /** A non-destructive vector mask owned by this layer. */
  maskLayerKey?: string;
  /** The layer whose visible bounds clip this layer. */
  clippedToKey?: string;
  label?: string;
  blendMode: string;
  opacity: number;
  adjustments: LayerAdjustment[];
  blur: number;
  halftone: number;
  saturation: number;
  posterize: number;
  brightness: number;
  contrast: number;
  grayscale: number;
  invert: number;
  sepia: number;
  hueRotate: number;
  duotone: 'none' | 'navy-orange' | 'cyan-navy' | 'mono';
  noise: number;
  scanline: number;
  edge: number;
  distortion: number;
  outlineWidth: number;
  outlineColor: string;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;
  shadowColor: string;
  shadowOpacity: number;
  maskAngle: number;
  maskStrength: number;
  textContent?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: string;
  textTransform?: string;
  color?: string;
  shape?: 'square' | 'rectangle' | 'circle' | 'triangle' | 'diamond';
  shapeFillType?: 'solid' | 'linear' | 'radial';
  shapeColor2?: string;
  shapeGradientAngle?: number;
  shapeRadius?: number;
  shapeBorderWidth?: number;
  shapeBorderColor?: string;
  shapeBorderStyle?: string;
  imageFit?: string;
  imagePositionX?: number;
  imagePositionY?: number;
  imageRadius?: number;
  assetName?: string;
  parentId?: string;
  constraintHorizontal?: 'left' | 'right' | 'left-right' | 'center' | 'scale';
  constraintVertical?: 'top' | 'bottom' | 'top-bottom' | 'center' | 'scale';
  positionMode?: 'flow' | 'absolute';
  widthMode?: LayoutSizingMode;
  heightMode?: LayoutSizingMode;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  bindings?: Record<string, string>;
  figmaMeta?: Record<string, unknown>;
};

type StoredLayoutValues = Partial<LayoutValues> & {
  scale?: number;
  mask?: 'none' | 'fade-left' | 'fade-right' | 'fade-top' | 'fade-bottom';
  maskDirection?: 'none' | 'left' | 'right' | 'top' | 'bottom';
};

const effectKeys = [
  'blendMode', 'opacity', 'blur', 'halftone', 'saturation', 'posterize',
  'brightness', 'contrast', 'grayscale', 'invert', 'sepia', 'hueRotate', 'duotone',
  'noise', 'scanline', 'edge', 'distortion', 'outlineWidth', 'outlineColor',
  'shadowX', 'shadowY', 'shadowBlur', 'shadowColor', 'shadowOpacity', 'maskAngle', 'maskStrength', 'adjustments',
] as const satisfies ReadonlyArray<keyof LayoutValues>;

type EffectKey = typeof effectKeys[number];
type EffectSnapshot = Pick<LayoutValues, EffectKey>;
type EffectPresetMap = Record<string, EffectSnapshot>;
type BuiltinEffectPreset = { category: '光影' | '印刷' | '胶片' | '故障' | '实用'; description: string; effects: Partial<EffectSnapshot> };

type BaseAppearance = {
  filter: string;
  maskImage: string;
  webkitMaskImage: string;
};

type LayoutLayer = {
  key: string;
  label: string;
  elements: HTMLElement[];
  images: HTMLImageElement[];
  defaults: LayoutValues;
  values: LayoutValues;
  objectUrls: string[];
  baseWidth: number;
  baseHeight: number;
  kind: LayoutKind;
  custom: boolean;
  baseAppearance: Map<HTMLElement, BaseAppearance>;
  sourceKey?: string;
};

type CustomLayerRecord = {
  kind: Exclude<LayoutKind, 'existing'>;
  label: string;
  baseWidth: number;
  baseHeight: number;
  sourceKey?: string;
  containerKind?: LayoutContainerKind;
};

type LayerGroupRecord = {
  label: string;
  memberKeys: string[];
  kind?: LayoutContainerKind;
  parentId?: string;
  hostLayerKey?: string;
  rotation?: number;
  linked?: boolean;
  collapsed?: boolean;
  clipContent?: boolean;
  background?: string;
  radius?: number;
  layout?: {
    direction: 'none' | 'horizontal' | 'vertical';
    wrap: boolean;
    gap: number;
    rowGap: number;
    columnGap: number;
    paddingTop: number;
    paddingRight: number;
    paddingBottom: number;
    paddingLeft: number;
    justify: 'start' | 'center' | 'end' | 'space-between';
    align: 'start' | 'center' | 'end' | 'stretch';
    widthMode: LayoutSizingMode;
    heightMode: LayoutSizingMode;
    minWidth: number;
    maxWidth: number;
    minHeight: number;
    maxHeight: number;
  };
  componentId?: string;
  instanceOf?: string;
  variantId?: string;
  componentProperties?: Record<string, unknown>;
};

type ComponentDefinition = {
  id: string;
  name: string;
  memberKeys: string[];
  sourceGroupId?: string;
  variants: Record<string, { id: string; name: string; layers: Record<string, LayoutValues> }>;
  defaultVariantId: string;
  description?: string;
};

type LayoutVariable = {
  id: string;
  name: string;
  type: LayoutVariableType;
  values: Record<string, string | number | boolean>;
};

type SharedStyle = {
  id: string;
  name: string;
  category: 'text' | 'fill' | 'effect' | 'layout';
  values: Partial<LayoutValues>;
};

type BreakpointState = {
  layers: Record<string, LayoutValues>;
};

type EditorSnapshot = {
  layers: Record<string, LayoutValues>;
  customLayers: Record<string, CustomLayerRecord>;
  groups: Record<string, LayerGroupRecord>;
  guides: ManualGuide[];
  components: Record<string, ComponentDefinition>;
  variables: Record<string, LayoutVariable>;
  variableModes: string[];
  activeVariableMode: string;
  styles: Record<string, SharedStyle>;
  breakpoints: Partial<Record<LayoutBreakpoint, BreakpointState>>;
  activeBreakpoint: LayoutBreakpoint;
};

type LayoutDocument = {
  version: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  page: string;
  scope?: string;
  breakpoint: string;
  viewport: { width: number; height: number; dpr: number };
  canvas?: { mode: LayoutCanvasMode; width: number; height: number };
  updatedAt: string;
  layers: Record<string, LayoutValues>;
  customLayers?: Record<string, CustomLayerRecord>;
  groups?: Record<string, LayerGroupRecord>;
  guides?: ManualGuide[];
  assets: Record<string, { name: string; type?: string; size?: number }>;
  components?: Record<string, ComponentDefinition>;
  variables?: Record<string, LayoutVariable>;
  variableModes?: string[];
  activeVariableMode?: string;
  styles?: Record<string, SharedStyle>;
  breakpoints?: Partial<Record<LayoutBreakpoint, BreakpointState>>;
};

type FigmaExchangeLayer = {
  key: string;
  name: string;
  kind: LayoutKind;
  nativeType: 'TEXT' | 'SHAPE' | 'IMAGE' | 'FRAME' | 'SVG' | 'RASTER';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  z: number;
  source?: { x: number; y: number; width: number; height: number; z: number } | null;
  values: StoredLayoutValues;
  image?: string;
  svg?: string;
  parentKey?: string;
  nodeType?: string;
  effects?: Array<Record<string, unknown>>;
  fills?: Array<Record<string, unknown>>;
  strokes?: Array<Record<string, unknown>>;
  textRuns?: Array<{ start: number; end: number; fontFamily?: string; fontStyle?: string; fontSize?: number; color?: string; letterSpacing?: number; lineHeight?: number }>;
  imageTransform?: number[][];
  imageScaleMode?: 'FILL' | 'FIT' | 'CROP' | 'TILE';
  imageFilters?: { exposure?: number; contrast?: number; saturation?: number; temperature?: number; tint?: number; highlights?: number; shadows?: number };
  imageTint?: string;
  strokeWeight?: number;
  strokeTopWeight?: number;
  strokeRightWeight?: number;
  strokeBottomWeight?: number;
  strokeLeftWeight?: number;
  cornerRadius?: number;
  layoutGrids?: Array<Record<string, unknown>>;
  isMask?: boolean;
  constraints?: { horizontal: string; vertical: string };
  identity?: { stableKey: string; revision: number; origin: 'layoutlab' | 'figma'; figmaNodeId?: string };
  sourceKey?: string;
};

type FigmaExchangeDocument = {
  format: 'layoutlab-figma';
  version: 1 | 2 | 3 | 4;
  generator: string;
  name: string;
  page: string;
  scope: string;
  canvas: { width: number; height: number; background: string };
  layers: FigmaExchangeLayer[];
  groups: Array<{ key: string; name: string; memberKeys: string[] }>;
  report: {
    warnings: string[];
    rasterized: number;
    native: number;
    unsupported: Array<{ layerKey: string; layerName: string; feature: string; reason: string; policy: 'omitted' | 'decomposed' }>;
  };
  containers?: Array<{ key: string; name: string; kind: LayoutContainerKind; memberKeys: string[]; parentId?: string; hostLayerKey?: string; layout?: LayerGroupRecord['layout']; clipContent?: boolean; background?: string; radius?: number; componentId?: string; instanceOf?: string; variantId?: string; componentProperties?: Record<string, unknown> }>;
  components?: Record<string, ComponentDefinition>;
  variables?: Record<string, LayoutVariable>;
  variableModes?: string[];
  activeVariableMode?: string;
  styles?: Record<string, SharedStyle>;
  assets?: Record<string, { kind: 'image' | 'font' | 'external'; name: string; hash?: string; mimeType?: string; data?: string; url?: string }>;
  roundTrip?: { documentId: string; revision: number; exportedAt: string; source: 'layoutlab' | 'figma'; capabilities: string[] };
};

const params = new URLSearchParams(location.search);
const desktopEligibility = matchMedia('(min-width: 1100px) and (orientation: landscape)');
const requestedEdit = params.get('layout') === 'edit';
const enabled = requestedEdit && desktopEligibility.matches;
const lab = document.querySelector<HTMLElement>('#layout-lab');
const launcher = document.querySelector<HTMLButtonElement>('#layout-lab-launch');

const syncLauncherAvailability = () => {
  if (!launcher) return;
  launcher.hidden = !desktopEligibility.matches;
  launcher.disabled = !desktopEligibility.matches;
  launcher.setAttribute('aria-hidden', String(!desktopEligibility.matches));
};
syncLauncherAvailability();
desktopEligibility.addEventListener('change', syncLauncherAvailability);

launcher?.addEventListener('click', () => {
  if (!desktopEligibility.matches) return;
  const url = new URL(location.href);
  url.searchParams.set('layout', 'edit');
  const activeScene = document.querySelector<HTMLElement>('[data-home-scene][data-scene-active="true"]')
    ?? document.querySelector<HTMLElement>('[data-home-scene]');
  if (activeScene?.id) url.hash = activeScene.id;
  location.href = url.toString();
});

if (enabled && lab) {
  const root = document.documentElement;
  root.dataset.layoutMode = 'edit';
  lab.hidden = false;

  let activeSkin: 'site' | 'neutral' = 'site';
  try {
    if (localStorage.getItem('kayu-layout-lab:skin:v1') === 'neutral') activeSkin = 'neutral';
  } catch {}
  if (params.get('skin') === 'site' || params.get('skin') === 'neutral') {
    activeSkin = params.get('skin') as 'site' | 'neutral';
  }
  root.dataset.layoutLabSkin = activeSkin;

  desktopEligibility.addEventListener('change', (event) => {
    if (event.matches) return;
    const url = new URL(location.href);
    url.searchParams.delete('layout');
    location.replace(url.toString());
  });

  const breakpointParam = params.get('breakpoint');
  let breakpoint: LayoutBreakpoint = breakpointParam === 'tablet' || breakpointParam === 'mobile' ? breakpointParam : 'desktop';
  const siteCanvas = document.querySelector<HTMLElement>('#site-canvas') as HTMLElement;
  siteCanvas?.setAttribute('data-protected', '');
  siteCanvas?.setAttribute('data-visual-id', 'layoutlab-center-canvas');
  const homeScenes = Array.from(document.querySelectorAll<HTMLElement>('body[data-page="home"] [data-home-scene]'));
  const canvasModeParam = params.get('canvas');
  const canvasMode: LayoutCanvasMode = canvasModeParam === 'viewport' || canvasModeParam === 'document'
    ? canvasModeParam
    : homeScenes.length ? 'viewport' : 'document';
  root.dataset.layoutCanvasMode = canvasMode;
  const requestedSceneId = decodeURIComponent(location.hash.slice(1));
  const requestedScene = requestedSceneId
    ? homeScenes.find((scene) => scene.id === requestedSceneId)
    : undefined;
  const activeScene = homeScenes.find((scene) => scene.dataset.sceneActive === 'true');
  const indexedScene = homeScenes[Number(root.dataset.homeScene)] ?? undefined;
  const documentScope = document.querySelector<HTMLElement>('[data-layout-document]')
    ?? document.querySelector<HTMLElement>('#main-content');
  const layoutScope = canvasMode === 'document'
    ? documentScope ?? siteCanvas
    : requestedScene
      ?? activeScene
      ?? indexedScene
      ?? homeScenes[0]
      ?? document.querySelector<HTMLElement>('[data-layout-scope]')
      ?? documentScope
      ?? siteCanvas;
  const scopeId = layoutScope.id || document.body.dataset.page || 'page';
  layoutScope.dataset.layoutScopeActive = 'true';
  layoutScope.querySelectorAll<HTMLElement>('.reveal').forEach((element) => {
    element.dataset.visible = 'true';
  });
  const storageKey = `kayu-layout-lab:v3:${location.pathname}:${scopeId}`;
  const previousScopedStorageKey = `kayu-layout-lab:v2:${location.pathname}:${scopeId}:${breakpoint}`;
  const legacyStorageKey = `kayu-layout-lab:v1:${location.pathname}:${breakpoint}`;
  const assetPrefix = `${location.pathname}:${scopeId}:${breakpoint}:`;
  const effectPresetStorageKey = 'kayu-layout-lab:effect-presets:v2';
  const legacyEffectPresetStorageKey = 'kayu-layout-lab:effect-presets:v1';
  const effectClipboardStorageKey = 'kayu-layout-lab:effect-clipboard:v2';
  const legacyEffectClipboardStorageKey = 'kayu-layout-lab:effect-clipboard:v1';

  const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector);
  const layersPanel = $('.layout-lab__panel--layers') as HTMLElement;
  const propertiesPanel = $('.layout-lab__panel--properties') as HTMLElement;
  const layersHost = $('#layout-lab-layers') as HTMLElement;
  const layerCount = $('#layout-lab-layer-count') as HTMLElement;
  const layerInlineProperties = $('#layout-lab-layer-inline-properties') as HTMLElement;
  const blendFlyout = $('#layout-lab-blend-flyout') as HTMLElement;
  const groupButton = $('#layout-lab-group') as HTMLButtonElement;
  const ungroupButton = $('#layout-lab-ungroup') as HTMLButtonElement;
  const viewportOutput = $('#layout-lab-viewport') as HTMLOutputElement;
  const breakpointOutput = $('#layout-lab-breakpoint') as HTMLElement;
  const siteSkinButton = $('#layout-lab-skin-site') as HTMLButtonElement;
  const neutralSkinButton = $('#layout-lab-skin-neutral') as HTMLButtonElement;
  const breakpointButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-layout-breakpoint]'));
  const canvasModeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-layout-canvas-mode]'));
  const canvasScaleOutput = $('#layout-lab-canvas-scale') as HTMLOutputElement;
  const selectedTitle = $('#layout-lab-selected-title') as HTMLElement;
  const statusOutput = $('#layout-lab-status') as HTMLOutputElement;
  const selection = $('#layout-lab-selection') as HTMLElement;
  const selectionLabel = selection.querySelector('span') as HTMLElement;
  const marquee = $('#layout-lab-marquee') as HTMLElement;
  const marqueeLabel = marquee.querySelector('span') as HTMLElement;
  const selectAllButton = $('#layout-lab-select-all') as HTMLButtonElement;
  const selectSameButton = $('#layout-lab-select-same') as HTMLButtonElement;
  const selectChildrenButton = $('#layout-lab-select-children') as HTMLButtonElement;
  const invertSelectionButton = $('#layout-lab-invert-selection') as HTMLButtonElement;
  const clearSelectionButton = $('#layout-lab-clear-selection') as HTMLButtonElement;
  const xInput = $('#layout-lab-x') as HTMLInputElement;
  const yInput = $('#layout-lab-y') as HTMLInputElement;
  const zInput = $('#layout-lab-z') as HTMLInputElement;
  const rotationInput = $('#layout-lab-rotation') as HTMLInputElement;
  const flipXButton = $('#layout-lab-flip-x') as HTMLButtonElement;
  const flipYButton = $('#layout-lab-flip-y') as HTMLButtonElement;
  const widthInput = $('#layout-lab-width') as HTMLInputElement;
  const heightInput = $('#layout-lab-height') as HTMLInputElement;
  const linkSizeButton = $('#layout-lab-link-size') as HTMLButtonElement;
  const sizeFields = $('#layout-lab-size-fields') as HTMLElement;
  const transformSizeHost = $('#layout-lab-transform-size-host') as HTMLElement;
  const imageSizeHost = $('#layout-lab-image-size-host') as HTMLElement;
  const originInput = $('#layout-lab-origin') as HTMLSelectElement;
  const lockButton = $('#layout-lab-lock') as HTMLButtonElement;
  const hideButton = $('#layout-lab-hide') as HTMLButtonElement;
  const frontButton = $('#layout-lab-front') as HTMLButtonElement;
  const backButton = $('#layout-lab-back') as HTMLButtonElement;
  const copyLayerButton = $('#layout-lab-copy-layer') as HTMLButtonElement;
  const pasteLayerButton = $('#layout-lab-paste-layer') as HTMLButtonElement;
  const duplicateLayerButton = $('#layout-lab-duplicate-layer') as HTMLButtonElement;
  const alignLeftButton = $('#layout-lab-align-left') as HTMLButtonElement;
  const alignHCenterButton = $('#layout-lab-align-h-center') as HTMLButtonElement;
  const alignRightButton = $('#layout-lab-align-right') as HTMLButtonElement;
  const alignTopButton = $('#layout-lab-align-top') as HTMLButtonElement;
  const alignVCenterButton = $('#layout-lab-align-v-center') as HTMLButtonElement;
  const alignBottomButton = $('#layout-lab-align-bottom') as HTMLButtonElement;
  const distributeHButton = $('#layout-lab-distribute-h') as HTMLButtonElement;
  const distributeVButton = $('#layout-lab-distribute-v') as HTMLButtonElement;
  const replaceButton = $('#layout-lab-replace') as HTMLButtonElement;
  const restoreAssetButton = $('#layout-lab-restore-asset') as HTMLButtonElement;
  const assetName = $('#layout-lab-asset-name') as HTMLElement;
  const assetInput = $('#layout-lab-asset-input') as HTMLInputElement;
  const importInput = $('#layout-lab-import-input') as HTMLInputElement;
  const figmaImportInput = $('#layout-lab-figma-input') as HTMLInputElement;
  const exportFigmaButton = $('#layout-lab-export-figma') as HTMLButtonElement;
  const importFigmaButton = $('#layout-lab-import-figma') as HTMLButtonElement;
  const snapInput = $('#layout-lab-snap') as HTMLInputElement;
  const smartGuidesInput = $('#layout-lab-smart-guides') as HTMLInputElement;
  const showRulersInput = $('#layout-lab-show-rulers') as HTMLInputElement;
  const guideX = $('#layout-lab-guide-x') as HTMLElement;
  const guideY = $('#layout-lab-guide-y') as HTMLElement;
  const rulers = $('#layout-lab-rulers') as HTMLElement;
  const rulerCorner = $('#layout-lab-ruler-corner') as HTMLElement;
  const rulerX = $('#layout-lab-ruler-x') as HTMLCanvasElement;
  const rulerY = $('#layout-lab-ruler-y') as HTMLCanvasElement;
  const manualGuidesHost = $('#layout-lab-manual-guides') as HTMLElement;
  const addGuideXButton = $('#layout-lab-add-guide-x') as HTMLButtonElement;
  const addGuideYButton = $('#layout-lab-add-guide-y') as HTMLButtonElement;
  const clearGuidesButton = $('#layout-lab-clear-guides') as HTMLButtonElement;
  const copyCssButton = $('#layout-lab-copy-css') as HTMLButtonElement;
  const exportPngButton = $('#layout-lab-export-png') as HTMLButtonElement;
  const undoButton = $('#layout-lab-undo') as HTMLButtonElement;
  const redoButton = $('#layout-lab-redo') as HTMLButtonElement;
  const deleteButton = $('#layout-lab-delete') as HTMLButtonElement;
  const addTextButton = $('#layout-lab-add-text') as HTMLButtonElement;
  const addShapeButton = $('#layout-lab-add-shape') as HTMLButtonElement;
  const addImageButton = $('#layout-lab-add-image') as HTMLButtonElement;
  const createFrameButton = $('#layout-lab-create-frame') as HTMLButtonElement;
  const componentLibrary = $('#layout-lab-component-library') as HTMLElement;
  const createSectionButton = $('#layout-lab-create-section') as HTMLButtonElement;
  const moveOutButton = $('#layout-lab-move-out') as HTMLButtonElement;
  const createComponentButton = $('#layout-lab-create-component') as HTMLButtonElement;
  const createInstanceButton = $('#layout-lab-create-instance') as HTMLButtonElement;
  const detachInstanceButton = $('#layout-lab-detach-instance') as HTMLButtonElement;
  const newShapeInput = $('#layout-lab-new-shape') as HTMLInputElement;
  const newShapeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-shape-value]'));
  const layerSearchInput = $('#layout-lab-layer-search') as HTMLInputElement;
  const layerFilterInput = $('#layout-lab-layer-filter') as HTMLSelectElement;
  const newImageInput = $('#layout-lab-new-image-input') as HTMLInputElement;
  const textSection = $('#layout-lab-text-section') as HTMLElement;
  const shapeSection = $('#layout-lab-shape-section') as HTMLElement;
  const textContentInput = $('#layout-lab-text-content') as HTMLTextAreaElement;
  const fontFamilyInput = $('#layout-lab-font-family') as HTMLSelectElement;
  const fontSizeInput = $('#layout-lab-font-size') as HTMLInputElement;
  const fontWeightInput = $('#layout-lab-font-weight') as HTMLInputElement;
  const textColorInput = $('#layout-lab-text-color') as HTMLInputElement;
  const textStrokeWidthInput = $('#layout-lab-text-stroke-width') as HTMLInputElement;
  const textStrokeColorInput = $('#layout-lab-text-stroke-color') as HTMLInputElement;
  const lineHeightInput = $('#layout-lab-line-height') as HTMLInputElement;
  const letterSpacingInput = $('#layout-lab-letter-spacing') as HTMLInputElement;
  const textAlignInput = $('#layout-lab-text-align') as HTMLSelectElement;
  const textTransformInput = $('#layout-lab-text-transform') as HTMLSelectElement;
  const imageSection = $('#layout-lab-image-section') as HTMLElement;
  const imageFitInput = $('#layout-lab-image-fit') as HTMLSelectElement;
  const imagePositionXInput = $('#layout-lab-image-position-x') as HTMLInputElement;
  const imagePositionYInput = $('#layout-lab-image-position-y') as HTMLInputElement;
  const imageRadiusInput = $('#layout-lab-image-radius') as HTMLInputElement;
  const imageCenterButton = $('#layout-lab-image-center') as HTMLButtonElement;
  const shapeTypeInput = $('#layout-lab-shape-type') as HTMLSelectElement;
  const shapeColorInput = $('#layout-lab-shape-color') as HTMLInputElement;
  const shapeFillTypeInput = $('#layout-lab-shape-fill-type') as HTMLSelectElement;
  const shapeColor2Input = $('#layout-lab-shape-color-2') as HTMLInputElement;
  const shapeGradientAngleInput = $('#layout-lab-shape-gradient-angle') as HTMLInputElement;
  const shapeRadiusInput = $('#layout-lab-shape-radius') as HTMLInputElement;
  const shapeBorderWidthInput = $('#layout-lab-shape-border-width') as HTMLInputElement;
  const shapeBorderColorInput = $('#layout-lab-shape-border-color') as HTMLInputElement;
  const shapeBorderStyleInput = $('#layout-lab-shape-border-style') as HTMLSelectElement;
  const zoomOutButton = $('#layout-lab-zoom-out') as HTMLButtonElement;
  const zoomInButton = $('#layout-lab-zoom-in') as HTMLButtonElement;
  const zoomFitButton = $('#layout-lab-zoom-fit') as HTMLButtonElement;
  const zoomSelectionButton = $('#layout-lab-zoom-selection') as HTMLButtonElement;
  const zoomResetButton = $('#layout-lab-zoom-reset') as HTMLButtonElement;
  const createDialog = $('#layout-lab-create-dialog') as HTMLElement;
  const createDialogTitle = $('#layout-lab-create-dialog-title') as HTMLElement;
  const createConfirmButton = $('#layout-lab-create-confirm') as HTMLButtonElement;
  const createCloseButton = $('#layout-lab-create-close') as HTMLButtonElement;
  const createCancelButton = $('#layout-lab-create-cancel') as HTMLButtonElement;
  const createShapeOptions = $('#layout-lab-create-shape-options') as HTMLElement;
  const createTextOptions = $('#layout-lab-create-text-options') as HTMLElement;
  const createImageOptions = $('#layout-lab-create-image-options') as HTMLElement;
  const newTextInput = $('#layout-lab-new-text') as HTMLTextAreaElement;
  const newWidthInput = $('#layout-lab-new-width') as HTMLInputElement;
  const newHeightInput = $('#layout-lab-new-height') as HTMLInputElement;
  const newOpacityInput = $('#layout-lab-new-opacity') as HTMLInputElement;
  const newRadiusInput = $('#layout-lab-new-radius') as HTMLInputElement;
  const newColorInput = $('#layout-lab-new-color') as HTMLInputElement;
  const newShadowInput = $('#layout-lab-new-shadow') as HTMLSelectElement;
  const commandPalette = $('#layout-lab-command-palette') as HTMLElement;
  const commandSearchInput = $('#layout-lab-command-search') as HTMLInputElement;
  const commandResults = $('#layout-lab-command-results') as HTMLElement;
  const contextMenu = $('#layout-lab-context-menu') as HTMLElement;
  const railFlyoutSections = Array.from(document.querySelectorAll<HTMLDetailsElement>('.layout-lab__section--rail-flyout'));
  const containerSection = $('#layout-lab-container-section') as HTMLElement;
  const constraintXInput = $('#layout-lab-constraint-x') as HTMLSelectElement;
  const constraintYInput = $('#layout-lab-constraint-y') as HTMLSelectElement;
  const positionModeInput = $('#layout-lab-position-mode') as HTMLSelectElement;
  const widthModeInput = $('#layout-lab-width-mode') as HTMLSelectElement;
  const heightModeInput = $('#layout-lab-height-mode') as HTMLSelectElement;
  const minWidthInput = $('#layout-lab-min-width') as HTMLInputElement;
  const maxWidthInput = $('#layout-lab-max-width') as HTMLInputElement;
  const minHeightInput = $('#layout-lab-min-height') as HTMLInputElement;
  const maxHeightInput = $('#layout-lab-max-height') as HTMLInputElement;
  const resetBreakpointButton = $('#layout-lab-reset-breakpoint') as HTMLButtonElement;
  const autoDirectionInput = $('#layout-lab-auto-direction') as HTMLSelectElement;
  const autoWrapInput = $('#layout-lab-auto-wrap') as HTMLSelectElement;
  const autoGapInput = $('#layout-lab-auto-gap') as HTMLInputElement;
  const autoJustifyInput = $('#layout-lab-auto-justify') as HTMLSelectElement;
  const autoAlignInput = $('#layout-lab-auto-align') as HTMLSelectElement;
  const clipContentInput = $('#layout-lab-clip-content') as HTMLSelectElement;
  const paddingTopInput = $('#layout-lab-padding-top') as HTMLInputElement;
  const paddingRightInput = $('#layout-lab-padding-right') as HTMLInputElement;
  const paddingBottomInput = $('#layout-lab-padding-bottom') as HTMLInputElement;
  const paddingLeftInput = $('#layout-lab-padding-left') as HTMLInputElement;
  const containerBackgroundInput = $('#layout-lab-container-background') as HTMLInputElement;
  const containerRadiusInput = $('#layout-lab-container-radius') as HTMLInputElement;
  const componentInput = $('#layout-lab-component-select') as HTMLSelectElement;
  const variantNameInput = $('#layout-lab-variant-name') as HTMLInputElement;
  const addVariantButton = $('#layout-lab-add-variant') as HTMLButtonElement;
  const variantInput = $('#layout-lab-variant-select') as HTMLSelectElement;
  const deleteComponentButton = $('#layout-lab-delete-component') as HTMLButtonElement;
  const variableModeInput = $('#layout-lab-variable-mode') as HTMLSelectElement;
  const addVariableModeButton = $('#layout-lab-add-variable-mode') as HTMLButtonElement;
  const variableNameInput = $('#layout-lab-variable-name') as HTMLInputElement;
  const addVariableButton = $('#layout-lab-add-variable') as HTMLButtonElement;
  const variableInput = $('#layout-lab-variable-select') as HTMLSelectElement;
  const variableTypeInput = $('#layout-lab-variable-type') as HTMLSelectElement;
  const variableValueInput = $('#layout-lab-variable-value') as HTMLInputElement;
  const variablePropertyInput = $('#layout-lab-variable-property') as HTMLSelectElement;
  const bindVariableButton = $('#layout-lab-bind-variable') as HTMLButtonElement;
  const unbindVariableButton = $('#layout-lab-unbind-variable') as HTMLButtonElement;
  const deleteVariableButton = $('#layout-lab-delete-variable') as HTMLButtonElement;
  const styleNameInput = $('#layout-lab-style-name') as HTMLInputElement;
  const saveStyleButton = $('#layout-lab-save-style') as HTMLButtonElement;
  const styleInput = $('#layout-lab-style-select') as HTMLSelectElement;
  const applyStyleButton = $('#layout-lab-apply-style') as HTMLButtonElement;
  const deleteStyleButton = $('#layout-lab-delete-style') as HTMLButtonElement;
  const copyTokensButton = $('#layout-lab-copy-tokens') as HTMLButtonElement;
  const blendModeInput = $('#layout-lab-blend-mode') as HTMLButtonElement;
  const blendModeValue = $('#layout-lab-blend-mode-value') as HTMLElement;
  const blendModeLabels: Record<string, string> = { normal: '正常', multiply: '正片叠底', screen: '滤色', overlay: '叠加', 'soft-light': '柔光', 'hard-light': '强光', difference: '差值', exclusion: '排除', luminosity: '明度' };
  const opacityInput = $('#layout-lab-opacity') as HTMLInputElement;
  const opacityOutput = $('#layout-lab-opacity-output') as HTMLOutputElement;
  const blurInput = $('#layout-lab-blur') as HTMLInputElement;
  const blurOutput = $('#layout-lab-blur-output') as HTMLOutputElement;
  const halftoneInput = $('#layout-lab-halftone') as HTMLInputElement;
  const halftoneOutput = $('#layout-lab-halftone-output') as HTMLOutputElement;
  const saturationInput = $('#layout-lab-saturation') as HTMLInputElement;
  const saturationOutput = $('#layout-lab-saturation-output') as HTMLOutputElement;
  const posterizeInput = $('#layout-lab-posterize') as HTMLInputElement;
  const posterizeOutput = $('#layout-lab-posterize-output') as HTMLOutputElement;
  const brightnessInput = $('#layout-lab-brightness') as HTMLInputElement;
  const brightnessOutput = $('#layout-lab-brightness-output') as HTMLOutputElement;
  const contrastInput = $('#layout-lab-contrast') as HTMLInputElement;
  const contrastOutput = $('#layout-lab-contrast-output') as HTMLOutputElement;
  const grayscaleInput = $('#layout-lab-grayscale') as HTMLInputElement;
  const grayscaleOutput = $('#layout-lab-grayscale-output') as HTMLOutputElement;
  const invertInput = $('#layout-lab-invert') as HTMLInputElement;
  const invertOutput = $('#layout-lab-invert-output') as HTMLOutputElement;
  const sepiaInput = $('#layout-lab-sepia') as HTMLInputElement;
  const sepiaOutput = $('#layout-lab-sepia-output') as HTMLOutputElement;
  const hueInput = $('#layout-lab-hue') as HTMLInputElement;
  const hueOutput = $('#layout-lab-hue-output') as HTMLOutputElement;
  const duotoneInput = $('#layout-lab-duotone') as HTMLSelectElement;
  const noiseInput = $('#layout-lab-noise') as HTMLInputElement;
  const noiseOutput = $('#layout-lab-noise-output') as HTMLOutputElement;
  const scanlineInput = $('#layout-lab-scanline') as HTMLInputElement;
  const scanlineOutput = $('#layout-lab-scanline-output') as HTMLOutputElement;
  const edgeInput = $('#layout-lab-edge') as HTMLInputElement;
  const edgeOutput = $('#layout-lab-edge-output') as HTMLOutputElement;
  const distortionInput = $('#layout-lab-distortion') as HTMLInputElement;
  const distortionOutput = $('#layout-lab-distortion-output') as HTMLOutputElement;
  const filtersSvg = $('#layout-lab-filters') as SVGSVGElement;

  root.dataset.layoutFrozen = 'true';
  siteCanvas.querySelectorAll<HTMLElement>('a,button,input,select,textarea,[contenteditable="true"],[role="button"]').forEach((element) => {
    element.dataset.layoutFrozenControl = 'true';
    element.tabIndex = -1;
    if (element.hasAttribute('contenteditable')) element.setAttribute('contenteditable', 'false');
  });
  siteCanvas.querySelectorAll<HTMLMediaElement>('video,audio').forEach((media) => media.pause());
  const blockFrozenCanvasEvent = (event: Event) => {
    if (!(event.target instanceof Node) || !siteCanvas.contains(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  ['click', 'auxclick', 'dblclick', 'submit', 'change'].forEach((type) => {
    siteCanvas.addEventListener(type, blockFrozenCanvasEvent, true);
  });
  siteCanvas.addEventListener('wheel', blockFrozenCanvasEvent, { capture: true, passive: false });
  siteCanvas.addEventListener('touchmove', blockFrozenCanvasEvent, { capture: true, passive: false });
  const outlineInput = $('#layout-lab-outline') as HTMLInputElement;
  const outlineOutput = $('#layout-lab-outline-output') as HTMLOutputElement;
  const outlineColorInput = $('#layout-lab-outline-color') as HTMLInputElement;
  const shadowXInput = $('#layout-lab-shadow-x') as HTMLInputElement;
  const shadowXOutput = $('#layout-lab-shadow-x-output') as HTMLOutputElement;
  const shadowYInput = $('#layout-lab-shadow-y') as HTMLInputElement;
  const shadowYOutput = $('#layout-lab-shadow-y-output') as HTMLOutputElement;
  const shadowBlurInput = $('#layout-lab-shadow-blur') as HTMLInputElement;
  const shadowBlurOutput = $('#layout-lab-shadow-blur-output') as HTMLOutputElement;
  const shadowColorInput = $('#layout-lab-shadow-color') as HTMLInputElement;
  const shadowOpacityInput = $('#layout-lab-shadow-opacity') as HTMLInputElement;
  const shadowOpacityOutput = $('#layout-lab-shadow-opacity-output') as HTMLOutputElement;
  const maskAngleInput = $('#layout-lab-mask-angle') as HTMLInputElement;
  const maskAngleOutput = $('#layout-lab-mask-angle-output') as HTMLOutputElement;
  const maskStrengthInput = $('#layout-lab-mask-strength') as HTMLInputElement;
  const maskStrengthOutput = $('#layout-lab-mask-strength-output') as HTMLOutputElement;
  const presetNameInput = $('#layout-lab-preset-name') as HTMLInputElement;
  const presetInput = $('#layout-lab-effect-preset') as HTMLSelectElement;
  const presetDescription = $('#layout-lab-preset-description') as HTMLElement;
  const savePresetButton = $('#layout-lab-save-preset') as HTMLButtonElement;
  const applyPresetButton = $('#layout-lab-apply-preset') as HTMLButtonElement;
  const deletePresetButton = $('#layout-lab-delete-preset') as HTMLButtonElement;
  const copyEffectsButton = $('#layout-lab-copy-effects') as HTMLButtonElement;
  const pasteEffectsButton = $('#layout-lab-paste-effects') as HTMLButtonElement;
  const formatBrushButton = $('#layout-lab-format-brush') as HTMLButtonElement;
  const clearEffectsButton = $('#layout-lab-clear-effects') as HTMLButtonElement;
  const effectClipboardStatus = $('#layout-lab-effect-clipboard') as HTMLElement;
  const addEffectButton = $('#layout-lab-add-effect') as HTMLButtonElement;
  const effectMenu = $('#layout-lab-effect-menu') as HTMLElement;
  const adjustmentStack = $('#layout-lab-adjustment-stack') as HTMLElement;
  const adjustmentDialog = $('#layout-lab-adjustment-dialog') as HTMLDialogElement;
  const adjustmentDialogTitle = $('#layout-lab-adjustment-dialog-title') as HTMLElement;
  const adjustmentDialogHint = $('#layout-lab-adjustment-dialog-hint') as HTMLElement;
  const adjustmentAmountInput = $('#layout-lab-adjustment-amount') as HTMLInputElement;
  const adjustmentAmountOutput = $('#layout-lab-adjustment-amount-output') as HTMLOutputElement;
  const adjustmentParameters = $('#layout-lab-adjustment-parameters') as HTMLElement;
  const adjustmentConfirmButton = $('#layout-lab-adjustment-confirm') as HTMLButtonElement;
  const adjustmentCancelButton = $('#layout-lab-adjustment-cancel') as HTMLButtonElement;

  document.querySelectorAll<HTMLDetailsElement>('.layout-lab__panel--properties .layout-lab__section--collapsible').forEach((details) => {
    const summary = details.querySelector<HTMLElement>('summary');
    if (!summary) return;
    const syncExpanded = () => summary.setAttribute('aria-expanded', String(details.open));
    summary.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      details.open = !details.open;
    });
    details.addEventListener('toggle', syncExpanded);
    syncExpanded();
  });
  railFlyoutSections.forEach((details) => {
    const summary = details.querySelector<HTMLElement>('summary');
    summary?.addEventListener('click', () => {
      if (!details.open) railFlyoutSections.forEach((other) => { if (other !== details) other.open = false; });
    });
    const syncExpanded = () => {
      summary?.setAttribute('aria-expanded', String(details.open));
      if (details.open) railFlyoutSections.forEach((other) => { if (other !== details) other.open = false; });
    };
    details.addEventListener('toggle', syncExpanded);
    syncExpanded();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-layout-rail-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.layoutRailToggle ? document.getElementById(button.dataset.layoutRailToggle) as HTMLDetailsElement | null : null;
      if (!target) return;
      const willOpen = !target.open;
      railFlyoutSections.forEach((section) => { section.open = false; });
      target.open = willOpen;
      button.setAttribute('aria-pressed', String(willOpen));
      document.querySelectorAll<HTMLButtonElement>('[data-layout-rail-toggle]').forEach((other) => {
        if (other !== button) other.setAttribute('aria-pressed', 'false');
      });
    });
  });

  const cloneValues = (values: LayoutValues): LayoutValues => ({ ...values, adjustments: values.adjustments.map((adjustment) => ({ ...adjustment })) });
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
  const legacyPosterizeToStrength = (value: unknown) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) return 0;
    if (numeric <= 6) return ({ 2: 100, 3: 80, 4: 60, 5: 40, 6: 20 } as Record<number, number>)[numeric] ?? 0;
    return clamp(numeric, 0, 100);
  };
  const legacyMaskDirection = (value: unknown): StoredLayoutValues['maskDirection'] => ({
    'fade-left': 'left',
    'fade-right': 'right',
    'fade-top': 'top',
    'fade-bottom': 'bottom',
  } as Record<string, StoredLayoutValues['maskDirection']>)[String(value)] ?? 'none';
  const legacyMaskAngle = (value: unknown) => ({
    none: 0,
    left: 90,
    right: 270,
    top: 180,
    bottom: 0,
  } as Record<string, number>)[String(value)] ?? 0;
  const migrateStoredValues = (
    values: StoredLayoutValues,
    version: LayoutDocument['version'],
    defaults?: LayoutValues,
  ): StoredLayoutValues => {
    const direction = values.maskDirection ?? legacyMaskDirection(values.mask);
    const migrated = version >= 5
      ? { ...values }
      : {
          ...values,
          posterize: version < 4 ? legacyPosterizeToStrength(values.posterize) : values.posterize,
          maskAngle: legacyMaskAngle(direction),
          maskStrength: direction === 'none' ? 0 : (values.maskStrength ?? 45),
        };
    if (version <= 5 && defaults) {
      if (values.blendMode === 'normal' && defaults.blendMode !== 'normal') migrated.blendMode = defaults.blendMode;
      if (Number(values.opacity) === 1 && defaults.opacity !== 1) migrated.opacity = defaults.opacity;
    }
    if (defaults && values.shadowOpacity === undefined) {
      migrated.shadowOpacity = defaults.shadowOpacity;
      const savedHasNoShadow = !Number(values.shadowX) && !Number(values.shadowY) && !Number(values.shadowBlur);
      const defaultsHaveShadow = Boolean(defaults.shadowX || defaults.shadowY || defaults.shadowBlur);
      if (savedHasNoShadow && defaultsHaveShadow) {
        migrated.shadowX = defaults.shadowX;
        migrated.shadowY = defaults.shadowY;
        migrated.shadowBlur = defaults.shadowBlur;
        migrated.shadowColor = defaults.shadowColor;
      }
    }
    delete (migrated as Record<string, unknown>).mask;
    delete (migrated as Record<string, unknown>).maskDirection;
    return migrated;
  };
  const captureEffects = (values: LayoutValues): EffectSnapshot => Object.fromEntries(
    effectKeys.map((key) => [key, key === 'adjustments' ? values.adjustments.map((adjustment) => ({ ...adjustment, params: adjustment.params ? { ...adjustment.params } : undefined })) : values[key]]),
  ) as EffectSnapshot;
  const applyEffects = (values: LayoutValues, effects: EffectSnapshot) => {
    effectKeys.forEach((key) => {
      const rawValue = effects[key];
      if (key === 'adjustments') {
        values.adjustments = Array.isArray(rawValue) ? rawValue.map((adjustment) => ({ ...adjustment, params: adjustment.params ? { ...adjustment.params } : undefined })) : [];
        return;
      }
      if (key === 'edge') {
        const migrated = typeof rawValue === 'number'
          ? rawValue
          : ({ none: 0, sharpen: 35, emboss: 65, edge: 100 } as Record<string, number>)[String(rawValue)] ?? 0;
        values.edge = Math.max(0, Math.min(100, migrated));
        return;
      }
      if (key === 'distortion') {
        const migrated = typeof rawValue === 'number'
          ? rawValue
          : ({ none: 0, 'wave-soft': 34, 'wave-strong': 100 } as Record<string, number>)[String(rawValue)] ?? 0;
        values.distortion = Math.max(0, Math.min(100, migrated));
        return;
      }
      if (key === 'posterize' || key === 'maskStrength') {
        Object.assign(values, { [key]: clamp(Number(rawValue) || 0, 0, 100) });
        return;
      }
      if (key === 'shadowOpacity') {
        values.shadowOpacity = clamp(Number(rawValue) || 0, 0, 1);
        return;
      }
      if (key === 'maskAngle') {
        values.maskAngle = clamp(Number(rawValue) || 0, 0, 360);
        return;
      }
      Object.assign(values, { [key]: rawValue });
    });
  };
  const migrateEffectSnapshot = (effects: Record<string, unknown>, legacyPosterize = false) => {
    const direction = effects.maskDirection ?? legacyMaskDirection(effects.mask);
    const hasMaskAngle = Number.isFinite(Number(effects.maskAngle));
    const migrated = {
      ...effects,
      posterize: legacyPosterize ? legacyPosterizeToStrength(effects.posterize) : clamp(Number(effects.posterize) || 0, 0, 100),
      maskAngle: hasMaskAngle
        ? clamp(Number(effects.maskAngle), 0, 360)
        : legacyMaskAngle(direction),
      maskStrength: !hasMaskAngle && direction === 'none'
        ? 0
        : clamp(Number(effects.maskStrength ?? 45) || 0, 0, 100),
      shadowOpacity: clamp(Number(effects.shadowOpacity ?? 1), 0, 1),
    };
    delete (migrated as Record<string, unknown>).mask;
    delete (migrated as Record<string, unknown>).maskDirection;
    return migrated as EffectSnapshot;
  };
  const normalizeValues = (defaults: LayoutValues, values: StoredLayoutValues): LayoutValues => {
    const legacyScale = Number(values.scale);
    const scaleX = Number.isFinite(values.scaleX)
      ? Number(values.scaleX)
      : (Number.isFinite(legacyScale) ? legacyScale : defaults.scaleX);
    const scaleY = Number.isFinite(values.scaleY)
      ? Number(values.scaleY)
      : (Number.isFinite(legacyScale) ? legacyScale : defaults.scaleY);
    const { scale: _legacyScale, ...currentValues } = values;
    const legacyEdge = values.edge as unknown;
    const edge = typeof legacyEdge === 'number'
      ? legacyEdge
      : ({ none: 0, sharpen: 35, emboss: 65, edge: 100 } as Record<string, number>)[String(legacyEdge)] ?? defaults.edge;
    const legacyDistortion = values.distortion as unknown;
    const distortion = typeof legacyDistortion === 'number'
      ? legacyDistortion
      : ({ none: 0, 'wave-soft': 34, 'wave-strong': 100 } as Record<string, number>)[String(legacyDistortion)] ?? defaults.distortion;
    return {
      ...defaults,
      ...currentValues,
      scaleX,
      scaleY,
      posterize: clamp(Number(values.posterize ?? defaults.posterize) || 0, 0, 100),
      edge: Math.max(0, Math.min(100, edge)),
      distortion: Math.max(0, Math.min(100, distortion)),
      shadowOpacity: clamp(Number(values.shadowOpacity ?? defaults.shadowOpacity), 0, 1),
      maskAngle: clamp(Number(values.maskAngle ?? defaults.maskAngle) || 0, 0, 360),
      maskStrength: clamp(Number(values.maskStrength ?? defaults.maskStrength) || 0, 0, 100),
      linked: typeof values.linked === 'boolean' ? values.linked : Math.abs(scaleX - scaleY) < .0001,
      adjustments: Array.isArray(values.adjustments)
        ? values.adjustments.filter((item): item is LayerAdjustment => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.type === 'string')).map((item) => ({ ...item, amount: clamp(Number(item.amount) || 0, 0, 100), enabled: item.enabled !== false, params: item.params && typeof item.params === 'object' ? Object.fromEntries(Object.entries(item.params).filter(([, value]) => typeof value === 'number' || typeof value === 'string')) : undefined }))
        : [],
    };
  };
  const layers = new Map<string, LayoutLayer>();
  const groups = new Map<string, LayerGroupRecord>();
  const components = new Map<string, ComponentDefinition>();
  const variables = new Map<string, LayoutVariable>();
  const sharedStyles = new Map<string, SharedStyle>();
  let variableModes = ['Default'];
  let activeVariableMode = 'Default';
  let breakpointStates: Partial<Record<LayoutBreakpoint, BreakpointState>> = {};
  const defaultContainerLayout = (): NonNullable<LayerGroupRecord['layout']> => ({
    direction: 'none', wrap: false, gap: 16, rowGap: 16, columnGap: 16,
    paddingTop: 16, paddingRight: 16, paddingBottom: 16, paddingLeft: 16,
    justify: 'start', align: 'start', widthMode: 'fixed', heightMode: 'fixed',
    minWidth: 0, maxWidth: 4000, minHeight: 0, maxHeight: 4000,
  });
  const viewportSizeFor = (target: LayoutBreakpoint) => target === 'mobile'
    ? { width: 390, height: 844 }
    : target === 'tablet' ? { width: 834, height: 1112 } : { width: innerWidth, height: innerHeight };
  const canvasSizeFor = (target: LayoutBreakpoint) => {
    const viewport = viewportSizeFor(target);
    if (canvasMode === 'viewport') return viewport;
    siteCanvas.style.width = `${viewport.width}px`;
    siteCanvas.style.height = 'auto';
    const mainContent = document.querySelector<HTMLElement>('#main-content');
    const siteFooter = document.querySelector<HTMLElement>('.site-footer');
    const flowingDocumentHeight = (mainContent?.scrollHeight ?? layoutScope.scrollHeight)
      + (siteFooter && getComputedStyle(siteFooter).display !== 'none' ? siteFooter.scrollHeight : 0);
    const measuredHeight = Math.max(
      viewport.height,
      layoutScope.scrollHeight,
      flowingDocumentHeight,
    );
    return { width: viewport.width, height: Math.min(30000, Math.ceil(measuredHeight)) };
  };

  const captureBaseAppearance = (element: HTMLElement): BaseAppearance => {
    const computed = getComputedStyle(element);
    return {
      filter: computed.filter,
      maskImage: computed.maskImage,
      webkitMaskImage: computed.getPropertyValue('-webkit-mask-image'),
    };
  };

  type ParsedDropShadow = {
    x: number;
    y: number;
    blur: number;
    color: string;
    opacity: number;
    remainingFilter: string;
  };

  const parseDropShadow = (filter: string): ParsedDropShadow | null => {
    if (!filter || filter === 'none') return null;
    const match = filter.match(/drop-shadow\(\s*((?:rgba?|hsla?)\([^)]*\)|#[\da-f]{3,8}|[a-z]+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+([\d.]+)px)?\s*\)/i);
    if (!match) return null;
    const channels = match[1].match(/[\d.]+/g)?.map(Number) ?? [];
    const color = channels.length >= 3
      ? `#${channels.slice(0, 3).map((channel) => Math.round(clamp(channel, 0, 255)).toString(16).padStart(2, '0')).join('')}`
      : (/^#[\da-f]{6}$/i.test(match[1]) ? match[1] : '#102939');
    const opacity = channels.length >= 4 ? clamp(channels[3], 0, 1) : 1;
    const remainingFilter = filter.replace(match[0], '').trim() || 'none';
    return {
      x: Number(match[2]) || 0,
      y: Number(match[3]) || 0,
      blur: Number(match[4]) || 0,
      color,
      opacity,
      remainingFilter,
    };
  };

  const captureRegisteredShadow = (element: HTMLElement, images: HTMLImageElement[]) => {
    for (const source of [element, ...images]) {
      const parsed = parseDropShadow(getComputedStyle(source).filter);
      if (!parsed) continue;
      source.style.filter = parsed.remainingFilter;
      return parsed;
    }
    return null;
  };

  const shadowColorWithOpacity = (color: string, opacity: number) => {
    const normalized = /^#[\da-f]{6}$/i.test(color) ? color : '#102939';
    const red = Number.parseInt(normalized.slice(1, 3), 16);
    const green = Number.parseInt(normalized.slice(3, 5), 16);
    const blue = Number.parseInt(normalized.slice(5, 7), 16);
    return `rgb(${red} ${green} ${blue} / ${clamp(opacity, 0, 1)})`;
  };

  const cssColorToHex = (value: string, fallback = '#102939') => {
    const trimmed = value.trim();
    if (/^#[\da-f]{6}$/i.test(trimmed)) return trimmed;
    const channels = trimmed.match(/[\d.]+/g)?.slice(0, 4).map(Number) ?? [];
    if (channels.length < 3 || (channels.length > 3 && channels[3] === 0)) return fallback;
    return `#${channels.slice(0, 3).map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0')).join('')}`;
  };

  const autoLayerPath = (element: HTMLElement) => {
    const segments: string[] = [];
    let current: HTMLElement | null = element;
    while (current && current !== layoutScope) {
      const parent: HTMLElement | null = current.parentElement;
      const siblings = parent
        ? Array.from(parent.children).filter((candidate) => candidate.tagName === current?.tagName)
        : [];
      const index = Math.max(0, siblings.indexOf(current));
      const identity = current.id
        ? `#${current.id}`
        : `${current.tagName.toLowerCase()}:${index}`;
      segments.unshift(identity);
      current = parent;
    }
    return segments.join('/');
  };

  const autoLayerLabel = (element: HTMLElement, index: number) => {
    const explicit = element.dataset.layoutLabel || element.getAttribute('aria-label');
    if (explicit) return explicit.slice(0, 48);
    const ownHeadingText = element.matches('h1,h2,h3,h4')
      ? element.textContent?.replace(/\s+/g, ' ').trim()
      : '';
    if (ownHeadingText) return ownHeadingText.slice(0, 48);
    const className = Array.from(element.classList).find((name) => !/^(reveal|is-|js$)/.test(name));
    if (className) return className.replace(/[-_]+/g, ' / ').slice(0, 48);
    const childHeading = element.querySelector<HTMLElement>(':scope > h1,:scope > h2,:scope > h3,:scope > h4');
    const childHeadingText = childHeading?.textContent?.replace(/\s+/g, ' ').trim();
    return childHeadingText?.slice(0, 48) || `${element.tagName} ${index + 1}`;
  };

  // Text and card children remain independently selectable/editable. Their parent
  // group is semantic only; it must not turn normal document-flow children into
  // absolutely positioned elements.
  const explicitRegistered = Array.from(layoutScope.querySelectorAll<HTMLElement>('[data-layout-key]'));
  const autoRegistered = explicitRegistered.length
    ? []
    : Array.from(layoutScope.querySelectorAll(':scope > *, :scope > * > *'))
        .filter((element): element is HTMLElement => element instanceof HTMLElement)
        .filter((element) => ['A', 'ARTICLE', 'ASIDE', 'DIV', 'FIGURE', 'FOOTER', 'H1', 'H2', 'H3', 'H4', 'HEADER', 'MAIN', 'NAV', 'OL', 'P', 'SECTION', 'UL'].includes(element.tagName))
        .filter((element) => !element.closest('#layout-lab'));
  autoRegistered.forEach((element, index) => {
    const path = autoLayerPath(element) || `${element.tagName.toLowerCase()}:${index}`;
    element.dataset.layoutKey = `auto:${scopeId}:${path}`;
    element.dataset.layoutLabel = autoLayerLabel(element, index);
    element.dataset.layoutAuto = 'true';
  });
  const registered = explicitRegistered.length ? explicitRegistered : autoRegistered;

  registered.forEach((element) => {
    const key = element.dataset.layoutKey;
    if (!key) return;
    const existing = layers.get(key);
    if (existing) {
      existing.elements.push(element);
      existing.baseAppearance.set(element, captureBaseAppearance(element));
      element.querySelectorAll<HTMLImageElement>('img').forEach((image) => {
        if (!image.dataset.layoutOriginalSrc) image.dataset.layoutOriginalSrc = image.getAttribute('src') ?? '';
        existing.images.push(image);
      });
      return;
    }
    const images = Array.from(element.querySelectorAll<HTMLImageElement>('img'));
    const registeredShadow = captureRegisteredShadow(element, images);
    const computed = getComputedStyle(element);
    const computedZ = Number.parseInt(computed.zIndex, 10);
    const computedOpacity = Number.parseFloat(computed.opacity);
    const editableText = element.hasAttribute('data-layout-editable-text');
    const primaryImage = images[0];
    const computedImage = primaryImage ? getComputedStyle(primaryImage) : null;
    const computedFontSize = Number.parseFloat(computed.fontSize) || 48;
    const computedLineHeight = Number.parseFloat(computed.lineHeight);
    const authoredKind = element.dataset.layoutKind as LayoutKind | undefined;
    const layerKind: LayoutKind = authoredKind && ['text', 'shape', 'image', 'frame'].includes(authoredKind) ? authoredKind : 'existing';
    const authoredShape = (element.dataset.shape as LayoutValues['shape'] | undefined) ?? 'rectangle';
    const defaults: LayoutValues = {
      x: 0,
      y: 0,
      z: Number.isFinite(computedZ) ? computedZ : 0,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      flipX: false,
      flipY: false,
      linked: true,
      origin: '',
      locked: false,
      alphaLocked: false,
      hidden: false,
      label: element.dataset.layoutLabel ?? key,
      blendMode: computed.mixBlendMode || 'normal',
      opacity: Number.isFinite(computedOpacity) ? computedOpacity : 1,
      adjustments: [],
      blur: 0,
      halftone: 0,
      saturation: 1,
      posterize: 0,
      brightness: 1,
      contrast: 1,
      grayscale: 0,
      invert: 0,
      sepia: 0,
      hueRotate: 0,
      duotone: 'none',
      noise: 0,
      scanline: 0,
      edge: 0,
      distortion: 0,
      outlineWidth: 0,
      outlineColor: '#102939',
      shadowX: registeredShadow?.x ?? 0,
      shadowY: registeredShadow?.y ?? 0,
      shadowBlur: registeredShadow?.blur ?? 0,
      shadowColor: registeredShadow?.color ?? '#102939',
      shadowOpacity: registeredShadow?.opacity ?? 1,
      maskAngle: 0,
      maskStrength: 0,
      color: layerKind === 'shape' ? cssColorToHex(computed.backgroundColor, '#fffdf8') : undefined,
      shape: layerKind === 'shape' ? authoredShape : undefined,
      shapeFillType: layerKind === 'shape' ? 'solid' : undefined,
      shapeColor2: layerKind === 'shape' ? '#ff5a1f' : undefined,
      shapeGradientAngle: layerKind === 'shape' ? 90 : undefined,
      shapeRadius: layerKind === 'shape' ? (Number.parseFloat(computed.borderRadius) || 0) : undefined,
      shapeBorderWidth: layerKind === 'shape' ? (Number.parseFloat(computed.borderTopWidth) || 0) : undefined,
      shapeBorderColor: layerKind === 'shape' ? cssColorToHex(computed.borderTopColor, '#102939') : undefined,
      shapeBorderStyle: layerKind === 'shape' ? (computed.borderTopStyle || 'solid') : undefined,
      textContent: editableText ? (element.textContent?.trim() ?? '') : undefined,
      fontFamily: editableText ? computed.fontFamily : undefined,
      fontSize: editableText ? computedFontSize : undefined,
      fontWeight: editableText ? (Number.parseInt(computed.fontWeight, 10) || 400) : undefined,
      lineHeight: editableText ? (Number.isFinite(computedLineHeight) ? computedLineHeight / computedFontSize : 1.2) : undefined,
      letterSpacing: editableText ? (Number.parseFloat(computed.letterSpacing) || 0) : undefined,
      textAlign: editableText ? computed.textAlign : undefined,
      textTransform: editableText ? computed.textTransform : undefined,
      imageFit: primaryImage ? computedImage?.objectFit || 'fill' : undefined,
      imagePositionX: primaryImage ? Number.parseFloat(computedImage?.objectPosition.split(/\s+/)[0] || '50') : undefined,
      imagePositionY: primaryImage ? Number.parseFloat(computedImage?.objectPosition.split(/\s+/)[1] || '50') : undefined,
      imageRadius: primaryImage ? (Number.parseFloat(computed.borderRadius) || 0) : undefined,
    };
    images.forEach((image) => {
      if (!image.dataset.layoutOriginalSrc) image.dataset.layoutOriginalSrc = image.getAttribute('src') ?? '';
    });
    const rect = element.getBoundingClientRect();
    layers.set(key, {
      key,
      label: element.dataset.layoutLabel ?? key,
      elements: [element],
      images,
      defaults,
      values: cloneValues(defaults),
      objectUrls: [],
      baseWidth: element.offsetWidth || rect.width || 1,
      baseHeight: element.offsetHeight || rect.height || 1,
      kind: layerKind,
      custom: false,
      baseAppearance: new Map([[element, captureBaseAppearance(element)]]),
    });
  });

  /** Semantic groups are authored with the page so decorative and card-based content has a useful hierarchy on first load. */
  Array.from(layoutScope.querySelectorAll<HTMLElement>('[data-layout-group]')).forEach((element) => {
    const key = element.dataset.layoutGroup;
    if (!key || groups.has(key)) return;
    const memberKeys = Array.from(element.querySelectorAll<HTMLElement>('[data-layout-key]'))
      .map((member) => member.dataset.layoutKey)
      .filter((member): member is string => Boolean(member && layers.has(member)));
    if (memberKeys.length < 2) return;
    groups.set(key, {
      label: element.dataset.layoutGroupLabel || '组合',
      kind: element.dataset.layoutContainerKind === 'section'
        ? 'section'
        : element.dataset.layoutContainerKind === 'frame'
          ? 'frame'
          : 'group',
      memberKeys,
      hostLayerKey: element.dataset.layoutKey && layers.has(element.dataset.layoutKey)
        ? element.dataset.layoutKey
        : undefined,
      rotation: 0,
      linked: true,
    });
    memberKeys.forEach((memberKey) => {
      const member = layers.get(memberKey);
      if (member) member.values.parentId = key;
    });
  });

  const customDimensions = (kind: LayoutKind, shape: LayoutValues['shape'] = 'square') => {
    if (kind === 'text') return { width: 320, height: 72 };
    if (kind === 'image') return { width: 320, height: 240 };
    if (kind === 'frame') return { width: 480, height: 320 };
    if (shape === 'rectangle') return { width: 240, height: 140 };
    if (shape === 'circle' || shape === 'diamond') return { width: 160, height: 160 };
    if (shape === 'triangle') return { width: 180, height: 160 };
    return { width: 160, height: 160 };
  };

  const isEditableTextLayer = (layer: LayoutLayer) =>
    layer.kind === 'text' || layer.elements.some((element) => element.hasAttribute('data-layout-editable-text'));

  const setSelectValue = (select: HTMLSelectElement, value: string, label: string) => {
    select.querySelectorAll('option[data-layout-current]').forEach((option) => option.remove());
    const matchingOption = Array.from(select.options).find((option) => option.value === value);
    if (!matchingOption) {
      const option = new Option(label, value);
      option.dataset.layoutCurrent = 'true';
      select.prepend(option);
    }
    select.value = value;
  };

  const syncProfileAccessibleSubtitle = () => {
    const accessible = document.querySelector<HTMLElement>('.profile-intro__subtitle-accessible');
    if (!accessible) return;
    const read = (part: string) => document.querySelector<HTMLElement>(`[data-layout-subtitle-part="${part}"]`)?.textContent?.trim() ?? '';
    const chinese = `${read('cn-first')}${read('cn-second')}`;
    const english = `${read('en-first')} ${read('en-second')}`.trim();
    accessible.replaceChildren(document.createTextNode(chinese ? `${chinese}。` : ''));
    if (english) {
      const englishSpan = document.createElement('span');
      englishSpan.lang = 'en';
      englishSpan.textContent = english;
      accessible.append(englishSpan);
    }
  };

  const nextLayerZ = () => Math.max(0, ...Array.from(layers.values(), (layer) => layer.values.z)) + 1;

  function createCustomLayer(
    kind: Exclude<LayoutKind, 'existing' | 'clone'>,
    options: { key?: string; label?: string; values?: StoredLayoutValues; record?: CustomLayerRecord } = {},
  ) {
    const key = options.key ?? `custom-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (layers.has(key)) return layers.get(key) ?? null;
    const shape = options.values?.shape ?? 'square';
    const dimensions = customDimensions(kind, shape);
    const label = options.label ?? options.record?.label ?? ({ text: '新文字', shape: '新图形', image: '新图片', frame: '新 Frame' }[kind]);
    const element = document.createElement(kind === 'text' ? 'p' : kind === 'frame' ? 'div' : 'figure');
    element.className = `layout-lab-custom-layer layout-lab-custom-layer--${kind}`;
    element.dataset.layoutKey = key;
    element.dataset.layoutLabel = label;
    element.dataset.layoutCustom = 'true';
    if (kind === 'shape') element.dataset.shape = shape;
    if (kind === 'frame') element.dataset.layoutContainerKind = options.record?.containerKind ?? 'frame';
    const images: HTMLImageElement[] = [];
    if (kind === 'image') {
      const image = document.createElement('img');
      image.alt = '';
      image.dataset.layoutOriginalSrc = '';
      element.append(image);
      images.push(image);
    }
    layoutScope.append(element);
    const defaults: LayoutValues = {
      x: Math.round(innerWidth * .42),
      y: Math.round(innerHeight * .32),
      z: nextLayerZ(),
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      flipX: false,
      flipY: false,
      linked: true,
      origin: 'center center',
      locked: false,
      alphaLocked: false,
      hidden: false,
      label,
      blendMode: 'normal',
      opacity: 1,
      adjustments: [],
      blur: 0,
      halftone: 0,
      saturation: 1,
      posterize: 0,
      brightness: 1,
      contrast: 1,
      grayscale: 0,
      invert: 0,
      sepia: 0,
      hueRotate: 0,
      duotone: 'none',
      noise: 0,
      scanline: 0,
      edge: 0,
      distortion: 0,
      outlineWidth: 0,
      outlineColor: '#102939',
      shadowX: 0,
      shadowY: 0,
      shadowBlur: 0,
      shadowColor: '#102939',
      shadowOpacity: 1,
      maskAngle: 0,
      maskStrength: 0,
      textContent: kind === 'text' ? '双击图层名称，也可以在右侧编辑文字。' : undefined,
      fontFamily: kind === 'text' ? 'var(--font-sans, sans-serif)' : undefined,
      fontSize: kind === 'text' ? 48 : undefined,
      fontWeight: kind === 'text' ? 700 : undefined,
      lineHeight: kind === 'text' ? 1.05 : undefined,
      letterSpacing: kind === 'text' ? 0 : undefined,
      textAlign: kind === 'text' ? 'left' : undefined,
      textTransform: kind === 'text' ? 'none' : undefined,
      color: '#102939',
      shape: kind === 'shape' ? shape : undefined,
      shapeFillType: kind === 'shape' ? 'solid' : undefined,
      shapeColor2: kind === 'shape' ? '#ff5a1f' : undefined,
      shapeGradientAngle: kind === 'shape' ? 90 : undefined,
      shapeRadius: kind === 'shape' ? 0 : undefined,
      shapeBorderWidth: kind === 'shape' ? 0 : undefined,
      shapeBorderColor: kind === 'shape' ? '#102939' : undefined,
      shapeBorderStyle: kind === 'shape' ? 'solid' : undefined,
      imageFit: kind === 'image' ? 'contain' : undefined,
      imagePositionX: kind === 'image' ? 50 : undefined,
      imagePositionY: kind === 'image' ? 50 : undefined,
      imageRadius: kind === 'image' ? 0 : undefined,
      constraintHorizontal: 'left',
      constraintVertical: 'top',
      positionMode: 'flow',
      widthMode: 'fixed',
      heightMode: 'fixed',
    };
    const values = normalizeValues(defaults, options.values ?? {});
    const layer: LayoutLayer = {
      key,
      label: values.label || label,
      elements: [element],
      images,
      defaults,
      values,
      objectUrls: [],
      baseWidth: options.record?.baseWidth ?? dimensions.width,
      baseHeight: options.record?.baseHeight ?? dimensions.height,
      kind,
      custom: true,
      baseAppearance: new Map([[element, captureBaseAppearance(element)]]),
    };
    layers.set(key, layer);
    return layer;
  }

  function createCloneLayer(
    source: LayoutLayer,
    options: { key?: string; label?: string; values?: StoredLayoutValues; record?: CustomLayerRecord } = {},
  ) {
    const key = options.key ?? `clone-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (layers.has(key)) return layers.get(key) ?? null;
    const label = options.label ?? options.record?.label ?? `${source.label} 副本`;
    const elements = source.elements.map((sourceElement) => {
      const clone = sourceElement.cloneNode(true) as HTMLElement;
      clone.querySelectorAll<HTMLElement>('[id]').forEach((element) => element.removeAttribute('id'));
      clone.removeAttribute('id');
      clone.querySelectorAll<HTMLElement>('[data-layout-key]').forEach((element) => {
        element.removeAttribute('data-layout-key');
        element.removeAttribute('data-layout-label');
        element.removeAttribute('data-layout-custom');
      });
      clone.dataset.layoutKey = key;
      clone.dataset.layoutLabel = label;
      clone.dataset.layoutCustom = 'true';
      sourceElement.parentElement?.insertBefore(clone, sourceElement.nextSibling);
      return clone;
    });
    const images = elements.flatMap((element) => Array.from(element.querySelectorAll<HTMLImageElement>('img')));
    images.forEach((image) => {
      if (!image.dataset.layoutOriginalSrc) image.dataset.layoutOriginalSrc = image.getAttribute('src') ?? '';
    });
    const defaults = cloneValues(source.defaults);
    defaults.label = label;
    defaults.x = source.values.x + 24;
    defaults.y = source.values.y + 24;
    defaults.z = nextLayerZ();
    const values = normalizeValues(defaults, options.values ?? {
      ...cloneValues(source.values),
      x: source.values.x + 24,
      y: source.values.y + 24,
      z: nextLayerZ(),
      label,
    });
    const layer: LayoutLayer = {
      key,
      label: values.label || label,
      elements,
      images,
      defaults,
      values,
      objectUrls: [],
      baseWidth: options.record?.baseWidth ?? source.baseWidth,
      baseHeight: options.record?.baseHeight ?? source.baseHeight,
      kind: 'clone',
      custom: true,
      baseAppearance: new Map(elements.map((element) => [element, captureBaseAppearance(element)])),
      sourceKey: options.record?.sourceKey ?? source.sourceKey ?? source.key,
    };
    layers.set(key, layer);
    return layer;
  }

  const restoreCustomLayers = (
    records: Record<string, CustomLayerRecord>,
    values: Record<string, LayoutValues | undefined>,
  ) => {
    Object.entries(records).filter(([, record]) => record.kind !== 'clone').forEach(([key, record]) => {
      createCustomLayer(record.kind as 'text' | 'shape' | 'image' | 'frame', { key, label: record.label, values: values[key], record });
    });
    Object.entries(records).filter(([, record]) => record.kind === 'clone').forEach(([key, record]) => {
      const source = record.sourceKey ? layers.get(record.sourceKey) : undefined;
      if (source) createCloneLayer(source, { key, label: record.label, values: values[key], record });
    });
  };

  let selectedKey = layers.keys().next().value as string | undefined;
  let selectedKeys = new Set<string>(selectedKey ? [selectedKey] : []);
  let selectedGroupId: string | null = null;
  let undoHistory: EditorSnapshot[] = [];
  let historyIndex = -1;
  let saveTimer = 0;
  let canvasScale = 1;
  let viewZoom = 1;
  let viewPanX = 0;
  let viewPanY = 0;
  let canvasX = 0;
  let canvasY = 0;
  let renderedCanvasWidth = innerWidth;
  let renderedCanvasHeight = innerHeight;
  let manualGuides: ManualGuide[] = [];
  let selectedGuideId: string | null = null;
  let guideDrag: null | { id: string; pointerId: number; created: boolean; moved: boolean } = null;
  let effectPresets: EffectPresetMap = {};
  const builtinEffectPresets: Record<string, BuiltinEffectPreset> = {
    '柔光肖像': { category: '光影', description: '柔和对比、轻微暖色与扩散阴影，适合人物与插画。', effects: { brightness: 1.05, contrast: .9, saturation: 1.06, sepia: .08, shadowY: 8, shadowBlur: 18, shadowColor: '#102939' } },
    '轮廓发光': { category: '光影', description: '用浅色描边与模糊投影模拟外发光层效果。', effects: { outlineWidth: 2, outlineColor: '#fffaf4', shadowBlur: 16, shadowColor: '#8ed8df', blendMode: 'screen' } },
    '浮雕标签': { category: '光影', description: '硬边投影与高对比，模拟标签或浅浮雕质感。', effects: { contrast: 1.18, outlineWidth: 1, outlineColor: '#fffaf4', shadowX: 6, shadowY: 6, shadowColor: '#102939' } },
    '双色丝网印刷': { category: '印刷', description: '双色调、颗粒与半色调叠加，适合海报与角色卡。', effects: { duotone: 'navy-orange', contrast: 1.2, saturation: .35, halftone: 22, noise: 14 } },
    '新闻纸网点': { category: '印刷', description: '低饱和、高对比、粗网点的报刊印刷效果。', effects: { grayscale: .85, contrast: 1.35, halftone: 34, noise: 10, brightness: 1.04 } },
    '复印机': { category: '印刷', description: '高对比黑白、边缘增强和纸张噪点。', effects: { grayscale: 1, contrast: 1.75, brightness: 1.12, edge: 18, posterize: 28, noise: 24 } },
    '暖色胶片': { category: '胶片', description: '轻微褪色、暖调和细颗粒，保留中间调。', effects: { brightness: 1.04, contrast: .92, saturation: .88, sepia: .18, hueRotate: -4, noise: 12 } },
    '冷调电影': { category: '胶片', description: '青蓝偏色、压低饱和度并强化暗部。', effects: { brightness: .94, contrast: 1.16, saturation: .72, hueRotate: 165, sepia: .08, noise: 7 } },
    '漂白旁路': { category: '胶片', description: '低饱和、高反差的银盐感外观。', effects: { contrast: 1.42, saturation: .34, brightness: .96, grayscale: .16, noise: 16 } },
    '扫描故障': { category: '故障', description: '扫描线、波形扰动、反差与色相偏移。', effects: { scanline: 22, distortion: 16, contrast: 1.24, saturation: 1.28, hueRotate: 10 } },
    '色调分离': { category: '故障', description: '减少色阶并增加锐利边缘，适合数码海报。', effects: { posterize: 55, contrast: 1.18, saturation: 1.2, edge: 12 } },
    '柔焦梦境': { category: '实用', description: '轻模糊、提亮与渐隐，适合叠底氛围图层。', effects: { blur: 2.4, brightness: 1.1, contrast: .86, saturation: .82, opacity: .82, maskAngle: 90, maskStrength: 35 } },
    '单色纹理叠加': { category: '实用', description: '转为明度纹理并使用柔光混合，便于作为材质层。', effects: { blendMode: 'soft-light', grayscale: 1, contrast: 1.3, opacity: .62, noise: 20 } },
  };
  let copiedEffects: EffectSnapshot | null = null;
  let copiedEffectsLabel = '';
  let formatBrushArmed = false;
  let layerClipboard: string[] = [];
  let spacePanning = false;
  let panDrag: null | { pointerId: number; x: number; y: number; startX: number; startY: number } = null;

  try {
    const currentPresets = localStorage.getItem(effectPresetStorageKey);
    const savedPresets = JSON.parse(currentPresets ?? localStorage.getItem(legacyEffectPresetStorageKey) ?? '{}');
    if (savedPresets && typeof savedPresets === 'object') {
      effectPresets = Object.fromEntries(
        Object.entries(savedPresets as Record<string, Record<string, unknown>>)
          .map(([name, effects]) => [name, migrateEffectSnapshot(effects, !currentPresets)]),
      );
      if (Object.keys(effectPresets).length) localStorage.setItem(effectPresetStorageKey, JSON.stringify(effectPresets));
    }
  } catch {
    effectPresets = {};
  }
  try {
    const currentClipboard = sessionStorage.getItem(effectClipboardStorageKey);
    const savedClipboard = JSON.parse(currentClipboard ?? sessionStorage.getItem(legacyEffectClipboardStorageKey) ?? 'null') as { label?: string; effects?: EffectSnapshot & { mask?: string } } | null;
    if (savedClipboard?.effects) {
      copiedEffects = migrateEffectSnapshot(savedClipboard.effects as unknown as Record<string, unknown>, !currentClipboard);
      copiedEffectsLabel = savedClipboard.label ?? '未命名图层';
      sessionStorage.setItem(effectClipboardStorageKey, JSON.stringify({ label: copiedEffectsLabel, effects: copiedEffects }));
    }
  } catch {
    copiedEffects = null;
  }

  const setStatus = (message: string) => {
    statusOutput.value = message;
    const tone = /失败|错误|无效|没有可|不可用/.test(message)
      ? 'error'
      : /已保存|已导出|已导入|自动保存|正在排版|已切换/.test(message)
        ? 'attention'
        : 'ready';
    statusOutput.closest<HTMLElement>('.layout-lab__footer')?.setAttribute('data-status', tone);
  };

  const applySkin = (skin: 'site' | 'neutral', persistChoice = true) => {
    activeSkin = skin;
    root.dataset.layoutLabSkin = skin;
    siteSkinButton.setAttribute('aria-pressed', String(skin === 'site'));
    neutralSkinButton.setAttribute('aria-pressed', String(skin === 'neutral'));
    if (persistChoice) {
      try { localStorage.setItem('kayu-layout-lab:skin:v1', skin); } catch {}
      setStatus(`已切换至${skin === 'site' ? '站点' : '中性'}皮肤；布局功能与数据保持不变`);
    }
  };
  siteSkinButton.addEventListener('click', () => applySkin('site'));
  neutralSkinButton.addEventListener('click', () => applySkin('neutral'));
  applySkin(activeSkin, false);

  const getSelected = () => selectedKey ? layers.get(selectedKey) ?? null : null;
  const getSelectedLayers = () => {
    const selectedContainer = selectedGroupId ? groups.get(selectedGroupId) : undefined;
    const keys = selectedContainer
      ? [...(selectedContainer.hostLayerKey ? [selectedContainer.hostLayerKey] : []), ...selectedContainer.memberKeys]
      : Array.from(selectedKeys);
    return keys.map((key) => layers.get(key)).filter((layer): layer is LayoutLayer => Boolean(layer));
  };
  const getTransformLayers = () => {
    const selectedLayers = getSelectedLayers();
    return selectedLayers.filter((layer) => !selectedLayers.some((possibleParent) =>
      possibleParent !== layer && possibleParent.elements.some((parentElement) =>
        layer.elements.every((element) => parentElement.contains(element)),
      ),
    ));
  };
  const getGroupForLayer = (key: string) => Array.from(groups).find(([, group]) => group.memberKeys.includes(key)) ?? null;
  const selectedContainer = () => selectedGroupId ? groups.get(selectedGroupId) : undefined;
  const resolveVariableValue = (variable: LayoutVariable) => variable.values[activeVariableMode] ?? variable.values.Default ?? Object.values(variable.values)[0];
  const coerceVariableValue = (type: LayoutVariableType, raw: string): string | number | boolean => {
    if (type === 'number') return Number(raw) || 0;
    if (type === 'boolean') return raw === 'true' || raw === '1';
    return raw;
  };
  const applyVariableBindings = (layer: LayoutLayer) => {
    Object.entries(layer.values.bindings ?? {}).forEach(([property, variableId]) => {
      const variable = variables.get(variableId); if (!variable) return;
      const value = resolveVariableValue(variable);
      if (property === 'hidden' || property === 'visible') layer.values.hidden = !Boolean(value);
      else (layer.values as unknown as Record<string, unknown>)[property] = value;
    });
  };

  const persistEffectPresets = () => {
    localStorage.setItem(effectPresetStorageKey, JSON.stringify(effectPresets));
  };

  const renderEffectPresets = (preferred = presetInput.value) => {
    const names = Object.keys(effectPresets).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    presetInput.replaceChildren();
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = '选择一个预设';
    presetInput.append(empty);
    (['光影', '印刷', '胶片', '故障', '实用'] as BuiltinEffectPreset['category'][]).forEach((category) => {
      const group = document.createElement('optgroup'); group.label = `内置 · ${category}`;
      Object.entries(builtinEffectPresets).filter(([, preset]) => preset.category === category).forEach(([name]) => group.append(new Option(name, `builtin:${name}`)));
      presetInput.append(group);
    });
    if (names.length) {
      const group = document.createElement('optgroup'); group.label = '我的预设';
      names.forEach((name) => group.append(new Option(name, `custom:${name}`)));
      presetInput.append(group);
    }
    const preferredValue = preferred.startsWith('builtin:') || preferred.startsWith('custom:') ? preferred : names.includes(preferred) ? `custom:${preferred}` : '';
    presetInput.value = Array.from(presetInput.options).some((option) => option.value === preferredValue) ? preferredValue : '';
  };

  const selectedEffectPreset = () => {
    if (presetInput.value.startsWith('builtin:')) {
      const name = presetInput.value.slice(8); const preset = builtinEffectPresets[name];
      return preset ? { name, effects: preset.effects as EffectSnapshot, builtin: true, description: preset.description } : null;
    }
    const name = presetInput.value.replace(/^custom:/, ''); const effects = effectPresets[name];
    return effects ? { name, effects, builtin: false, description: '你保存的自定义特效组合。' } : null;
  };

  const updateEffectWorkflowControls = () => {
    const layer = getSelected();
    const hasLayer = Boolean(layer);
    const canEdit = Boolean(layer && !layer.values.locked);
    savePresetButton.disabled = !hasLayer;
    copyEffectsButton.disabled = !hasLayer;
    pasteEffectsButton.disabled = !canEdit || !copiedEffects;
    formatBrushButton.disabled = !hasLayer;
    clearEffectsButton.disabled = !canEdit;
    applyPresetButton.disabled = !canEdit || !presetInput.value;
    deletePresetButton.disabled = !presetInput.value.startsWith('custom:');
    presetDescription.textContent = selectedEffectPreset()?.description ?? '内置预设参考 Affinity 的非破坏式图层效果工作流；你的自定义预设会单独保存。';
    formatBrushButton.setAttribute('aria-pressed', String(formatBrushArmed));
    formatBrushButton.textContent = formatBrushArmed ? '点击目标图层' : '格式刷';
    effectClipboardStatus.textContent = formatBrushArmed
      ? `格式刷已启用：请选择目标图层（来源：${copiedEffectsLabel}）`
      : copiedEffects
        ? `已复制：${copiedEffectsLabel}`
        : '尚未复制特效';
  };

  const copyCurrentEffects = () => {
    const layer = getSelected();
    if (!layer) return false;
    copiedEffects = captureEffects(layer.values);
    copiedEffectsLabel = layer.label;
    sessionStorage.setItem(effectClipboardStorageKey, JSON.stringify({ label: copiedEffectsLabel, effects: copiedEffects }));
    updateEffectWorkflowControls();
    setStatus(`已复制“${layer.label}”的特效`);
    return true;
  };

  const applyEffectSnapshot = (layer: LayoutLayer, effects: EffectSnapshot) => {
    applyEffects(layer.values, { ...captureEffects(layer.defaults), ...effects });
  };

  renderEffectPresets();

  const valueSnapshot = () => Object.fromEntries(
    Array.from(layers, ([key, layer]) => [key, cloneValues(layer.values)]),
  );

  const customLayerSnapshot = () => Object.fromEntries(
    Array.from(layers)
      .filter(([, layer]) => layer.custom && layer.kind !== 'existing')
      .map(([key, layer]) => [key, {
        kind: layer.kind as Exclude<LayoutKind, 'existing'>,
        label: layer.label,
        baseWidth: layer.baseWidth,
        baseHeight: layer.baseHeight,
        sourceKey: layer.sourceKey,
        containerKind: layer.elements[0]?.dataset.layoutContainerKind as LayoutContainerKind | undefined,
      }]),
  );

  const stateSnapshot = (): EditorSnapshot => ({
    layers: valueSnapshot(),
    customLayers: customLayerSnapshot(),
    groups: Object.fromEntries(Array.from(groups, ([key, group]) => [key, { ...group, memberKeys: [...group.memberKeys] }])),
    guides: manualGuides.map((guide) => ({ ...guide })),
    components: Object.fromEntries(components),
    variables: Object.fromEntries(variables),
    variableModes: [...variableModes],
    activeVariableMode,
    styles: Object.fromEntries(sharedStyles),
    breakpoints: structuredClone(breakpointStates),
    activeBreakpoint: breakpoint,
  });

  const applySnapshot = (snapshot: Record<string, LayoutValues>) => {
    Object.entries(snapshot).forEach(([key, values]) => {
      const layer = layers.get(key);
      if (!layer) return;
      layer.values = normalizeValues(layer.defaults, values);
      layer.label = layer.values.label || layer.label;
    });
  };

  const applyEditorSnapshot = (snapshot: EditorSnapshot) => {
    Array.from(layers.values()).forEach((layer) => {
      if (!layer.custom || snapshot.customLayers[layer.key]) return;
      layer.objectUrls.forEach((url) => URL.revokeObjectURL(url));
      layer.elements.forEach((element) => element.remove());
      layers.delete(layer.key);
    });
    restoreCustomLayers(snapshot.customLayers, snapshot.layers);
    applySnapshot(snapshot.layers);
    groups.clear();
    Object.entries(snapshot.groups ?? {}).forEach(([key, group]) => {
      const memberKeys = group.memberKeys.filter((memberKey) => layers.has(memberKey));
      if (memberKeys.length > 1 || ((group.kind ?? 'group') !== 'group' && (memberKeys.length || group.hostLayerKey))) groups.set(key, { ...group, memberKeys });
    });
    manualGuides = (snapshot.guides ?? []).map((guide) => ({ ...guide }));
    components.clear(); Object.entries(snapshot.components ?? {}).forEach(([key, value]) => components.set(key, structuredClone(value)));
    variables.clear(); Object.entries(snapshot.variables ?? {}).forEach(([key, value]) => variables.set(key, structuredClone(value)));
    sharedStyles.clear(); Object.entries(snapshot.styles ?? {}).forEach(([key, value]) => sharedStyles.set(key, structuredClone(value)));
    variableModes = [...(snapshot.variableModes?.length ? snapshot.variableModes : ['Default'])];
    activeVariableMode = snapshot.activeVariableMode || variableModes[0];
    breakpointStates = structuredClone(snapshot.breakpoints ?? {});
    breakpoint = snapshot.activeBreakpoint ?? breakpoint;
    selectedGuideId = null;
    if (selectedKey && !layers.has(selectedKey)) selectedKey = layers.keys().next().value as string | undefined;
    selectedKeys = new Set(selectedKey ? [selectedKey] : []);
    selectedGroupId = null;
  };

  const currentDocument = (): LayoutDocument => {
    const assets: LayoutDocument['assets'] = {};
    const customLayers: Record<string, CustomLayerRecord> = {};
    layers.forEach((layer, key) => {
      if (layer.values.assetName) assets[key] = { name: layer.values.assetName };
      if (layer.custom && layer.kind !== 'existing') {
        customLayers[key] = {
          kind: layer.kind,
          label: layer.label,
          baseWidth: layer.baseWidth,
          baseHeight: layer.baseHeight,
          sourceKey: layer.sourceKey,
          containerKind: layer.elements[0]?.dataset.layoutContainerKind as LayoutContainerKind | undefined,
        };
      }
    });
    return {
      version: 9,
      page: location.pathname,
      scope: scopeId,
      breakpoint,
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      canvas: { mode: canvasMode, ...canvasSizeFor(breakpoint) },
      updatedAt: new Date().toISOString(),
      layers: valueSnapshot(),
      customLayers,
      groups: Object.fromEntries(Array.from(groups, ([key, group]) => [key, { ...group, memberKeys: [...group.memberKeys] }])),
      guides: manualGuides.map((guide) => ({ ...guide })),
      assets,
      components: Object.fromEntries(components),
      variables: Object.fromEntries(variables),
      variableModes: [...variableModes],
      activeVariableMode,
      styles: Object.fromEntries(sharedStyles),
      breakpoints: { ...structuredClone(breakpointStates), [breakpoint]: { layers: valueSnapshot() } },
    };
  };

  const persist = (message = '已自动保存') => {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      localStorage.setItem(storageKey, JSON.stringify(currentDocument()));
      setStatus(message);
    }, 80);
  };

  const recordHistory = () => {
    const snapshot = stateSnapshot();
    const serialized = JSON.stringify(snapshot);
    if (historyIndex >= 0 && JSON.stringify(undoHistory[historyIndex]) === serialized) return;
    undoHistory = undoHistory.slice(0, historyIndex + 1);
    undoHistory.push(snapshot);
    if (undoHistory.length > 80) undoHistory.shift();
    historyIndex = undoHistory.length - 1;
    undoButton.disabled = historyIndex <= 0;
    redoButton.disabled = historyIndex >= undoHistory.length - 1;
  };

  const svgNamespace = 'http://www.w3.org/2000/svg';
  const ensureEdgeFilter = (amount: number) => {
    const level = Math.max(0, Math.min(100, Math.round(amount)));
    if (!level) return '';
    const id = `layout-lab-edge-${level}`;
    if (!document.getElementById(id)) {
      const filter = document.createElementNS(svgNamespace, 'filter');
      filter.id = id;
      filter.setAttribute('x', '-25%');
      filter.setAttribute('y', '-25%');
      filter.setAttribute('width', '150%');
      filter.setAttribute('height', '150%');
      const convolve = document.createElementNS(svgNamespace, 'feConvolveMatrix');
      const strength = level / 100 * 1.5;
      convolve.setAttribute('order', '3');
      convolve.setAttribute('kernelMatrix', `0 ${-strength} 0 ${-strength} ${1 + 4 * strength} ${-strength} 0 ${-strength} 0`);
      convolve.setAttribute('preserveAlpha', 'true');
      filter.append(convolve);
      filtersSvg.append(filter);
    }
    return `url(#${id})`;
  };

  const ensureDistortionFilter = (amount: number) => {
    const level = Math.max(0, Math.min(100, Math.round(amount)));
    if (!level) return '';
    const id = `layout-lab-distortion-${level}`;
    if (!document.getElementById(id)) {
      const filter = document.createElementNS(svgNamespace, 'filter');
      filter.id = id;
      filter.setAttribute('x', '-35%');
      filter.setAttribute('y', '-35%');
      filter.setAttribute('width', '170%');
      filter.setAttribute('height', '170%');
      const turbulence = document.createElementNS(svgNamespace, 'feTurbulence');
      turbulence.setAttribute('type', 'fractalNoise');
      turbulence.setAttribute('baseFrequency', '.01 .03');
      turbulence.setAttribute('numOctaves', '2');
      turbulence.setAttribute('seed', '11');
      turbulence.setAttribute('result', 'wave');
      const displacement = document.createElementNS(svgNamespace, 'feDisplacementMap');
      displacement.setAttribute('in', 'SourceGraphic');
      displacement.setAttribute('in2', 'wave');
      displacement.setAttribute('scale', String(level * .28));
      displacement.setAttribute('xChannelSelector', 'R');
      displacement.setAttribute('yChannelSelector', 'B');
      filter.append(turbulence, displacement);
      filtersSvg.append(filter);
    }
    return `url(#${id})`;
  };

  const ensurePosterizeFilter = (amount: number) => {
    const level = clamp(Math.round(amount), 0, 100);
    if (!level) return '';
    const id = `layout-lab-posterize-strength-${level}`;
    if (!document.getElementById(id)) {
      const filter = document.createElementNS(svgNamespace, 'filter');
      filter.id = id;
      filter.setAttribute('x', '-10%');
      filter.setAttribute('y', '-10%');
      filter.setAttribute('width', '120%');
      filter.setAttribute('height', '120%');
      const transfer = document.createElementNS(svgNamespace, 'feComponentTransfer');
      transfer.setAttribute('result', 'posterized');
      ['R', 'G', 'B'].forEach((channel) => {
        const fn = document.createElementNS(svgNamespace, `feFunc${channel}`);
        fn.setAttribute('type', 'discrete');
        fn.setAttribute('tableValues', '0 .333 .667 1');
        transfer.append(fn);
      });
      const mix = document.createElementNS(svgNamespace, 'feComposite');
      mix.setAttribute('in', 'SourceGraphic');
      mix.setAttribute('in2', 'posterized');
      mix.setAttribute('operator', 'arithmetic');
      mix.setAttribute('k1', '0');
      mix.setAttribute('k2', String(1 - level / 100));
      mix.setAttribute('k3', String(level / 100));
      mix.setAttribute('k4', '0');
      filter.append(transfer, mix);
      filtersSvg.append(filter);
    }
    return `url(#${id})`;
  };

  const ensureNoiseFilter = (amount: number) => {
    const level = clamp(Math.round(amount), 0, 100);
    if (!level) return '';
    const id = `layout-lab-noise-strength-${level}`;
    if (!document.getElementById(id)) {
      const filter = document.createElementNS(svgNamespace, 'filter');
      filter.id = id;
      filter.setAttribute('x', '-25%');
      filter.setAttribute('y', '-25%');
      filter.setAttribute('width', '150%');
      filter.setAttribute('height', '150%');
      const turbulence = document.createElementNS(svgNamespace, 'feTurbulence');
      turbulence.setAttribute('type', 'fractalNoise');
      turbulence.setAttribute('baseFrequency', '.65');
      turbulence.setAttribute('numOctaves', '3');
      turbulence.setAttribute('seed', '23');
      turbulence.setAttribute('result', 'noise');
      const color = document.createElementNS(svgNamespace, 'feColorMatrix');
      color.setAttribute('in', 'noise');
      color.setAttribute('values', `1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${(level / 100 * .36).toFixed(4)} 0`);
      color.setAttribute('result', 'grain');
      const clip = document.createElementNS(svgNamespace, 'feComposite');
      clip.setAttribute('in', 'grain');
      clip.setAttribute('in2', 'SourceAlpha');
      clip.setAttribute('operator', 'in');
      clip.setAttribute('result', 'clipped');
      const blend = document.createElementNS(svgNamespace, 'feBlend');
      blend.setAttribute('in', 'SourceGraphic');
      blend.setAttribute('in2', 'clipped');
      blend.setAttribute('mode', 'overlay');
      filter.append(turbulence, color, clip, blend);
      filtersSvg.append(filter);
    }
    return `url(#${id})`;
  };

  const maskGradientFor = (angle: number, strength: number) => {
    const stop = clamp(Math.round(strength * 100) / 100, 0, 100);
    if (stop <= 0) return 'none';
    const normalizedAngle = ((Math.round(angle * 100) / 100) % 360 + 360) % 360;
    return `linear-gradient(${normalizedAngle}deg,transparent 0%,#000 ${stop}%)`;
  };

  type AdjustmentControl = { key: string; label: string; min?: number; max?: number; step?: number; unit?: string; default: AdjustmentParameter; kind?: 'range' | 'color' };
  type AdjustmentDefinition = { label: string; category: AdjustmentCategory; hint: string; controls?: AdjustmentControl[] };
  const adjustmentDefinitions: Record<AdjustmentType, AdjustmentDefinition> = {
    'hue-saturation': { label: '色相 / 饱和度', category: 'color', hint: '以色相偏移和饱和度增益调节整体颜色。', controls: [{ key: 'hue', label: '色相偏移', min: -180, max: 180, unit: '°', default: 45 }, { key: 'saturation', label: '饱和度', min: -100, max: 100, unit: '%', default: 25 }] },
    'color-balance': { label: '颜色平衡', category: 'color', hint: '用暖冷偏移和中间调强度模拟颜色平衡。', controls: [{ key: 'temperature', label: '暖色倾向', min: -100, max: 100, unit: '%', default: 35 }, { key: 'midtones', label: '中间调', min: -100, max: 100, unit: '%', default: 20 }] },
    curves: { label: '曲线', category: 'color', hint: '以亮部和暗部的对比近似曲线调整。', controls: [{ key: 'contrast', label: '对比', min: -100, max: 100, unit: '%', default: 40 }, { key: 'lift', label: '提亮', min: -50, max: 50, unit: '%', default: 10 }] },
    'gradient-map': { label: '渐变映射', category: 'color', hint: '将明暗重新映射为双色调。', controls: [{ key: 'contrast', label: '映射对比', min: 0, max: 100, unit: '%', default: 50 }] },
    'color-overlay': { label: '色彩叠加', category: 'color', hint: '以可控色偏与饱和度改变图层基调。', controls: [{ key: 'hue', label: '色相', min: -180, max: 180, unit: '°', default: 20 }, { key: 'saturation', label: '饱和度', min: -100, max: 100, unit: '%', default: 15 }] },
    'gaussian-blur': { label: '高斯模糊', category: 'blur', hint: '均匀柔化图层边缘与细节。', controls: [{ key: 'radius', label: '半径', min: 0, max: 40, step: .5, unit: 'px', default: 12 }] },
    'motion-blur': { label: '动态模糊', category: 'blur', hint: '以距离和方向模拟快门拖影。', controls: [{ key: 'distance', label: '距离', min: 0, max: 60, unit: 'px', default: 20 }, { key: 'angle', label: '方向', min: 0, max: 360, unit: '°', default: 0 }] },
    'perspective-blur': { label: '透视模糊', category: 'blur', hint: '以远近衰减和模糊模拟景深。', controls: [{ key: 'radius', label: '模糊半径', min: 0, max: 40, unit: 'px', default: 14 }, { key: 'falloff', label: '渐隐范围', min: 0, max: 100, unit: '%', default: 45 }] },
    'lens-blur': { label: '镜头模糊', category: 'blur', hint: '以柔化与明暗压缩近似镜头散景。', controls: [{ key: 'radius', label: '光圈半径', min: 0, max: 40, step: .5, unit: 'px', default: 14 }, { key: 'highlights', label: '高光', min: 0, max: 100, unit: '%', default: 20 }] },
    'radial-blur': { label: '径向模糊', category: 'blur', hint: '以径向扰动和模糊近似缩放模糊。', controls: [{ key: 'amount', label: '缩放量', min: 0, max: 100, unit: '%', default: 45 }, { key: 'center', label: '中心偏移', min: -100, max: 100, unit: '%', default: 0 }] },
    'surface-blur': { label: '表面模糊', category: 'blur', hint: '保留部分边缘的平滑近似。', controls: [{ key: 'radius', label: '半径', min: 0, max: 30, step: .5, unit: 'px', default: 8 }, { key: 'threshold', label: '阈值', min: 0, max: 100, unit: '%', default: 35 }] },
    noise: { label: '杂色', category: 'texture', hint: '叠加受 Alpha 裁切的颗粒。', controls: [{ key: 'grain', label: '颗粒大小', min: 1, max: 100, unit: '%', default: 35 }, { key: 'roughness', label: '粗糙度', min: 0, max: 100, unit: '%', default: 45 }] },
    scanlines: { label: '扫描线', category: 'texture', hint: '叠加可调间距与浓度的水平扫描纹。', controls: [{ key: 'spacing', label: '间距', min: 2, max: 16, unit: 'px', default: 5 }, { key: 'thickness', label: '线条浓度', min: 0, max: 100, unit: '%', default: 45 }] },
    'paper-grain': { label: '纸张颗粒', category: 'texture', hint: '结合细颗粒与网点模拟纸张纤维。', controls: [{ key: 'grain', label: '颗粒', min: 0, max: 100, unit: '%', default: 45 }, { key: 'fibers', label: '纤维感', min: 0, max: 100, unit: '%', default: 30 }] },
    sharpen: { label: '锐化', category: 'stylize', hint: '强化图层的局部边缘。', controls: [{ key: 'radius', label: '半径', min: 0, max: 20, step: .5, unit: 'px', default: 4 }, { key: 'threshold', label: '阈值', min: 0, max: 100, unit: '%', default: 30 }] },
    stroke: { label: '描边', category: 'stylize', hint: '为透明边缘生成非破坏式轮廓。', controls: [{ key: 'width', label: '宽度', min: 0, max: 24, unit: 'px', default: 3 }, { key: 'color', label: '颜色', default: '#102939', kind: 'color' }] },
    emboss: { label: '浮雕', category: 'stylize', hint: '以边缘增强和对比模拟凸起表面。', controls: [{ key: 'depth', label: '深度', min: 0, max: 100, unit: '%', default: 45 }, { key: 'angle', label: '光线方向', min: 0, max: 360, unit: '°', default: 135 }] },
    comic: { label: '漫画化', category: 'stylize', hint: '减少色阶、强化边缘并叠加网点。', controls: [{ key: 'levels', label: '色阶简化', min: 0, max: 100, unit: '%', default: 55 }, { key: 'ink', label: '线稿强度', min: 0, max: 100, unit: '%', default: 50 }] },
    'oil-paint': { label: '油画', category: 'stylize', hint: '以色彩浓缩、边缘笔触和细节柔化近似油画。', controls: [{ key: 'brush', label: '笔触大小', min: 0, max: 100, unit: '%', default: 45 }, { key: 'detail', label: '细节', min: 0, max: 100, unit: '%', default: 55 }] },
    watercolor: { label: '水彩', category: 'stylize', hint: '以柔化、色彩扩散和颗粒近似水彩。', controls: [{ key: 'flow', label: '扩散', min: 0, max: 100, unit: '%', default: 45 }, { key: 'texture', label: '纸纹', min: 0, max: 100, unit: '%', default: 35 }] },
    pixelate: { label: '像素化', category: 'stylize', hint: '以色阶压缩与硬边效果近似像素块。', controls: [{ key: 'size', label: '像素块', min: 0, max: 100, unit: '%', default: 45 }, { key: 'contrast', label: '对比', min: 0, max: 100, unit: '%', default: 25 }] },
    glow: { label: '泛光', category: 'effect', hint: '用可控范围与扩散生成外发光。', controls: [{ key: 'radius', label: '扩散范围', min: 0, max: 60, unit: 'px', default: 24 }, { key: 'spread', label: '亮度', min: 0, max: 100, unit: '%', default: 70 }] },
    glitch: { label: '故障艺术', category: 'effect', hint: '结合扫描线、波形扰动与色相偏移。', controls: [{ key: 'shift', label: '位移', min: 0, max: 100, unit: '%', default: 55 }, { key: 'scan', label: '扫描纹', min: 0, max: 100, unit: '%', default: 65 }] },
    halftone: { label: '半色调', category: 'effect', hint: '在图层内部叠加网点纹理。', controls: [{ key: 'scale', label: '网点大小', min: 0, max: 100, unit: '%', default: 55 }, { key: 'contrast', label: '网点对比', min: 0, max: 100, unit: '%', default: 50 }] },
    chromatic: { label: '色相差', category: 'effect', hint: '以色相偏移和轻微位移模拟色散。', controls: [{ key: 'offset', label: '偏移', min: 0, max: 100, unit: '%', default: 40 }, { key: 'hue', label: '色相范围', min: 0, max: 180, unit: '°', default: 45 }] },
  };

  const resolveAdjustmentValues = (values: LayoutValues) => {
    const resolved = { ...values };
    values.adjustments.filter((item) => item.enabled).forEach((item) => {
      const amount = clamp(item.amount, 0, 100) / 100;
      const param = (key: string, fallback: number) => {
        const value = Number(item.params?.[key]);
        return Number.isFinite(value) ? value : fallback;
      };
      if (item.type === 'hue-saturation') { resolved.hueRotate += amount * param('hue', 180); resolved.saturation *= 1 + amount * param('saturation', 100) / 100; }
      if (item.type === 'color-balance') { resolved.hueRotate += amount * param('temperature', 35) * .55; resolved.sepia = clamp(resolved.sepia + amount * Math.abs(param('midtones', 20)) / 280, 0, 1); }
      if (item.type === 'curves') { resolved.contrast *= 1 + amount * param('contrast', 40) / 100; resolved.brightness *= 1 + amount * param('lift', 10) / 100; }
      if (item.type === 'gradient-map') { resolved.duotone = 'navy-orange'; resolved.contrast *= 1 + amount * param('contrast', 50) / 180; }
      if (item.type === 'color-overlay') { resolved.hueRotate += amount * param('hue', 20); resolved.saturation *= 1 + amount * param('saturation', 15) / 100; resolved.sepia = clamp(resolved.sepia + amount * .32, 0, 1); }
      if (item.type === 'gaussian-blur') resolved.blur += amount * param('radius', 18);
      if (item.type === 'motion-blur') { resolved.blur += amount * param('distance', 20) * .55; resolved.distortion = clamp(resolved.distortion + amount * param('distance', 20), 0, 100); resolved.hueRotate += amount * param('angle', 0) * .03; }
      if (item.type === 'perspective-blur') { resolved.blur += amount * param('radius', 14) * .55; resolved.maskStrength = Math.max(resolved.maskStrength, amount * param('falloff', 45)); }
      if (item.type === 'lens-blur') { resolved.blur += amount * param('radius', 14) * .6; resolved.brightness *= 1 + amount * param('highlights', 20) / 600; }
      if (item.type === 'radial-blur') { resolved.blur += amount * param('amount', 45) * .12; resolved.distortion = clamp(resolved.distortion + amount * param('amount', 45) * .72, 0, 100); }
      if (item.type === 'surface-blur') { resolved.blur += amount * param('radius', 8) * .45; resolved.edge = clamp(resolved.edge + amount * (100 - param('threshold', 35)) * .18, 0, 100); }
      if (item.type === 'noise') resolved.noise = clamp(resolved.noise + amount * (param('grain', 35) * .45 + param('roughness', 45) * .3), 0, 100);
      if (item.type === 'scanlines') resolved.scanline = clamp(resolved.scanline + amount * param('thickness', 45), 0, 100);
      if (item.type === 'paper-grain') { resolved.noise = clamp(resolved.noise + amount * param('grain', 45), 0, 100); resolved.halftone = clamp(resolved.halftone + amount * param('fibers', 30) * .3, 0, 100); }
      if (item.type === 'sharpen') resolved.edge = clamp(resolved.edge + amount * (param('radius', 4) * 8 + (100 - param('threshold', 30)) * .35), 0, 100);
      if (item.type === 'stroke') { resolved.outlineWidth = Math.max(resolved.outlineWidth, amount * param('width', 3)); const color = item.params?.color; if (typeof color === 'string') resolved.outlineColor = color; }
      if (item.type === 'emboss') { resolved.edge = clamp(resolved.edge + amount * param('depth', 45), 0, 100); resolved.contrast *= 1 + amount * .35; resolved.hueRotate += amount * param('angle', 135) * .015; }
      if (item.type === 'comic') { resolved.posterize = clamp(resolved.posterize + amount * param('levels', 55), 0, 100); resolved.edge = clamp(resolved.edge + amount * param('ink', 50), 0, 100); resolved.halftone = clamp(resolved.halftone + amount * 34, 0, 100); }
      if (item.type === 'oil-paint') { resolved.blur += amount * param('brush', 45) * .035; resolved.edge = clamp(resolved.edge + amount * (100 - param('detail', 55)) * .38, 0, 100); resolved.saturation *= 1 + amount * .32; resolved.contrast *= 1 + amount * .16; }
      if (item.type === 'watercolor') { resolved.blur += amount * param('flow', 45) * .045; resolved.noise = clamp(resolved.noise + amount * param('texture', 35) * .35, 0, 100); resolved.saturation *= 1 + amount * .18; }
      if (item.type === 'pixelate') { resolved.posterize = clamp(resolved.posterize + amount * param('size', 45), 0, 100); resolved.edge = clamp(resolved.edge + amount * param('contrast', 25) * .4, 0, 100); }
      if (item.type === 'glow') { resolved.shadowBlur = Math.max(resolved.shadowBlur, amount * param('radius', 24)); resolved.shadowOpacity = Math.max(resolved.shadowOpacity, amount * param('spread', 70) / 100); }
      if (item.type === 'glitch') { resolved.scanline = clamp(resolved.scanline + amount * param('scan', 65), 0, 100); resolved.distortion = clamp(resolved.distortion + amount * param('shift', 55), 0, 100); resolved.hueRotate += amount * 34; }
      if (item.type === 'halftone') { resolved.halftone = clamp(resolved.halftone + amount * param('scale', 55), 0, 100); resolved.contrast *= 1 + amount * param('contrast', 50) / 350; }
      if (item.type === 'chromatic') { resolved.hueRotate += amount * param('hue', 45) * .7; resolved.distortion = clamp(resolved.distortion + amount * param('offset', 40) * .45, 0, 100); }
    });
    return resolved;
  };

  const clipPathForLayer = (layer: LayoutLayer) => {
    const sourceKey = layer.values.maskLayerKey ?? layer.values.clippedToKey;
    const source = sourceKey ? layers.get(sourceKey) : undefined;
    if (!source || source.values.hidden) return '';
    const targetWidth = Math.max(1, layer.baseWidth * Math.abs(layer.values.scaleX));
    const targetHeight = Math.max(1, layer.baseHeight * Math.abs(layer.values.scaleY));
    const sourceWidth = Math.max(1, source.baseWidth * Math.abs(source.values.scaleX));
    const sourceHeight = Math.max(1, source.baseHeight * Math.abs(source.values.scaleY));
    const left = source.values.x - layer.values.x;
    const top = source.values.y - layer.values.y;
    const shape = source.values.shape ?? 'rectangle';
    const centerX = left + sourceWidth / 2;
    const centerY = top + sourceHeight / 2;
    if (shape === 'circle') return `circle(${Math.min(sourceWidth, sourceHeight) / 2}px at ${centerX}px ${centerY}px)`;
    if (shape === 'diamond') return `polygon(${centerX}px ${top}px,${left + sourceWidth}px ${centerY}px,${centerX}px ${top + sourceHeight}px,${left}px ${centerY}px)`;
    if (shape === 'triangle') return `polygon(${centerX}px ${top}px,${left + sourceWidth}px ${top + sourceHeight}px,${left}px ${top + sourceHeight}px)`;
    const right = Math.max(0, targetWidth - left - sourceWidth);
    const bottom = Math.max(0, targetHeight - top - sourceHeight);
    return `inset(${Math.max(0, top)}px ${right}px ${bottom}px ${Math.max(0, left)}px round ${source.values.shapeRadius ?? 0}px)`;
  };

  const applyLayer = (layer: LayoutLayer) => {
    applyVariableBindings(layer);
    const {
      x, y, z, scaleX, scaleY, rotation, flipX, flipY, origin, hidden, locked, blendMode, opacity, blur, halftone, saturation, posterize,
      brightness, contrast, grayscale, invert, sepia, hueRotate, duotone, noise, scanline, edge, distortion,
      outlineWidth, outlineColor, shadowX, shadowY, shadowBlur, shadowColor, shadowOpacity, maskAngle, maskStrength,
    } = resolveAdjustmentValues(layer.values);
    const outlineFilter = outlineWidth > 0
      ? [
          [-outlineWidth, 0], [outlineWidth, 0], [0, -outlineWidth], [0, outlineWidth],
          [-outlineWidth, -outlineWidth], [outlineWidth, -outlineWidth], [-outlineWidth, outlineWidth], [outlineWidth, outlineWidth],
        ].map(([dx, dy]) => `drop-shadow(${dx}px ${dy}px 0 ${outlineColor})`).join(' ')
      : '';
    const shadowFilter = shadowX || shadowY || shadowBlur
      ? `drop-shadow(${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowColorWithOpacity(shadowColor, shadowOpacity)})`
      : '';
    const posterizeFilter = ensurePosterizeFilter(posterize);
    const duotoneFilter = duotone !== 'none' ? `url(#layout-lab-duotone-${duotone})` : '';
    const noiseFilter = ensureNoiseFilter(noise);
    const edgeFilter = ensureEdgeFilter(edge);
    const distortionFilter = ensureDistortionFilter(distortion);
    const filterChain = [
      brightness !== 1 ? `brightness(${brightness})` : '',
      contrast !== 1 ? `contrast(${contrast})` : '',
      grayscale > 0 ? `grayscale(${grayscale})` : '',
      invert > 0 ? `invert(${invert})` : '',
      sepia > 0 ? `sepia(${sepia})` : '',
      hueRotate !== 0 ? `hue-rotate(${hueRotate}deg)` : '',
      saturation !== 1 ? `saturate(${saturation})` : '',
      blur > 0 ? `blur(${blur}px)` : '',
      outlineFilter, shadowFilter, posterizeFilter, duotoneFilter, noiseFilter, edgeFilter, distortionFilter,
    ].filter(Boolean).join(' ');
    const maskGradient = maskGradientFor(maskAngle, maskStrength);
    const scanlineGap = layer.values.adjustments.filter((adjustment) => adjustment.enabled && adjustment.type === 'scanlines')
      .reduce((gap, adjustment) => Math.max(gap, clamp(Number(adjustment.params?.spacing) || 5, 2, 16)), 5);
    layer.elements.forEach((element) => {
      const baseAppearance = layer.baseAppearance.get(element) ?? captureBaseAppearance(element);
      const resolvedFilter = [baseAppearance.filter !== 'none' ? baseAppearance.filter : '', filterChain]
        .filter(Boolean)
        .join(' ') || 'none';
      const resolvedMask = maskGradient !== 'none'
        ? maskGradient
        : (baseAppearance.maskImage || baseAppearance.webkitMaskImage || 'none');
      element.style.setProperty('--layout-lab-x', `${x}px`);
      element.style.setProperty('--layout-lab-y', `${y}px`);
      element.style.setProperty('--layout-lab-scale-x', String(scaleX * (flipX ? -1 : 1)));
      element.style.setProperty('--layout-lab-scale-y', String(scaleY * (flipY ? -1 : 1)));
      element.style.setProperty('--layout-lab-rotation', `${rotation}deg`);
      element.style.zIndex = String(z);
      if (origin) element.style.transformOrigin = origin;
      else element.style.removeProperty('transform-origin');
      element.dataset.layoutHidden = String(hidden);
      element.dataset.layoutLocked = String(locked);
      element.dataset.layoutSelected = String(selectedKeys.has(layer.key));
      const parentContainer = layer.values.parentId ? groups.get(layer.values.parentId) : undefined;
      if (parentContainer?.kind === 'frame' || parentContainer?.kind === 'section') element.dataset.layoutParent = layer.values.parentId!;
      else delete element.dataset.layoutParent;
      element.dataset.layoutTexture = String(halftone > 0 || scanline > 0);
      element.style.setProperty('--layout-lab-halftone-color', `rgb(16 41 57 / ${halftone / 100})`);
      element.style.setProperty('--layout-lab-scanline-color', `rgb(255 250 244 / ${scanline / 100})`);
      element.style.setProperty('--layout-lab-scanline-gap', `${scanlineGap}px`);
      const usedAsMask = Array.from(layers.values()).some((candidate) => candidate.values.maskLayerKey === layer.key);
      element.style.setProperty('opacity', String(usedAsMask ? 0 : opacity), 'important');
      element.style.pointerEvents = usedAsMask ? 'none' : '';
      element.style.setProperty('mix-blend-mode', blendMode, 'important');
      element.style.setProperty('filter', resolvedFilter, 'important');
      element.style.setProperty('mask-image', resolvedMask, 'important');
      element.style.setProperty('-webkit-mask-image', resolvedMask, 'important');
      const relationshipClip = clipPathForLayer(layer);
      if (relationshipClip) element.style.setProperty('clip-path', relationshipClip, 'important');
      else element.style.removeProperty('clip-path');
      element.dataset.layoutAlphaLocked = String(Boolean(layer.values.alphaLocked));
      element.dataset.layoutMaskSource = layer.values.maskLayerKey ?? '';
      element.dataset.layoutClipSource = layer.values.clippedToKey ?? '';
      if (layer.kind === 'text' || element.hasAttribute('data-layout-editable-text')) {
        if (layer.values.textContent !== undefined) {
          element.textContent = layer.values.textContent;
          if (element.hasAttribute('data-word')) element.dataset.word = layer.values.textContent;
        }
        if (layer.values.fontFamily !== undefined) element.style.fontFamily = layer.values.fontFamily;
        if (layer.values.fontSize !== undefined) element.style.fontSize = `${layer.values.fontSize}px`;
        if (layer.values.fontWeight !== undefined) element.style.fontWeight = String(layer.values.fontWeight);
        if (layer.values.lineHeight !== undefined) element.style.lineHeight = String(layer.values.lineHeight);
        if (layer.values.letterSpacing !== undefined) element.style.letterSpacing = `${layer.values.letterSpacing}px`;
        if (layer.values.textAlign !== undefined) element.style.textAlign = layer.values.textAlign;
        if (layer.values.textTransform !== undefined) element.style.textTransform = layer.values.textTransform;
        if (layer.values.color !== undefined) {
          if (element.dataset.layoutTextColorTarget === 'stroke') element.style.webkitTextStrokeColor = layer.values.color;
          else element.style.color = layer.values.color;
        }
      }
      if (layer.kind === 'shape') {
        element.dataset.shape = layer.values.shape ?? 'square';
        const firstColor = layer.values.color ?? '#102939';
        const secondColor = layer.values.shapeColor2 ?? '#ff5a1f';
        const fillType = layer.values.shapeFillType ?? 'solid';
        const fill = fillType === 'linear'
          ? `linear-gradient(${layer.values.shapeGradientAngle ?? 90}deg,${firstColor},${secondColor})`
          : fillType === 'radial' ? `radial-gradient(circle,${firstColor},${secondColor})` : firstColor;
        element.style.setProperty('--layout-lab-custom-color', fill);
        element.style.borderRadius = `${layer.values.shapeRadius ?? 0}px`;
        element.style.border = `${layer.values.shapeBorderWidth ?? 0}px ${layer.values.shapeBorderStyle ?? 'solid'} ${layer.values.shapeBorderColor ?? '#102939'}`;
      }
      if (layer.kind === 'frame') {
        const container = Array.from(groups.values()).find((candidate) => candidate.hostLayerKey === layer.key);
        element.dataset.layoutContainerKind = container?.kind ?? element.dataset.layoutContainerKind ?? 'frame';
        element.style.background = container?.background ?? '#fffaf4';
        element.style.borderRadius = `${container?.radius ?? 0}px`;
        element.style.overflow = container?.clipContent ? 'hidden' : 'visible';
      }
      if (layer.images.length) {
        layer.images.forEach((image) => {
          image.style.objectFit = layer.values.imageFit ?? (layer.kind === 'image' ? 'contain' : image.style.objectFit);
          image.style.objectPosition = `${layer.values.imagePositionX ?? 50}% ${layer.values.imagePositionY ?? 50}%`;
          image.style.borderRadius = `${layer.values.imageRadius ?? 0}px`;
        });
      }
    });
    if (layer.elements.some((element) => element.hasAttribute('data-layout-subtitle-part'))) syncProfileAccessibleSubtitle();
  };

  const applyContainerLayouts = () => {
    groups.forEach((container, containerId) => {
      if (container.kind === 'group') return;
      const host = container.hostLayerKey ? layers.get(container.hostLayerKey) : undefined;
      const hostRect = host ? exchangeGeometry(host) : null;
      const layout = container.layout ?? defaultContainerLayout();
      const members = container.memberKeys.map((key) => layers.get(key)).filter((layer): layer is LayoutLayer => Boolean(layer));
      if (!members.length || !hostRect) return;
      members.forEach((member) => { member.values.parentId = containerId; });
      if (layout.direction === 'none') return;
      let cursorX = hostRect.x + layout.paddingLeft;
      let cursorY = hostRect.y + layout.paddingTop;
      let lineSize = 0;
      const availableWidth = Math.max(1, hostRect.width - layout.paddingLeft - layout.paddingRight);
      const availableHeight = Math.max(1, hostRect.height - layout.paddingTop - layout.paddingBottom);
      const flowMembers = members.filter((member) => member.values.positionMode !== 'absolute');
      flowMembers.forEach((member) => {
        if (member.values.widthMode === 'fill' && layout.direction === 'vertical') {
          const target = clamp(availableWidth, member.values.minWidth ?? 0, member.values.maxWidth || 4000);
          member.values.scaleX = target / Math.max(1, member.baseWidth);
        }
        if (member.values.heightMode === 'fill' && layout.direction === 'horizontal') {
          const target = clamp(availableHeight, member.values.minHeight ?? 0, member.values.maxHeight || 4000);
          member.values.scaleY = target / Math.max(1, member.baseHeight);
        }
        if (member.values.widthMode === 'hug' && isEditableTextLayer(member)) {
          const target = clamp(member.elements[0]?.scrollWidth || member.baseWidth, member.values.minWidth ?? 0, member.values.maxWidth || 4000);
          member.values.scaleX = target / Math.max(1, member.baseWidth);
        }
        if (member.values.heightMode === 'hug') {
          const target = clamp(member.elements[0]?.scrollHeight || member.baseHeight, member.values.minHeight ?? 0, member.values.maxHeight || 4000);
          member.values.scaleY = target / Math.max(1, member.baseHeight);
        }
      });
      const dimensions = () => flowMembers.map((member) => ({ member, width: member.baseWidth * member.values.scaleX, height: member.baseHeight * member.values.scaleY }));
      const items = dimensions();
      if (!layout.wrap && items.length) {
        const availableMain = layout.direction === 'horizontal' ? availableWidth : availableHeight;
        const totalMain = items.reduce((sum, item) => sum + (layout.direction === 'horizontal' ? item.width : item.height), 0);
        const defaultGap = layout.direction === 'horizontal' ? layout.columnGap : layout.rowGap;
        const occupied = totalMain + defaultGap * Math.max(0, items.length - 1);
        const free = Math.max(0, availableMain - occupied);
        const offset = layout.justify === 'center' ? free / 2 : layout.justify === 'end' ? free : 0;
        const distributedGap = layout.justify === 'space-between' && items.length > 1 ? defaultGap + free / (items.length - 1) : defaultGap;
        if (layout.direction === 'horizontal') cursorX += offset;
        else cursorY += offset;
        items.forEach(({ member, width, height }) => {
          member.values.x = cursorX;
          member.values.y = cursorY;
          if (layout.direction === 'horizontal') {
            if (layout.align === 'center') member.values.y += (availableHeight - height) / 2;
            if (layout.align === 'end') member.values.y += availableHeight - height;
            if (layout.align === 'stretch') { member.values.scaleY = availableHeight / Math.max(1, member.baseHeight); member.values.y = hostRect.y + layout.paddingTop; }
            cursorX += width + distributedGap;
          } else {
            if (layout.align === 'center') member.values.x += (availableWidth - width) / 2;
            if (layout.align === 'end') member.values.x += availableWidth - width;
            if (layout.align === 'stretch') { member.values.scaleX = availableWidth / Math.max(1, member.baseWidth); member.values.x = hostRect.x + layout.paddingLeft; }
            cursorY += height + distributedGap;
          }
        });
      } else items.forEach(({ member, width, height }) => {
        if (layout.direction === 'horizontal' && layout.wrap && cursorX + width > hostRect.x + layout.paddingLeft + availableWidth && cursorX > hostRect.x + layout.paddingLeft) {
          cursorX = hostRect.x + layout.paddingLeft; cursorY += lineSize + layout.rowGap; lineSize = 0;
        }
        member.values.x = cursorX;
        member.values.y = cursorY;
        if (layout.direction === 'horizontal') { cursorX += width + layout.columnGap; lineSize = Math.max(lineSize, height); }
        else { cursorY += height + layout.rowGap; lineSize = Math.max(lineSize, width); }
      });
      members.forEach(applyLayer);
    });
  };

  const unionRect = (elements: HTMLElement[]) => {
    const rects = elements.map((element) => element.getBoundingClientRect());
    if (!rects.length) return null;
    const left = Math.min(...rects.map((rect) => rect.left));
    const top = Math.min(...rects.map((rect) => rect.top));
    const right = Math.max(...rects.map((rect) => rect.right));
    const bottom = Math.max(...rects.map((rect) => rect.bottom));
    return { left, top, width: right - left, height: bottom - top };
  };

  const selectionRect = (selectedLayers = getTransformLayers()) =>
    unionRect(selectedLayers.flatMap((layer) => layer.elements));

  const applySelectionScale = (factorX: number, factorY: number) => {
    const selectedLayers = getTransformLayers().filter((layer) => !layer.values.locked);
    const bounds = selectionRect(selectedLayers);
    if (!bounds || !selectedLayers.length || !Number.isFinite(factorX) || !Number.isFinite(factorY)) return;
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    selectedLayers.forEach((layer) => {
      const rect = unionRect(layer.elements);
      if (!rect) return;
      const layerCenterX = rect.left + rect.width / 2;
      const layerCenterY = rect.top + rect.height / 2;
      layer.values.x += (layerCenterX - centerX) * (factorX - 1) / canvasScale;
      layer.values.y += (layerCenterY - centerY) * (factorY - 1) / canvasScale;
      layer.values.scaleX = Math.min(20, Math.max(.01, layer.values.scaleX * Math.abs(factorX)));
      layer.values.scaleY = Math.min(20, Math.max(.01, layer.values.scaleY * Math.abs(factorY)));
      if (factorX < 0) layer.values.flipX = !layer.values.flipX;
      if (factorY < 0) layer.values.flipY = !layer.values.flipY;
      applyLayer(layer);
    });
  };

  const applySelectionRotation = (delta: number) => {
    const selectedLayers = getTransformLayers().filter((layer) => !layer.values.locked);
    const bounds = selectionRect(selectedLayers);
    if (!bounds || !selectedLayers.length || !Number.isFinite(delta)) return;
    const radians = delta * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    selectedLayers.forEach((layer) => {
      const rect = unionRect(layer.elements);
      if (!rect) return;
      const oldX = rect.left + rect.width / 2;
      const oldY = rect.top + rect.height / 2;
      const dx = oldX - centerX;
      const dy = oldY - centerY;
      const newX = centerX + dx * cos - dy * sin;
      const newY = centerY + dx * sin + dy * cos;
      layer.values.x += (newX - oldX) / canvasScale;
      layer.values.y += (newY - oldY) / canvasScale;
      layer.values.rotation += delta;
      applyLayer(layer);
    });
  };

  const drawRulers = () => {
    if (rulers.hidden) return;
    const dpr = Math.max(1, devicePixelRatio);
    const rulerSize = 24;
    const setup = (canvas: HTMLCanvasElement, width: number, height: number) => {
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const context = canvas.getContext('2d');
      context?.setTransform(dpr, 0, 0, dpr, 0, 0);
      return context;
    };
    Object.assign(rulerX.style, { left: `${canvasX}px`, top: `${canvasY - rulerSize}px` });
    Object.assign(rulerY.style, { left: `${canvasX - rulerSize}px`, top: `${canvasY}px` });
    Object.assign(rulerCorner.style, { left: `${canvasX - rulerSize}px`, top: `${canvasY - rulerSize}px` });
    const contextX = setup(rulerX, renderedCanvasWidth, rulerSize);
    const contextY = setup(rulerY, rulerSize, renderedCanvasHeight);
    const minor = [10, 20, 50, 100, 200].find((step) => step * canvasScale >= 8) ?? 200;
    const major = minor * 5;
    const ink = '#b8c2cc';
    const signal = '#667786';
    [contextX, contextY].forEach((context) => {
      if (!context) return;
      context.clearRect(0, 0, context.canvas.width / dpr, context.canvas.height / dpr);
      context.strokeStyle = ink;
      context.fillStyle = signal;
      context.lineWidth = 1;
      context.font = '8px Consolas, monospace';
    });
    if (contextX) {
      const logicalCanvas = canvasSizeFor(breakpoint);
      for (let value = 0; value <= logicalCanvas.width; value += minor) {
        const position = value * canvasScale + .5;
        const isMajor = value % major === 0;
        contextX.beginPath();
        contextX.moveTo(position, rulerSize);
        contextX.lineTo(position, isMajor ? 8 : 15);
        contextX.stroke();
        if (isMajor) contextX.fillText(String(value), position + 3, 8);
      }
    }
    if (contextY) {
      const logicalCanvas = canvasSizeFor(breakpoint);
      for (let value = 0; value <= logicalCanvas.height; value += minor) {
        const position = value * canvasScale + .5;
        const isMajor = value % major === 0;
        contextY.beginPath();
        contextY.moveTo(rulerSize, position);
        contextY.lineTo(isMajor ? 8 : 15, position);
        contextY.stroke();
        if (isMajor) {
          contextY.save();
          contextY.translate(7, position + 3);
          contextY.rotate(-Math.PI / 2);
          contextY.fillText(String(value), 0, 0);
          contextY.restore();
        }
      }
    }
  };

  const renderManualGuides = () => {
    const nodes = manualGuides.map((guide) => {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = `layout-lab-manual-guide layout-lab-manual-guide--${guide.axis}`;
      element.dataset.guideId = guide.id;
      element.setAttribute('aria-selected', String(selectedGuideId === guide.id));
      element.setAttribute('aria-label', `${guide.axis === 'x' ? '垂直' : '水平'}参考线 ${Math.round(guide.position)} 像素`);
      element.title = '拖动调整；双击删除';
      if (guide.axis === 'x') {
        Object.assign(element.style, {
          left: `${canvasX + guide.position * canvasScale - 4}px`,
          top: `${canvasY}px`,
          height: `${renderedCanvasHeight}px`,
        });
      } else {
        Object.assign(element.style, {
          left: `${canvasX}px`,
          top: `${canvasY + guide.position * canvasScale - 4}px`,
          width: `${renderedCanvasWidth}px`,
        });
      }
      element.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        selectedGuideId = guide.id;
        guideDrag = { id: guide.id, pointerId: event.pointerId, created: false, moved: false };
        element.setPointerCapture?.(event.pointerId);
        element.setAttribute('aria-selected', 'true');
      });
      element.addEventListener('dblclick', (event) => {
        event.preventDefault();
        event.stopPropagation();
        manualGuides = manualGuides.filter((candidate) => candidate.id !== guide.id);
        selectedGuideId = null;
        renderManualGuides();
        recordHistory();
        persist('参考线已删除');
      });
      return element;
    });
    manualGuidesHost.replaceChildren(...nodes);
    clearGuidesButton.disabled = manualGuides.length === 0;
  };

  const updateSelection = () => {
    const selectedLayers = getSelectedLayers().filter((layer) => !layer.values.hidden);
    const layer = getSelected();
    if (!layer || !selectedLayers.length) {
      selection.hidden = true;
      return;
    }
    const rect = unionRect(selectedLayers.flatMap((selectedLayer) => selectedLayer.elements));
    if (!rect) return;
    selection.hidden = false;
    Object.assign(selection.style, {
      transform: `translate(${rect.left}px,${rect.top}px)`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
    if (selectedGroupId) {
      const group = groups.get(selectedGroupId);
      selectionLabel.textContent = `${group?.label ?? '组合'} / ${selectedLayers.length} 个图层 / ${Math.round(rect.width / canvasScale)} × ${Math.round(rect.height / canvasScale)}px`;
    } else if (selectedLayers.length > 1) {
      selectionLabel.textContent = `已多选 ${selectedLayers.length} 个图层 / 可执行组合`;
    } else {
      const width = Math.round(layer.baseWidth * layer.values.scaleX);
      const height = Math.round(layer.baseHeight * layer.values.scaleY);
      selectionLabel.textContent = `${layer.label} / ${width} × ${height}px / X ${Math.round(layer.values.x)} Y ${Math.round(layer.values.y)} Z ${layer.values.z}`;
    }
  };

  let lastLayerClick = { key: '', time: 0 };
  let lastGroupClick = { key: '', time: 0 };
  const renderLayerList = () => {
    const ordered = Array.from(layers.values()).sort((a, b) => b.values.z - a.values.z);
    const search = layerSearchInput.value.trim().toLocaleLowerCase('zh-CN');
    const filter = layerFilterInput.value;
    const matchesLayer = (layer: LayoutLayer) => {
      if (search && !`${layer.label} ${layer.key}`.toLocaleLowerCase('zh-CN').includes(search)) return false;
      if (filter === 'locked') return layer.values.locked;
      if (filter === 'hidden') return layer.values.hidden;
      if (filter === 'existing') return layer.kind === 'existing' || layer.kind === 'clone';
      if (filter === 'text') return isEditableTextLayer(layer);
      if (filter === 'image') return layer.images.length > 0;
      return filter === 'all' || layer.kind === filter;
    };
    let index = 0;
    const beginLayerRename = (layer: LayoutLayer) => {
      const button = layersHost.querySelector<HTMLElement>(`[data-layer-key="${CSS.escape(layer.key)}"]`);
      const name = button?.querySelector<HTMLElement>('strong');
      if (!name || name.contentEditable === 'true') return;
      const originalName = layer.label;
      name.contentEditable = 'true';
      name.setAttribute('role', 'textbox');
      name.setAttribute('aria-label', '图层名称');
      name.setAttribute('title', 'Enter 保存，Esc 取消');
      name.focus();
      window.getSelection()?.selectAllChildren(name);

      const finishRename = (cancelled = false) => {
        if (name.contentEditable !== 'true') return;
        const nextName = cancelled ? originalName : name.textContent?.trim();
        name.contentEditable = 'false';
        name.removeAttribute('role');
        name.removeAttribute('aria-label');
        name.removeAttribute('title');
        if (!nextName || nextName === originalName) {
          name.textContent = originalName;
          return;
        }
        mutateSelected((selectedLayer) => {
          selectedLayer.label = nextName;
          selectedLayer.values.label = nextName;
          selectedLayer.elements.forEach((element) => { element.dataset.layoutLabel = nextName; });
        }, `图层已重命名为“${nextName}”`, true);
      };

      name.addEventListener('blur', () => finishRename(), { once: true });
      name.addEventListener('keydown', (keyEvent) => {
        keyEvent.stopPropagation();
        if (keyEvent.key === 'Enter') {
          keyEvent.preventDefault();
          name.blur();
        }
        if (keyEvent.key === 'Escape') {
          keyEvent.preventDefault();
          finishRename(true);
          name.blur();
        }
      });
    };
    const beginGroupRename = (groupKey: string, group: LayerGroupRecord) => {
      const container = layersHost.querySelector<HTMLElement>(`[data-group-key="${CSS.escape(groupKey)}"]`);
      const name = container?.querySelector<HTMLElement>('.layout-lab__group-select strong');
      if (!name || name.contentEditable === 'true') return;
      const originalName = group.label;
      name.contentEditable = 'true';
      name.setAttribute('role', 'textbox');
      name.setAttribute('aria-label', '组合名称');
      name.setAttribute('title', 'Enter 保存，Esc 取消');
      name.focus();
      window.getSelection()?.selectAllChildren(name);

      const finishRename = (cancelled = false) => {
        if (name.contentEditable !== 'true') return;
        const nextName = cancelled ? originalName : name.textContent?.trim();
        name.contentEditable = 'false';
        name.removeAttribute('role');
        name.removeAttribute('aria-label');
        name.removeAttribute('title');
        if (!nextName || nextName === originalName) {
          name.textContent = originalName;
          return;
        }
        group.label = nextName;
        applyAll();
        recordHistory();
        persist(`组合已重命名为“${nextName}”`);
      };

      name.addEventListener('blur', () => finishRename(), { once: true });
      name.addEventListener('keydown', (keyEvent) => {
        keyEvent.stopPropagation();
        if (keyEvent.key === 'Enter') {
          keyEvent.preventDefault();
          name.blur();
        }
        if (keyEvent.key === 'Escape') {
          keyEvent.preventDefault();
          finishRename(true);
          name.blur();
        }
      });
    };
    const layerThumbnail = (layer: LayoutLayer) => {
      const thumbnail = document.createElement('span');
      thumbnail.className = 'layout-lab__layer-thumbnail';
      thumbnail.setAttribute('aria-hidden', 'true');
      const image = layer.images[0];
      if (image?.currentSrc || image?.src) {
        const preview = document.createElement('img');
        preview.src = image.currentSrc || image.src;
        preview.alt = '';
        thumbnail.append(preview);
      } else if (layer.kind === 'shape') {
        thumbnail.classList.add('layout-lab__layer-thumbnail--shape');
        thumbnail.style.setProperty('--layout-thumbnail-fill', layer.values.color ?? '#727272');
        thumbnail.dataset.shape = layer.values.shape ?? 'square';
      } else {
        thumbnail.classList.add('layout-lab__layer-thumbnail--text');
        thumbnail.textContent = isEditableTextLayer(layer) ? (layer.values.textContent ?? layer.label).slice(0, 2) : layer.label.slice(0, 1);
      }
      return thumbnail;
    };
    const groupThumbnail = (members: LayoutLayer[]) => {
      const thumbnail = document.createElement('span');
      thumbnail.className = 'layout-lab__group-thumbnail';
      thumbnail.setAttribute('aria-hidden', 'true');
      members.slice(0, 3).reverse().forEach((layer, index) => {
        const preview = layerThumbnail(layer);
        preview.classList.add('layout-lab__group-thumbnail-item');
        preview.style.setProperty('--layout-group-thumbnail-index', String(index));
        thumbnail.append(preview);
      });
      return thumbnail;
    };
    const createLayerButton = (layer: LayoutLayer) => {
      const button = document.createElement('div');
      button.className = 'layout-lab__layer';
      button.dataset.layerKey = layer.key;
      button.draggable = true;
      button.setAttribute('role', 'option');
      button.tabIndex = 0;
      button.setAttribute('aria-selected', String(selectedKeys.has(layer.key)));
      if (!matchesLayer(layer)) return document.createComment('filtered') as unknown as HTMLElement;
      index += 1;
      const state = [layer.values.alphaLocked ? 'α' : '', layer.values.maskLayerKey ? 'M' : '', layer.values.clippedToKey ? '⌟' : ''].filter(Boolean).join('');
      button.innerHTML = `<div class="layout-lab__layer-main"><span class="layout-lab__layer-index">${String(index).padStart(2, '0')}</span><strong>${layer.label}</strong><span class="layout-lab__layer-state" title="${state ? '图层状态：' + state : '普通图层'}">${state}</span><span class="layout-lab__layer-quick"><span class="layout-lab__layer-z">Z${layer.values.z}</span><span role="button" tabindex="0" data-quick="lock" title="${layer.values.locked ? '解除锁定' : '锁定'}" aria-label="${layer.values.locked ? '解除锁定' : '锁定'}">${layer.values.locked ? '●' : '○'}</span><span role="button" tabindex="0" data-quick="hide" title="${layer.values.hidden ? '显示' : '隐藏'}" aria-label="${layer.values.hidden ? '显示' : '隐藏'}">${layer.values.hidden ? '—' : '◉'}</span></span></div>`;
      button.querySelector('.layout-lab__layer-index')?.replaceWith(layerThumbnail(layer));
      if (selectedKeys.size === 1 && selectedKeys.has(layer.key) && !selectedGroupId) {
        button.classList.add('has-inline-properties');
        layerInlineProperties.hidden = false;
        button.append(layerInlineProperties);
      }
      button.addEventListener('click', (event) => {
        const now = performance.now();
        const repeated = lastLayerClick.key === layer.key && now - lastLayerClick.time < 420;
        lastLayerClick = repeated ? { key: '', time: 0 } : { key: layer.key, time: now };
        selectLayer(layer.key, true, event.ctrlKey || event.metaKey || event.shiftKey);
        if (repeated && !event.ctrlKey && !event.metaKey && !event.shiftKey) requestAnimationFrame(() => beginLayerRename(layer));
      });
      button.addEventListener('dragstart', (event) => {
        const origin = event.target as Element | null;
        if (origin?.closest('.layout-lab__layer-inline-properties,input,button,[role="button"]')) {
          event.preventDefault();
          return;
        }
        event.dataTransfer?.setData('text/layout-layer', layer.key);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
      });
      button.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        selectLayer(layer.key, true, event.ctrlKey || event.metaKey || event.shiftKey);
      });
      button.querySelectorAll<HTMLElement>('[data-quick]').forEach((quick) => {
        const activate = (event: Event) => {
          event.preventDefault(); event.stopPropagation(); selectLayer(layer.key);
          mutateSelected((selected) => {
            if (quick.dataset.quick === 'lock') selected.values.locked = !selected.values.locked;
            else selected.values.hidden = !selected.values.hidden;
          }, quick.dataset.quick === 'lock' ? '锁定状态已保存' : '显示状态已保存', true);
        };
        quick.addEventListener('click', activate);
        quick.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') activate(event); });
      });
      button.querySelector('strong')?.addEventListener('dblclick', (event) => {
        event.preventDefault();
        event.stopPropagation();
        beginLayerRename(layer);
      });
      return button;
    };

    const groupedKeys = new Set(Array.from(groups.values()).flatMap((group) => [...group.memberKeys, ...(group.hostLayerKey ? [group.hostLayerKey] : [])]));
    const groupDepth = (groupKey: string, seen = new Set<string>()): number => {
      if (seen.has(groupKey)) return 0;
      seen.add(groupKey);
      const parentId = groups.get(groupKey)?.parentId;
      return parentId && groups.has(parentId) ? 1 + groupDepth(parentId, seen) : 0;
    };
    const hasCollapsedAncestor = (groupKey: string) => {
      let parentId = groups.get(groupKey)?.parentId;
      const seen = new Set<string>();
      while (parentId && !seen.has(parentId)) {
        seen.add(parentId);
        const parent = groups.get(parentId);
        if (parent?.collapsed) return true;
        parentId = parent?.parentId;
      }
      return false;
    };
    const nodes: HTMLElement[] = [];
    if (selectedKeys.size !== 1 || selectedGroupId) {
      layerInlineProperties.hidden = true;
      blendFlyout.hidden = true;
      blendModeInput.setAttribute('aria-expanded', 'false');
    }
    Array.from(groups).sort(([aKey, a], [bKey, b]) => groupDepth(aKey) - groupDepth(bKey) || a.label.localeCompare(b.label, 'zh-CN')).forEach(([groupKey, group]) => {
      const members = group.memberKeys.map((key) => layers.get(key)).filter((layer): layer is LayoutLayer => Boolean(layer)).sort((a, b) => b.values.z - a.values.z);
      if ((group.kind ?? 'group') === 'group' && members.length < 2) return;
      const container = document.createElement('section');
      container.className = 'layout-lab__group';
      container.classList.toggle('layout-lab__group-depth', groupDepth(groupKey) > 0);
      container.style.setProperty('--layout-depth', String(groupDepth(groupKey)));
      container.hidden = !search && filter === 'all' && hasCollapsedAncestor(groupKey);
      container.dataset.groupKey = groupKey;
      container.dataset.containerKind = group.kind ?? 'group';
      container.addEventListener('dragover', (event) => { if ((group.kind ?? 'group') !== 'group') { event.preventDefault(); container.dataset.dropTarget = 'true'; } });
      container.addEventListener('dragleave', () => delete container.dataset.dropTarget);
      container.addEventListener('drop', (event) => {
        delete container.dataset.dropTarget;
        if ((group.kind ?? 'group') === 'group') return;
        event.preventDefault();
        const draggedContainerId = event.dataTransfer?.getData('text/layout-container') || '';
        if (draggedContainerId) {
          const dragged = groups.get(draggedContainerId);
          let ancestorId: string | undefined = groupKey;
          let createsCycle = draggedContainerId === groupKey;
          while (ancestorId && !createsCycle) { if (ancestorId === draggedContainerId) createsCycle = true; else ancestorId = groups.get(ancestorId)?.parentId; }
          if (!dragged || createsCycle || !dragged.hostLayerKey) return;
          groups.forEach((candidate) => { candidate.memberKeys = candidate.memberKeys.filter((memberKey) => memberKey !== dragged.hostLayerKey); });
          dragged.parentId = groupKey;
          const hostLayer = layers.get(dragged.hostLayerKey); if (hostLayer) hostLayer.values.parentId = groupKey;
          if (!group.memberKeys.includes(dragged.hostLayerKey)) group.memberKeys.push(dragged.hostLayerKey);
          applyAll(); recordHistory(); persist(`“${dragged.label}”已嵌套到“${group.label}”`); return;
        }
        const key = event.dataTransfer?.getData('text/layout-layer') || ''; const layer = key ? layers.get(key) : undefined;
        if (!key || !layer || group.hostLayerKey === key) return;
        groups.forEach((candidate) => { candidate.memberKeys = candidate.memberKeys.filter((memberKey) => memberKey !== key); });
        if (!group.memberKeys.includes(key)) group.memberKeys.push(key);
        layer.values.parentId = groupKey; applyAll(); recordHistory(); persist(`“${layer.label}”已移入“${group.label}”`);
      });
      const header = document.createElement('div');
      header.className = 'layout-lab__group-header';
      const forceExpanded = Boolean(search || filter !== 'all');
      const collapsed = Boolean(group.collapsed && !forceExpanded);
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'layout-lab__group-toggle';
      toggle.setAttribute('aria-expanded', String(!collapsed));
      toggle.setAttribute('aria-label', collapsed ? `展开组合“${group.label}”` : `收起组合“${group.label}”`);
      toggle.title = collapsed ? '展开组合' : '收起组合';
      toggle.innerHTML = `<span aria-hidden="true">${collapsed ? '▸' : '▾'}</span>`;
      toggle.addEventListener('click', (event) => {
        event.stopPropagation();
        group.collapsed = !group.collapsed;
        renderLayerList();
        persist(group.collapsed ? `已收起组合“${group.label}”` : `已展开组合“${group.label}”`);
      });
      const select = document.createElement('button');
      select.type = 'button';
      select.draggable = true;
      select.className = 'layout-lab__group-select';
      select.setAttribute('aria-selected', String(selectedGroupId === groupKey));
      const groupName = document.createElement('strong');
      groupName.textContent = group.label;
      const groupCount = document.createElement('small');
      // The group name is the primary scanning cue; keep its secondary count concise.
      groupCount.textContent = `${members.length} 层`;
      groupCount.title = `${members.length} 个图层 · ${(group.kind ?? 'group') === 'group' ? '组合' : (group.kind ?? 'group')}`;
      select.append(groupThumbnail(members), groupName, groupCount);
      select.addEventListener('click', () => {
        const now = performance.now();
        const repeated = lastGroupClick.key === groupKey && now - lastGroupClick.time < 420;
        lastGroupClick = repeated ? { key: '', time: 0 } : { key: groupKey, time: now };
        selectGroup(groupKey, true);
        if (repeated) requestAnimationFrame(() => beginGroupRename(groupKey, group));
      });
      select.addEventListener('dragstart', (event) => { event.dataTransfer?.setData('text/layout-container', groupKey); if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'; });
      groupName.addEventListener('dblclick', (event) => {
        event.preventDefault();
        event.stopPropagation();
        selectGroup(groupKey);
        requestAnimationFrame(() => beginGroupRename(groupKey, group));
      });
      header.append(toggle, select);
      const memberNodes = members.filter(matchesLayer).map(createLayerButton);
      memberNodes.forEach((node) => { node.hidden = collapsed; });
      if (memberNodes.length || group.hostLayerKey) { container.append(header, ...memberNodes); nodes.push(container); }
    });
    ordered.filter((layer) => !groupedKeys.has(layer.key) && matchesLayer(layer)).forEach((layer) => nodes.push(createLayerButton(layer)));
    layersHost.replaceChildren(...nodes);
    const visibleCount = ordered.filter(matchesLayer).length;
    layerCount.textContent = `${String(visibleCount).padStart(2, '0')}/${String(layers.size).padStart(2, '0')} · ${groups.size}G`;
  };

  layerSearchInput.addEventListener('input', renderLayerList);
  layerFilterInput.addEventListener('change', renderLayerList);

  const renderDesignSystemControls = () => {
    const preferredComponent = componentInput.value;
    const preferredVariant = variantInput.value;
    const preferredVariable = variableInput.value;
    const preferredStyle = styleInput.value;
    componentInput.replaceChildren(new Option('选择组件', ''), ...Array.from(components.values(), (component) => new Option(component.name, component.id)));
    const currentGroupId = selectedGroupId;
    const activeComponent = components.get(preferredComponent) ?? (currentGroupId ? Array.from(components.values()).find((component) => component.sourceGroupId === currentGroupId || component.id === groups.get(currentGroupId)?.instanceOf) : undefined);
    if (activeComponent) componentInput.value = activeComponent.id;
    variantInput.replaceChildren(new Option('默认变体', ''), ...Object.values(activeComponent?.variants ?? {}).map((variant) => new Option(variant.name, variant.id)));
    if (activeComponent) {
      const selectedContainerVariant = currentGroupId ? groups.get(currentGroupId)?.variantId : undefined;
      variantInput.value = activeComponent.variants[preferredVariant] ? preferredVariant : activeComponent.variants[selectedContainerVariant ?? ''] ? selectedContainerVariant ?? '' : activeComponent.defaultVariantId;
    }
    variableModeInput.replaceChildren(...variableModes.map((mode) => new Option(mode, mode)));
    variableModeInput.value = activeVariableMode;
    variableInput.replaceChildren(new Option('选择变量', ''), ...Array.from(variables.values(), (variable) => new Option(variable.name, variable.id)));
    if (variables.has(preferredVariable)) variableInput.value = preferredVariable;
    styleInput.replaceChildren(new Option('选择共享样式', ''), ...Array.from(sharedStyles.values(), (style) => new Option(`${style.name} · ${style.category}`, style.id)));
    if (sharedStyles.has(preferredStyle)) styleInput.value = preferredStyle;
    const libraryNodes = Array.from(components.values(), (component) => {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.componentId = component.id;
      button.innerHTML = `<strong>${component.name}</strong><span>${Object.keys(component.variants).length} VAR</span>`;
      button.addEventListener('click', () => { componentInput.value = component.id; renderDesignSystemControls(); });
      button.addEventListener('dblclick', () => { componentInput.value = component.id; createInstanceButton.click(); });
      return button;
    });
    componentLibrary.replaceChildren(...(libraryNodes.length ? libraryNodes : [Object.assign(document.createElement('p'), { textContent: '创建组件后会出现在这里' })]));
  };

  let pendingAdjustment: { type: AdjustmentType; editId?: string } | null = null;
  const renderAdjustmentStack = (layer?: LayoutLayer) => {
    adjustmentStack.replaceChildren();
    if (!layer) return;
    if (!layer.values.adjustments.length) {
      const empty = document.createElement('p');
      empty.className = 'layout-lab__adjustment-empty';
      empty.textContent = '尚未添加调整';
      adjustmentStack.append(empty);
      return;
    }
    layer.values.adjustments.forEach((adjustment) => {
      const definition = adjustmentDefinitions[adjustment.type];
      if (!definition) return;
      const row = document.createElement('div');
      row.className = 'layout-lab__adjustment-item';
      row.dataset.adjustmentId = adjustment.id;
      row.innerHTML = `<button type="button" class="layout-lab__adjustment-toggle" aria-pressed="${adjustment.enabled}" aria-label="${adjustment.enabled ? '关闭' : '开启'} ${definition.label}" title="${adjustment.enabled ? '关闭' : '开启'}">${adjustment.enabled ? '◉' : '○'}</button><button type="button" class="layout-lab__adjustment-edit"><span>${definition.label}</span><small>${Math.round(adjustment.amount)}%</small></button><button type="button" class="layout-lab__adjustment-remove" aria-label="移除 ${definition.label}" title="移除">×</button>`;
      row.querySelector<HTMLButtonElement>('.layout-lab__adjustment-toggle')?.addEventListener('click', () => mutateSelected((selected) => {
        const target = selected.values.adjustments.find((item) => item.id === adjustment.id);
        if (target) target.enabled = !target.enabled;
      }, `${definition.label}已${adjustment.enabled ? '关闭' : '开启'}`));
      row.querySelector<HTMLButtonElement>('.layout-lab__adjustment-edit')?.addEventListener('click', () => openAdjustmentDialog(adjustment.type, adjustment.id));
      row.querySelector<HTMLButtonElement>('.layout-lab__adjustment-remove')?.addEventListener('click', () => mutateSelected((selected) => {
        selected.values.adjustments = selected.values.adjustments.filter((item) => item.id !== adjustment.id);
      }, `已移除${definition.label}`));
      adjustmentStack.append(row);
    });
  };
  const openAdjustmentDialog = (type: AdjustmentType, editId?: string) => {
    const layer = getSelected();
    const definition = adjustmentDefinitions[type];
    if (!layer || !definition) return;
    const current = editId ? layer.values.adjustments.find((item) => item.id === editId) : undefined;
    pendingAdjustment = { type, editId };
    adjustmentDialogTitle.textContent = definition.label;
    adjustmentDialogHint.textContent = definition.hint;
    adjustmentAmountInput.value = String(current?.amount ?? 50);
    adjustmentAmountOutput.value = `${adjustmentAmountInput.value}%`;
    adjustmentParameters.replaceChildren(...(definition.controls ?? []).map((control) => {
      const label = document.createElement('label');
      label.textContent = control.label;
      const input = document.createElement('input');
      input.dataset.adjustmentParam = control.key;
      input.type = control.kind === 'color' ? 'color' : 'range';
      if (control.kind === 'color') {
        input.value = String(current?.params?.[control.key] ?? control.default);
      } else {
        input.min = String(control.min ?? 0); input.max = String(control.max ?? 100); input.step = String(control.step ?? 1);
        input.value = String(current?.params?.[control.key] ?? control.default);
        const output = document.createElement('output');
        const renderValue = () => { output.value = `${input.value}${control.unit ?? ''}`; };
        input.addEventListener('input', renderValue); renderValue();
        label.append(output);
      }
      label.append(input);
      return label;
    }));
    adjustmentConfirmButton.textContent = editId ? '保存调整' : '添加调整';
    adjustmentDialog.showModal();
  };
  const updateControls = () => {
    const layer = getSelected();
    const groupSelected = Boolean(selectedGroupId && groups.has(selectedGroupId));
    const transformLayers = getTransformLayers();
    const editableTransformLayers = transformLayers.filter((candidate) => !candidate.values.locked);
    const group = selectedGroupId ? groups.get(selectedGroupId) : undefined;
    const disabled = !layer;
    const singleLayerSelected = Boolean(layer && selectedKeys.size === 1 && !groupSelected);
    const structuralGroup = groupSelected ? group : undefined;
    const isContainer = Boolean(structuralGroup && (structuralGroup.kind ?? 'group') !== 'group');
    groupButton.disabled = groupSelected || selectedKeys.size < 2;
    ungroupButton.disabled = !groupSelected;
    [xInput, yInput, zInput, rotationInput, flipXButton, flipYButton, widthInput, heightInput, linkSizeButton, originInput, lockButton, hideButton, frontButton, backButton,
      copyLayerButton, duplicateLayerButton,
      copyCssButton,
      textContentInput, fontFamilyInput, fontSizeInput, fontWeightInput, textColorInput, textStrokeWidthInput, textStrokeColorInput, lineHeightInput, letterSpacingInput, textAlignInput, textTransformInput,
      imageFitInput, imagePositionXInput, imagePositionYInput, imageRadiusInput, imageCenterButton,
      shapeTypeInput, shapeColorInput, shapeFillTypeInput, shapeColor2Input, shapeGradientAngleInput, shapeRadiusInput, shapeBorderWidthInput, shapeBorderColorInput, shapeBorderStyleInput,
      blurInput, halftoneInput, saturationInput, posterizeInput,
      brightnessInput, contrastInput, grayscaleInput, invertInput, sepiaInput, hueInput, duotoneInput,
      noiseInput, scanlineInput, edgeInput, distortionInput, outlineInput, outlineColorInput,
      shadowXInput, shadowYInput, shadowBlurInput, shadowColorInput, shadowOpacityInput, maskAngleInput, maskStrengthInput].forEach((control) => {
      control.disabled = disabled;
    });
    blendModeInput.disabled = !singleLayerSelected;
    opacityInput.disabled = !singleLayerSelected;
    pasteLayerButton.disabled = !layerClipboard.length;
    [alignLeftButton, alignHCenterButton, alignRightButton, alignTopButton, alignVCenterButton, alignBottomButton].forEach((button) => {
      button.disabled = editableTransformLayers.length < 1;
    });
    [distributeHButton, distributeVButton].forEach((button) => { button.disabled = editableTransformLayers.length < 3; });
    if (!layer) {
      renderAdjustmentStack();
      transformSizeHost.append(sizeFields);
      sizeFields.setAttribute('aria-label', '图层像素尺寸');
      textSection.hidden = true;
      imageSection.hidden = true;
      shapeSection.hidden = true;
      containerSection.hidden = true;
      deleteButton.disabled = true;
      updateEffectWorkflowControls();
      return;
    }
    renderAdjustmentStack(layer);
    containerSection.hidden = !isContainer;
    constraintXInput.value = layer.values.constraintHorizontal ?? 'left';
    constraintYInput.value = layer.values.constraintVertical ?? 'top';
    positionModeInput.value = layer.values.positionMode ?? 'flow';
    widthModeInput.value = layer.values.widthMode ?? 'fixed';
    heightModeInput.value = layer.values.heightMode ?? 'fixed';
    minWidthInput.value = String(layer.values.minWidth ?? 0); maxWidthInput.value = String(layer.values.maxWidth ?? 4000);
    minHeightInput.value = String(layer.values.minHeight ?? 0); maxHeightInput.value = String(layer.values.maxHeight ?? 4000);
    moveOutButton.disabled = !layer.values.parentId && !selectedGroupId;
    createFrameButton.disabled = selectedKeys.size < 1;
    createSectionButton.disabled = selectedKeys.size < 1;
    createComponentButton.disabled = !selectedGroupId && selectedKeys.size < 1;
    createInstanceButton.disabled = components.size === 0;
    detachInstanceButton.disabled = !structuralGroup?.instanceOf;
    if (isContainer && structuralGroup) {
      const layout = structuralGroup.layout ?? defaultContainerLayout();
      autoDirectionInput.value = layout.direction;
      autoWrapInput.value = String(layout.wrap);
      autoGapInput.value = String(layout.gap);
      autoJustifyInput.value = layout.justify;
      autoAlignInput.value = layout.align;
      clipContentInput.value = String(Boolean(structuralGroup.clipContent));
      paddingTopInput.value = String(layout.paddingTop);
      paddingRightInput.value = String(layout.paddingRight);
      paddingBottomInput.value = String(layout.paddingBottom);
      paddingLeftInput.value = String(layout.paddingLeft);
      containerBackgroundInput.value = structuralGroup.background ?? '#fffaf4';
      containerRadiusInput.value = String(structuralGroup.radius ?? 0);
    }
    renderDesignSystemControls();
    selectedTitle.textContent = groupSelected ? (groups.get(selectedGroupId as string)?.label ?? '图层组合') : layer.label;
    const {
      x, y, z, scaleX, scaleY, rotation, flipX, flipY, linked, origin, locked, hidden, blendMode, opacity, blur, halftone, saturation, posterize,
      brightness, contrast, grayscale, invert, sepia, hueRotate, duotone, noise, scanline, edge, distortion,
      outlineWidth, outlineColor, shadowX, shadowY, shadowBlur, shadowColor, shadowOpacity, maskAngle, maskStrength,
    } = layer.values;
    xInput.value = String(Math.round(x * 100) / 100);
    yInput.value = String(Math.round(y * 100) / 100);
    zInput.value = String(z);
    const groupBounds = groupSelected ? selectionRect(transformLayers) : null;
    const activeLinked = groupSelected ? (group?.linked ?? true) : linked;
    rotationInput.value = String(Math.round((groupSelected ? (group?.rotation ?? 0) : rotation) * 100) / 100);
    flipXButton.setAttribute('aria-pressed', String(!groupSelected && flipX));
    flipYButton.setAttribute('aria-pressed', String(!groupSelected && flipY));
    widthInput.value = String(Math.round((groupBounds ? groupBounds.width / canvasScale : layer.baseWidth * scaleX) * 100) / 100);
    heightInput.value = String(Math.round((groupBounds ? groupBounds.height / canvasScale : layer.baseHeight * scaleY) * 100) / 100);
    linkSizeButton.setAttribute('aria-pressed', String(activeLinked));
    linkSizeButton.setAttribute('aria-label', activeLinked ? '解除宽高比例联锁' : '锁定宽高比例');
    const linkLabel = linkSizeButton.querySelector('span');
    if (linkLabel) linkLabel.textContent = activeLinked ? '比例联锁' : '独立尺寸';
    originInput.value = origin;
    lockButton.setAttribute('aria-pressed', String(locked));
    lockButton.textContent = locked ? '解除锁定' : '锁定';
    hideButton.setAttribute('aria-pressed', String(hidden));
    hideButton.textContent = hidden ? '显示' : '隐藏';
    deleteButton.disabled = groupSelected || !layer.custom;
    const editableText = !groupSelected && isEditableTextLayer(layer);
    textSection.hidden = !editableText;
    const editableImage = !groupSelected && layer.images.length > 0;
    imageSection.hidden = !editableImage;
    (editableImage ? imageSizeHost : transformSizeHost).append(sizeFields);
    sizeFields.setAttribute('aria-label', editableImage ? '图像像素尺寸' : '图层像素尺寸');
    shapeSection.hidden = groupSelected || layer.kind !== 'shape';
    if (groupSelected) {
      [originInput, deleteButton, replaceButton, restoreAssetButton,
        textContentInput, fontFamilyInput, fontSizeInput, fontWeightInput, textColorInput, textStrokeWidthInput, textStrokeColorInput, lineHeightInput, letterSpacingInput, textAlignInput, textTransformInput,
        imageFitInput, imagePositionXInput, imagePositionYInput, imageRadiusInput, imageCenterButton,
        shapeTypeInput, shapeColorInput, shapeFillTypeInput, shapeColor2Input, shapeGradientAngleInput, shapeRadiusInput, shapeBorderWidthInput, shapeBorderColorInput, shapeBorderStyleInput].forEach((control) => {
        control.disabled = true;
      });
    }
    if (editableText) {
      const element = layer.elements[0];
      const computed = getComputedStyle(element);
      const fontFamily = layer.values.fontFamily ?? computed.fontFamily ?? 'var(--font-sans, sans-serif)';
      const fontSize = layer.values.fontSize ?? (Number.parseFloat(computed.fontSize) || 48);
      const fontWeight = layer.values.fontWeight ?? (Number.parseInt(computed.fontWeight, 10) || 700);
      const computedColor = element.dataset.layoutTextColorTarget === 'stroke'
        ? computed.getPropertyValue('-webkit-text-stroke-color')
        : computed.color;
      textContentInput.value = layer.values.textContent ?? element.textContent ?? '';
      setSelectValue(fontFamilyInput, fontFamily, '当前字体');
      fontSizeInput.value = String(Math.round(fontSize * 100) / 100);
      fontWeightInput.value = String(fontWeight);
      textColorInput.value = layer.values.color ?? cssColorToHex(computedColor);
      textStrokeWidthInput.value = String(layer.values.outlineWidth ?? 0);
      textStrokeColorInput.value = layer.values.outlineColor ?? '#102939';
      lineHeightInput.value = String(layer.values.lineHeight ?? (Number.parseFloat(computed.lineHeight) / fontSize || 1.2));
      letterSpacingInput.value = String(layer.values.letterSpacing ?? (Number.parseFloat(computed.letterSpacing) || 0));
      textAlignInput.value = layer.values.textAlign ?? computed.textAlign ?? 'left';
      textTransformInput.value = layer.values.textTransform ?? computed.textTransform ?? 'none';
    }
    if (editableImage) {
      const computedImage = getComputedStyle(layer.images[0]);
      imageFitInput.value = layer.values.imageFit ?? computedImage.objectFit ?? 'contain';
      imagePositionXInput.value = String(layer.values.imagePositionX ?? 50);
      imagePositionYInput.value = String(layer.values.imagePositionY ?? 50);
      imageRadiusInput.value = String(layer.values.imageRadius ?? 0);
    }
    if (layer.kind === 'shape') {
      shapeTypeInput.value = layer.values.shape ?? 'square';
      shapeColorInput.value = layer.values.color ?? '#102939';
      shapeFillTypeInput.value = layer.values.shapeFillType ?? 'solid';
      shapeColor2Input.value = layer.values.shapeColor2 ?? '#ff5a1f';
      shapeGradientAngleInput.value = String(layer.values.shapeGradientAngle ?? 90);
      shapeRadiusInput.value = String(layer.values.shapeRadius ?? 0);
      shapeBorderWidthInput.value = String(layer.values.shapeBorderWidth ?? 0);
      shapeBorderColorInput.value = layer.values.shapeBorderColor ?? '#102939';
      shapeBorderStyleInput.value = layer.values.shapeBorderStyle ?? 'solid';
    }
    blendModeInput.dataset.value = blendMode;
    blendModeValue.textContent = blendModeLabels[blendMode] ?? '正常';
    blendFlyout.querySelectorAll<HTMLButtonElement>('[data-blend-mode]').forEach((option) => {
      option.setAttribute('aria-selected', String(option.dataset.blendMode === blendMode));
    });
    opacityInput.value = String(Math.round(opacity * 100));
    opacityOutput.value = `${Math.round(opacity * 100)}%`;
    blurInput.value = String(blur);
    blurOutput.value = `${blur}px`;
    halftoneInput.value = String(halftone);
    halftoneOutput.value = `${halftone}%`;
    saturationInput.value = String(Math.round(saturation * 100));
    saturationOutput.value = `${Math.round(saturation * 100)}%`;
    posterizeInput.value = String(Math.round(posterize));
    posterizeOutput.value = `${Math.round(posterize)}%`;
    brightnessInput.value = String(Math.round(brightness * 100));
    brightnessOutput.value = `${Math.round(brightness * 100)}%`;
    contrastInput.value = String(Math.round(contrast * 100));
    contrastOutput.value = `${Math.round(contrast * 100)}%`;
    grayscaleInput.value = String(Math.round(grayscale * 100));
    grayscaleOutput.value = `${Math.round(grayscale * 100)}%`;
    invertInput.value = String(Math.round(invert * 100));
    invertOutput.value = `${Math.round(invert * 100)}%`;
    sepiaInput.value = String(Math.round(sepia * 100));
    sepiaOutput.value = `${Math.round(sepia * 100)}%`;
    hueInput.value = String(hueRotate);
    hueOutput.value = `${hueRotate}°`;
    duotoneInput.value = duotone;
    noiseInput.value = String(noise);
    noiseOutput.value = `${noise}%`;
    scanlineInput.value = String(scanline);
    scanlineOutput.value = `${scanline}%`;
    edgeInput.value = String(Math.round(edge));
    edgeOutput.value = `${Math.round(edge)}%`;
    distortionInput.value = String(Math.round(distortion));
    distortionOutput.value = `${Math.round(distortion)}%`;
    outlineInput.value = String(outlineWidth);
    outlineOutput.value = `${outlineWidth}px`;
    outlineColorInput.value = outlineColor;
    shadowXInput.value = String(shadowX);
    shadowXOutput.value = `${shadowX}px`;
    shadowYInput.value = String(shadowY);
    shadowYOutput.value = `${shadowY}px`;
    shadowBlurInput.value = String(shadowBlur);
    shadowBlurOutput.value = `${shadowBlur}px`;
    shadowColorInput.value = shadowColor;
    shadowOpacityInput.value = String(Math.round(shadowOpacity * 100));
    shadowOpacityOutput.value = `${Math.round(shadowOpacity * 100)}%`;
    maskAngleInput.value = String(Math.round(maskAngle));
    maskAngleOutput.value = `${Math.round(maskAngle)}°`;
    maskStrengthInput.value = String(Math.round(maskStrength));
    maskStrengthOutput.value = `${Math.round(maskStrength)}%`;
    const hasImage = layer.images.length > 0;
    replaceButton.disabled = !hasImage;
    restoreAssetButton.disabled = !hasImage || !layer.values.assetName;
    assetName.textContent = hasImage
      ? (layer.values.assetName ? `本地素材：${layer.values.assetName}` : `原素材：${layer.images[0]?.dataset.layoutOriginalSrc ?? ''}`)
      : '当前图层没有可替换图片';
    updateEffectWorkflowControls();
  };

  function selectLayer(key: string, userIntent = false, additive = false) {
    if (!layers.has(key)) return;
    selectedGuideId = null;
    selectedGroupId = null;
    if (additive) {
      if (selectedKeys.has(key) && selectedKeys.size > 1) selectedKeys.delete(key);
      else selectedKeys.add(key);
      selectedKey = selectedKeys.has(key) ? key : Array.from(selectedKeys).at(-1);
    } else {
      selectedKey = key;
      selectedKeys = new Set([key]);
    }
    const target = layers.get(key);
    if (userIntent && !additive && formatBrushArmed && copiedEffects && target) {
      if (target.values.locked) {
        setStatus(`“${target.label}”已锁定，格式刷未应用`);
        updateEffectWorkflowControls();
      } else {
        applyEffectSnapshot(target, copiedEffects);
        formatBrushArmed = false;
        applyAll();
        recordHistory();
        persist(`格式刷已应用到“${target.label}”`);
        return;
      }
    }
    layers.forEach(applyLayer);
    renderLayerList();
    updateControls();
    updateSelection();
    setStatus(selectedKeys.size > 1 ? `已多选 ${selectedKeys.size} 个图层，可点击“组合所选”` : `已选择：${layers.get(key)?.label ?? key}`);
  }

  function selectGroup(groupKey: string, userIntent = false) {
    const group = groups.get(groupKey);
    if (!group) return;
    const memberKeys = group.memberKeys.filter((key) => layers.has(key));
    if (!memberKeys.length && !group.hostLayerKey) return;
    selectedGuideId = null;
    selectedGroupId = groupKey;
    selectedKeys = new Set(memberKeys);
    selectedKey = group.hostLayerKey && layers.has(group.hostLayerKey) ? group.hostLayerKey : memberKeys[0];
    layers.forEach(applyLayer);
    renderLayerList();
    updateControls();
    updateSelection();
    if (userIntent) setStatus(`已选择组合：${group.label}（${memberKeys.length} 个图层）`);
  }

  const commitSelection = (keys: Iterable<string>, message: string, primary?: string) => {
    const next = new Set(Array.from(keys).filter((key) => layers.has(key)));
    selectedGuideId = null; selectedGroupId = null; selectedKeys = next;
    selectedKey = primary && next.has(primary) ? primary : Array.from(next).at(-1);
    layers.forEach(applyLayer); renderLayerList(); updateControls(); updateSelection(); setStatus(message);
  };
  const selectableLayerKeys = () => Array.from(layers.values()).filter((layer) => !layer.values.hidden).sort((a, b) => b.values.z - a.values.z).map((layer) => layer.key);
  const layerSelectionClass = (layer: LayoutLayer) => isEditableTextLayer(layer) ? 'text' : layer.images.length ? 'image' : layer.kind;
  const clearSelection = () => commitSelection([], '已清空选择');
  selectAllButton.addEventListener('click', () => { const keys = selectableLayerKeys(); commitSelection(keys, `已选择全部 ${keys.length} 个可见图层`); });
  selectSameButton.addEventListener('click', () => {
    const reference = getSelected(); if (!reference) return;
    const type = layerSelectionClass(reference); const keys = Array.from(layers.values()).filter((layer) => !layer.values.hidden && layerSelectionClass(layer) === type).map((layer) => layer.key);
    commitSelection(keys, `已选择 ${keys.length} 个同类图层`);
  });
  selectChildrenButton.addEventListener('click', () => {
    const containerId = selectedGroupId ?? getSelected()?.values.parentId ?? (getSelected()?.kind === 'frame' ? Array.from(groups).find(([, group]) => group.hostLayerKey === selectedKey)?.[0] : undefined);
    const container = containerId ? groups.get(containerId) : undefined; if (!container) return setStatus('当前选择没有可选子级');
    const keys = container.memberKeys.filter((key) => layers.has(key)); commitSelection(keys, `已选择“${container.label}”的 ${keys.length} 个子级`);
  });
  invertSelectionButton.addEventListener('click', () => { const keys = selectableLayerKeys().filter((key) => !selectedKeys.has(key)); commitSelection(keys, `已反选 ${keys.length} 个图层`); });
  clearSelectionButton.addEventListener('click', clearSelection);

  const applyAll = () => {
    applyContainerLayouts();
    layers.forEach(applyLayer);
    renderLayerList();
    updateControls();
    updateSelection();
    renderManualGuides();
  };

  const mutateSelected = (mutator: (layer: LayoutLayer) => void, message: string, allowLocked = false) => {
    const selectedLayers = getSelectedLayers();
    const editableLayers = allowLocked ? selectedLayers : selectedLayers.filter((layer) => !layer.values.locked);
    if (!editableLayers.length) {
      if (selectedLayers.some((layer) => layer.values.locked)) {
        updateControls();
        setStatus('图层已锁定');
      }
      return;
    }
    editableLayers.forEach(mutator);
    const sourceComponent = selectedGroupId ? Array.from(components.values()).find((component) => component.sourceGroupId === selectedGroupId) : undefined;
    if (sourceComponent) {
      groups.forEach((instance) => {
        if (instance.instanceOf !== sourceComponent.id) return;
        instance.memberKeys.forEach((key) => {
          const target = layers.get(key); const source = target?.sourceKey ? layers.get(target.sourceKey) : undefined;
          if (target && source) target.values = normalizeValues(target.defaults, { ...cloneValues(source.values), x: target.values.x, y: target.values.y, z: target.values.z, label: target.values.label });
        });
      });
    }
    applyAll();
    recordHistory();
    persist(message);
  };

  const loadSaved = () => {
    try {
      const scopedRaw = localStorage.getItem(storageKey);
      const raw = scopedRaw ?? localStorage.getItem(previousScopedStorageKey) ?? (scopeId === 'about-kayu' ? localStorage.getItem(legacyStorageKey) : null);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<LayoutDocument>;
      if ((saved.version !== 1 && saved.version !== 2 && saved.version !== 3 && saved.version !== 4 && saved.version !== 5 && saved.version !== 6 && saved.version !== 7 && saved.version !== 8 && saved.version !== 9) || !saved.layers) return;
      const savedVersion = saved.version;
      breakpointStates = structuredClone(saved.breakpoints ?? {});
      const sourceLayers = saved.breakpoints?.[breakpoint]?.layers ?? saved.layers;
      const migratedLayers = Object.fromEntries(Object.entries(sourceLayers).map(([key, values]) => [
        key,
        migrateStoredValues(values as StoredLayoutValues, savedVersion, layers.get(key)?.defaults),
      ])) as Record<string, LayoutValues>;
      restoreCustomLayers(saved.customLayers ?? {}, migratedLayers);
      Object.entries(migratedLayers).forEach(([key, values]) => {
        const layer = layers.get(key);
        if (!layer) return;
        layer.values = normalizeValues(layer.defaults, values);
        layer.label = layer.values.label || layer.label;
      });
      Object.entries(saved.groups ?? {}).forEach(([key, group]) => {
        if (!group) return;
        const memberKeys = group.memberKeys.filter((memberKey) => layers.has(memberKey));
        const authoredGroup = groups.get(key);
        const restored = authoredGroup
          ? { ...group, kind: authoredGroup.kind, hostLayerKey: authoredGroup.hostLayerKey, memberKeys }
          : { ...group, memberKeys };
        if (memberKeys.length > 1 || ((restored.kind ?? 'group') !== 'group' && (memberKeys.length || restored.hostLayerKey))) groups.set(key, restored);
      });
      manualGuides = (saved.guides ?? []).map((guide) => ({ ...guide }));
      components.clear(); Object.entries(saved.components ?? {}).forEach(([key, value]) => components.set(key, structuredClone(value)));
      variables.clear(); Object.entries(saved.variables ?? {}).forEach(([key, value]) => variables.set(key, structuredClone(value)));
      sharedStyles.clear(); Object.entries(saved.styles ?? {}).forEach(([key, value]) => sharedStyles.set(key, structuredClone(value)));
      variableModes = saved.variableModes?.length ? [...saved.variableModes] : ['Default'];
      activeVariableMode = saved.activeVariableMode && variableModes.includes(saved.activeVariableMode) ? saved.activeVariableMode : variableModes[0];
    } catch {
      setStatus('保存数据读取失败，已使用默认布局');
    }
  };

  const openAssetDb = () => new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('kayu-layout-lab', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('assets')) request.result.createObjectStore('assets', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  const writeAsset = async (key: string, file: File) => {
    const db = await openAssetDb();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('assets', 'readwrite');
      transaction.objectStore('assets').put({ id: `${assetPrefix}${key}`, blob: file, name: file.name, type: file.type, size: file.size });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  };

  const readAsset = async (key: string) => {
    const db = await openAssetDb();
    const result = await new Promise<{ blob: Blob; name: string } | undefined>((resolve, reject) => {
      const request = db.transaction('assets', 'readonly').objectStore('assets').get(`${assetPrefix}${key}`);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return result;
  };

  const deleteAsset = async (key: string) => {
    const db = await openAssetDb();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('assets', 'readwrite');
      transaction.objectStore('assets').delete(`${assetPrefix}${key}`);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  };

  const applyAssetBlob = (layer: LayoutLayer, blob: Blob, name: string) => {
    layer.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    layer.objectUrls = layer.images.map((image) => {
      const url = URL.createObjectURL(blob);
      image.src = url;
      return url;
    });
    layer.values.assetName = name;
  };

  const restoreAssets = async () => {
    await Promise.all(Array.from(layers.values()).map(async (layer) => {
      if (!layer.images.length) return;
      try {
        const record = await readAsset(layer.key);
        if (record) applyAssetBlob(layer, record.blob, record.name);
      } catch {}
    }));
    updateControls();
  };

  const inputChange = (input: HTMLInputElement, property: 'x' | 'y' | 'z', message: string) => {
    input.addEventListener('input', () => {
      const layer = getSelected();
      if (!layer || (!selectedGroupId && layer.values.locked) || input.value === '') return;
      const value = Number(input.value);
      if (!Number.isFinite(value)) return;
      if (selectedGroupId) {
        const delta = value - layer.values[property];
        getSelectedLayers().filter((selectedLayer) => !selectedLayer.values.locked).forEach((selectedLayer) => {
          selectedLayer.values[property] += delta;
          applyLayer(selectedLayer);
        });
      } else {
        layer.values[property] = value;
        applyLayer(layer);
      }
      updateSelection();
    });
    input.addEventListener('change', () => {
      const value = Number(input.value);
      if (!Number.isFinite(value)) return updateControls();
      if (selectedGroupId) {
        applyAll();
        recordHistory();
        persist(message);
        return;
      }
      mutateSelected((layer) => { layer.values[property] = value; }, message);
    });
  };
  inputChange(xInput, 'x', 'X 坐标已保存');
  inputChange(yInput, 'y', 'Y 坐标已保存');
  inputChange(zInput, 'z', 'Z 图层顺序已保存');
  rotationInput.addEventListener('input', () => {
    const layer = getSelected();
    const value = Number(rotationInput.value);
    if (!layer || !Number.isFinite(value) || rotationInput.value === '') return;
    if (selectedGroupId) {
      const group = groups.get(selectedGroupId);
      if (!group) return;
      const previous = group.rotation ?? 0;
      applySelectionRotation(value - previous);
      group.rotation = value;
    } else if (!layer.values.locked) {
      layer.values.rotation = value;
      applyLayer(layer);
    }
    updateSelection();
  });
  rotationInput.addEventListener('change', () => {
    if (!Number.isFinite(Number(rotationInput.value))) return updateControls();
    applyAll();
    recordHistory();
    persist('旋转角度已保存');
  });
  const flipSelection = (axis: 'x' | 'y') => {
    const layer = getSelected();
    if (!layer) return;
    if (selectedGroupId) {
      applySelectionScale(axis === 'x' ? -1 : 1, axis === 'y' ? -1 : 1);
      applyAll();
      recordHistory();
      persist(axis === 'x' ? '组合已水平翻转' : '组合已垂直翻转');
      return;
    }
    mutateSelected((selectedLayer) => {
      if (axis === 'x') selectedLayer.values.flipX = !selectedLayer.values.flipX;
      else selectedLayer.values.flipY = !selectedLayer.values.flipY;
    }, axis === 'x' ? '图层已水平翻转' : '图层已垂直翻转');
  };
  flipXButton.addEventListener('click', () => flipSelection('x'));
  flipYButton.addEventListener('click', () => flipSelection('y'));
  const clampScale = (value: number) => Math.min(20, Math.max(.01, value));
  const applyPixelDimension = (layer: LayoutLayer, axis: 'width' | 'height', pixels: number) => {
    const base = axis === 'width' ? layer.baseWidth : layer.baseHeight;
    const scale = clampScale(pixels / Math.max(base, 1));
    if (layer.values.linked) {
      layer.values.scaleX = scale;
      layer.values.scaleY = scale;
    } else if (axis === 'width') {
      layer.values.scaleX = scale;
    } else {
      layer.values.scaleY = scale;
    }
  };
  const dimensionInput = (input: HTMLInputElement, axis: 'width' | 'height') => {
    input.addEventListener('input', () => {
      const layer = getSelected();
      if (!layer || (!selectedGroupId && layer.values.locked) || input.value === '') return;
      const pixels = Number(input.value);
      if (!Number.isFinite(pixels) || pixels <= 0) return;
      if (selectedGroupId) {
        const group = groups.get(selectedGroupId);
        const bounds = selectionRect();
        if (!group || !bounds) return;
        const current = (axis === 'width' ? bounds.width : bounds.height) / canvasScale;
        const factor = clampScale(pixels / Math.max(current, 1));
        const linked = group.linked ?? true;
        applySelectionScale(axis === 'width' || linked ? factor : 1, axis === 'height' || linked ? factor : 1);
        const updated = selectionRect();
        if (updated && linked) {
          const other = axis === 'width' ? heightInput : widthInput;
          other.value = String(Math.round((axis === 'width' ? updated.height : updated.width) / canvasScale * 100) / 100);
        }
        updateSelection();
        return;
      }
      applyPixelDimension(layer, axis, pixels);
      applyLayer(layer);
      if (layer.values.linked) {
        const other = axis === 'width' ? heightInput : widthInput;
        const otherPixels = axis === 'width'
          ? layer.baseHeight * layer.values.scaleY
          : layer.baseWidth * layer.values.scaleX;
        other.value = String(Math.round(otherPixels * 100) / 100);
      }
      updateSelection();
    });
    input.addEventListener('change', () => {
      const pixels = Number(input.value);
      if (!Number.isFinite(pixels) || pixels <= 0) return updateControls();
      if (selectedGroupId) {
        applyAll();
        recordHistory();
        persist(`组合${axis === 'width' ? '宽度' : '高度'}已保存`);
        return;
      }
      mutateSelected((layer) => applyPixelDimension(layer, axis, pixels), `${axis === 'width' ? '宽度' : '高度'}像素已保存`);
    });
  };
  dimensionInput(widthInput, 'width');
  dimensionInput(heightInput, 'height');
  linkSizeButton.addEventListener('click', () => {
    const layer = getSelected();
    if (!layer) return;
    if (selectedGroupId) {
      const group = groups.get(selectedGroupId);
      if (!group) return;
      group.linked = !(group.linked ?? true);
      updateControls();
      recordHistory();
      persist(group.linked ? '组合宽高比例已联锁' : '组合宽高尺寸已解锁');
      return;
    }
    const nextLinked = !layer.values.linked;
    mutateSelected((selectedLayer) => {
      selectedLayer.values.linked = nextLinked;
      if (nextLinked) selectedLayer.values.scaleY = selectedLayer.values.scaleX;
    }, nextLinked ? '宽高比例已联锁' : '宽高尺寸已解锁');
  });
  originInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.origin = originInput.value; }, '缩放锚点已保存'));

  const previewSelected = (mutator: (layer: LayoutLayer) => void) => {
    const selectedLayers = selectedGroupId ? getSelectedLayers() : [getSelected()].filter((layer): layer is LayoutLayer => Boolean(layer));
    const editableLayers = selectedLayers.filter((layer) => !layer.values.locked);
    if (!editableLayers.length) return;
    editableLayers.forEach((layer) => {
      mutator(layer);
      applyLayer(layer);
    });
    updateSelection();
  };

  textContentInput.addEventListener('input', () => previewSelected((layer) => { layer.values.textContent = textContentInput.value; }));
  textContentInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.textContent = textContentInput.value; }, '文字内容已保存'));
  fontFamilyInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.fontFamily = fontFamilyInput.value; }, '字体已保存'));
  fontSizeInput.addEventListener('input', () => {
    const value = Number(fontSizeInput.value);
    if (Number.isFinite(value)) previewSelected((layer) => { layer.values.fontSize = Math.min(600, Math.max(6, value)); });
  });
  fontSizeInput.addEventListener('change', () => {
    const value = Number(fontSizeInput.value);
    if (!Number.isFinite(value)) return updateControls();
    mutateSelected((layer) => { layer.values.fontSize = Math.min(600, Math.max(6, value)); }, '字号已保存');
  });
  let fontWeightPreviewPending = false;
  const commitFontWeight = () => {
    if (!fontWeightPreviewPending) return;
    fontWeightPreviewPending = false;
    const value = Number(fontWeightInput.value);
    if (!Number.isFinite(value)) return updateControls();
    mutateSelected((layer) => { layer.values.fontWeight = clamp(Math.round(value), 1, 1000); }, '字重已保存');
  };
  fontWeightInput.addEventListener('input', () => {
    const value = Number(fontWeightInput.value);
    if (Number.isFinite(value)) {
      fontWeightPreviewPending = true;
      previewSelected((layer) => { layer.values.fontWeight = clamp(Math.round(value), 1, 1000); });
    }
  });
  fontWeightInput.addEventListener('change', commitFontWeight);
  fontWeightInput.addEventListener('blur', commitFontWeight);
  fontWeightInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    commitFontWeight();
    fontWeightInput.blur();
  });
  textColorInput.addEventListener('input', () => previewSelected((layer) => { layer.values.color = textColorInput.value; }));
  textColorInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.color = textColorInput.value; }, '文字颜色已保存'));
  textStrokeWidthInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.outlineWidth = clamp(Number(textStrokeWidthInput.value) || 0, 0, 12); }, '文字轮廓已保存'));
  textStrokeColorInput.addEventListener('input', () => previewSelected((layer) => { layer.values.outlineColor = textStrokeColorInput.value; }));
  textStrokeColorInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.outlineColor = textStrokeColorInput.value; }, '文字轮廓颜色已保存'));
  lineHeightInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.lineHeight = clamp(Number(lineHeightInput.value) || 1, .5, 5); }, '行高已保存'));
  letterSpacingInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.letterSpacing = clamp(Number(letterSpacingInput.value) || 0, -50, 200); }, '字间距已保存'));
  textAlignInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.textAlign = textAlignInput.value; }, '文字对齐已保存'));
  textTransformInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.textTransform = textTransformInput.value; }, '大小写设置已保存'));

  imageFitInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.imageFit = imageFitInput.value; }, '图片填充方式已保存'));
  imagePositionXInput.addEventListener('input', () => previewSelected((layer) => { layer.values.imagePositionX = Number(imagePositionXInput.value); }));
  imagePositionXInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.imagePositionX = Number(imagePositionXInput.value); }, '图片焦点已保存'));
  imagePositionYInput.addEventListener('input', () => previewSelected((layer) => { layer.values.imagePositionY = Number(imagePositionYInput.value); }));
  imagePositionYInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.imagePositionY = Number(imagePositionYInput.value); }, '图片焦点已保存'));
  imageRadiusInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.imageRadius = clamp(Number(imageRadiusInput.value) || 0, 0, 999); }, '图片圆角已保存'));
  imageCenterButton.addEventListener('click', () => mutateSelected((layer) => { layer.values.imagePositionX = 50; layer.values.imagePositionY = 50; }, '图片焦点已居中'));

  shapeTypeInput.addEventListener('change', () => mutateSelected((layer) => {
    const shape = shapeTypeInput.value as LayoutValues['shape'];
    layer.values.shape = shape;
    const dimensions = customDimensions('shape', shape);
    layer.baseWidth = dimensions.width;
    layer.baseHeight = dimensions.height;
  }, '图形类型已保存'));
  shapeColorInput.addEventListener('input', () => previewSelected((layer) => { layer.values.color = shapeColorInput.value; }));
  shapeColorInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.color = shapeColorInput.value; }, '图形颜色已保存'));
  shapeFillTypeInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.shapeFillType = shapeFillTypeInput.value as LayoutValues['shapeFillType']; }, '图形填充已保存'));
  shapeColor2Input.addEventListener('input', () => previewSelected((layer) => { layer.values.shapeColor2 = shapeColor2Input.value; }));
  shapeColor2Input.addEventListener('change', () => mutateSelected((layer) => { layer.values.shapeColor2 = shapeColor2Input.value; }, '渐变颜色已保存'));
  shapeGradientAngleInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.shapeGradientAngle = clamp(Number(shapeGradientAngleInput.value) || 0, 0, 360); }, '渐变角度已保存'));
  shapeRadiusInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.shapeRadius = clamp(Number(shapeRadiusInput.value) || 0, 0, 999); }, '图形圆角已保存'));
  shapeBorderWidthInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.shapeBorderWidth = clamp(Number(shapeBorderWidthInput.value) || 0, 0, 40); }, '图形边框已保存'));
  shapeBorderColorInput.addEventListener('input', () => previewSelected((layer) => { layer.values.shapeBorderColor = shapeBorderColorInput.value; }));
  shapeBorderColorInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.shapeBorderColor = shapeBorderColorInput.value; }, '边框颜色已保存'));
  shapeBorderStyleInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.shapeBorderStyle = shapeBorderStyleInput.value; }, '边框样式已保存'));

  const closeBlendFlyout = () => {
    blendFlyout.hidden = true;
    blendModeInput.setAttribute('aria-expanded', 'false');
  };
  layerInlineProperties.addEventListener('pointerdown', (event) => event.stopPropagation());
  layerInlineProperties.addEventListener('dragstart', (event) => { event.preventDefault(); event.stopPropagation(); });
  blendModeInput.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = blendFlyout.hidden;
    blendFlyout.hidden = !willOpen;
    blendModeInput.setAttribute('aria-expanded', String(willOpen));
  });
  blendFlyout.querySelectorAll<HTMLButtonElement>('[data-blend-mode]').forEach((option) => {
    option.addEventListener('click', () => {
      const value = option.dataset.blendMode ?? 'normal';
      mutateSelected((layer) => { layer.values.blendMode = value; }, '混合模式已保存');
      closeBlendFlyout();
    });
  });
  document.addEventListener('pointerdown', (event) => {
    if (blendFlyout.hidden || !(event.target instanceof Node)) return;
    if (!blendFlyout.contains(event.target) && !blendModeInput.contains(event.target)) closeBlendFlyout();
  });
  const closeEffectMenu = () => {
    effectMenu.hidden = true;
    addEffectButton.setAttribute('aria-expanded', 'false');
  };
  addEffectButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = effectMenu.hidden;
    if (willOpen) {
      const triggerBounds = addEffectButton.getBoundingClientRect();
      const menuWidth = 196;
      effectMenu.style.left = `${Math.max(12, Math.min(triggerBounds.right - menuWidth, window.innerWidth - menuWidth - 12))}px`;
      effectMenu.style.top = 'auto';
      effectMenu.style.bottom = '12px';
    }
    effectMenu.hidden = !willOpen;
    addEffectButton.setAttribute('aria-expanded', String(willOpen));
  });
  effectMenu.querySelectorAll<HTMLButtonElement>('[data-adjustment-type]').forEach((item) => {
    item.addEventListener('click', () => {
      closeEffectMenu();
      const type = item.dataset.adjustmentType as AdjustmentType | undefined;
      if (type) openAdjustmentDialog(type);
    });
  });
  document.addEventListener('pointerdown', (event) => {
    if (effectMenu.hidden || !(event.target instanceof Node)) return;
    if (!effectMenu.contains(event.target) && !addEffectButton.contains(event.target)) closeEffectMenu();
  });
  adjustmentAmountInput.addEventListener('input', () => { adjustmentAmountOutput.value = `${adjustmentAmountInput.value}%`; });
  adjustmentCancelButton.addEventListener('click', () => { pendingAdjustment = null; adjustmentDialog.close(); });
  adjustmentDialog.addEventListener('cancel', () => { pendingAdjustment = null; });
  adjustmentDialog.addEventListener('close', () => { pendingAdjustment = null; });
  adjustmentDialog.querySelector('form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!pendingAdjustment) return;
    const { type, editId } = pendingAdjustment;
    const definition = adjustmentDefinitions[type];
    const amount = clamp(Number(adjustmentAmountInput.value) || 0, 0, 100);
    const params = Object.fromEntries(Array.from(adjustmentParameters.querySelectorAll<HTMLInputElement>('[data-adjustment-param]')).map((input) => [input.dataset.adjustmentParam ?? '', input.type === 'color' ? input.value : Number(input.value)]));
    mutateSelected((layer) => {
      const current = editId ? layer.values.adjustments.find((item) => item.id === editId) : undefined;
      if (current) { current.amount = amount; current.params = params; }
      else layer.values.adjustments.push({ id: `adjustment-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, category: definition.category, enabled: true, amount, params });
    }, editId ? `已更新${definition.label}` : `已添加${definition.label}`);
    pendingAdjustment = null;
    adjustmentDialog.close();
  });
  duotoneInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.duotone = duotoneInput.value as LayoutValues['duotone']; }, '双色调已保存'));

  const bindEffectColor = (input: HTMLInputElement, setter: (layer: LayoutLayer, value: string) => void, message: string) => {
    input.addEventListener('input', () => previewSelected((layer) => setter(layer, input.value)));
    input.addEventListener('change', () => mutateSelected((layer) => setter(layer, input.value), message));
  };
  bindEffectColor(outlineColorInput, (layer, value) => { layer.values.outlineColor = value; }, '描边颜色已保存');
  bindEffectColor(shadowColorInput, (layer, value) => { layer.values.shadowColor = value; }, '阴影颜色已保存');

  const bindEffectRange = (
    input: HTMLInputElement,
    output: HTMLOutputElement,
    setter: (layer: LayoutLayer, value: number) => void,
    formatter: (value: number) => string,
    message: string,
  ) => {
    input.addEventListener('input', () => {
      const value = Number(input.value);
      output.value = formatter(value);
      previewSelected((layer) => setter(layer, value));
    });
    input.addEventListener('change', () => {
      const value = Number(input.value);
      mutateSelected((layer) => setter(layer, value), message);
    });
    output.dataset.inlineEditable = 'true';
    output.tabIndex = 0;
    output.title = '双击直接输入数值';
    const parameterLabel = output.parentElement?.childNodes[0]?.textContent?.trim() || '参数';
    output.setAttribute('aria-label', `${parameterLabel}，双击直接输入数值`);
    let inlineEditor: HTMLInputElement | null = null;
    const finishInlineEdit = (cancelled = false) => {
      const editor = inlineEditor;
      if (!editor) return;
      inlineEditor = null;
      output.dataset.editing = 'false';
      output.hidden = false;
      editor.remove();
      if (cancelled) {
        output.value = formatter(Number(input.value));
        output.focus();
        return;
      }
      const raw = Number.parseFloat(editor.value.replace(',', '.'));
      if (!Number.isFinite(raw)) {
        output.value = formatter(Number(input.value));
        setStatus('数值无效，已恢复原值');
        output.focus();
        return;
      }
      const min = Number(input.min);
      const max = Number(input.max);
      const step = Number(input.step) > 0 ? Number(input.step) : 1;
      const precision = (String(step).split('.')[1] ?? '').length;
      const clamped = clamp(raw, min, max);
      const snapped = Number((Math.round((clamped - min) / step) * step + min).toFixed(precision));
      const previous = Number(input.value);
      input.value = String(snapped);
      output.value = formatter(snapped);
      if (snapped !== previous) mutateSelected((layer) => setter(layer, snapped), message);
      output.focus();
    };
    const beginInlineEdit = (event?: Event) => {
      if (input.disabled || inlineEditor) return;
      event?.preventDefault();
      event?.stopPropagation();
      const editor = document.createElement('input');
      editor.type = 'text';
      editor.inputMode = 'decimal';
      editor.className = 'layout-lab__inline-number';
      editor.value = String(Number(input.value));
      editor.setAttribute('aria-label', `${parameterLabel}数值`);
      editor.title = `允许范围 ${input.min}–${input.max}`;
      inlineEditor = editor;
      output.dataset.editing = 'true';
      output.hidden = true;
      output.after(editor);
      editor.addEventListener('keydown', (keyboardEvent) => {
        if (keyboardEvent.key === 'Enter') {
          keyboardEvent.preventDefault();
          finishInlineEdit();
        } else if (keyboardEvent.key === 'Escape') {
          keyboardEvent.preventDefault();
          finishInlineEdit(true);
        }
      });
      editor.addEventListener('blur', () => finishInlineEdit());
      editor.focus();
      editor.select();
    };
    output.addEventListener('dblclick', beginInlineEdit);
    output.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === 'F2') {
        beginInlineEdit(event);
      }
    });
  };
  bindEffectRange(opacityInput, opacityOutput, (layer, value) => { layer.values.opacity = value / 100; }, (value) => `${value}%`, '不透明度已保存');
  bindEffectRange(blurInput, blurOutput, (layer, value) => { layer.values.blur = value; }, (value) => `${value}px`, '模糊效果已保存');
  bindEffectRange(halftoneInput, halftoneOutput, (layer, value) => { layer.values.halftone = value; }, (value) => `${value}%`, '半色调效果已保存');
  bindEffectRange(saturationInput, saturationOutput, (layer, value) => { layer.values.saturation = value / 100; }, (value) => `${value}%`, '饱和度已保存');
  bindEffectRange(brightnessInput, brightnessOutput, (layer, value) => { layer.values.brightness = value / 100; }, (value) => `${value}%`, '亮度已保存');
  bindEffectRange(contrastInput, contrastOutput, (layer, value) => { layer.values.contrast = value / 100; }, (value) => `${value}%`, '对比度已保存');
  bindEffectRange(grayscaleInput, grayscaleOutput, (layer, value) => { layer.values.grayscale = value / 100; }, (value) => `${value}%`, '灰度已保存');
  bindEffectRange(invertInput, invertOutput, (layer, value) => { layer.values.invert = value / 100; }, (value) => `${value}%`, '反相已保存');
  bindEffectRange(sepiaInput, sepiaOutput, (layer, value) => { layer.values.sepia = value / 100; }, (value) => `${value}%`, '褐色效果已保存');
  bindEffectRange(hueInput, hueOutput, (layer, value) => { layer.values.hueRotate = value; }, (value) => `${value}°`, '色相旋转已保存');
  bindEffectRange(posterizeInput, posterizeOutput, (layer, value) => { layer.values.posterize = value; }, (value) => `${value}%`, '色调分离已保存');
  bindEffectRange(noiseInput, noiseOutput, (layer, value) => { layer.values.noise = value; }, (value) => `${value}%`, '噪点已保存');
  bindEffectRange(scanlineInput, scanlineOutput, (layer, value) => { layer.values.scanline = value; }, (value) => `${value}%`, '扫描线已保存');
  bindEffectRange(edgeInput, edgeOutput, (layer, value) => { layer.values.edge = value; }, (value) => `${value}%`, '边缘处理已保存');
  bindEffectRange(distortionInput, distortionOutput, (layer, value) => { layer.values.distortion = value; }, (value) => `${value}%`, '波浪扭曲已保存');
  bindEffectRange(outlineInput, outlineOutput, (layer, value) => { layer.values.outlineWidth = value; }, (value) => `${value}px`, '描边已保存');
  bindEffectRange(shadowXInput, shadowXOutput, (layer, value) => { layer.values.shadowX = value; }, (value) => `${value}px`, '阴影 X 已保存');
  bindEffectRange(shadowYInput, shadowYOutput, (layer, value) => { layer.values.shadowY = value; }, (value) => `${value}px`, '阴影 Y 已保存');
  bindEffectRange(shadowBlurInput, shadowBlurOutput, (layer, value) => { layer.values.shadowBlur = value; }, (value) => `${value}px`, '阴影模糊已保存');
  bindEffectRange(shadowOpacityInput, shadowOpacityOutput, (layer, value) => { layer.values.shadowOpacity = value / 100; }, (value) => `${value}%`, '阴影不透明度已保存');
  bindEffectRange(maskAngleInput, maskAngleOutput, (layer, value) => { layer.values.maskAngle = value; }, (value) => `${value}°`, '渐隐角度已保存');
  bindEffectRange(maskStrengthInput, maskStrengthOutput, (layer, value) => { layer.values.maskStrength = value; }, (value) => `${value}%`, '渐隐强度已保存');

  presetInput.addEventListener('change', updateEffectWorkflowControls);
  savePresetButton.addEventListener('click', () => {
    const layer = getSelected();
    const name = presetNameInput.value.trim();
    if (!layer) return;
    if (!name) {
      presetNameInput.focus();
      setStatus('请先输入预设名称');
      return;
    }
    const overwritten = Boolean(effectPresets[name]);
    effectPresets[name] = captureEffects(layer.values);
    persistEffectPresets();
    renderEffectPresets(`custom:${name}`);
    presetNameInput.value = '';
    updateEffectWorkflowControls();
    setStatus(overwritten ? `预设“${name}”已更新` : `预设“${name}”已保存`);
  });
  presetNameInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    savePresetButton.click();
  });
  applyPresetButton.addEventListener('click', () => {
    const preset = selectedEffectPreset();
    if (!preset) return;
    mutateSelected((layer) => applyEffectSnapshot(layer, preset.effects), `预设“${preset.name}”已应用`);
  });
  deletePresetButton.addEventListener('click', () => {
    const name = presetInput.value.replace(/^custom:/, '');
    if (!name || !effectPresets[name] || !confirm(`删除特效预设“${name}”？`)) return;
    delete effectPresets[name];
    persistEffectPresets();
    renderEffectPresets();
    updateEffectWorkflowControls();
    setStatus(`预设“${name}”已删除`);
  });
  copyEffectsButton.addEventListener('click', () => {
    formatBrushArmed = false;
    copyCurrentEffects();
  });
  pasteEffectsButton.addEventListener('click', () => {
    if (!copiedEffects) return;
    const source = copiedEffectsLabel;
    mutateSelected((layer) => applyEffectSnapshot(layer, copiedEffects as EffectSnapshot), `已粘贴“${source}”的特效`);
  });
  formatBrushButton.addEventListener('click', () => {
    if (formatBrushArmed) {
      formatBrushArmed = false;
      updateEffectWorkflowControls();
      setStatus('格式刷已取消');
      return;
    }
    if (!copiedEffects && !copyCurrentEffects()) return;
    formatBrushArmed = true;
    updateEffectWorkflowControls();
    setStatus('格式刷已启用，请选择一个目标图层');
  });
  clearEffectsButton.addEventListener('click', () => {
    mutateSelected((layer) => { applyEffects(layer.values, captureEffects(layer.defaults)); layer.values.adjustments = []; }, '当前图层的全部特效已清除');
  });

  lockButton.addEventListener('click', () => mutateSelected((layer) => { layer.values.locked = !layer.values.locked; }, '锁定状态已保存', true));
  hideButton.addEventListener('click', () => mutateSelected((layer) => { layer.values.hidden = !layer.values.hidden; }, '显示状态已保存', true));
  frontButton.addEventListener('click', () => mutateSelected((layer) => { layer.values.z += 1; }, '图层已上移'));
  backButton.addEventListener('click', () => mutateSelected((layer) => { layer.values.z -= 1; }, '图层已下移'));

  const commitMultiLayerTransform = (message: string) => {
    applyAll();
    recordHistory();
    persist(message);
  };
  const alignSelection = (mode: 'left' | 'h-center' | 'right' | 'top' | 'v-center' | 'bottom') => {
    const selectedLayers = getTransformLayers().filter((layer) => !layer.values.locked);
    const selectionBounds = selectionRect(selectedLayers);
    const canvasBounds = layoutScope.getBoundingClientRect();
    const bounds = selectedLayers.length === 1
      ? { left: canvasBounds.left, top: canvasBounds.top, width: canvasBounds.width, height: canvasBounds.height }
      : selectionBounds;
    if (!bounds || !selectedLayers.length) return;
    selectedLayers.forEach((layer) => {
      const rect = unionRect(layer.elements);
      if (!rect) return;
      let dx = 0;
      let dy = 0;
      if (mode === 'left') dx = bounds.left - rect.left;
      if (mode === 'h-center') dx = bounds.left + bounds.width / 2 - (rect.left + rect.width / 2);
      if (mode === 'right') dx = bounds.left + bounds.width - (rect.left + rect.width);
      if (mode === 'top') dy = bounds.top - rect.top;
      if (mode === 'v-center') dy = bounds.top + bounds.height / 2 - (rect.top + rect.height / 2);
      if (mode === 'bottom') dy = bounds.top + bounds.height - (rect.top + rect.height);
      layer.values.x += dx / canvasScale;
      layer.values.y += dy / canvasScale;
      applyLayer(layer);
    });
    commitMultiLayerTransform('图层对齐已保存');
  };
  const distributeSelection = (axis: 'horizontal' | 'vertical') => {
    const selectedLayers = getTransformLayers().filter((layer) => !layer.values.locked);
    if (selectedLayers.length < 3) return;
    const entries = selectedLayers.map((layer) => ({ layer, rect: unionRect(layer.elements) }))
      .filter((entry): entry is { layer: LayoutLayer; rect: NonNullable<ReturnType<typeof unionRect>> } => Boolean(entry.rect))
      .sort((a, b) => axis === 'horizontal' ? a.rect.left - b.rect.left : a.rect.top - b.rect.top);
    if (entries.length < 3) return;
    const first = entries[0].rect;
    const last = entries.at(-1)?.rect as NonNullable<ReturnType<typeof unionRect>>;
    const spanStart = axis === 'horizontal' ? first.left : first.top;
    const spanEnd = axis === 'horizontal' ? last.left + last.width : last.top + last.height;
    const occupied = entries.reduce((total, entry) => total + (axis === 'horizontal' ? entry.rect.width : entry.rect.height), 0);
    const gap = (spanEnd - spanStart - occupied) / (entries.length - 1);
    let cursor = spanStart;
    entries.forEach((entry, index) => {
      if (index > 0 && index < entries.length - 1) {
        const current = axis === 'horizontal' ? entry.rect.left : entry.rect.top;
        const delta = cursor - current;
        if (axis === 'horizontal') entry.layer.values.x += delta / canvasScale;
        else entry.layer.values.y += delta / canvasScale;
        applyLayer(entry.layer);
      }
      cursor += (axis === 'horizontal' ? entry.rect.width : entry.rect.height) + gap;
    });
    commitMultiLayerTransform(axis === 'horizontal' ? '图层已水平等距分布' : '图层已垂直等距分布');
  };
  alignLeftButton.addEventListener('click', () => alignSelection('left'));
  alignHCenterButton.addEventListener('click', () => alignSelection('h-center'));
  alignRightButton.addEventListener('click', () => alignSelection('right'));
  alignTopButton.addEventListener('click', () => alignSelection('top'));
  alignVCenterButton.addEventListener('click', () => alignSelection('v-center'));
  alignBottomButton.addEventListener('click', () => alignSelection('bottom'));
  distributeHButton.addEventListener('click', () => distributeSelection('horizontal'));
  distributeVButton.addEventListener('click', () => distributeSelection('vertical'));

  groupButton.addEventListener('click', () => {
    const memberKeys = Array.from(selectedKeys).filter((key) => layers.has(key));
    if (memberKeys.length < 2) return setStatus('请先按住 Ctrl / ⌘ 选择至少两个图层');
    Array.from(groups).forEach(([groupKey, group]) => {
      group.memberKeys = group.memberKeys.filter((key) => !selectedKeys.has(key));
      if (group.memberKeys.length < 2) groups.delete(groupKey);
    });
    const groupKey = `group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const label = `组合 ${String(groups.size + 1).padStart(2, '0')}`;
    groups.set(groupKey, { label, memberKeys, rotation: 0, linked: true });
    selectedGroupId = groupKey;
    selectedKeys = new Set(memberKeys);
    selectedKey = memberKeys[0];
    applyAll();
    recordHistory();
    persist(`已创建“${label}”`);
  });

  ungroupButton.addEventListener('click', () => {
    if (!selectedGroupId) return;
    const group = groups.get(selectedGroupId);
    if (!group) return;
    const label = group.label;
    const firstKey = group.memberKeys.find((key) => layers.has(key));
    group.memberKeys.forEach((key) => { const layer = layers.get(key); if (layer?.values.parentId === selectedGroupId) delete layer.values.parentId; });
    if (group.hostLayerKey) {
      const host = layers.get(group.hostLayerKey);
      host?.objectUrls.forEach((url) => URL.revokeObjectURL(url)); host?.elements.forEach((element) => element.remove()); layers.delete(group.hostLayerKey);
    }
    groups.delete(selectedGroupId);
    selectedGroupId = null;
    selectedKey = firstKey;
    selectedKeys = new Set(firstKey ? [firstKey] : []);
    applyAll();
    recordHistory();
    persist(`已取消“${label}”的组合`);
  });

  const createStructuralContainer = (kind: 'frame' | 'section') => {
    const memberKeys = Array.from(selectedKeys).filter((key) => layers.has(key));
    if (!memberKeys.length) return setStatus('请先选择至少一个图层');
    const members = memberKeys.map((key) => layers.get(key) as LayoutLayer);
    const bounds = selectionRect(members);
    const containerId = `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const label = `${kind === 'frame' ? 'Frame' : 'Section'} ${String(groups.size + 1).padStart(2, '0')}`;
    const host = createCustomLayer('frame', { label, values: {
      x: bounds ? (bounds.left - canvasX) / canvasScale - 16 : innerWidth * .3,
      y: bounds ? (bounds.top - canvasY) / canvasScale - 16 : innerHeight * .25,
      z: Math.max(0, ...members.map((member) => member.values.z)) - 1,
    } });
    if (!host) return;
    host.baseWidth = bounds ? bounds.width / canvasScale + 32 : 480;
    host.baseHeight = bounds ? bounds.height / canvasScale + 32 : 320;
    host.elements.forEach((element) => { element.style.width = `${host.baseWidth}px`; element.style.height = `${host.baseHeight}px`; element.dataset.layoutContainerKind = kind; });
    members.forEach((member) => { member.values.parentId = containerId; });
    groups.forEach((container) => { container.memberKeys = container.memberKeys.filter((key) => !memberKeys.includes(key)); });
    groups.set(containerId, { label, kind, hostLayerKey: host.key, memberKeys, rotation: 0, linked: true, clipContent: false, background: '#fffaf4', radius: 0, layout: defaultContainerLayout() });
    selectedGroupId = containerId; selectedKey = host.key; selectedKeys = new Set(memberKeys);
    applyAll(); recordHistory(); persist(`${label} 已创建`);
  };
  createFrameButton.addEventListener('click', () => createStructuralContainer('frame'));
  createSectionButton.addEventListener('click', () => createStructuralContainer('section'));
  moveOutButton.addEventListener('click', () => {
    const selectedContainerRecord = selectedGroupId ? groups.get(selectedGroupId) : undefined;
    if (selectedGroupId && selectedContainerRecord?.parentId) {
      const hostKey = selectedContainerRecord.hostLayerKey;
      const parent = groups.get(selectedContainerRecord.parentId);
      if (parent && hostKey) parent.memberKeys = parent.memberKeys.filter((key) => key !== hostKey);
      if (hostKey) { const hostLayer = layers.get(hostKey); if (hostLayer) delete hostLayer.values.parentId; }
      delete selectedContainerRecord.parentId;
      applyAll(); recordHistory(); persist('容器已移出上级容器'); return;
    }
    const targets = selectedGroupId ? (groups.get(selectedGroupId)?.memberKeys ?? []) : Array.from(selectedKeys);
    targets.forEach((key) => { const layer = layers.get(key); if (layer) delete layer.values.parentId; });
    groups.forEach((container) => { container.memberKeys = container.memberKeys.filter((key) => !targets.includes(key)); });
    selectedGroupId = null; applyAll(); recordHistory(); persist('图层已移出容器');
  });

  const updateSelectedContainer = (mutator: (container: LayerGroupRecord) => void, message: string) => {
    const container = selectedContainer(); if (!container || (container.kind ?? 'group') === 'group') return;
    mutator(container); applyAll(); recordHistory(); persist(message);
  };
  autoDirectionInput.addEventListener('change', () => updateSelectedContainer((container) => { (container.layout ??= defaultContainerLayout()).direction = autoDirectionInput.value as 'none' | 'horizontal' | 'vertical'; }, '自动布局方向已保存'));
  autoWrapInput.addEventListener('change', () => updateSelectedContainer((container) => { (container.layout ??= defaultContainerLayout()).wrap = autoWrapInput.value === 'true'; }, '自动换行已保存'));
  autoGapInput.addEventListener('change', () => updateSelectedContainer((container) => { const layout = container.layout ??= defaultContainerLayout(); layout.gap = Math.max(0, Number(autoGapInput.value) || 0); layout.rowGap = layout.gap; layout.columnGap = layout.gap; }, '自动布局间距已保存'));
  autoJustifyInput.addEventListener('change', () => updateSelectedContainer((container) => { (container.layout ??= defaultContainerLayout()).justify = autoJustifyInput.value as NonNullable<LayerGroupRecord['layout']>['justify']; }, '主轴对齐已保存'));
  autoAlignInput.addEventListener('change', () => updateSelectedContainer((container) => { (container.layout ??= defaultContainerLayout()).align = autoAlignInput.value as NonNullable<LayerGroupRecord['layout']>['align']; }, '交叉轴对齐已保存'));
  clipContentInput.addEventListener('change', () => updateSelectedContainer((container) => { container.clipContent = clipContentInput.value === 'true'; }, '裁切内容设置已保存'));
  const paddingControls: Array<[HTMLInputElement, 'paddingTop' | 'paddingRight' | 'paddingBottom' | 'paddingLeft']> = [[paddingTopInput, 'paddingTop'], [paddingRightInput, 'paddingRight'], [paddingBottomInput, 'paddingBottom'], [paddingLeftInput, 'paddingLeft']];
  paddingControls.forEach(([input, property]) => input.addEventListener('change', () => updateSelectedContainer((container) => { (container.layout ??= defaultContainerLayout())[property] = Math.max(0, Number(input.value) || 0); }, '容器内边距已保存')));
  containerBackgroundInput.addEventListener('input', () => updateSelectedContainer((container) => { container.background = containerBackgroundInput.value; }, '容器背景已保存'));
  containerRadiusInput.addEventListener('change', () => updateSelectedContainer((container) => { container.radius = Math.max(0, Number(containerRadiusInput.value) || 0); }, '容器圆角已保存'));

  const bindLayerField = <K extends keyof LayoutValues>(input: HTMLSelectElement, property: K, fallback: LayoutValues[K], message: string) => {
    input.addEventListener('change', () => mutateSelected((layer) => { layer.values[property] = (input.value || fallback) as LayoutValues[K]; }, message, true));
  };
  bindLayerField(constraintXInput, 'constraintHorizontal', 'left', '水平约束已保存');
  bindLayerField(constraintYInput, 'constraintVertical', 'top', '垂直约束已保存');
  bindLayerField(positionModeInput, 'positionMode', 'flow', '定位方式已保存');
  bindLayerField(widthModeInput, 'widthMode', 'fixed', '宽度模式已保存');
  bindLayerField(heightModeInput, 'heightMode', 'fixed', '高度模式已保存');
  const numberLayerFields: Array<[HTMLInputElement, 'minWidth' | 'maxWidth' | 'minHeight' | 'maxHeight', string]> = [[minWidthInput, 'minWidth', '最小宽度已保存'], [maxWidthInput, 'maxWidth', '最大宽度已保存'], [minHeightInput, 'minHeight', '最小高度已保存'], [maxHeightInput, 'maxHeight', '最大高度已保存']];
  numberLayerFields.forEach(([input, property, message]) => input.addEventListener('change', () => mutateSelected((layer) => { layer.values[property] = Math.max(0, Number(input.value) || 0); }, message, true)));

  const snapshotMembers = (memberKeys: string[]) => Object.fromEntries(memberKeys.map((key) => [key, cloneValues(layers.get(key)?.values ?? {} as LayoutValues)]));
  createComponentButton.addEventListener('click', () => {
    let containerId = selectedGroupId;
    if (!containerId) {
      const keys = Array.from(selectedKeys).filter((key) => layers.has(key));
      if (!keys.length) return;
      containerId = `component-frame-${Date.now()}`;
      groups.set(containerId, { label: `组件 ${components.size + 1}`, kind: 'frame', memberKeys: keys, layout: defaultContainerLayout(), background: '#fffaf4', radius: 0 });
    }
    const container = groups.get(containerId); if (!container) return;
    const id = `component-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const variantId = `variant-${Date.now()}`;
    const component: ComponentDefinition = { id, name: container.label, memberKeys: [...container.memberKeys], sourceGroupId: containerId, defaultVariantId: variantId, variants: { [variantId]: { id: variantId, name: 'Default', layers: snapshotMembers(container.memberKeys) } } };
    components.set(id, component); container.componentId = id;
    renderDesignSystemControls(); componentInput.value = id; renderDesignSystemControls();
    applyAll(); recordHistory(); persist(`组件“${component.name}”已创建`);
  });
  componentInput.addEventListener('change', renderDesignSystemControls);
  addVariantButton.addEventListener('click', () => {
    const component = components.get(componentInput.value); if (!component) return setStatus('请先选择组件');
    const name = variantNameInput.value.trim() || `Variant ${Object.keys(component.variants).length + 1}`;
    const id = `variant-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    component.variants[id] = { id, name, layers: snapshotMembers(component.memberKeys) };
    variantNameInput.value = ''; renderDesignSystemControls(); variantInput.value = id; recordHistory(); persist(`变体“${name}”已保存`);
  });
  variantInput.addEventListener('change', () => {
    const component = components.get(componentInput.value); const variant = component?.variants[variantInput.value]; if (!component || !variant) return;
    const selectedContainerRecord = selectedGroupId ? groups.get(selectedGroupId) : undefined;
    if (selectedContainerRecord?.instanceOf === component.id) {
      selectedContainerRecord.memberKeys.forEach((key) => {
        const target = layers.get(key); const sourceValues = target?.sourceKey ? variant.layers[target.sourceKey] : undefined;
        if (!target || !sourceValues) return;
        const placement = { x: target.values.x, y: target.values.y, z: target.values.z, label: target.values.label };
        target.values = normalizeValues(target.defaults, { ...cloneValues(sourceValues), ...placement });
      });
    } else applySnapshot(variant.layers);
    if (selectedContainerRecord) selectedContainerRecord.variantId = variant.id;
    applyAll(); recordHistory(); persist(`已切换变体“${variant.name}”`);
  });
  createInstanceButton.addEventListener('click', async () => {
    const component = components.get(componentInput.value) ?? components.values().next().value as ComponentDefinition | undefined;
    if (!component) return setStatus('尚未创建组件');
    const before = new Set(layers.keys()); await duplicateLayerSet(component.memberKeys);
    const duplicates = Array.from(layers.keys()).filter((key) => !before.has(key));
    const groupId = selectedGroupId ?? `instance-${Date.now()}`;
    const container = groups.get(groupId) ?? { label: `${component.name} 实例`, kind: 'frame' as const, memberKeys: duplicates, layout: defaultContainerLayout() };
    container.instanceOf = component.id; container.variantId = component.defaultVariantId; container.memberKeys = duplicates;
    groups.set(groupId, container); selectedGroupId = groupId; selectedKeys = new Set(duplicates); selectedKey = duplicates[0];
    applyAll(); recordHistory(); persist(`组件“${component.name}”的实例已创建`);
  });
  detachInstanceButton.addEventListener('click', () => updateSelectedContainer((container) => { delete container.instanceOf; delete container.variantId; }, '实例已脱离主组件'));
  deleteComponentButton.addEventListener('click', () => {
    const component = components.get(componentInput.value); if (!component) return;
    components.delete(component.id); groups.forEach((group) => { if (group.componentId === component.id) delete group.componentId; if (group.instanceOf === component.id) { delete group.instanceOf; delete group.variantId; } });
    renderDesignSystemControls(); updateControls(); recordHistory(); persist(`组件“${component.name}”已删除`);
  });

  addVariableModeButton.addEventListener('click', () => {
    const name = prompt('新变量模式名称', `Mode ${variableModes.length + 1}`)?.trim(); if (!name || variableModes.includes(name)) return;
    variableModes.push(name); variables.forEach((variable) => { variable.values[name] = variable.values[activeVariableMode] ?? variable.values.Default; });
    activeVariableMode = name; renderDesignSystemControls(); applyAll(); recordHistory(); persist(`变量模式“${name}”已创建`);
  });
  variableModeInput.addEventListener('change', () => { activeVariableMode = variableModeInput.value; applyAll(); recordHistory(); persist(`已切换变量模式“${activeVariableMode}”`); });
  addVariableButton.addEventListener('click', () => {
    const name = variableNameInput.value.trim(); if (!name) return setStatus('请输入变量名称');
    const id = `variable-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const type = variableTypeInput.value as LayoutVariableType;
    const variable: LayoutVariable = { id, name, type, values: Object.fromEntries(variableModes.map((mode) => [mode, coerceVariableValue(type, variableValueInput.value || (type === 'color' ? '#102939' : type === 'boolean' ? 'true' : '0'))])) };
    variables.set(id, variable); variableNameInput.value = ''; renderDesignSystemControls(); variableInput.value = id; recordHistory(); persist(`变量“${name}”已创建`);
  });
  variableInput.addEventListener('change', () => { const variable = variables.get(variableInput.value); if (!variable) return; variableTypeInput.value = variable.type; variableValueInput.value = String(resolveVariableValue(variable)); });
  variableValueInput.addEventListener('change', () => { const variable = variables.get(variableInput.value); if (!variable) return; variable.values[activeVariableMode] = coerceVariableValue(variable.type, variableValueInput.value); applyAll(); recordHistory(); persist(`变量“${variable.name}”已更新`); });
  bindVariableButton.addEventListener('click', () => { const variable = variables.get(variableInput.value); if (!variable) return setStatus('请先选择变量'); mutateSelected((layer) => { (layer.values.bindings ??= {})[variablePropertyInput.value] = variable.id; }, `已绑定变量“${variable.name}”`, true); });
  unbindVariableButton.addEventListener('click', () => mutateSelected((layer) => { if (layer.values.bindings) delete layer.values.bindings[variablePropertyInput.value]; }, '变量绑定已解除', true));
  deleteVariableButton.addEventListener('click', () => {
    const variable = variables.get(variableInput.value); if (!variable) return;
    variables.delete(variable.id); layers.forEach((layer) => { Object.entries(layer.values.bindings ?? {}).forEach(([property, id]) => { if (id === variable.id && layer.values.bindings) delete layer.values.bindings[property]; }); });
    renderDesignSystemControls(); recordHistory(); persist(`变量“${variable.name}”已删除`);
  });

  saveStyleButton.addEventListener('click', () => {
    const layer = getSelected(); const name = styleNameInput.value.trim(); if (!layer || !name) return setStatus('请选择图层并输入样式名称');
    const category: SharedStyle['category'] = isEditableTextLayer(layer) ? 'text' : layer.kind === 'shape' ? 'fill' : 'effect';
    const id = `style-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const values = category === 'text' ? { fontFamily: layer.values.fontFamily, fontSize: layer.values.fontSize, fontWeight: layer.values.fontWeight, lineHeight: layer.values.lineHeight, letterSpacing: layer.values.letterSpacing, color: layer.values.color }
      : category === 'fill' ? { color: layer.values.color, shapeFillType: layer.values.shapeFillType, shapeColor2: layer.values.shapeColor2, shapeRadius: layer.values.shapeRadius, shapeBorderWidth: layer.values.shapeBorderWidth, shapeBorderColor: layer.values.shapeBorderColor }
      : captureEffects(layer.values);
    sharedStyles.set(id, { id, name, category, values }); styleNameInput.value = ''; renderDesignSystemControls(); styleInput.value = id; recordHistory(); persist(`共享样式“${name}”已保存`);
  });
  applyStyleButton.addEventListener('click', () => { const style = sharedStyles.get(styleInput.value); if (!style) return setStatus('请先选择共享样式'); mutateSelected((layer) => Object.assign(layer.values, structuredClone(style.values)), `样式“${style.name}”已应用`, true); });
  deleteStyleButton.addEventListener('click', () => { const style = sharedStyles.get(styleInput.value); if (!style) return; sharedStyles.delete(style.id); renderDesignSystemControls(); recordHistory(); persist(`共享样式“${style.name}”已删除`); });
  copyTokensButton.addEventListener('click', async () => {
    const lines: string[] = [':root {'];
    variables.forEach((variable) => { const value = resolveVariableValue(variable); lines.push(`  --${variable.name.replace(/[^\w-]+/g, '-')}: ${String(value)}${variable.type === 'number' ? 'px' : ''};`); });
    lines.push('}'); const copied = await clipboardWrite(lines.join('\n')); setStatus(copied ? 'CSS Variables 已复制' : '无法写入剪贴板');
  });

  const finishCreate = (layer: LayoutLayer | null, message: string) => {
    if (!layer) return;
    selectedKey = layer.key;
    selectedKeys = new Set([layer.key]);
    selectedGroupId = null;
    applyAll();
    recordHistory();
    persist(message);
  };
  const duplicateLayerSet = async (sourceKeys: string[]) => {
    const sourceLayers = sourceKeys.map((key) => layers.get(key)).filter((layer): layer is LayoutLayer => Boolean(layer));
    if (!sourceLayers.length) return;
    const duplicates: LayoutLayer[] = [];
    for (const source of sourceLayers) {
      const label = `${source.label} 副本`;
      const values: StoredLayoutValues = {
        ...cloneValues(source.values),
        x: source.values.x + 24,
        y: source.values.y + 24,
        z: nextLayerZ(),
        label,
      };
      let duplicate: LayoutLayer | null = null;
      if (source.kind === 'text' || source.kind === 'shape' || source.kind === 'image') {
        duplicate = createCustomLayer(source.kind, { label, values });
        if (duplicate && source.kind === 'image') {
          duplicate.images.forEach((image, index) => {
            image.src = source.images[index]?.src ?? source.images[0]?.src ?? '';
          });
          try {
            const stored = await readAsset(source.key);
            if (stored) {
              const file = new File([stored.blob], stored.name, { type: stored.blob.type });
              applyAssetBlob(duplicate, file, stored.name);
              await writeAsset(duplicate.key, file);
            }
          } catch {}
        }
      } else {
        duplicate = createCloneLayer(source, { label, values });
        if (duplicate && source.images.length) {
          try {
            const stored = await readAsset(source.key);
            if (stored) {
              const file = new File([stored.blob], stored.name, { type: stored.blob.type });
              applyAssetBlob(duplicate, file, stored.name);
              await writeAsset(duplicate.key, file);
            }
          } catch {}
        }
      }
      if (duplicate) duplicates.push(duplicate);
      if (duplicate) duplicate.sourceKey = source.key;
    }
    if (!duplicates.length) return;
    selectedKeys = new Set(duplicates.map((layer) => layer.key));
    selectedKey = duplicates[0].key;
    selectedGroupId = null;
    if (duplicates.length > 1) {
      const groupKey = `group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const label = `副本组合 ${String(groups.size + 1).padStart(2, '0')}`;
      groups.set(groupKey, { label, memberKeys: duplicates.map((layer) => layer.key), rotation: 0, linked: true });
      selectedGroupId = groupKey;
    }
    applyAll();
    recordHistory();
    persist(`已创建 ${duplicates.length} 个图层副本`);
  };
  const copySelectedLayers = () => {
    layerClipboard = getTransformLayers().map((layer) => layer.key);
    updateControls();
    setStatus(layerClipboard.length ? `已复制 ${layerClipboard.length} 个图层` : '没有可复制的图层');
  };
  copyLayerButton.addEventListener('click', copySelectedLayers);
  pasteLayerButton.addEventListener('click', () => { void duplicateLayerSet(layerClipboard); });
  duplicateLayerButton.addEventListener('click', () => { void duplicateLayerSet(getTransformLayers().map((layer) => layer.key)); });

  const clipboardWrite = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      return true;
    } catch {
      return false;
    }
  };
  const cssForLayer = (layer: LayoutLayer) => {
    const values = layer.values;
    const outlineFilter = values.outlineWidth > 0
      ? [
          [-values.outlineWidth, 0], [values.outlineWidth, 0], [0, -values.outlineWidth], [0, values.outlineWidth],
          [-values.outlineWidth, -values.outlineWidth], [values.outlineWidth, -values.outlineWidth],
          [-values.outlineWidth, values.outlineWidth], [values.outlineWidth, values.outlineWidth],
        ].map(([dx, dy]) => `drop-shadow(${dx}px ${dy}px 0 ${values.outlineColor})`).join(' ')
      : '';
    const filters = [
      `brightness(${values.brightness})`, `contrast(${values.contrast})`, `grayscale(${values.grayscale})`,
      `invert(${values.invert})`, `sepia(${values.sepia})`, `hue-rotate(${values.hueRotate}deg)`,
      `saturate(${values.saturation})`, `blur(${values.blur}px)`, outlineFilter,
      values.shadowX || values.shadowY || values.shadowBlur
        ? `drop-shadow(${values.shadowX}px ${values.shadowY}px ${values.shadowBlur}px ${shadowColorWithOpacity(values.shadowColor, values.shadowOpacity)})`
        : '',
      values.posterize > 0 ? `url(#layout-lab-posterize-strength-${Math.round(values.posterize)})` : '',
      values.duotone !== 'none' ? `url(#layout-lab-duotone-${values.duotone})` : '',
      values.noise > 0 ? `url(#layout-lab-noise-strength-${Math.round(values.noise)})` : '',
      values.edge > 0 ? `url(#layout-lab-edge-${Math.round(values.edge)})` : '',
      values.distortion > 0 ? `url(#layout-lab-distortion-${Math.round(values.distortion)})` : '',
    ].filter(Boolean).join(' ');
    const mask = maskGradientFor(values.maskAngle, values.maskStrength);
    const declarations = [
      `translate: ${values.x}px ${values.y}px`,
      `scale: ${values.scaleX * (values.flipX ? -1 : 1)} ${values.scaleY * (values.flipY ? -1 : 1)}`,
      `rotate: ${values.rotation}deg`,
      `z-index: ${values.z}`,
      values.origin ? `transform-origin: ${values.origin}` : '',
      `opacity: ${values.opacity}`,
      `mix-blend-mode: ${values.blendMode}`,
      `filter: ${filters}`,
      `mask-image: ${mask}`,
      values.hidden ? 'visibility: hidden' : '',
      values.fontFamily ? `font-family: ${values.fontFamily}` : '',
      values.fontSize ? `font-size: ${values.fontSize}px` : '',
      values.fontWeight ? `font-weight: ${values.fontWeight}` : '',
      values.color ? `color: ${values.color}` : '',
    ].filter(Boolean).map((line) => `  ${line};`).join('\n');
    const safeKey = layer.key.replace(/["\\]/g, '\\$&');
    return `/* ${layer.label} */\n[data-layout-key="${safeKey}"] {\n${declarations}\n}`;
  };
  copyCssButton.addEventListener('click', async () => {
    const selectedLayers = getTransformLayers();
    if (!selectedLayers.length) return;
    const css = selectedLayers.map(cssForLayer).join('\n\n');
    const copied = await clipboardWrite(css);
    setStatus(copied ? `已复制 ${selectedLayers.length} 个图层的 CSS` : 'CSS 复制失败');
  });
  exportPngButton.addEventListener('click', async () => {
    const originalLabel = exportPngButton.textContent;
    exportPngButton.disabled = true;
    exportPngButton.textContent = '生成中…';
    setStatus('正在渲染当前静态画布');
    try {
      const exportCanvas = canvasSizeFor(breakpoint);
      const dataUrl = await toPng(siteCanvas, {
        cacheBust: true,
        skipFonts: true,
        pixelRatio: Math.min(2, Math.max(1, devicePixelRatio)),
        width: exportCanvas.width,
        height: exportCanvas.height,
        backgroundColor: getComputedStyle(siteCanvas).backgroundColor || '#fffaf4',
        filter: (node) => {
          if (!(node instanceof HTMLImageElement)) return true;
          return Boolean(node.currentSrc || node.src) && node.complete && node.naturalWidth > 0;
        },
        style: {
          position: 'relative',
          inset: 'auto',
          width: `${exportCanvas.width}px`,
          height: `${exportCanvas.height}px`,
          transform: 'none',
          transformOrigin: '0 0',
          border: '0',
          borderRadius: '0',
          boxShadow: 'none',
        },
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `kayu-layout-${breakpoint}-${exportCanvas.width}x${exportCanvas.height}.png`;
      link.click();
      setStatus(`PNG 已导出：${exportCanvas.width} × ${exportCanvas.height}`);
    } catch (error) {
      console.error('[Layout Lab] PNG export failed', error);
      const message = error instanceof Error ? error.message : String(error);
      setStatus(`PNG 导出失败：${message.slice(0, 120)}`);
    } finally {
      exportPngButton.disabled = false;
      exportPngButton.textContent = originalLabel;
    }
  });

  const downloadJson = (payload: unknown, filename: string) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const imageDataUrl = async (layer: LayoutLayer) => {
    const source = layer.images[0]?.currentSrc || layer.images[0]?.src;
    if (!source) return undefined;
    if (source.startsWith('data:')) return source;
    try {
      const response = await fetch(source); const blob = await response.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob);
      });
    } catch { return undefined; }
  };
  const exchangeGeometry = (layer: LayoutLayer) => {
    const rect = unionRect(layer.elements);
    return {
      x: rect ? (rect.left - canvasX) / canvasScale : layer.values.x,
      y: rect ? (rect.top - canvasY) / canvasScale : layer.values.y,
      width: rect ? rect.width / canvasScale : layer.baseWidth * layer.values.scaleX,
      height: rect ? rect.height / canvasScale : layer.baseHeight * layer.values.scaleY,
    };
  };
  const figmaEffectsForValues = (values: LayoutValues): Array<Record<string, unknown>> => {
    const effects: Array<Record<string, unknown>> = [];
    if (values.shadowX || values.shadowY || values.shadowBlur) effects.push({ type: 'DROP_SHADOW', visible: true, blendMode: 'NORMAL', color: values.shadowColor, opacity: values.shadowOpacity, offset: { x: values.shadowX, y: values.shadowY }, radius: values.shadowBlur, spread: 0 });
    if (values.blur > 0) effects.push({ type: 'LAYER_BLUR', visible: true, radius: values.blur });
    return effects;
  };
  const cssPaint = (value: string): Record<string, unknown> | null => {
    const normalized = value.trim().toLowerCase();
    if (!normalized || normalized === 'transparent') return null;
    const channels = normalized.match(/[\d.]+/g)?.map(Number) ?? [];
    if ((normalized.startsWith('rgb') || normalized.startsWith('rgba')) && channels.length >= 3) {
      const opacity = channels.length >= 4 ? clamp(channels[3], 0, 1) : 1;
      if (opacity === 0) return null;
      return { type: 'SOLID', color: { r: clamp(channels[0] / 255, 0, 1), g: clamp(channels[1] / 255, 0, 1), b: clamp(channels[2] / 255, 0, 1) }, opacity };
    }
    const hex = cssColorToHex(value, '');
    if (!hex) return null;
    return { type: 'SOLID', color: { r: Number.parseInt(hex.slice(1, 3), 16) / 255, g: Number.parseInt(hex.slice(3, 5), 16) / 255, b: Number.parseInt(hex.slice(5, 7), 16) / 255 }, opacity: 1 };
  };
  const nativeAppearance = (layer: LayoutLayer) => {
    const element = layer.elements[0];
    if (!element) return {};
    const computed = getComputedStyle(element);
    const fill = cssPaint(computed.backgroundColor);
    const borderWidths = {
      top: Number.parseFloat(computed.borderTopWidth) || 0,
      right: Number.parseFloat(computed.borderRightWidth) || 0,
      bottom: Number.parseFloat(computed.borderBottomWidth) || 0,
      left: Number.parseFloat(computed.borderLeftWidth) || 0,
    };
    const borderWidth = Math.max(borderWidths.top, borderWidths.right, borderWidths.bottom, borderWidths.left);
    const borderColor = borderWidths.top ? computed.borderTopColor : borderWidths.right ? computed.borderRightColor : borderWidths.bottom ? computed.borderBottomColor : computed.borderLeftColor;
    const stroke = borderWidth > 0 ? cssPaint(borderColor) : null;
    const radius = Number.parseFloat(computed.borderTopLeftRadius) || 0;
    const result: Pick<FigmaExchangeLayer, 'fills' | 'strokes' | 'strokeWeight' | 'strokeTopWeight' | 'strokeRightWeight' | 'strokeBottomWeight' | 'strokeLeftWeight' | 'cornerRadius' | 'layoutGrids'> = {
      fills: fill ? [fill] : [],
      strokes: stroke ? [stroke] : [],
      strokeWeight: borderWidth,
      strokeTopWeight: borderWidths.top,
      strokeRightWeight: borderWidths.right,
      strokeBottomWeight: borderWidths.bottom,
      strokeLeftWeight: borderWidths.left,
      cornerRadius: radius,
    };
    if (element.hasAttribute('data-layout-grid')) {
      const sectionSize = Number.parseFloat(computed.backgroundSize.split(/\s+/)[0]) || 64;
      const gridColor = cssPaint('rgb(16 41 57 / .28)') as { color?: { r: number; g: number; b: number }; opacity?: number } | null;
      result.layoutGrids = [{ pattern: 'GRID', sectionSize, visible: true, color: { ...(gridColor?.color ?? { r: .063, g: .161, b: .224 }), a: gridColor?.opacity ?? .28 } }];
    }
    return result;
  };
  const editableSvgMarkup = (layer: LayoutLayer) => {
    const element = layer.elements[0];
    const svg = element instanceof SVGSVGElement
      ? element
      : element?.children.length === 1 && element.firstElementChild instanceof SVGSVGElement
        ? element.firstElementChild
        : null;
    if (!svg) return undefined;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('animate,animateMotion,animateTransform,set').forEach((node) => node.remove());
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(Math.max(1, layer.baseWidth)));
    clone.setAttribute('height', String(Math.max(1, layer.baseHeight)));
    return new XMLSerializer().serializeToString(clone);
  };
  const unsupportedFeatures = (layer: LayoutLayer) => {
    const values = layer.values;
    const unsupported: string[] = [];
    if (values.halftone) unsupported.push('halftone');
    if (values.posterize) unsupported.push('posterize');
    if (values.invert) unsupported.push('invert');
    if (values.sepia) unsupported.push('sepia');
    if (values.hueRotate) unsupported.push('hue-rotate');
    if (values.duotone !== 'none') unsupported.push('duotone');
    if (values.noise) unsupported.push('noise');
    if (values.scanline) unsupported.push('scanlines');
    if (values.edge) unsupported.push('edge');
    if (values.distortion) unsupported.push('distortion');
    if (values.maskStrength) unsupported.push('css-mask-fade');
    if (values.adjustments.some((adjustment) => adjustment.enabled)) unsupported.push('adjustment-stack');
    const imageFilter = layer.images[0] ? getComputedStyle(layer.images[0]).filter : '';
    const maskTintConvertible = /brightness\(0(?:[^)]*)\)/.test(imageFilter) && /invert\(1(?:[^)]*)\)/.test(imageFilter);
    if (!maskTintConvertible && /invert\(|sepia\(|hue-rotate\(/.test(imageFilter)) unsupported.push('css-image-filter');
    return Array.from(new Set(unsupported));
  };
  const buildFigmaExchange = async (): Promise<FigmaExchangeDocument> => {
    const warnings: string[] = [];
    const unsupported: FigmaExchangeDocument['report']['unsupported'] = [];
    const exchangeLayers: FigmaExchangeLayer[] = [];
    const ordered = Array.from(layers.values()).sort((a, b) => a.values.z - b.values.z);
    for (const layer of ordered) {
      const geometry = exchangeGeometry(layer);
      const element = layer.elements[0];
      const svg = editableSvgMarkup(layer);
      let nativeType: FigmaExchangeLayer['nativeType'] = 'FRAME';
      let image: string | undefined;
      if (isEditableTextLayer(layer)) nativeType = 'TEXT';
      else if (layer.kind === 'shape') nativeType = 'SHAPE';
      else if (layer.images.length === 1 && (layer.kind === 'image' || layer.elements.length === 1)) nativeType = 'IMAGE';
      else if (element?.dataset.layoutExportType === 'frame' || layer.kind === 'frame') nativeType = 'FRAME';
      else if (svg) nativeType = 'SVG';
      if (nativeType === 'IMAGE') image = await imageDataUrl(layer);
      if (nativeType === 'IMAGE' && !image) warnings.push(`${layer.label}：原始图片资源读取失败；保留可编辑图片占位框`);
      unsupportedFeatures(layer).forEach((feature) => unsupported.push({ layerKey: layer.key, layerName: layer.label, feature, reason: 'Figma Plugin API 没有等价的非破坏性映射', policy: 'omitted' }));
      const computed = element ? getComputedStyle(element) : null;
      const appearance = nativeAppearance(layer);
      if (nativeType === 'TEXT' && computed) {
        const fill = cssPaint(computed.color);
        const strokeWidth = Number.parseFloat(computed.getPropertyValue('-webkit-text-stroke-width')) || layer.values.outlineWidth || 0;
        const stroke = strokeWidth > 0 ? cssPaint(computed.getPropertyValue('-webkit-text-stroke-color') || layer.values.outlineColor) : null;
        appearance.fills = fill ? [fill] : [];
        appearance.strokes = stroke ? [stroke] : [];
        appearance.strokeWeight = strokeWidth;
      }
      const cssImageFilter = nativeType === 'IMAGE' && layer.images[0] ? getComputedStyle(layer.images[0]).filter : '';
      const filterNumber = (name: string, fallback: number) => Number.parseFloat(cssImageFilter.match(new RegExp(`${name}\\(([-\\d.]+)`))?.[1] ?? String(fallback));
      const imageTint = /brightness\(0(?:[^)]*)\)/.test(cssImageFilter) && /invert\(1(?:[^)]*)\)/.test(cssImageFilter) ? '#fff3e6' : undefined;
      const imageFilters = nativeType === 'IMAGE' && !imageTint ? {
        exposure: clamp(filterNumber('brightness', layer.values.brightness) - 1, -1, 1),
        contrast: clamp(filterNumber('contrast', layer.values.contrast) - 1, -1, 1),
        saturation: clamp(Math.min(filterNumber('saturate', layer.values.saturation) - 1, filterNumber('grayscale', layer.values.grayscale) > 0 ? -filterNumber('grayscale', layer.values.grayscale) : 1), -1, 1),
      } : undefined;
      exchangeLayers.push({ key: layer.key, name: layer.label, kind: layer.kind, nativeType, ...geometry, rotation: layer.values.rotation, z: layer.values.z, source: { ...geometry, z: layer.values.z }, values: cloneValues(layer.values), image,
        svg: nativeType === 'SVG' ? svg : undefined,
        parentKey: layer.values.parentId, nodeType: nativeType === 'TEXT' ? 'TEXT' : nativeType === 'SHAPE' ? 'VECTOR_SHAPE' : nativeType === 'IMAGE' ? 'IMAGE_RECTANGLE' : nativeType === 'SVG' ? 'SVG_VECTOR' : 'FRAME',
        effects: (layer.values.figmaMeta?.effects as Array<Record<string, unknown>> | undefined) ?? figmaEffectsForValues(layer.values),
        fills: (layer.values.figmaMeta?.fills as Array<Record<string, unknown>> | undefined) ?? appearance.fills,
        strokes: (layer.values.figmaMeta?.strokes as Array<Record<string, unknown>> | undefined) ?? appearance.strokes,
        strokeWeight: appearance.strokeWeight,
        strokeTopWeight: appearance.strokeTopWeight,
        strokeRightWeight: appearance.strokeRightWeight,
        strokeBottomWeight: appearance.strokeBottomWeight,
        strokeLeftWeight: appearance.strokeLeftWeight,
        cornerRadius: appearance.cornerRadius,
        layoutGrids: appearance.layoutGrids,
        imageTransform: layer.values.figmaMeta?.imageTransform as number[][] | undefined,
        imageScaleMode: layer.values.imageFit === 'contain' ? 'FIT' : 'FILL', imageFilters, imageTint,
        textRuns: (layer.values.figmaMeta?.textRuns as FigmaExchangeLayer['textRuns']) ?? (nativeType === 'TEXT' ? [{ start: 0, end: layer.values.textContent?.length ?? 0, fontFamily: layer.values.fontFamily, fontSize: layer.values.fontSize, color: layer.values.color, letterSpacing: layer.values.letterSpacing, lineHeight: layer.values.lineHeight }] : undefined),
        identity: (layer.values.figmaMeta?.identity as FigmaExchangeLayer['identity']) ?? { stableKey: layer.key, revision: 4, origin: 'layoutlab' }, sourceKey: layer.sourceKey,
      });
    }
    const activeCanvas = canvasSizeFor(breakpoint);
    const canvasBackground = layoutScope.dataset.layoutCanvasBackground
      || siteCanvas.dataset.layoutCanvasBackground
      || getComputedStyle(siteCanvas).backgroundColor;
    return {
      format: 'layoutlab-figma', version: 4, generator: 'layout-lab-web', name: `${document.title} / ${scopeId}`,
      page: location.pathname, scope: scopeId,
      canvas: { width: activeCanvas.width, height: activeCanvas.height, background: cssColorToHex(canvasBackground, '#fffaf4') },
      layers: exchangeLayers,
      groups: Array.from(groups, ([key, group]) => ({ key, name: group.label, memberKeys: [...group.memberKeys] })),
      containers: Array.from(groups, ([key, group]) => {
        const authored = Array.from(layoutScope.querySelectorAll<HTMLElement>('[data-layout-group]')).find((element) => element.dataset.layoutGroup === key);
        const exportKind = authored?.dataset.layoutExportContainerKind as LayoutContainerKind | undefined;
        return { key, name: group.label, kind: exportKind ?? group.kind ?? 'group', memberKeys: [...group.memberKeys], parentId: group.parentId, hostLayerKey: group.hostLayerKey, layout: group.layout ? structuredClone(group.layout) : undefined, clipContent: group.clipContent, background: group.background, radius: group.radius, componentId: group.componentId, instanceOf: group.instanceOf, variantId: group.variantId, componentProperties: group.componentProperties };
      }),
      components: Object.fromEntries(components), variables: Object.fromEntries(variables), variableModes: [...variableModes], activeVariableMode, styles: Object.fromEntries(sharedStyles),
      assets: Object.fromEntries(exchangeLayers.filter((layer) => layer.image).map((layer) => [layer.key, { kind: 'image' as const, name: layer.name, mimeType: layer.image?.match(/^data:([^;]+)/)?.[1], data: layer.image }])),
      roundTrip: { documentId: `${location.pathname}:${scopeId}`, revision: 4, exportedAt: new Date().toISOString(), source: 'layoutlab', capabilities: ['stable-identity', 'recursive-containers', 'native-text', 'native-text-strokes', 'native-shapes', 'native-frames', 'editable-svg-vectors', 'image-assets', 'image-filters', 'layout-grids', 'effects', 'native-components', 'native-instances', 'native-component-properties', 'native-variables', 'variable-modes', 'variable-bindings', 'styles-metadata', 'zero-raster-fallback'] },
      report: { warnings, rasterized: 0, native: exchangeLayers.length, unsupported },
    };
  };
  exportFigmaButton.addEventListener('click', async () => {
    const original = exportFigmaButton.textContent; exportFigmaButton.disabled = true; exportFigmaButton.textContent = '打包中…';
    setStatus('正在生成全原生可编辑的 Figma 交换文件');
    try {
      const payload = await buildFigmaExchange();
      downloadJson(payload, `kayu-${scopeId}-${breakpoint}.layoutlab-figma.json`);
      setStatus(`Figma 交换文件已导出：${payload.layers.length} 个原生图层，0 个栅格化兜底；${payload.report.unsupported.length} 项效果未转换`);
    } catch (error) { setStatus(`Figma 导出失败：${error instanceof Error ? error.message : String(error)}`); }
    finally { exportFigmaButton.disabled = false; exportFigmaButton.textContent = original; }
  });

  const blobFromDataUrl = async (dataUrl: string) => (await fetch(dataUrl)).blob();
  const applyExchangeLayer = async (record: FigmaExchangeLayer) => {
    let layer = layers.get(record.key);
    if (!layer) {
      const kind = record.nativeType === 'TEXT' ? 'text' : record.nativeType === 'SHAPE' ? 'shape' : record.nativeType === 'FRAME' || record.nativeType === 'SVG' ? 'frame' : 'image';
      const created = createCustomLayer(kind, { key: record.key, label: record.name, values: record.values });
      if (!created) return false;
      layer = created;
      layer.baseWidth = Math.max(1, record.width); layer.baseHeight = Math.max(1, record.height);
      layer.elements.forEach((element) => { element.style.width = `${layer?.baseWidth}px`; element.style.height = `${layer?.baseHeight}px`; });
      layer.values.x = record.x; layer.values.y = record.y; layer.values.scaleX = 1; layer.values.scaleY = 1;
    } else {
      const source = record.source;
      const original = normalizeValues(layer.defaults, record.values);
      layer.values = original;
      if (source) {
        layer.values.x = original.x + (record.x - source.x);
        layer.values.y = original.y + (record.y - source.y);
        layer.values.scaleX = original.scaleX * record.width / Math.max(.01, source.width);
        layer.values.scaleY = original.scaleY * record.height / Math.max(.01, source.height);
      } else {
        layer.values.x = record.x; layer.values.y = record.y;
        layer.values.scaleX = record.width / Math.max(1, layer.baseWidth); layer.values.scaleY = record.height / Math.max(1, layer.baseHeight);
      }
    }
    layer.label = record.name; layer.values.label = record.name; layer.values.rotation = record.rotation; layer.values.z = record.z;
    layer.sourceKey = record.sourceKey;
    layer.values.parentId = record.parentKey ?? layer.values.parentId;
    layer.values.figmaMeta = { nodeType: record.nodeType, effects: record.effects, fills: record.fills, strokes: record.strokes, textRuns: record.textRuns, imageTransform: record.imageTransform, identity: record.identity };
    layer.elements.forEach((element) => { element.dataset.layoutLabel = record.name; });
    if (record.image && layer.images.length) {
      const blob = await blobFromDataUrl(record.image); const file = new File([blob], `${record.name}.png`, { type: blob.type || 'image/png' });
      applyAssetBlob(layer, file, file.name); await writeAsset(layer.key, file);
    }
    return true;
  };
  importFigmaButton.addEventListener('click', () => figmaImportInput.click());
  figmaImportInput.addEventListener('change', async () => {
    const file = figmaImportInput.files?.[0]; if (!file) return;
    setStatus('正在从 Figma 交换文件更新图层');
    try {
      const payload = JSON.parse(await file.text()) as FigmaExchangeDocument;
      if (payload.format !== 'layoutlab-figma' || ![1, 2, 3, 4].includes(payload.version) || !Array.isArray(payload.layers)) throw new Error('交换文件格式无效');
      if (payload.version >= 4 && payload.layers.some((layer) => layer.nativeType === 'RASTER')) throw new Error('v4 交换文件禁止 RASTER 图层');
      let applied = 0; for (const record of payload.layers) if (await applyExchangeLayer(record)) applied += 1;
      groups.clear();
      if (payload.version >= 2 && payload.containers) payload.containers.forEach((container) => { const members = container.memberKeys.filter((key) => layers.has(key)); groups.set(container.key, { label: container.name, kind: container.kind, memberKeys: members, parentId: container.parentId, hostLayerKey: container.hostLayerKey, layout: container.layout, clipContent: container.clipContent, background: container.background, radius: container.radius, componentId: container.componentId, instanceOf: container.instanceOf, variantId: container.variantId, componentProperties: container.componentProperties, rotation: 0, linked: true }); });
      else payload.groups?.forEach((group) => { const members = group.memberKeys.filter((key) => layers.has(key)); if (members.length > 1) groups.set(group.key, { label: group.name, kind: 'group', memberKeys: members, rotation: 0, linked: true }); });
      components.clear(); Object.entries(payload.components ?? {}).forEach(([key, value]) => components.set(key, structuredClone(value)));
      variables.clear(); Object.entries(payload.variables ?? {}).forEach(([key, value]) => variables.set(key, structuredClone(value)));
      sharedStyles.clear(); Object.entries(payload.styles ?? {}).forEach(([key, value]) => sharedStyles.set(key, structuredClone(value)));
      if (payload.variableModes?.length) variableModes = [...payload.variableModes];
      activeVariableMode = payload.activeVariableMode && variableModes.includes(payload.activeVariableMode) ? payload.activeVariableMode : variableModes[0];
      applyAll(); recordHistory(); persist(`Figma 交换文件已导入：更新 ${applied} 个图层`);
      setStatus(`Figma 导入完成：${applied} 个图层；${payload.report?.rasterized ?? 0} 个栅格化图层；${payload.report?.unsupported?.length ?? 0} 项效果未转换`);
    } catch (error) { setStatus(`Figma 导入失败：${error instanceof Error ? error.message : String(error)}`); }
    figmaImportInput.value = '';
  });
  let createKind: 'text' | 'shape' | 'image' = 'text';
  let pendingImageLayer: LayoutLayer | null = null;
  const closeCreateDialog = () => { createDialog.hidden = true; };
  const selectNewShape = (value: NonNullable<LayoutValues['shape']>, moveFocus = false) => {
    newShapeInput.value = value;
    newShapeButtons.forEach((button) => {
      const selected = button.dataset.shapeValue === value;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected && moveFocus) button.focus();
    });
    const dimensions = customDimensions('shape', value);
    newWidthInput.value = String(dimensions.width);
    newHeightInput.value = String(dimensions.height);
  };
  const openCreateDialog = (kind: typeof createKind) => {
    createKind = kind;
    createDialogTitle.textContent = `新建${kind === 'text' ? '文字' : kind === 'shape' ? '图形' : '图片'}图层`;
    createTextOptions.hidden = kind !== 'text'; createShapeOptions.hidden = kind !== 'shape'; createImageOptions.hidden = kind !== 'image';
    const defaults = kind === 'text' ? [320, 72] : kind === 'image' ? [320, 240] : [160, 160];
    newWidthInput.value = String(defaults[0]); newHeightInput.value = String(defaults[1]);
    newRadiusInput.value = '0'; newOpacityInput.value = '100';
    if (kind === 'shape') selectNewShape('square');
    createDialog.hidden = false;
    requestAnimationFrame(() => {
      if (kind === 'text') newTextInput.focus();
      else if (kind === 'shape') (newShapeButtons.find((button) => button.getAttribute('aria-checked') === 'true') ?? newShapeButtons[0])?.focus();
      else newWidthInput.focus();
    });
  };
  addTextButton.addEventListener('click', () => openCreateDialog('text'));
  addShapeButton.addEventListener('click', () => openCreateDialog('shape'));
  addImageButton.addEventListener('click', () => openCreateDialog('image'));
  createCloseButton.addEventListener('click', closeCreateDialog);
  createCancelButton.addEventListener('click', closeCreateDialog);
  createDialog.addEventListener('pointerdown', (event) => { if (event.target === createDialog) closeCreateDialog(); });
  newShapeButtons.forEach((button, index) => {
    button.addEventListener('click', () => selectNewShape(button.dataset.shapeValue as NonNullable<LayoutValues['shape']>));
    button.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const backwards = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
      const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? newShapeButtons.length - 1 : (index + (backwards ? -1 : 1) + newShapeButtons.length) % newShapeButtons.length;
      const nextValue = newShapeButtons[nextIndex]?.dataset.shapeValue as NonNullable<LayoutValues['shape']> | undefined;
      if (nextValue) selectNewShape(nextValue, true);
    });
  });
  createConfirmButton.addEventListener('click', () => {
    const values: StoredLayoutValues = {
      shape: createKind === 'shape' ? newShapeInput.value as LayoutValues['shape'] : undefined,
      textContent: createKind === 'text' ? newTextInput.value : undefined,
      color: newColorInput.value, opacity: clamp(Number(newOpacityInput.value) / 100, 0, 1),
      shapeRadius: Number(newRadiusInput.value) || 0, imageRadius: Number(newRadiusInput.value) || 0,
      shadowX: newShadowInput.value === 'none' ? 0 : 8, shadowY: newShadowInput.value === 'none' ? 0 : 10,
      shadowBlur: newShadowInput.value === 'soft' ? 24 : 0, shadowColor: '#102939', shadowOpacity: 1,
    };
    const layer = createCustomLayer(createKind, { values });
    if (layer) {
      layer.baseWidth = clamp(Number(newWidthInput.value) || layer.baseWidth, 1, 4000);
      layer.baseHeight = clamp(Number(newHeightInput.value) || layer.baseHeight, 1, 4000);
      layer.elements.forEach((element) => { element.style.width = `${layer.baseWidth}px`; element.style.height = `${layer.baseHeight}px`; });
      finishCreate(layer, `${createKind === 'text' ? '文字' : createKind === 'shape' ? '图形' : '图片'}图层已创建`);
      if (createKind === 'image') pendingImageLayer = layer;
    }
    closeCreateDialog();
    if (createKind === 'image') newImageInput.click();
  });
  newImageInput.addEventListener('change', async () => {
    const file = newImageInput.files?.[0];
    if (!file) return;
    const layer = pendingImageLayer ?? createCustomLayer('image', { label: file.name.replace(/\.[^.]+$/, '') || '新图片' });
    if (!layer) return;
    layer.label = file.name.replace(/\.[^.]+$/, '') || '新图片'; layer.values.label = layer.label;
    applyAssetBlob(layer, file, file.name);
    await writeAsset(layer.key, file);
    finishCreate(layer, '图片图层已创建');
    newImageInput.value = '';
    pendingImageLayer = null;
  });
  deleteButton.addEventListener('click', async () => {
    const layer = getSelected();
    if (!layer?.custom || !confirm(`删除自建图层“${layer.label}”？`)) return;
    layer.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    layer.elements.forEach((element) => element.remove());
    layers.delete(layer.key);
    selectedKey = layers.keys().next().value as string | undefined;
    selectedKeys = new Set(selectedKey ? [selectedKey] : []);
    selectedGroupId = null;
    Array.from(groups).forEach(([groupKey, group]) => {
      group.memberKeys = group.memberKeys.filter((memberKey) => memberKey !== layer.key);
      if (group.memberKeys.length < 2) groups.delete(groupKey);
    });
    applyAll();
    recordHistory();
    persist('自建图层已删除');
  });

  replaceButton.addEventListener('click', () => assetInput.click());
  assetInput.addEventListener('change', async () => {
    const layer = getSelected();
    const file = assetInput.files?.[0];
    if (!layer || !file || !layer.images.length) return;
    applyAssetBlob(layer, file, file.name);
    await writeAsset(layer.key, file);
    applyAll();
    persist('本地素材已保存到浏览器');
    assetInput.value = '';
  });
  restoreAssetButton.addEventListener('click', async () => {
    const layer = getSelected();
    if (!layer) return;
    layer.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    layer.objectUrls = [];
    layer.images.forEach((image) => { image.src = image.dataset.layoutOriginalSrc ?? ''; });
    delete layer.values.assetName;
    await deleteAsset(layer.key);
    applyAll();
    persist('已恢复原素材');
  });

  const moveHistory = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= undoHistory.length) return;
    historyIndex = nextIndex;
    applyEditorSnapshot(undoHistory[historyIndex]);
    applyAll();
    void restoreAssets();
    persist(historyIndex < undoHistory.length - 1 ? '已撤销' : '已重做');
    undoButton.disabled = historyIndex <= 0;
    redoButton.disabled = historyIndex >= undoHistory.length - 1;
  };
  undoButton.addEventListener('click', () => moveHistory(historyIndex - 1));
  redoButton.addEventListener('click', () => moveHistory(historyIndex + 1));

  $('#layout-lab-reset')?.addEventListener('click', () => mutateSelected((layer) => {
    const asset = layer.values.assetName;
    layer.values = cloneValues(layer.defaults);
    if (asset) layer.values.assetName = asset;
  }, '当前图层已复位', true));

  $('#layout-lab-reset-all')?.addEventListener('click', () => {
    if (!confirm('复位当前断点下的全部位置、缩放和图层顺序？本地替换素材会保留。')) return;
    layers.forEach((layer) => {
      const asset = layer.values.assetName;
      layer.values = cloneValues(layer.defaults);
      if (asset) layer.values.assetName = asset;
    });
    manualGuides = [];
    selectedGuideId = null;
    applyAll();
    recordHistory();
    persist('全部图层已复位');
  });

  $('#layout-lab-export')?.addEventListener('click', () => {
    const json = JSON.stringify(currentDocument(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kayu-layout-${scopeId}-${breakpoint}-${innerWidth}x${innerHeight}.json`;
    link.click();
    URL.revokeObjectURL(url);
    void navigator.clipboard?.writeText(json).catch(() => undefined);
    setStatus('JSON 已下载，并尝试复制到剪贴板');
  });

  $('#layout-lab-import')?.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text()) as LayoutDocument;
      if ((imported.version !== 1 && imported.version !== 2 && imported.version !== 3 && imported.version !== 4 && imported.version !== 5 && imported.version !== 6 && imported.version !== 7 && imported.version !== 8) || !imported.layers) throw new Error('invalid');
      const importedLayers = Object.fromEntries(Object.entries(imported.layers).map(([key, values]) => [
        key,
        migrateStoredValues(values, imported.version, layers.get(key)?.defaults),
      ])) as Record<string, LayoutValues>;
      restoreCustomLayers(imported.customLayers ?? {}, importedLayers);
      applySnapshot(importedLayers);
      groups.clear();
      Object.entries(imported.groups ?? {}).forEach(([key, group]) => {
        if (!group) return;
        const memberKeys = group.memberKeys.filter((memberKey) => layers.has(memberKey));
        if (memberKeys.length > 1 || ((group.kind ?? 'group') !== 'group' && (memberKeys.length || group.hostLayerKey))) groups.set(key, { ...group, memberKeys });
      });
      manualGuides = (imported.guides ?? []).map((guide) => ({ ...guide }));
      components.clear(); Object.entries(imported.components ?? {}).forEach(([key, value]) => components.set(key, structuredClone(value)));
      variables.clear(); Object.entries(imported.variables ?? {}).forEach(([key, value]) => variables.set(key, structuredClone(value)));
      sharedStyles.clear(); Object.entries(imported.styles ?? {}).forEach(([key, value]) => sharedStyles.set(key, structuredClone(value)));
      variableModes = imported.variableModes?.length ? [...imported.variableModes] : ['Default'];
      activeVariableMode = imported.activeVariableMode && variableModes.includes(imported.activeVariableMode) ? imported.activeVariableMode : variableModes[0];
      breakpointStates = structuredClone(imported.breakpoints ?? {});
      selectedGuideId = null;
      selectedGroupId = null;
      selectedKeys = new Set(selectedKey ? [selectedKey] : []);
      applyAll();
      recordHistory();
      persist(imported.breakpoint === breakpoint ? '布局 JSON 已导入' : `已导入 ${imported.breakpoint} 数据到 ${breakpoint}`);
    } catch {
      setStatus('导入失败：不是有效的 Layout Lab JSON');
    }
    importInput.value = '';
  });

  snapInput.checked = localStorage.getItem('kayu-layout-lab:grid') === 'true';
  root.dataset.layoutGrid = String(snapInput.checked);
  snapInput.addEventListener('change', () => {
    root.dataset.layoutGrid = String(snapInput.checked);
    localStorage.setItem('kayu-layout-lab:grid', String(snapInput.checked));
  });
  smartGuidesInput.checked = localStorage.getItem('kayu-layout-lab:smart-guides') !== 'false';
  smartGuidesInput.addEventListener('change', () => {
    localStorage.setItem('kayu-layout-lab:smart-guides', String(smartGuidesInput.checked));
    if (!smartGuidesInput.checked) {
      guideX.hidden = true;
      guideY.hidden = true;
    }
  });
  showRulersInput.checked = localStorage.getItem('kayu-layout-lab:rulers') !== 'false';
  showRulersInput.addEventListener('change', () => {
    localStorage.setItem('kayu-layout-lab:rulers', String(showRulersInput.checked));
    updateWorkbench();
  });

  type VisualRect = NonNullable<ReturnType<typeof unionRect>>;
  const intersectsRect = (a: VisualRect, b: VisualRect) => a.left <= b.left + b.width && a.left + a.width >= b.left && a.top <= b.top + b.height && a.top + a.height >= b.top;
  const pointInRect = (x: number, y: number, rect: VisualRect) => x >= rect.left && x <= rect.left + rect.width && y >= rect.top && y <= rect.top + rect.height;
  const layersAtPoint = (x: number, y: number) => Array.from(layers.values())
    .filter((layer) => !layer.values.hidden && layer.elements.some((element) => pointInRect(x, y, element.getBoundingClientRect())))
    .sort((a, b) => b.values.z - a.values.z);
  let lastDeepPick = { x: -9999, y: -9999, keys: [] as string[], index: -1, time: 0 };
  const deepPick = (x: number, y: number) => {
    const hits = layersAtPoint(x, y); const keys = hits.map((layer) => layer.key); const sameSpot = Math.hypot(x - lastDeepPick.x, y - lastDeepPick.y) < 8 && performance.now() - lastDeepPick.time < 1600 && keys.join('|') === lastDeepPick.keys.join('|');
    const index = sameSpot ? (lastDeepPick.index + 1) % Math.max(1, keys.length) : 0;
    lastDeepPick = { x, y, keys, index, time: performance.now() }; return hits[index];
  };
  const findSmartSnap = (moving: number[], targets: number[], tolerance = 7) => {
    let best: { correction: number; guide: number } | null = null;
    for (const movingAnchor of moving) {
      for (const targetAnchor of targets) {
        const correction = targetAnchor - movingAnchor;
        if (Math.abs(correction) > tolerance || (best && Math.abs(correction) >= Math.abs(best.correction))) continue;
        best = { correction, guide: targetAnchor };
      }
    }
    return best;
  };
  const hideSmartGuides = () => {
    guideX.hidden = true;
    guideY.hidden = true;
  };

  const beginGuide = (axis: 'x' | 'y', event?: PointerEvent) => {
    const logicalCanvas = canvasSizeFor(breakpoint);
    const position = axis === 'x'
      ? (event ? (event.clientX - canvasX) / canvasScale : logicalCanvas.width / 2)
      : (event ? (event.clientY - canvasY) / canvasScale : logicalCanvas.height / 2);
    const guide: ManualGuide = {
      id: `guide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      axis,
      position: Math.max(0, Math.min(axis === 'x' ? logicalCanvas.width : logicalCanvas.height, position)),
    };
    manualGuides.push(guide);
    selectedGuideId = guide.id;
    renderManualGuides();
    if (event) guideDrag = { id: guide.id, pointerId: event.pointerId, created: true, moved: false };
    else {
      recordHistory();
      persist(`${axis === 'x' ? '垂直' : '水平'}参考线已创建`);
    }
  };
  const startGuideFromRuler = (axis: 'x' | 'y') => (event: PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    beginGuide(axis, event);
    (event.target as Element).setPointerCapture?.(event.pointerId);
  };
  rulerX.addEventListener('pointerdown', startGuideFromRuler('x'));
  rulerY.addEventListener('pointerdown', startGuideFromRuler('y'));
  addGuideXButton.addEventListener('click', () => beginGuide('x'));
  addGuideYButton.addEventListener('click', () => beginGuide('y'));
  clearGuidesButton.addEventListener('click', () => {
    if (!manualGuides.length) return;
    manualGuides = [];
    selectedGuideId = null;
    renderManualGuides();
    recordHistory();
    persist('全部参考线已清除');
  });
  document.addEventListener('pointermove', (event) => {
    if (!guideDrag || event.pointerId !== guideDrag.pointerId) return;
    const guide = manualGuides.find((candidate) => candidate.id === guideDrag?.id);
    if (!guide) return;
    guide.position = guide.axis === 'x'
      ? (event.clientX - canvasX) / canvasScale
      : (event.clientY - canvasY) / canvasScale;
    guideDrag.moved = true;
    renderManualGuides();
  }, true);
  const finishGuideDrag = (event: PointerEvent) => {
    if (!guideDrag || event.pointerId !== guideDrag.pointerId) return;
    const guide = manualGuides.find((candidate) => candidate.id === guideDrag?.id);
    const created = guideDrag.created;
    const moved = guideDrag.moved;
    let deleted = false;
    if (guide) {
      const logicalCanvas = canvasSizeFor(breakpoint);
      const limit = guide.axis === 'x' ? logicalCanvas.width : logicalCanvas.height;
      const returnedToRuler = guide.axis === 'x'
        ? event.clientY < canvasY
        : event.clientX < canvasX;
      if (returnedToRuler || guide.position < 0 || guide.position > limit) {
        manualGuides = manualGuides.filter((candidate) => candidate.id !== guide.id);
        selectedGuideId = null;
        deleted = true;
      } else {
        guide.position = Math.round(guide.position * 100) / 100;
      }
    }
    guideDrag = null;
    renderManualGuides();
    if (created || moved) {
      recordHistory();
      persist(deleted ? '参考线已删除' : '参考线位置已保存');
    }
  };
  document.addEventListener('pointerup', finishGuideDrag, true);
  document.addEventListener('pointercancel', finishGuideDrag, true);

  let drag: null | {
    pointerId: number;
    startX: number;
    startY: number;
    bases: Map<string, { x: number; y: number }>;
    primaryKey: string;
    moved: boolean;
    startRect: VisualRect;
    snapTargets: VisualRect[];
  } = null;
  let marqueeDrag: null | { pointerId: number; startX: number; startY: number; additive: boolean; base: Set<string>; moved: boolean } = null;
  document.addEventListener('pointerdown', (event) => {
    if (spacePanning) return;
    if ((event.target as Element).closest('#layout-lab')) return;
    if ((event.target as Element).closest('.layout-lab-ruler,.layout-lab-manual-guide')) return;
    const direct = (event.target as Element).closest<HTMLElement>('[data-layout-key]');
    if (event.altKey) {
      const picked = deepPick(event.clientX, event.clientY); if (picked) { event.preventDefault(); event.stopPropagation(); selectLayer(picked.key, true, event.shiftKey || event.ctrlKey || event.metaKey); return; }
    }
    if ((event.shiftKey || !direct) && pointInRect(event.clientX, event.clientY, { left: canvasX, top: canvasY, width: renderedCanvasWidth, height: renderedCanvasHeight })) {
      event.preventDefault(); event.stopPropagation();
      marqueeDrag = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, additive: event.shiftKey || event.ctrlKey || event.metaKey, base: new Set(selectedKeys), moved: false };
      marquee.hidden = false; marqueeLabel.textContent = '0 个图层';
      (event.target as Element).setPointerCapture?.(event.pointerId); return;
    }
    if (direct?.dataset.layoutKey) {
      const grouped = getGroupForLayer(direct.dataset.layoutKey);
      const additive = event.shiftKey || event.ctrlKey || event.metaKey;
      if (grouped && event.detail < 2 && !additive) selectGroup(grouped[0], true);
      else selectLayer(direct.dataset.layoutKey, true, additive);
    }
    const layer = getSelected();
    const movableLayers = getTransformLayers().filter((selectedLayer) => !selectedLayer.values.locked && !selectedLayer.values.hidden);
    if (!layer || !movableLayers.length) return;
    const startRect = selectionRect(movableLayers);
    if (!startRect) return;
    const movingKeys = new Set(movableLayers.map((selectedLayer) => selectedLayer.key));
    const snapTargets = Array.from(layers.values())
      .filter((candidate) => !movingKeys.has(candidate.key) && !selectedKeys.has(candidate.key) && !candidate.values.hidden)
      .map((candidate) => unionRect(candidate.elements))
      .filter((rect): rect is VisualRect => Boolean(rect));
    event.preventDefault();
    event.stopPropagation();
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      bases: new Map(movableLayers.map((selectedLayer) => [selectedLayer.key, { x: selectedLayer.values.x, y: selectedLayer.values.y }])),
      primaryKey: layer.key,
      moved: false,
      startRect,
      snapTargets,
    };
    (event.target as Element).setPointerCapture?.(event.pointerId);
  }, true);

  document.addEventListener('pointermove', (event) => {
    if (marqueeDrag && event.pointerId === marqueeDrag.pointerId) {
      const left = Math.min(marqueeDrag.startX, event.clientX); const top = Math.min(marqueeDrag.startY, event.clientY);
      const rect = { left, top, width: Math.abs(event.clientX - marqueeDrag.startX), height: Math.abs(event.clientY - marqueeDrag.startY) };
      marqueeDrag.moved = rect.width > 3 || rect.height > 3;
      Object.assign(marquee.style, { transform: `translate(${left}px,${top}px)`, width: `${rect.width}px`, height: `${rect.height}px` });
      const hits = Array.from(layers.values()).filter((layer) => !layer.values.hidden && layer.elements.some((element) => intersectsRect(rect, element.getBoundingClientRect()))).map((layer) => layer.key);
      const next = marqueeDrag.additive ? new Set([...marqueeDrag.base, ...hits]) : new Set(hits); selectedGroupId = null; selectedKeys = next; selectedKey = Array.from(next).at(-1);
      marqueeLabel.textContent = `${next.size} 个图层`; layers.forEach(applyLayer); updateSelection(); return;
    }
    if (!drag || event.pointerId !== drag.pointerId) return;
    const primaryBase = drag.bases.get(drag.primaryKey) ?? drag.bases.values().next().value as { x: number; y: number } | undefined;
    if (!primaryBase) return;
    const snap = snapInput.checked && !event.altKey ? 8 : 0;
    const rawDeltaX = (event.clientX - drag.startX) / canvasScale;
    const rawDeltaY = (event.clientY - drag.startY) / canvasScale;
    let deltaX = snap ? Math.round((primaryBase.x + rawDeltaX) / snap) * snap - primaryBase.x : rawDeltaX;
    let deltaY = snap ? Math.round((primaryBase.y + rawDeltaY) / snap) * snap - primaryBase.y : rawDeltaY;
    if (smartGuidesInput.checked && !event.altKey && (drag.snapTargets.length || manualGuides.length)) {
      const visualDeltaX = deltaX * canvasScale;
      const visualDeltaY = deltaY * canvasScale;
      const movingX = [drag.startRect.left, drag.startRect.left + drag.startRect.width / 2, drag.startRect.left + drag.startRect.width]
        .map((anchor) => anchor + visualDeltaX);
      const movingY = [drag.startRect.top, drag.startRect.top + drag.startRect.height / 2, drag.startRect.top + drag.startRect.height]
        .map((anchor) => anchor + visualDeltaY);
      const targetX = [
        ...drag.snapTargets.flatMap((rect) => [rect.left, rect.left + rect.width / 2, rect.left + rect.width]),
        ...manualGuides.filter((guide) => guide.axis === 'x').map((guide) => canvasX + guide.position * canvasScale),
      ];
      const targetY = [
        ...drag.snapTargets.flatMap((rect) => [rect.top, rect.top + rect.height / 2, rect.top + rect.height]),
        ...manualGuides.filter((guide) => guide.axis === 'y').map((guide) => canvasY + guide.position * canvasScale),
      ];
      const snapX = findSmartSnap(movingX, targetX);
      const snapY = findSmartSnap(movingY, targetY);
      if (snapX) {
        deltaX += snapX.correction / canvasScale;
        guideX.hidden = false;
        guideX.style.left = `${snapX.guide}px`;
      } else guideX.hidden = true;
      if (snapY) {
        deltaY += snapY.correction / canvasScale;
        guideY.hidden = false;
        guideY.style.top = `${snapY.guide}px`;
      } else guideY.hidden = true;
    } else hideSmartGuides();
    drag.bases.forEach((base, key) => {
      const layer = layers.get(key);
      if (!layer) return;
      layer.values.x = base.x + deltaX;
      layer.values.y = base.y + deltaY;
      applyLayer(layer);
    });
    drag.moved = true;
    updateControls();
    updateSelection();
  }, true);

  const finishDrag = (event: PointerEvent) => {
    if (marqueeDrag && event.pointerId === marqueeDrag.pointerId) {
      const moved = marqueeDrag.moved; marqueeDrag = null; marquee.hidden = true;
      if (!moved && !event.shiftKey && !event.ctrlKey && !event.metaKey) clearSelection();
      else commitSelection(selectedKeys, `框选了 ${selectedKeys.size} 个图层`);
      return;
    }
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (drag.moved) {
      recordHistory();
      persist('拖动位置已保存');
      renderLayerList();
    }
    hideSmartGuides();
    drag = null;
  };
  document.addEventListener('pointerup', finishDrag, true);
  document.addEventListener('pointercancel', finishDrag, true);

  const toggleAlphaLock = () => {
    mutateSelected((layer) => { layer.values.alphaLocked = !layer.values.alphaLocked; }, '阿尔法锁定状态已保存', true);
  };
  const addLayerMask = () => {
    const target = getSelected();
    if (!target || selectedKeys.size !== 1) return;
    if (target.values.maskLayerKey && layers.has(target.values.maskLayerKey)) {
      setStatus('此图层已拥有蒙版；可先移除蒙版再新建');
      return;
    }
    const mask = createCustomLayer('shape', { label: `蒙版 · ${target.label}`, values: { shape: 'rectangle', color: '#000000' } });
    if (!mask) return;
    mask.values.x = target.values.x;
    mask.values.y = target.values.y;
    mask.values.z = target.values.z + .01;
    mask.baseWidth = target.baseWidth;
    mask.baseHeight = target.baseHeight;
    mask.elements.forEach((element) => { element.style.width = `${mask.baseWidth}px`; element.style.height = `${mask.baseHeight}px`; element.dataset.layoutMaskFor = target.key; });
    target.values.maskLayerKey = mask.key;
    applyAll(); recordHistory(); persist(`已为“${target.label}”添加蒙版`);
  };
  const removeLayerMask = () => {
    const target = getSelected(); const maskKey = target?.values.maskLayerKey;
    if (!target || !maskKey) return;
    const mask = layers.get(maskKey);
    if (mask?.custom) {
      mask.objectUrls.forEach((url) => URL.revokeObjectURL(url));
      mask.elements.forEach((element) => element.remove());
      layers.delete(maskKey);
    }
    target.values.maskLayerKey = undefined;
    applyAll(); recordHistory(); persist(`已移除“${target.label}”的蒙版`);
  };
  const toggleClippingMask = () => {
    const target = getSelected();
    if (!target || selectedKeys.size !== 1) return;
    if (target.values.clippedToKey) {
      target.values.clippedToKey = undefined;
      applyAll(); recordHistory(); persist(`已取消“${target.label}”的剪辑蒙版`);
      return;
    }
    const base = Array.from(layers.values())
      .filter((candidate) => candidate.key !== target.key && candidate.values.z < target.values.z && !candidate.values.hidden)
      .sort((a, b) => b.values.z - a.values.z)[0];
    if (!base) { setStatus('剪辑蒙版需要一个位于当前图层下方的可见图层'); return; }
    target.values.clippedToKey = base.key;
    applyAll(); recordHistory(); persist(`“${target.label}”已剪辑到“${base.label}”`);
  };

  type EditorCommand = { id: string; label: string; shortcut?: string; run: () => void; enabled?: () => boolean };
  const commands: EditorCommand[] = [
    { id: 'new-text', label: '新建文字图层', shortcut: 'T', run: () => openCreateDialog('text') },
    { id: 'new-image', label: '新建图片图层', shortcut: 'I', run: () => openCreateDialog('image') },
    { id: 'new-shape', label: '新建图形图层', shortcut: 'S', run: () => openCreateDialog('shape') },
    { id: 'copy', label: '复制所选图层', shortcut: 'Ctrl C', run: copySelectedLayers, enabled: () => Boolean(getSelected()) },
    { id: 'paste', label: '粘贴图层', shortcut: 'Ctrl V', run: () => { void duplicateLayerSet(layerClipboard); }, enabled: () => layerClipboard.length > 0 },
    { id: 'duplicate', label: '创建图层副本', shortcut: 'Ctrl D', run: () => { void duplicateLayerSet(getTransformLayers().map((layer) => layer.key)); }, enabled: () => Boolean(getSelected()) },
    { id: 'lock', label: '锁定 / 解除锁定', run: () => lockButton.click(), enabled: () => Boolean(getSelected()) },
    { id: 'alpha-lock', label: '阿尔法锁定 / 解除', run: toggleAlphaLock, enabled: () => Boolean(getSelected()) },
    { id: 'add-mask', label: '添加蒙版', run: addLayerMask, enabled: () => selectedKeys.size === 1 && Boolean(getSelected()) && !Boolean(getSelected()?.values.maskLayerKey) },
    { id: 'remove-mask', label: '移除蒙版', run: removeLayerMask, enabled: () => Boolean(getSelected()?.values.maskLayerKey) },
    { id: 'clipping-mask', label: '剪辑蒙版 / 取消', run: toggleClippingMask, enabled: () => selectedKeys.size === 1 && Boolean(getSelected()) },
    { id: 'hide', label: '隐藏 / 显示', run: () => hideButton.click(), enabled: () => Boolean(getSelected()) },
    { id: 'front', label: '上移一层', run: () => frontButton.click(), enabled: () => Boolean(getSelected()) },
    { id: 'back', label: '下移一层', run: () => backButton.click(), enabled: () => Boolean(getSelected()) },
    { id: 'group', label: '组合所选图层', run: () => groupButton.click(), enabled: () => !groupButton.disabled },
    { id: 'ungroup', label: '取消组合', run: () => ungroupButton.click(), enabled: () => !ungroupButton.disabled },
    { id: 'fit', label: '画布适应窗口', shortcut: '0', run: () => zoomFitButton.click() },
    { id: 'fit-selection', label: '画布适应选区', run: () => zoomSelectionButton.click(), enabled: () => Boolean(getSelected()) },
    { id: 'copy-css', label: '复制所选图层 CSS', run: () => copyCssButton.click(), enabled: () => Boolean(getSelected()) },
    { id: 'delete', label: '删除自建图层', shortcut: 'Del', run: () => deleteButton.click(), enabled: () => !deleteButton.disabled },
    { id: 'select-all', label: '选择全部可见图层', shortcut: 'Ctrl A', run: () => selectAllButton.click() },
    { id: 'select-same', label: '选择同类图层', run: () => selectSameButton.click(), enabled: () => Boolean(getSelected()) },
    { id: 'select-children', label: '选择容器子级', run: () => selectChildrenButton.click(), enabled: () => Boolean(selectedGroupId || getSelected()?.values.parentId || getSelected()?.kind === 'frame') },
    { id: 'invert-selection', label: '反选图层', shortcut: 'Ctrl Shift I', run: () => invertSelectionButton.click() },
    { id: 'clear-selection', label: '清空选择', shortcut: 'Esc', run: clearSelection },
  ];
  const closeCommandPalette = () => { commandPalette.hidden = true; };
  const renderCommands = () => {
    const query = commandSearchInput.value.trim().toLocaleLowerCase('zh-CN');
    const visible = commands.filter((command) => !query || `${command.label} ${command.id}`.toLocaleLowerCase('zh-CN').includes(query));
    commandResults.replaceChildren(...visible.map((command, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.role = 'option'; button.disabled = command.enabled ? !command.enabled() : false;
      button.dataset.commandId = command.id; button.innerHTML = `<span>${command.label}</span>${command.shortcut ? `<kbd>${command.shortcut}</kbd>` : ''}`;
      button.addEventListener('click', () => { if (button.disabled) return; closeCommandPalette(); command.run(); });
      if (index === 0 && !button.disabled) button.dataset.active = 'true';
      return button;
    }));
  };
  function openCommandPalette() { commandSearchInput.value = ''; renderCommands(); commandPalette.hidden = false; requestAnimationFrame(() => commandSearchInput.focus()); }
  commandSearchInput.addEventListener('input', renderCommands);
  commandSearchInput.addEventListener('keydown', (event) => {
    const available = Array.from(commandResults.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const active = commandResults.querySelector<HTMLButtonElement>('[data-active="true"]');
    if (event.key === 'Enter') { event.preventDefault(); (active ?? available[0])?.click(); }
    if (event.key === 'Escape') { event.preventDefault(); closeCommandPalette(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); const index = Math.max(0, available.indexOf(active as HTMLButtonElement));
      available.forEach((button) => delete button.dataset.active);
      available[(index + (event.key === 'ArrowDown' ? 1 : -1) + available.length) % available.length]?.setAttribute('data-active', 'true');
    }
  });
  commandPalette.addEventListener('pointerdown', (event) => { if (event.target === commandPalette) closeCommandPalette(); });

  const closeContextMenu = () => { contextMenu.hidden = true; };
  const openContextMenu = (x: number, y: number) => {
    const contextCommands = commands.filter((command) => ['copy','duplicate','lock','alpha-lock','add-mask','remove-mask','clipping-mask','hide','front','back','group','ungroup','copy-css','delete'].includes(command.id));
    contextMenu.replaceChildren(...contextCommands.map((command) => {
      const button = document.createElement('button'); button.type = 'button'; button.role = 'menuitem'; button.disabled = command.enabled ? !command.enabled() : false;
      button.innerHTML = `<span>${command.label}</span>${command.shortcut ? `<kbd>${command.shortcut}</kbd>` : ''}`;
      if (command.id === 'delete') button.classList.add('is-danger');
      button.addEventListener('click', () => { closeContextMenu(); command.run(); }); return button;
    }));
    contextMenu.hidden = false;
    const width = 238; const height = Math.min(440, contextMenu.scrollHeight);
    contextMenu.style.left = `${Math.min(x, innerWidth - width - 8)}px`; contextMenu.style.top = `${Math.min(y, innerHeight - height - 8)}px`;
  };
  document.addEventListener('contextmenu', (event) => {
    if ((event.target as Element).closest('.layout-lab__overlay,.layout-lab__context-menu,input,textarea,select')) return;
    const layerElement = (event.target as Element).closest<HTMLElement>('[data-layout-key]');
    const listLayer = (event.target as Element).closest<HTMLElement>('[data-layer-key]');
    const key = layerElement?.dataset.layoutKey ?? listLayer?.dataset.layerKey;
    if (!key || !layers.has(key)) return;
    event.preventDefault(); event.stopPropagation(); selectLayer(key, true, event.ctrlKey || event.metaKey); openContextMenu(event.clientX, event.clientY);
  }, true);
  document.addEventListener('pointerdown', (event) => { if (!contextMenu.hidden && !(event.target as Element).closest('#layout-lab-context-menu')) closeContextMenu(); }, true);

  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement;
    const editingField = target.matches('input,select,textarea,[contenteditable="true"]');
    if (event.key === 'Escape') {
      if (!createDialog.hidden) { event.preventDefault(); closeCreateDialog(); return; }
      if (!commandPalette.hidden) { event.preventDefault(); closeCommandPalette(); return; }
      if (!contextMenu.hidden) { event.preventDefault(); closeContextMenu(); return; }
      if (!editingField && selectedKeys.size) { event.preventDefault(); clearSelection(); return; }
    }
    if (!editingField && event.code === 'Space') { event.preventDefault(); spacePanning = true; root.dataset.layoutPanning = 'true'; return; }
    if (!editingField && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openCommandPalette(); return; }
    if (!editingField && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') { event.preventDefault(); selectAllButton.click(); return; }
    if (!editingField && (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'i') { event.preventDefault(); invertSelectionButton.click(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      moveHistory(historyIndex + (event.shiftKey ? 1 : -1));
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      moveHistory(historyIndex + 1);
      return;
    }
    if (!editingField && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      copySelectedLayers();
      return;
    }
    if (!editingField && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') {
      event.preventDefault();
      void duplicateLayerSet(layerClipboard);
      return;
    }
    if (!editingField && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      void duplicateLayerSet(getTransformLayers().map((layer) => layer.key));
      return;
    }
    if (!editingField && selectedGuideId) {
      const guide = manualGuides.find((candidate) => candidate.id === selectedGuideId);
      if ((event.key === 'Delete' || event.key === 'Backspace') && guide) {
        event.preventDefault();
        manualGuides = manualGuides.filter((candidate) => candidate.id !== selectedGuideId);
        selectedGuideId = null;
        renderManualGuides();
        recordHistory();
        persist('参考线已删除');
        return;
      }
      const amount = event.shiftKey ? 10 : 1;
      const movesGuide = guide && (
        (guide.axis === 'x' && ['ArrowLeft', 'ArrowRight'].includes(event.key)) ||
        (guide.axis === 'y' && ['ArrowUp', 'ArrowDown'].includes(event.key))
      );
      if (guide && movesGuide) {
        event.preventDefault();
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') guide.position -= amount;
        else guide.position += amount;
        const logicalCanvas = canvasSizeFor(breakpoint);
        const limit = guide.axis === 'x' ? logicalCanvas.width : logicalCanvas.height;
        guide.position = Math.max(0, Math.min(limit, guide.position));
        renderManualGuides();
        recordHistory();
        persist('参考线位置已保存');
        return;
      }
    }
    if (editingField || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const amount = event.shiftKey ? 10 : 1;
    event.preventDefault();
    mutateSelected((layer) => {
      if (event.key === 'ArrowLeft') layer.values.x -= amount;
      if (event.key === 'ArrowRight') layer.values.x += amount;
      if (event.key === 'ArrowUp') layer.values.y -= amount;
      if (event.key === 'ArrowDown') layer.values.y += amount;
    }, '键盘微调已保存');
  });
  document.addEventListener('keyup', (event) => { if (event.code === 'Space') { spacePanning = false; delete root.dataset.layoutPanning; panDrag = null; } });

  $('#layout-lab-exit')?.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.delete('layout');
    location.href = url.toString();
  });

  const updateWorkbench = () => {
    if (!siteCanvas || !layersPanel || !propertiesPanel) return;
    const layersRect = layersPanel.getBoundingClientRect();
    const propertiesRect = propertiesPanel.getBoundingClientRect();
    const gap = innerWidth < 1280 ? 8 : 16;
    const rulerSize = showRulersInput.checked ? 24 : 0;
    const availableLeft = layersRect.right + gap + rulerSize;
    const availableTop = gap + rulerSize;
    const availableRight = propertiesRect.left - gap;
    const availableBottom = innerHeight - gap;
    const availableWidth = Math.max(1, availableRight - availableLeft);
    const availableHeight = Math.max(1, availableBottom - availableTop);
    const activeCanvas = canvasSizeFor(breakpoint);
    const fitScale = canvasMode === 'document'
      ? Math.max(.15, Math.min(1, availableWidth / activeCanvas.width))
      : Math.max(.15, Math.min(1, availableWidth / activeCanvas.width, availableHeight / activeCanvas.height));
    canvasScale = clamp(fitScale * viewZoom, .1, 3);
    renderedCanvasWidth = activeCanvas.width * canvasScale;
    renderedCanvasHeight = activeCanvas.height * canvasScale;
    if (canvasMode === 'document') {
      const minimumPanY = Math.min(0, availableHeight - renderedCanvasHeight);
      viewPanY = clamp(viewPanY, minimumPanY, 0);
    }
    canvasX = availableLeft + (availableWidth - renderedCanvasWidth) / 2 + viewPanX;
    canvasY = canvasMode === 'document'
      ? availableTop + viewPanY
      : availableTop + (availableHeight - renderedCanvasHeight) / 2 + viewPanY;
    root.style.setProperty('--layout-lab-canvas-scale', String(canvasScale));
    root.style.setProperty('--layout-lab-canvas-x', `${canvasX}px`);
    root.style.setProperty('--layout-lab-canvas-y', `${canvasY}px`);
    siteCanvas.style.width = `${activeCanvas.width}px`;
    siteCanvas.style.height = `${activeCanvas.height}px`;
    canvasScaleOutput.value = `${Math.round(canvasScale * 100)}%`;
    rulers.hidden = !showRulersInput.checked;
    drawRulers();
    renderManualGuides();
  };

  const setViewZoom = (next: number) => {
    viewZoom = clamp(next, .2, 5);
    updateWorkbench(); updateSelection();
  };
  zoomOutButton.addEventListener('click', () => setViewZoom(viewZoom / 1.2));
  zoomInButton.addEventListener('click', () => setViewZoom(viewZoom * 1.2));
  zoomFitButton.addEventListener('click', () => { viewZoom = 1; viewPanX = 0; viewPanY = 0; updateWorkbench(); updateSelection(); });
  zoomResetButton.addEventListener('click', () => setViewZoom(1));
  zoomSelectionButton.addEventListener('click', () => {
    const rect = selectionRect();
    if (!rect) return;
    const layersRect = layersPanel.getBoundingClientRect(); const propertiesRect = propertiesPanel.getBoundingClientRect();
    const availableWidth = propertiesRect.left - layersRect.right - 96; const availableHeight = innerHeight - 80;
    const fitRatio = Math.min(availableWidth / Math.max(1, rect.width), availableHeight / Math.max(1, rect.height)) * .82;
    setViewZoom(viewZoom * fitRatio);
    requestAnimationFrame(() => {
      const nextRect = selectionRect(); if (!nextRect) return;
      const targetX = (layersRect.right + propertiesRect.left) / 2; const targetY = innerHeight / 2;
      viewPanX += targetX - (nextRect.left + nextRect.width / 2); viewPanY += targetY - (nextRect.top + nextRect.height / 2);
      updateWorkbench(); updateSelection();
    });
  });

  document.addEventListener('pointerdown', (event) => {
    if (!spacePanning || (event.target as Element).closest('#layout-lab,.layout-lab__overlay,.layout-lab__context-menu')) return;
    event.preventDefault(); event.stopImmediatePropagation();
    panDrag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, startX: viewPanX, startY: viewPanY };
  }, true);
  document.addEventListener('pointermove', (event) => {
    if (!panDrag || event.pointerId !== panDrag.pointerId) return;
    viewPanX = panDrag.startX + event.clientX - panDrag.x; viewPanY = panDrag.startY + event.clientY - panDrag.y;
    updateWorkbench(); updateSelection();
  }, true);
  document.addEventListener('pointerup', (event) => { if (panDrag?.pointerId === event.pointerId) panDrag = null; }, true);

  document.addEventListener('wheel', (event) => {
    if (canvasMode !== 'document' || event.ctrlKey) return;
    if ((event.target as Element).closest('#layout-lab,.layout-lab__overlay,.layout-lab__context-menu')) return;
    event.preventDefault();
    const horizontalDelta = event.shiftKey ? event.deltaY : event.deltaX;
    viewPanX -= horizontalDelta;
    if (!event.shiftKey) viewPanY -= event.deltaY;
    updateWorkbench();
    updateSelection();
  }, { passive: false, capture: true });

  const updateViewport = () => {
    const activeCanvas = canvasSizeFor(breakpoint);
    viewportOutput.value = `${activeCanvas.width} × ${activeCanvas.height}`;
    breakpointOutput.textContent = breakpoint.toUpperCase();
    breakpointButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.layoutBreakpoint === breakpoint)));
    canvasModeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.layoutCanvasMode === canvasMode)));
    updateWorkbench();
    requestAnimationFrame(updateSelection);
  };
  breakpointButtons.forEach((button) => button.addEventListener('click', () => {
    const next = button.dataset.layoutBreakpoint as LayoutBreakpoint;
    if (!next || next === breakpoint) return;
    breakpointStates[breakpoint] = { layers: valueSnapshot() };
    const nextState = breakpointStates[next];
    if (nextState) applySnapshot(nextState.layers);
    else {
      const desktopState = breakpointStates.desktop?.layers ?? valueSnapshot();
      const fromSize = viewportSizeFor(breakpoint); const toSize = viewportSizeFor(next);
      Object.entries(desktopState).forEach(([key, base]) => {
        const layer = layers.get(key); if (!layer) return;
        const values = cloneValues(base);
        const horizontal = values.constraintHorizontal ?? 'left'; const vertical = values.constraintVertical ?? 'top';
        if (horizontal === 'right') values.x += toSize.width - fromSize.width;
        if (horizontal === 'left-right') values.scaleX = Math.max(.01, (layer.baseWidth * values.scaleX + toSize.width - fromSize.width) / Math.max(1, layer.baseWidth));
        if (horizontal === 'center') values.x += (toSize.width - fromSize.width) / 2;
        if (horizontal === 'scale') { values.x *= toSize.width / fromSize.width; values.scaleX *= toSize.width / fromSize.width; }
        if (vertical === 'bottom') values.y += toSize.height - fromSize.height;
        if (vertical === 'top-bottom') values.scaleY = Math.max(.01, (layer.baseHeight * values.scaleY + toSize.height - fromSize.height) / Math.max(1, layer.baseHeight));
        if (vertical === 'center') values.y += (toSize.height - fromSize.height) / 2;
        if (vertical === 'scale') { values.y *= toSize.height / fromSize.height; values.scaleY *= toSize.height / fromSize.height; }
        layer.values = normalizeValues(layer.defaults, values);
      });
    }
    breakpoint = next; viewZoom = 1; viewPanX = 0; viewPanY = 0;
    const url = new URL(location.href); url.searchParams.set('breakpoint', breakpoint); history.replaceState(history.state, '', url);
    applyAll(); updateViewport(); recordHistory(); persist(`已切换到 ${breakpoint} 断点`);
  }));
  canvasModeButtons.forEach((button) => button.addEventListener('click', () => {
    const next = button.dataset.layoutCanvasMode as LayoutCanvasMode;
    if (!next || next === canvasMode) return;
    const url = new URL(location.href);
    window.clearTimeout(saveTimer);
    localStorage.setItem(storageKey, JSON.stringify(currentDocument()));
    url.searchParams.set('canvas', next);
    if (next === 'document') url.hash = '';
    location.href = url.toString();
  }));
  resetBreakpointButton.addEventListener('click', () => {
    if (breakpoint === 'desktop') return setStatus('桌面是主断点，不能清除');
    delete breakpointStates[breakpoint];
    const base = breakpointStates.desktop?.layers; if (base) applySnapshot(base);
    applyAll(); recordHistory(); persist(`${breakpoint} 断点覆盖已重置`);
  });
  addEventListener('resize', updateViewport);
  addEventListener('scroll', updateSelection, true);
  if (canvasMode === 'document' && 'ResizeObserver' in window) {
    let resizeFrame = 0;
    const documentResizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(updateViewport);
    });
    documentResizeObserver.observe(layoutScope);
    layoutScope.querySelectorAll<HTMLImageElement>('img').forEach((image) => {
      if (!image.complete) image.addEventListener('load', updateViewport, { once: true });
    });
    void document.fonts?.ready.then(updateViewport);
  }

  const focusLayoutScope = () => {
    const homeMain = document.querySelector<HTMLElement>('body[data-page="home"] #main-content');
    const isHomeScene = Boolean(homeMain && layoutScope.matches('[data-home-scene][data-scene-index]'));
    if (homeMain && canvasMode === 'document') {
      homeMain.style.scrollBehavior = 'auto';
      homeMain.scrollTop = 0;
      homeScenes.forEach((scene) => {
        scene.inert = false;
        scene.setAttribute('aria-hidden', 'false');
        scene.classList.add('is-hero-entered', 'is-profile-entered');
      });
    }
    if (homeMain && isHomeScene) {
      const sceneIndex = Number(layoutScope.dataset.sceneIndex) || 0;
      homeMain.style.scrollBehavior = 'auto';
      homeMain.scrollTop = layoutScope.offsetTop;
      root.dataset.homeScene = String(sceneIndex);
      homeScenes.forEach((scene) => {
        const active = scene === layoutScope;
        scene.dataset.sceneActive = String(active);
        scene.setAttribute('aria-hidden', String(!active));
        scene.inert = !active;
      });
    }
    const profile = document.querySelector<HTMLElement>('#about-kayu');
    const isProfileScope = layoutScope === profile;
    profile?.classList.toggle('is-profile-entered', canvasMode === 'document' || isProfileScope);
    profile?.classList.remove('is-profile-entering');
    const transition = document.querySelector<HTMLElement>('#scene-transition');
    if (transition) {
      transition.hidden = canvasMode === 'document';
      transition.classList.remove('is-running', 'is-interactive');
      transition.removeAttribute('data-variant');
      transition.removeAttribute('data-direction');
      transition.style.removeProperty('transform');
      transition.style.removeProperty('transition');
    }
    const url = new URL(location.href);
    if (isHomeScene && layoutScope.id) url.hash = layoutScope.id;
    window.history.replaceState(window.history.state, '', url);
  };

  loadSaved();
  applyAll();
  recordHistory();
  updateViewport();
  void restoreAssets();
  requestAnimationFrame(() => setTimeout(focusLayoutScope, 80));
  setStatus(layers.size ? `正在排版：${scopeId}；布局数据会自动保存在此浏览器` : '当前页面没有注册可编辑图层');
}
