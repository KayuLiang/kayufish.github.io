import { toPng } from 'html-to-image';

type LayoutKind = 'existing' | 'text' | 'shape' | 'image' | 'clone';

type ManualGuide = {
  id: string;
  axis: 'x' | 'y';
  position: number;
};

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
  hidden: boolean;
  label?: string;
  blendMode: string;
  opacity: number;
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
  maskAngle: number;
  maskStrength: number;
  textContent?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  shape?: 'square' | 'rectangle' | 'triangle';
  assetName?: string;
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
  'shadowX', 'shadowY', 'shadowBlur', 'shadowColor', 'maskAngle', 'maskStrength',
] as const satisfies ReadonlyArray<keyof LayoutValues>;

type EffectKey = typeof effectKeys[number];
type EffectSnapshot = Pick<LayoutValues, EffectKey>;
type EffectPresetMap = Record<string, EffectSnapshot>;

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
};

type LayerGroupRecord = {
  label: string;
  memberKeys: string[];
  rotation?: number;
  linked?: boolean;
};

type EditorSnapshot = {
  layers: Record<string, LayoutValues>;
  customLayers: Record<string, CustomLayerRecord>;
  groups: Record<string, LayerGroupRecord>;
  guides: ManualGuide[];
};

type LayoutDocument = {
  version: 1 | 2 | 3 | 4 | 5 | 6;
  page: string;
  scope?: string;
  breakpoint: string;
  viewport: { width: number; height: number; dpr: number };
  updatedAt: string;
  layers: Record<string, LayoutValues>;
  customLayers?: Record<string, CustomLayerRecord>;
  groups?: Record<string, LayerGroupRecord>;
  guides?: ManualGuide[];
  assets: Record<string, { name: string; type?: string; size?: number }>;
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

  const breakpoint = 'desktop';
  const siteCanvas = document.querySelector<HTMLElement>('#site-canvas') as HTMLElement;
  siteCanvas?.setAttribute('data-protected', '');
  siteCanvas?.setAttribute('data-visual-id', 'layoutlab-center-canvas');
  const homeScenes = Array.from(document.querySelectorAll<HTMLElement>('body[data-page="home"] [data-home-scene]'));
  const requestedSceneId = decodeURIComponent(location.hash.slice(1));
  const requestedScene = requestedSceneId
    ? homeScenes.find((scene) => scene.id === requestedSceneId)
    : undefined;
  const activeScene = homeScenes.find((scene) => scene.dataset.sceneActive === 'true');
  const indexedScene = homeScenes[Number(root.dataset.homeScene)] ?? undefined;
  const layoutScope = requestedScene
    ?? activeScene
    ?? indexedScene
    ?? homeScenes[0]
    ?? document.querySelector<HTMLElement>('[data-layout-scope]')
    ?? document.querySelector<HTMLElement>('#main-content')
    ?? siteCanvas;
  const scopeId = layoutScope.id || document.body.dataset.page || 'page';
  layoutScope.dataset.layoutScopeActive = 'true';
  layoutScope.querySelectorAll<HTMLElement>('.reveal').forEach((element) => {
    element.dataset.visible = 'true';
  });
  const storageKey = `kayu-layout-lab:v2:${location.pathname}:${scopeId}:${breakpoint}`;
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
  const groupButton = $('#layout-lab-group') as HTMLButtonElement;
  const ungroupButton = $('#layout-lab-ungroup') as HTMLButtonElement;
  const viewportOutput = $('#layout-lab-viewport') as HTMLOutputElement;
  const breakpointOutput = $('#layout-lab-breakpoint') as HTMLElement;
  const siteSkinButton = $('#layout-lab-skin-site') as HTMLButtonElement;
  const neutralSkinButton = $('#layout-lab-skin-neutral') as HTMLButtonElement;
  const canvasScaleOutput = $('#layout-lab-canvas-scale') as HTMLOutputElement;
  const selectedTitle = $('#layout-lab-selected-title') as HTMLElement;
  const statusOutput = $('#layout-lab-status') as HTMLOutputElement;
  const selection = $('#layout-lab-selection') as HTMLElement;
  const selectionLabel = selection.querySelector('span') as HTMLElement;
  const xInput = $('#layout-lab-x') as HTMLInputElement;
  const yInput = $('#layout-lab-y') as HTMLInputElement;
  const zInput = $('#layout-lab-z') as HTMLInputElement;
  const rotationInput = $('#layout-lab-rotation') as HTMLInputElement;
  const flipXButton = $('#layout-lab-flip-x') as HTMLButtonElement;
  const flipYButton = $('#layout-lab-flip-y') as HTMLButtonElement;
  const widthInput = $('#layout-lab-width') as HTMLInputElement;
  const heightInput = $('#layout-lab-height') as HTMLInputElement;
  const linkSizeButton = $('#layout-lab-link-size') as HTMLButtonElement;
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
  const newShapeInput = $('#layout-lab-new-shape') as HTMLSelectElement;
  const newImageInput = $('#layout-lab-new-image-input') as HTMLInputElement;
  const textSection = $('#layout-lab-text-section') as HTMLElement;
  const shapeSection = $('#layout-lab-shape-section') as HTMLElement;
  const textContentInput = $('#layout-lab-text-content') as HTMLTextAreaElement;
  const fontFamilyInput = $('#layout-lab-font-family') as HTMLSelectElement;
  const fontSizeInput = $('#layout-lab-font-size') as HTMLInputElement;
  const fontWeightInput = $('#layout-lab-font-weight') as HTMLSelectElement;
  const textColorInput = $('#layout-lab-text-color') as HTMLInputElement;
  const shapeTypeInput = $('#layout-lab-shape-type') as HTMLSelectElement;
  const shapeColorInput = $('#layout-lab-shape-color') as HTMLInputElement;
  const blendModeInput = $('#layout-lab-blend-mode') as HTMLSelectElement;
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
  const maskAngleInput = $('#layout-lab-mask-angle') as HTMLInputElement;
  const maskAngleOutput = $('#layout-lab-mask-angle-output') as HTMLOutputElement;
  const maskStrengthInput = $('#layout-lab-mask-strength') as HTMLInputElement;
  const maskStrengthOutput = $('#layout-lab-mask-strength-output') as HTMLOutputElement;
  const presetNameInput = $('#layout-lab-preset-name') as HTMLInputElement;
  const presetInput = $('#layout-lab-effect-preset') as HTMLSelectElement;
  const savePresetButton = $('#layout-lab-save-preset') as HTMLButtonElement;
  const applyPresetButton = $('#layout-lab-apply-preset') as HTMLButtonElement;
  const deletePresetButton = $('#layout-lab-delete-preset') as HTMLButtonElement;
  const copyEffectsButton = $('#layout-lab-copy-effects') as HTMLButtonElement;
  const pasteEffectsButton = $('#layout-lab-paste-effects') as HTMLButtonElement;
  const formatBrushButton = $('#layout-lab-format-brush') as HTMLButtonElement;
  const clearEffectsButton = $('#layout-lab-clear-effects') as HTMLButtonElement;
  const effectClipboardStatus = $('#layout-lab-effect-clipboard') as HTMLElement;

  const cloneValues = (values: LayoutValues): LayoutValues => ({ ...values });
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
    delete (migrated as Record<string, unknown>).mask;
    delete (migrated as Record<string, unknown>).maskDirection;
    return migrated;
  };
  const captureEffects = (values: LayoutValues): EffectSnapshot => Object.fromEntries(
    effectKeys.map((key) => [key, values[key]]),
  ) as EffectSnapshot;
  const applyEffects = (values: LayoutValues, effects: EffectSnapshot) => {
    effectKeys.forEach((key) => {
      const rawValue = effects[key];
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
      maskAngle: clamp(Number(values.maskAngle ?? defaults.maskAngle) || 0, 0, 360),
      maskStrength: clamp(Number(values.maskStrength ?? defaults.maskStrength) || 0, 0, 100),
      linked: typeof values.linked === 'boolean' ? values.linked : Math.abs(scaleX - scaleY) < .0001,
    };
  };
  const layers = new Map<string, LayoutLayer>();
  const groups = new Map<string, LayerGroupRecord>();

  const captureBaseAppearance = (element: HTMLElement): BaseAppearance => {
    const computed = getComputedStyle(element);
    return {
      filter: computed.filter,
      maskImage: computed.maskImage,
      webkitMaskImage: computed.getPropertyValue('-webkit-mask-image'),
    };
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
    const computed = getComputedStyle(element);
    const computedZ = Number.parseInt(computed.zIndex, 10);
    const computedOpacity = Number.parseFloat(computed.opacity);
    const editableText = element.hasAttribute('data-layout-editable-text');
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
      hidden: false,
      label: element.dataset.layoutLabel ?? key,
      blendMode: computed.mixBlendMode || 'normal',
      opacity: Number.isFinite(computedOpacity) ? computedOpacity : 1,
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
      maskAngle: 0,
      maskStrength: 0,
      textContent: editableText ? (element.textContent?.trim() ?? '') : undefined,
    };
    const images = Array.from(element.querySelectorAll<HTMLImageElement>('img'));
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
      kind: 'existing',
      custom: false,
      baseAppearance: new Map([[element, captureBaseAppearance(element)]]),
    });
  });

  const customDimensions = (kind: LayoutKind, shape: LayoutValues['shape'] = 'square') => {
    if (kind === 'text') return { width: 320, height: 72 };
    if (kind === 'image') return { width: 320, height: 240 };
    if (shape === 'rectangle') return { width: 240, height: 140 };
    if (shape === 'triangle') return { width: 180, height: 160 };
    return { width: 160, height: 160 };
  };

  const isEditableTextLayer = (layer: LayoutLayer) =>
    layer.kind === 'text' || layer.elements.some((element) => element.hasAttribute('data-layout-editable-text'));

  const cssColorToHex = (value: string, fallback = '#102939') => {
    const trimmed = value.trim();
    if (/^#[\da-f]{6}$/i.test(trimmed)) return trimmed;
    const channels = trimmed.match(/[\d.]+/g)?.slice(0, 4).map(Number) ?? [];
    if (channels.length < 3 || (channels.length > 3 && channels[3] === 0)) return fallback;
    return `#${channels.slice(0, 3).map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0')).join('')}`;
  };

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
    const label = options.label ?? options.record?.label ?? ({ text: '新文字', shape: '新图形', image: '新图片' }[kind]);
    const element = document.createElement(kind === 'text' ? 'p' : 'figure');
    element.className = `layout-lab-custom-layer layout-lab-custom-layer--${kind}`;
    element.dataset.layoutKey = key;
    element.dataset.layoutLabel = label;
    element.dataset.layoutCustom = 'true';
    if (kind === 'shape') element.dataset.shape = shape;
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
      hidden: false,
      label,
      blendMode: 'normal',
      opacity: 1,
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
      maskAngle: 0,
      maskStrength: 0,
      textContent: kind === 'text' ? '双击图层名称，也可以在右侧编辑文字。' : undefined,
      fontFamily: kind === 'text' ? 'var(--font-sans, sans-serif)' : undefined,
      fontSize: kind === 'text' ? 48 : undefined,
      fontWeight: kind === 'text' ? 700 : undefined,
      color: '#102939',
      shape: kind === 'shape' ? shape : undefined,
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
      createCustomLayer(record.kind as 'text' | 'shape' | 'image', { key, label: record.label, values: values[key], record });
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
  let canvasX = 0;
  let canvasY = 0;
  let renderedCanvasWidth = innerWidth;
  let renderedCanvasHeight = innerHeight;
  let manualGuides: ManualGuide[] = [];
  let selectedGuideId: string | null = null;
  let guideDrag: null | { id: string; pointerId: number; created: boolean; moved: boolean } = null;
  let effectPresets: EffectPresetMap = {};
  let copiedEffects: EffectSnapshot | null = null;
  let copiedEffectsLabel = '';
  let formatBrushArmed = false;
  let layerClipboard: string[] = [];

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
    const keys = selectedGroupId
      ? (groups.get(selectedGroupId)?.memberKeys ?? [])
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

  const persistEffectPresets = () => {
    localStorage.setItem(effectPresetStorageKey, JSON.stringify(effectPresets));
  };

  const renderEffectPresets = (preferred = presetInput.value) => {
    const names = Object.keys(effectPresets).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    presetInput.replaceChildren();
    const empty = document.createElement('option');
    empty.value = '';
    empty.textContent = names.length ? '选择一个预设' : '尚未保存预设';
    presetInput.append(empty);
    names.forEach((name) => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      presetInput.append(option);
    });
    presetInput.value = names.includes(preferred) ? preferred : '';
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
    deletePresetButton.disabled = !presetInput.value;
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
      }]),
  );

  const stateSnapshot = (): EditorSnapshot => ({
    layers: valueSnapshot(),
    customLayers: customLayerSnapshot(),
    groups: Object.fromEntries(Array.from(groups, ([key, group]) => [key, { ...group, memberKeys: [...group.memberKeys] }])),
    guides: manualGuides.map((guide) => ({ ...guide })),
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
      if (memberKeys.length > 1) groups.set(key, { ...group, memberKeys });
    });
    manualGuides = (snapshot.guides ?? []).map((guide) => ({ ...guide }));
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
        };
      }
    });
    return {
      version: 6,
      page: location.pathname,
      scope: scopeId,
      breakpoint,
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      updatedAt: new Date().toISOString(),
      layers: valueSnapshot(),
      customLayers,
      groups: Object.fromEntries(Array.from(groups, ([key, group]) => [key, { ...group, memberKeys: [...group.memberKeys] }])),
      guides: manualGuides.map((guide) => ({ ...guide })),
      assets,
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

  const applyLayer = (layer: LayoutLayer) => {
    const {
      x, y, z, scaleX, scaleY, rotation, flipX, flipY, origin, hidden, locked, blendMode, opacity, blur, halftone, saturation, posterize,
      brightness, contrast, grayscale, invert, sepia, hueRotate, duotone, noise, scanline, edge, distortion,
      outlineWidth, outlineColor, shadowX, shadowY, shadowBlur, shadowColor, maskAngle, maskStrength,
    } = layer.values;
    const outlineFilter = outlineWidth > 0
      ? [
          [-outlineWidth, 0], [outlineWidth, 0], [0, -outlineWidth], [0, outlineWidth],
          [-outlineWidth, -outlineWidth], [outlineWidth, -outlineWidth], [-outlineWidth, outlineWidth], [outlineWidth, outlineWidth],
        ].map(([dx, dy]) => `drop-shadow(${dx}px ${dy}px 0 ${outlineColor})`).join(' ')
      : '';
    const shadowFilter = shadowX || shadowY || shadowBlur
      ? `drop-shadow(${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowColor})`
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
      element.dataset.layoutTexture = String(halftone > 0 || scanline > 0);
      element.style.setProperty('--layout-lab-halftone-color', `rgb(16 41 57 / ${halftone / 100})`);
      element.style.setProperty('--layout-lab-scanline-color', `rgb(255 250 244 / ${scanline / 100})`);
      element.style.setProperty('opacity', String(opacity), 'important');
      element.style.setProperty('mix-blend-mode', blendMode, 'important');
      element.style.setProperty('filter', resolvedFilter, 'important');
      element.style.setProperty('mask-image', resolvedMask, 'important');
      element.style.setProperty('-webkit-mask-image', resolvedMask, 'important');
      if (layer.kind === 'text' || element.hasAttribute('data-layout-editable-text')) {
        if (layer.values.textContent !== undefined) {
          element.textContent = layer.values.textContent;
          if (element.hasAttribute('data-word')) element.dataset.word = layer.values.textContent;
        }
        if (layer.values.fontFamily !== undefined) element.style.fontFamily = layer.values.fontFamily;
        if (layer.values.fontSize !== undefined) element.style.fontSize = `${layer.values.fontSize}px`;
        if (layer.values.fontWeight !== undefined) element.style.fontWeight = String(layer.values.fontWeight);
        if (layer.values.color !== undefined) {
          if (element.dataset.layoutTextColorTarget === 'stroke') element.style.webkitTextStrokeColor = layer.values.color;
          else element.style.color = layer.values.color;
        }
      }
      if (layer.kind === 'shape') {
        element.dataset.shape = layer.values.shape ?? 'square';
        element.style.setProperty('--layout-lab-custom-color', layer.values.color ?? '#102939');
      }
    });
    if (layer.elements.some((element) => element.hasAttribute('data-layout-subtitle-part'))) syncProfileAccessibleSubtitle();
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
    const ink = '#fffaf4';
    const signal = '#8ed8df';
    [contextX, contextY].forEach((context) => {
      if (!context) return;
      context.clearRect(0, 0, context.canvas.width / dpr, context.canvas.height / dpr);
      context.strokeStyle = ink;
      context.fillStyle = signal;
      context.lineWidth = 1;
      context.font = '8px Consolas, monospace';
    });
    if (contextX) {
      for (let value = 0; value <= innerWidth; value += minor) {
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
      for (let value = 0; value <= innerHeight; value += minor) {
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

  const renderLayerList = () => {
    const ordered = Array.from(layers.values()).sort((a, b) => b.values.z - a.values.z);
    let index = 0;
    const createLayerButton = (layer: LayoutLayer) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'layout-lab__layer';
      button.dataset.layerKey = layer.key;
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', String(selectedKeys.has(layer.key)));
      const flags = `${layer.values.locked ? 'LOCK ' : ''}${layer.values.hidden ? 'HIDE ' : ''}Z${layer.values.z}`;
      index += 1;
      button.innerHTML = `<span class="layout-lab__layer-index">${String(index).padStart(2, '0')}</span><strong>${layer.label}</strong><small>${flags}</small>`;
      button.addEventListener('click', (event) => selectLayer(layer.key, true, event.ctrlKey || event.metaKey || event.shiftKey));
      button.querySelector('strong')?.addEventListener('dblclick', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const name = event.currentTarget as HTMLElement;
        const originalName = layer.label;
        name.contentEditable = 'true';
        name.setAttribute('role', 'textbox');
        name.setAttribute('aria-label', '图层名称');
        name.focus();
        window.getSelection()?.selectAllChildren(name);

        const finishRename = (cancelled = false) => {
          if (name.contentEditable !== 'true') return;
          const nextName = cancelled ? originalName : name.textContent?.trim();
          name.contentEditable = 'false';
          name.removeAttribute('role');
          name.removeAttribute('aria-label');
          if (!nextName || nextName === originalName) {
            name.textContent = originalName;
            return;
          }
          selectLayer(layer.key);
          mutateSelected((selectedLayer) => {
            selectedLayer.label = nextName;
            selectedLayer.values.label = nextName;
            selectedLayer.elements.forEach((element) => { element.dataset.layoutLabel = nextName; });
          }, '图层名称已保存', true);
        };

        name.addEventListener('blur', () => finishRename(), { once: true });
        name.addEventListener('keydown', (keyEvent) => {
          if (keyEvent.key === 'Enter') {
            keyEvent.preventDefault();
            name.blur();
          }
          if (keyEvent.key === 'Escape') {
            keyEvent.preventDefault();
            finishRename(true);
          }
        });
      });
      return button;
    };

    const groupedKeys = new Set(Array.from(groups.values()).flatMap((group) => group.memberKeys));
    const nodes: HTMLElement[] = [];
    Array.from(groups).sort(([, a], [, b]) => a.label.localeCompare(b.label, 'zh-CN')).forEach(([groupKey, group]) => {
      const members = group.memberKeys.map((key) => layers.get(key)).filter((layer): layer is LayoutLayer => Boolean(layer)).sort((a, b) => b.values.z - a.values.z);
      if (members.length < 2) return;
      const container = document.createElement('section');
      container.className = 'layout-lab__group';
      container.dataset.groupKey = groupKey;
      const header = document.createElement('button');
      header.type = 'button';
      header.className = 'layout-lab__group-header';
      header.setAttribute('aria-selected', String(selectedGroupId === groupKey));
      header.innerHTML = `<span aria-hidden="true">▾</span><strong>${group.label}</strong><small>${members.length} LAYERS</small>`;
      header.addEventListener('click', () => selectGroup(groupKey, true));
      container.append(header, ...members.map(createLayerButton));
      nodes.push(container);
    });
    ordered.filter((layer) => !groupedKeys.has(layer.key)).forEach((layer) => nodes.push(createLayerButton(layer)));
    layersHost.replaceChildren(...nodes);
    layerCount.textContent = `${String(layers.size).padStart(2, '0')} · ${groups.size}G`;
  };

  const updateControls = () => {
    const layer = getSelected();
    const groupSelected = Boolean(selectedGroupId && groups.has(selectedGroupId));
    const transformLayers = getTransformLayers();
    const editableTransformLayers = transformLayers.filter((candidate) => !candidate.values.locked);
    const group = selectedGroupId ? groups.get(selectedGroupId) : undefined;
    const disabled = !layer;
    groupButton.disabled = groupSelected || selectedKeys.size < 2;
    ungroupButton.disabled = !groupSelected;
    [xInput, yInput, zInput, rotationInput, flipXButton, flipYButton, widthInput, heightInput, linkSizeButton, originInput, lockButton, hideButton, frontButton, backButton,
      copyLayerButton, duplicateLayerButton,
      copyCssButton,
      textContentInput, fontFamilyInput, fontSizeInput, fontWeightInput, textColorInput, shapeTypeInput, shapeColorInput,
      blendModeInput, opacityInput, blurInput, halftoneInput, saturationInput, posterizeInput,
      brightnessInput, contrastInput, grayscaleInput, invertInput, sepiaInput, hueInput, duotoneInput,
      noiseInput, scanlineInput, edgeInput, distortionInput, outlineInput, outlineColorInput,
      shadowXInput, shadowYInput, shadowBlurInput, shadowColorInput, maskAngleInput, maskStrengthInput].forEach((control) => {
      control.disabled = disabled;
    });
    pasteLayerButton.disabled = !layerClipboard.length;
    [alignLeftButton, alignHCenterButton, alignRightButton, alignTopButton, alignVCenterButton, alignBottomButton].forEach((button) => {
      button.disabled = editableTransformLayers.length < 2;
    });
    [distributeHButton, distributeVButton].forEach((button) => { button.disabled = editableTransformLayers.length < 3; });
    if (!layer) {
      textSection.hidden = true;
      shapeSection.hidden = true;
      deleteButton.disabled = true;
      updateEffectWorkflowControls();
      return;
    }
    selectedTitle.textContent = groupSelected ? (groups.get(selectedGroupId as string)?.label ?? '图层组合') : layer.label;
    const {
      x, y, z, scaleX, scaleY, rotation, flipX, flipY, linked, origin, locked, hidden, blendMode, opacity, blur, halftone, saturation, posterize,
      brightness, contrast, grayscale, invert, sepia, hueRotate, duotone, noise, scanline, edge, distortion,
      outlineWidth, outlineColor, shadowX, shadowY, shadowBlur, shadowColor, maskAngle, maskStrength,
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
    shapeSection.hidden = groupSelected || layer.kind !== 'shape';
    if (groupSelected) {
      [originInput, deleteButton, replaceButton, restoreAssetButton,
        textContentInput, fontFamilyInput, fontSizeInput, fontWeightInput, textColorInput, shapeTypeInput, shapeColorInput].forEach((control) => {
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
      setSelectValue(fontWeightInput, String(fontWeight), `当前字重 ${fontWeight}`);
      textColorInput.value = layer.values.color ?? cssColorToHex(computedColor);
    }
    if (layer.kind === 'shape') {
      shapeTypeInput.value = layer.values.shape ?? 'square';
      shapeColorInput.value = layer.values.color ?? '#102939';
    }
    blendModeInput.value = blendMode;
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
    if (!memberKeys.length) return;
    selectedGuideId = null;
    selectedGroupId = groupKey;
    selectedKeys = new Set(memberKeys);
    selectedKey = memberKeys[0];
    layers.forEach(applyLayer);
    renderLayerList();
    updateControls();
    updateSelection();
    if (userIntent) setStatus(`已选择组合：${group.label}（${memberKeys.length} 个图层）`);
  }

  const applyAll = () => {
    layers.forEach(applyLayer);
    renderLayerList();
    updateControls();
    updateSelection();
    renderManualGuides();
  };

  const mutateSelected = (mutator: (layer: LayoutLayer) => void, message: string, allowLocked = false) => {
    const selectedLayers = selectedGroupId ? getSelectedLayers() : [getSelected()].filter((layer): layer is LayoutLayer => Boolean(layer));
    const editableLayers = allowLocked ? selectedLayers : selectedLayers.filter((layer) => !layer.values.locked);
    if (!editableLayers.length) {
      if (selectedLayers.some((layer) => layer.values.locked)) {
        updateControls();
        setStatus('图层已锁定');
      }
      return;
    }
    editableLayers.forEach(mutator);
    applyAll();
    recordHistory();
    persist(message);
  };

  const loadSaved = () => {
    try {
      const scopedRaw = localStorage.getItem(storageKey);
      const raw = scopedRaw ?? (scopeId === 'about-kayu' ? localStorage.getItem(legacyStorageKey) : null);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<LayoutDocument>;
      if ((saved.version !== 1 && saved.version !== 2 && saved.version !== 3 && saved.version !== 4 && saved.version !== 5 && saved.version !== 6) || !saved.layers) return;
      const savedVersion = saved.version;
      const migratedLayers = Object.fromEntries(Object.entries(saved.layers).map(([key, values]) => [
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
        if (memberKeys.length > 1) groups.set(key, { ...group, memberKeys });
      });
      manualGuides = (saved.guides ?? []).map((guide) => ({ ...guide }));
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
  fontWeightInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.fontWeight = Number(fontWeightInput.value); }, '字重已保存'));
  textColorInput.addEventListener('input', () => previewSelected((layer) => { layer.values.color = textColorInput.value; }));
  textColorInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.color = textColorInput.value; }, '文字颜色已保存'));

  shapeTypeInput.addEventListener('change', () => mutateSelected((layer) => {
    const shape = shapeTypeInput.value as LayoutValues['shape'];
    layer.values.shape = shape;
    const dimensions = customDimensions('shape', shape);
    layer.baseWidth = dimensions.width;
    layer.baseHeight = dimensions.height;
  }, '图形类型已保存'));
  shapeColorInput.addEventListener('input', () => previewSelected((layer) => { layer.values.color = shapeColorInput.value; }));
  shapeColorInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.color = shapeColorInput.value; }, '图形颜色已保存'));

  blendModeInput.addEventListener('change', () => mutateSelected((layer) => { layer.values.blendMode = blendModeInput.value; }, '混合模式已保存'));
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
    renderEffectPresets(name);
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
    const preset = effectPresets[presetInput.value];
    if (!preset) return;
    mutateSelected((layer) => applyEffectSnapshot(layer, preset), `预设“${presetInput.value}”已应用`);
  });
  deletePresetButton.addEventListener('click', () => {
    const name = presetInput.value;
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
    mutateSelected((layer) => applyEffects(layer.values, captureEffects(layer.defaults)), '当前图层的全部特效已清除');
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
    const bounds = selectionRect(selectedLayers);
    if (!bounds || selectedLayers.length < 2) return;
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
    groups.delete(selectedGroupId);
    selectedGroupId = null;
    selectedKey = firstKey;
    selectedKeys = new Set(firstKey ? [firstKey] : []);
    applyAll();
    recordHistory();
    persist(`已取消“${label}”的组合`);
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
        ? `drop-shadow(${values.shadowX}px ${values.shadowY}px ${values.shadowBlur}px ${values.shadowColor})`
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
      const dataUrl = await toPng(siteCanvas, {
        cacheBust: true,
        skipFonts: true,
        pixelRatio: Math.min(2, Math.max(1, devicePixelRatio)),
        width: innerWidth,
        height: innerHeight,
        backgroundColor: getComputedStyle(siteCanvas).backgroundColor || '#fffaf4',
        filter: (node) => {
          if (!(node instanceof HTMLImageElement)) return true;
          return Boolean(node.currentSrc || node.src) && node.complete && node.naturalWidth > 0;
        },
        style: {
          position: 'relative',
          inset: 'auto',
          width: `${innerWidth}px`,
          height: `${innerHeight}px`,
          transform: 'none',
          transformOrigin: '0 0',
          border: '0',
          borderRadius: '0',
          boxShadow: 'none',
        },
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `kayu-layout-${breakpoint}-${innerWidth}x${innerHeight}.png`;
      link.click();
      setStatus(`PNG 已导出：${innerWidth} × ${innerHeight}`);
    } catch (error) {
      console.error('[Layout Lab] PNG export failed', error);
      const message = error instanceof Error ? error.message : String(error);
      setStatus(`PNG 导出失败：${message.slice(0, 120)}`);
    } finally {
      exportPngButton.disabled = false;
      exportPngButton.textContent = originalLabel;
    }
  });
  addTextButton.addEventListener('click', () => finishCreate(createCustomLayer('text'), '文字图层已创建'));
  addShapeButton.addEventListener('click', () => {
    const shape = newShapeInput.value as LayoutValues['shape'];
    finishCreate(createCustomLayer('shape', { values: { shape } }), '图形图层已创建');
  });
  addImageButton.addEventListener('click', () => newImageInput.click());
  newImageInput.addEventListener('change', async () => {
    const file = newImageInput.files?.[0];
    if (!file) return;
    const layer = createCustomLayer('image', { label: file.name.replace(/\.[^.]+$/, '') || '新图片' });
    if (!layer) return;
    applyAssetBlob(layer, file, file.name);
    await writeAsset(layer.key, file);
    finishCreate(layer, '图片图层已创建');
    newImageInput.value = '';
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
      if ((imported.version !== 1 && imported.version !== 2 && imported.version !== 3 && imported.version !== 4 && imported.version !== 5 && imported.version !== 6) || !imported.layers) throw new Error('invalid');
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
        if (memberKeys.length > 1) groups.set(key, { ...group, memberKeys });
      });
      manualGuides = (imported.guides ?? []).map((guide) => ({ ...guide }));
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
    const position = axis === 'x'
      ? (event ? (event.clientX - canvasX) / canvasScale : innerWidth / 2)
      : (event ? (event.clientY - canvasY) / canvasScale : innerHeight / 2);
    const guide: ManualGuide = {
      id: `guide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      axis,
      position: Math.max(0, Math.min(axis === 'x' ? innerWidth : innerHeight, position)),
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
      const limit = guide.axis === 'x' ? innerWidth : innerHeight;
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
  document.addEventListener('pointerdown', (event) => {
    if ((event.target as Element).closest('#layout-lab')) return;
    if ((event.target as Element).closest('.layout-lab-ruler,.layout-lab-manual-guide')) return;
    const direct = (event.target as Element).closest<HTMLElement>('[data-layout-key]');
    if (direct?.dataset.layoutKey) {
      const grouped = getGroupForLayer(direct.dataset.layoutKey);
      if (grouped) selectGroup(grouped[0], true);
      else selectLayer(direct.dataset.layoutKey, true);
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

  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement;
    const editingField = target.matches('input,select,textarea,[contenteditable="true"]');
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
        const limit = guide.axis === 'x' ? innerWidth : innerHeight;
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
    canvasScale = Math.max(.15, Math.min(1, availableWidth / innerWidth, availableHeight / innerHeight));
    renderedCanvasWidth = innerWidth * canvasScale;
    renderedCanvasHeight = innerHeight * canvasScale;
    canvasX = availableLeft + (availableWidth - renderedCanvasWidth) / 2;
    canvasY = availableTop + (availableHeight - renderedCanvasHeight) / 2;
    root.style.setProperty('--layout-lab-canvas-scale', String(canvasScale));
    root.style.setProperty('--layout-lab-canvas-x', `${canvasX}px`);
    root.style.setProperty('--layout-lab-canvas-y', `${canvasY}px`);
    canvasScaleOutput.value = `${Math.round(canvasScale * 100)}%`;
    rulers.hidden = !showRulersInput.checked;
    drawRulers();
    renderManualGuides();
  };

  const updateViewport = () => {
    viewportOutput.value = `${innerWidth} × ${innerHeight}`;
    breakpointOutput.textContent = breakpoint.toUpperCase();
    updateWorkbench();
    requestAnimationFrame(updateSelection);
  };
  addEventListener('resize', updateViewport);
  addEventListener('scroll', updateSelection, true);

  const focusLayoutScope = () => {
    const homeMain = document.querySelector<HTMLElement>('body[data-page="home"] #main-content');
    const isHomeScene = Boolean(homeMain && layoutScope.matches('[data-home-scene][data-scene-index]'));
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
    profile?.classList.toggle('is-profile-entered', isProfileScope);
    profile?.classList.remove('is-profile-entering');
    const transition = document.querySelector<HTMLElement>('#scene-transition');
    if (transition) {
      transition.classList.toggle('is-profile-background', isProfileScope);
      if (isProfileScope) {
        transition.dataset.variant = 'juice';
        transition.dataset.direction = 'forward';
        transition.style.transform = 'translateY(0)';
      } else {
        transition.classList.remove('is-running', 'is-interactive');
        transition.removeAttribute('data-variant');
        transition.removeAttribute('data-direction');
        transition.style.removeProperty('transform');
        transition.style.removeProperty('transition');
      }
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
